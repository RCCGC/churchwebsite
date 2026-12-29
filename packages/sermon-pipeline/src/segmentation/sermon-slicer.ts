import type { LlmProvider } from "../llm/provider.js";
import type {
  ContributorRole,
  ContributorWindow,
  ServiceSegmentation,
  ServiceType,
  TimedCue,
  YouTubeVideoCandidate,
} from "../types.js";
import { clamp, classifyServiceType, formatSeconds, sanitizeLogText } from "../utils/format.js";

const VALID_SERVICE_TYPES = new Set<ServiceType>([
  "Sunday Service",
  "Mid-week Service",
  "Power Night",
  "Special Service",
]);

const VALID_CONTRIBUTOR_ROLES = new Set<ContributorRole>([
  "Preacher",
  "Co-Preacher",
  "Worship Lead",
  "Service Host",
  "Opening / Closing Prayer",
  "Announcements",
  "Media / Production",
  "Special Ministration",
]);

export interface MinuteBucket {
  startSeconds: number;
  endSeconds: number;
  wordCount: number;
  text: string;
}

export function buildMinuteBuckets(cues: TimedCue[], bucketSeconds = 60): MinuteBucket[] {
  if (cues.length === 0) return [];

  const buckets = new Map<number, { parts: string[]; endSeconds: number }>();
  for (const cue of cues) {
    const index = Math.max(0, Math.floor(cue.startSeconds / bucketSeconds));
    const entry = buckets.get(index) ?? { parts: [], endSeconds: (index + 1) * bucketSeconds };
    entry.parts.push(cue.text.trim());
    entry.endSeconds = Math.max(entry.endSeconds, Math.ceil(cue.endSeconds));
    buckets.set(index, entry);
  }

  return [...buckets.entries()]
    .sort(([a], [b]) => a - b)
    .map(([index, entry]) => {
      const fullText = entry.parts.join(" ").replace(/\s+/g, " ").trim();
      const words = fullText ? fullText.split(" ") : [];
      return {
        startSeconds: index * bucketSeconds,
        endSeconds: entry.endSeconds,
        wordCount: words.length,
        text: words.slice(0, 55).join(" "),
      };
    });
}

interface RawSegmentationResponse {
  serviceType?: string;
  sermonStartSeconds?: number;
  sermonEndSeconds?: number;
  introStartSeconds?: number;
  introEndSeconds?: number;
  contributorWindows?: Array<{
    role?: string;
    startSeconds?: number;
    endSeconds?: number;
    textSnippet?: string;
  }>;
  rationale?: string;
}

export function validateSegmentationBounds(
  raw: RawSegmentationResponse,
  videoDurationSeconds: number,
  fallbackServiceType: ServiceType,
): ServiceSegmentation {
  const maxDuration = Math.max(60, Math.floor(videoDurationSeconds || 3600));
  let sermonStart = Number.isFinite(raw.sermonStartSeconds)
    ? clamp(Math.floor(raw.sermonStartSeconds as number), 0, Math.max(0, maxDuration - 120))
    : 0;
  let sermonEnd = Number.isFinite(raw.sermonEndSeconds)
    ? clamp(Math.floor(raw.sermonEndSeconds as number), sermonStart + 60, maxDuration)
    : maxDuration;

  // Guard against degenerate tiny slices on long livestreams.
  if (maxDuration >= 1800 && sermonEnd - sermonStart < 300) {
    sermonStart = Math.floor(maxDuration * 0.35);
    sermonEnd = Math.floor(maxDuration * 0.92);
  }

  const introEnd = Number.isFinite(raw.introEndSeconds)
    ? clamp(Math.floor(raw.introEndSeconds as number), 0, sermonStart)
    : sermonStart;
  const introStart = Number.isFinite(raw.introStartSeconds)
    ? clamp(Math.floor(raw.introStartSeconds as number), 0, introEnd)
    : Math.max(0, sermonStart - 180);

  const serviceType: ServiceType =
    raw.serviceType && VALID_SERVICE_TYPES.has(raw.serviceType as ServiceType)
      ? (raw.serviceType as ServiceType)
      : fallbackServiceType;

  const contributorWindows: ContributorWindow[] = (raw.contributorWindows ?? [])
    .filter((item): item is Required<Pick<typeof item, "role" | "startSeconds">> & typeof item =>
      Boolean(
        item.role &&
          VALID_CONTRIBUTOR_ROLES.has(item.role as ContributorRole) &&
          Number.isFinite(item.startSeconds),
      ),
    )
    .map((item) => {
      const start = clamp(Math.floor(item.startSeconds), 0, maxDuration);
      const end = Number.isFinite(item.endSeconds)
        ? clamp(Math.floor(item.endSeconds as number), start + 15, maxDuration)
        : Math.min(maxDuration, start + 120);
      return {
        role: item.role as ContributorRole,
        startSeconds: start,
        endSeconds: end,
        textSnippet: (item.textSnippet ?? "").trim().slice(0, 260),
      };
    })
    .slice(0, 12);

  return {
    serviceType,
    sermonStartSeconds: sermonStart,
    sermonEndSeconds: sermonEnd,
    introStartSeconds: introStart,
    introEndSeconds: introEnd,
    contributorWindows,
    rationale: (raw.rationale ?? "").trim() || "Isolated main sermon block from service timeline.",
  };
}

const BOUNDARY_TOLERANCE_SECONDS = 2;

/**
 * Splits transcript cues into the pre-sermon introduction and the sermon itself. The two sets never
 * share a cue, so sermon content cannot count as a host introduction (or the other way around).
 */
export function selectServiceCues(
  cues: readonly TimedCue[],
  segmentation: ServiceSegmentation,
): { introCues: TimedCue[]; sermonCues: TimedCue[] } {
  const { sermonStartSeconds, sermonEndSeconds, introStartSeconds, introEndSeconds } = segmentation;
  const isBeforeSermon = (cue: TimedCue) =>
    cue.startSeconds < sermonStartSeconds &&
    cue.endSeconds <= sermonStartSeconds + BOUNDARY_TOLERANCE_SECONDS;

  return {
    introCues: cues.filter(
      (cue) =>
        isBeforeSermon(cue) &&
        cue.endSeconds >= introStartSeconds &&
        cue.startSeconds <= introEndSeconds,
    ),
    sermonCues: cues.filter(
      (cue) =>
        !isBeforeSermon(cue) &&
        cue.endSeconds >= sermonStartSeconds &&
        cue.startSeconds <= sermonEndSeconds,
    ),
  };
}

export async function segmentChurchLivestream(options: {
  video: YouTubeVideoCandidate;
  cues: TimedCue[];
  llm: LlmProvider;
}): Promise<ServiceSegmentation> {
  const { video, cues, llm } = options;
  const fallbackServiceType = classifyServiceType(video.title, video.publishedAt);
  const effectiveDuration =
    video.durationSeconds || Math.ceil(cues.at(-1)?.endSeconds ?? 3600);

  if (cues.length === 0) {
    return validateSegmentationBounds(
      {
        serviceType: fallbackServiceType,
        sermonStartSeconds: 0,
        sermonEndSeconds: effectiveDuration,
        rationale: "No timeline cues available; defaulted to full recording.",
      },
      effectiveDuration,
      fallbackServiceType,
    );
  }

  const buckets = buildMinuteBuckets(cues, 60);
  const timelineText = buckets
    .map(
      (bucket) =>
        `[${formatSeconds(bucket.startSeconds)} | ${bucket.startSeconds}s | ${bucket.wordCount}w] ${bucket.text}`,
    )
    .join("\n");

  const systemPrompt = [
    "You are an expert audio producer for RCCG Cornerstone Assembly Saskatoon.",
    "You analyze full church service livestream timelines (1.5 to 2.5+ hours) containing opening prayer, praise & worship, choir ministration, announcements, offering, preacher introduction, the main sermon/message, altar call, and benediction.",
    "Your job is to locate the exact main sermon window (sermonStartSeconds to sermonEndSeconds), the 2–3 minute preacher introduction window right before the sermon (introStartSeconds to introEndSeconds), and key contributor moments (Worship Lead, Service Host, Opening / Closing Prayer, Announcements, Co-Preacher, Special Ministration).",
    "Skip praise/worship singing, choir songs, announcements, and offering when setting sermonStartSeconds.",
    "Return ONLY valid JSON matching the requested schema.",
  ].join(" ");

  const userPrompt = [
    `Video title: ${video.title}`,
    `Service date: ${video.publishedAt}`,
    `Total duration seconds: ${effectiveDuration} (${formatSeconds(effectiveDuration)})`,
    `Video description:\n${video.description.slice(0, 1200) || "(none)"}`,
    "",
    "Minute-by-minute transcript timeline:",
    timelineText,
    "",
    "Return JSON with exactly these fields:",
    JSON.stringify(
      {
        serviceType: "Sunday Service | Mid-week Service | Power Night | Special Service",
        sermonStartSeconds: 2400,
        sermonEndSeconds: 5100,
        introStartSeconds: 2220,
        introEndSeconds: 2400,
        contributorWindows: [
          {
            role: "Service Host | Worship Lead | Opening / Closing Prayer | Announcements | Co-Preacher | Special Ministration",
            startSeconds: 600,
            endSeconds: 780,
            textSnippet: "Short verbatim clue naming or introducing the contributor if present",
          },
        ],
        rationale: "One concise sentence explaining how the sermon boundaries were identified.",
      },
      null,
      2,
    ),
  ].join("\n");

  const raw = await llm.generateJson<RawSegmentationResponse>({
    systemPrompt,
    userPrompt,
    temperature: 0.1,
  });

  return validateSegmentationBounds(raw, effectiveDuration, fallbackServiceType);
}

interface RawStartRefinementResponse {
  hasPreSermonLeadIn?: boolean;
  refinedSermonStartSeconds?: number | null;
  rationale?: string;
}

/**
 * Refines `sermonStartSeconds` using the actual verbatim transcript when Pass 1 relied on
 * a coarse low-FPS video scan. Trims any pre-sermon intercessory prayers, Sunday hymns,
 * worship songs, or announcements that leaked into the start of the sermon slice so visual
 * verification, voice sampling, and editorial extraction all anchor on the real sermon.
 */
export async function refineSermonStartFromTranscript(options: {
  video: YouTubeVideoCandidate;
  segmentation: ServiceSegmentation;
  cues: readonly TimedCue[];
  llm: LlmProvider;
}): Promise<ServiceSegmentation> {
  const { video, segmentation, cues, llm } = options;
  const sermonDuration = segmentation.sermonEndSeconds - segmentation.sermonStartSeconds;
  if (sermonDuration < 600 || cues.length === 0) return segmentation;

  const inspectEnd = Math.min(
    segmentation.sermonEndSeconds - 300,
    segmentation.sermonStartSeconds + 1200,
  );
  const openingCues = cues.filter(
    (cue) => cue.endSeconds >= segmentation.sermonStartSeconds && cue.startSeconds <= inspectEnd,
  );
  if (openingCues.length === 0) return segmentation;

  // Preserve exact cue timestamps and full text for normal 25-45s transcription segments
  // (~48 cues over 20 minutes); only bucket if a caller passes much denser caption lines.
  const timelineLines =
    openingCues.length <= 80
      ? openingCues.map((cue) => {
          const ts = Math.max(0, Math.floor(cue.startSeconds));
          const text = cue.text.replace(/\s+/g, " ").trim().split(" ").slice(0, 200).join(" ");
          return `[${formatSeconds(ts)} | ${ts}s] ${text}`;
        })
      : buildMinuteBuckets(openingCues, 30).map(
          (bucket) =>
            `[${formatSeconds(bucket.startSeconds)} | ${bucket.startSeconds}s] ${bucket.text}`,
        );
  if (timelineLines.length < 3) return segmentation;

  const timelineText = timelineLines.join("\n");

  const systemPrompt = [
    "You are an audio producer for RCCG Cornerstone Assembly Saskatoon.",
    "You are inspecting the opening minutes of a sermon transcript slice that was cut from a coarse video scan.",
    "Sometimes the slice starts too early and includes pre-sermon intercessory/opening prayer points led by another minister, a congregational Sunday hymn, worship/choir singing, announcements, or offering before the main preacher takes the pulpit.",
    "Determine whether the slice starts cleanly with the main preacher or contains pre-sermon lead-in that should be trimmed.",
    "If the main preacher starts their own brief opening prayer right after a hymn/intro and then immediately transitions into preaching, start right when the main preacher begins speaking (NOT mid-sermon).",
    "Return ONLY valid JSON.",
  ].join(" ");

  const userPrompt = [
    `Video title: ${video.title}`,
    `Current sermonStartSeconds: ${segmentation.sermonStartSeconds} (${formatSeconds(segmentation.sermonStartSeconds)})`,
    `Current sermonEndSeconds: ${segmentation.sermonEndSeconds} (${formatSeconds(segmentation.sermonEndSeconds)})`,
    `Inspected window ends at: ${inspectEnd} (${formatSeconds(inspectEnd)})`,
    "",
    "Opening transcript entries (absolute timestamps in seconds):",
    timelineText,
    "",
    'Return JSON: {"hasPreSermonLeadIn": boolean, "refinedSermonStartSeconds": number | null, "rationale": string}',
  ].join("\n");

  try {
    const raw = await llm.generateJson<RawStartRefinementResponse>({
      systemPrompt,
      userPrompt,
      temperature: 0,
    });
    if (
      raw.hasPreSermonLeadIn !== true ||
      typeof raw.refinedSermonStartSeconds !== "number" ||
      !Number.isFinite(raw.refinedSermonStartSeconds)
    ) {
      return segmentation;
    }

    const refinedStart = Math.floor(raw.refinedSermonStartSeconds);
    const minRemaining = Math.max(300, Math.floor(sermonDuration * 0.35));
    const maxAllowedStart = Math.min(inspectEnd, segmentation.sermonEndSeconds - minRemaining);
    if (refinedStart <= segmentation.sermonStartSeconds + 15 || refinedStart > maxAllowedStart) {
      return segmentation;
    }

    const hasNearbyEvidence = openingCues.some(
      (cue) => cue.endSeconds >= refinedStart - 60 && cue.startSeconds <= refinedStart + 60,
    );
    if (!hasNearbyEvidence) return segmentation;

    const rationaleNote =
      typeof raw.rationale === "string" ? raw.rationale.trim() : "";
    const candidate: ServiceSegmentation = {
      ...segmentation,
      sermonStartSeconds: refinedStart,
      introEndSeconds: refinedStart,
      introStartSeconds: Math.max(0, refinedStart - 180),
      rationale: rationaleNote
        ? `${segmentation.rationale} (Refined start to ${formatSeconds(refinedStart)}: ${rationaleNote})`
        : segmentation.rationale,
    };

    if (selectServiceCues(cues, candidate).sermonCues.length === 0) {
      return segmentation;
    }

    return candidate;
  } catch (error) {
    const reason = sanitizeLogText(error instanceof Error ? error.message : String(error));
    console.warn(`  Opening transcript start refinement failed (${reason}); keeping scan start.`);
    return segmentation;
  }
}

/**
 * When Gemini transcription confirms the YouTube recording ended before `sermonEndSeconds`,
 * clamps `sermonEndSeconds` to the highest observed cue end timestamp so Sanity does not
 * store a duration extending past the confirmed media boundary.
 */
export function clampSermonEndToObservedMedia(
  segmentation: ServiceSegmentation,
  cues: readonly TimedCue[],
  endedEarly: boolean,
): ServiceSegmentation {
  if (!endedEarly || cues.length === 0) return segmentation;
  const maxCueEnd = cues.reduce(
    (max, cue) => (Number.isFinite(cue.endSeconds) ? Math.max(max, cue.endSeconds) : max),
    0,
  );
  const lastCueEnd = Math.ceil(maxCueEnd);
  if (
    lastCueEnd <= segmentation.sermonStartSeconds ||
    lastCueEnd >= segmentation.sermonEndSeconds
  ) {
    return segmentation;
  }
  return { ...segmentation, sermonEndSeconds: lastCueEnd };
}
