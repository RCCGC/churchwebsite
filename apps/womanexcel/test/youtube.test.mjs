import assert from "node:assert/strict";
import { test } from "node:test";

import {
  extractYouTubeVideoId,
  getYouTubeEmbedUrl,
  getYouTubeWatchUrl,
} from "../src/data/youtube.ts";

test("YouTube helper parses valid IDs and URLs and rejects unsafe or invalid inputs", () => {
  const id = "dQw4w9WgXcQ";
  for (const input of [
    id,
    `  ${id}  `,
    `https://www.youtube.com/watch?v=${id}`,
    `https://youtube.com/watch?v=${id}&t=42s`,
    `https://m.youtube.com/watch?v=${id}`,
    `https://youtu.be/${id}`,
    `https://youtu.be/${id}?si=sharetoken`,
    `https://www.youtube.com/embed/${id}`,
    `https://www.youtube-nocookie.com/embed/${id}`,
    `https://www.youtube.com/shorts/${id}`,
    `https://www.youtube.com/live/${id}`,
  ]) {
    assert.equal(extractYouTubeVideoId(input), id, `failed for ${input}`);
  }

  assert.equal(
    getYouTubeEmbedUrl(`https://youtu.be/${id}`),
    `https://www.youtube-nocookie.com/embed/${id}`,
  );
  assert.equal(
    getYouTubeEmbedUrl(id, { startSeconds: 95.9 }),
    `https://www.youtube-nocookie.com/embed/${id}?start=95`,
  );
  assert.equal(
    getYouTubeEmbedUrl(id, { startSeconds: 0.5 }),
    `https://www.youtube-nocookie.com/embed/${id}`,
  );
  assert.equal(
    getYouTubeWatchUrl(`https://www.youtube.com/embed/${id}`),
    `https://www.youtube.com/watch?v=${id}`,
  );

  for (const invalid of [
    undefined,
    null,
    "",
    "   ",
    "short",
    "toolongvideoid123",
    "bad!char$id",
    `https://evil.example/watch?v=${id}`,
    `https://youtube.com.evil.example/watch?v=${id}`,
    `https://user:pass@www.youtube.com/watch?v=${id}`,
    `javascript:alert('${id}')`,
    `data:text/html,${id}`,
    `https://youtu.be/${id}/extra`,
    `https://www.youtube.com/embed/${id}/extra`,
    "https://www.youtube.com/watch?v=invalid",
    "https://www.youtube.com/embed/videoseries?list=PLabc",
    "https://www.youtube.com/embed/VideoSeries?list=PLabc",
    "https://www.youtube.com/embed/live_stream?channel=UCabc",
  ]) {
    assert.equal(
      extractYouTubeVideoId(invalid),
      undefined,
      `expected undefined for ${String(invalid)}`,
    );
    assert.equal(getYouTubeEmbedUrl(invalid), undefined);
    assert.equal(getYouTubeWatchUrl(invalid), undefined);
  }
});
