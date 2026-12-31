// Decides what a set of changed files means for CI. Shared by ci.yml (what to
// run), label-pr.yml (which labels to apply) and codeql.yml (what to scan), so
// the three can never disagree about what a PR touches.
//
// In a workflow, check out with `fetch-depth: 2`, then:
//   node .github/scripts/change-scope.mjs < "$GITHUB_EVENT_PATH" >> "$GITHUB_OUTPUT"
// Results go to stdout and everything meant for people goes to stderr.
// By hand: node .github/scripts/change-scope.mjs <base-commit>
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

// Labels the labeler owns. `skip-ci` is deliberately absent: only people set it.
export const MANAGED_LABELS = [
  "docs-only",
  "churchmain",
  "womanexcel",
  "studio",
  "sermon-pipeline",
  "shared",
  "ci",
];

const SURFACES = [
  ["apps/churchmain/", "churchmain"],
  ["apps/womanexcel/", "womanexcel"],
  ["apps/studio/", "studio"],
  ["packages/sermon-pipeline/", "sermon-pipeline"],
  [".github/", "ci"],
];

// Files that define CI itself. Changing one runs everything.
const CI_DEFINITION = /^\.github\/(workflows\/ci\.yml$|scripts\/)/;

// Markdown a site could render is content, not documentation.
const SITE_CONTENT = /^apps\/[^/]+\/(src|public)\//;

export function isDoc(file) {
  if (SITE_CONTENT.test(file)) return false;
  return file.startsWith("docs/") || file.endsWith(".md") || file === "LICENSE";
}

function surfaceOf(file) {
  const match = SURFACES.find(([prefix]) => file.startsWith(prefix));
  if (match) return match[1];
  // Root-level docs belong to no surface. Everything else unrecognised counts
  // as shared, so a new folder gets full verification until it is listed here.
  if (isDoc(file) && !/^(packages|functions)\//.test(file)) return null;
  return "shared";
}

export function classify(files) {
  const code = files.filter((file) => !isDoc(file));
  const docsOnly = files.length > 0 && code.length === 0;

  const surfaces = new Set(files.map(surfaceOf).filter(Boolean));
  if (docsOnly) surfaces.add("docs-only");
  const labels = MANAGED_LABELS.filter((label) => surfaces.has(label));

  // Only non-doc files decide what runs. An empty list means the diff told us
  // nothing, so verify everything rather than nothing.
  const touched = new Set(code.map(surfaceOf));
  const routeScript = "scripts/verify-static-routes.mjs";
  const all =
    files.length === 0 ||
    code.some(
      (file) =>
        CI_DEFINITION.test(file) ||
        (surfaceOf(file) === "shared" && file !== routeScript),
    );
  const routes = code.includes(routeScript);

  const churchmain = all || routes || touched.has("churchmain");
  const womanexcel = all || routes || touched.has("womanexcel");
  const studio = all || touched.has("studio");
  const sermons = all || touched.has("sermon-pipeline");

  return {
    docsOnly,
    labels,
    churchmain,
    womanexcel,
    studio,
    sermons,
    functions: all,
    newsletters: all,
    // Keep in step with the TypeGen paths in apps/studio/sanity.cli.ts.
    typegen:
      studio ||
      code.some((file) =>
        /^apps\/(churchmain|womanexcel)\/src\/.*\.([jt]sx?|astro)$/.test(file),
      ),
    audit:
      all || code.some((file) => /(^|\/)package\.json$/.test(file)),
    scripts: all,
    codeql: codeqlLanguages(files),
  };
}

function codeqlLanguages(files) {
  const everything =
    files.length === 0 || files.includes(".github/workflows/codeql.yml");
  const languages = [];
  if (everything || files.some((f) => /\.([cm]?[jt]s|[jt]sx|astro)$/.test(f))) {
    languages.push("javascript-typescript");
  }
  if (everything || files.some((f) => f.endsWith(".py"))) {
    languages.push("python");
  }
  return languages;
}

const PACKAGES = {
  churchmain: "@churchwebsite/churchmain",
  womanexcel: "@churchwebsite/womanexcel",
  studio: "@churchwebsite/studio",
  sermons: "@churchwebsite/sermon-pipeline",
  functions: "@churchwebsite/route-site-deploy",
};

export function toOutputs(scope, { skipLabel = false } = {}) {
  const builds = Object.keys(PACKAGES).filter((key) => scope[key]);
  const sites = ["churchmain", "womanexcel"].filter((key) => scope[key]);
  const needsWork = builds.length > 0 || scope.typegen || scope.audit;

  let skipReason = "";
  if (skipLabel) {
    skipReason = "This PR has the `skip-ci` label.";
  } else if (scope.docsOnly) {
    skipReason = "Only documentation files changed.";
  } else if (!needsWork) {
    skipReason = "Nothing that changed is covered by a build or test.";
  }

  return {
    run: String(!skipReason),
    skip_reason: skipReason,
    build_filters: builds.map((key) => `--filter ${PACKAGES[key]}`).join(" "),
    route_sites: sites.map((site) => `--site ${site}`).join(" "),
    typegen: String(scope.typegen),
    sermons: String(scope.sermons),
    functions: String(scope.functions),
    newsletters: String(scope.newsletters),
    audit: String(scope.audit),
    scripts: String(scope.scripts),
    labels: scope.labels.join(" "),
    stale_labels: MANAGED_LABELS.filter((l) => !scope.labels.includes(l)).join(" "),
    codeql: JSON.stringify(scope.codeql),
  };
}

// What to compare HEAD against. GitHub checks PRs out as a merge commit whose
// first parent is the base branch, so HEAD^1 gives exactly the PR's changes.
export function baseOf(eventName, event) {
  if (eventName === "pull_request") return "HEAD^1";
  if (eventName === "push") return event.before;
  return undefined;
}

// Dependabot PRs merge themselves once CI is green, so a skip label on one
// would ship an update nobody checked.
export function hasSkipLabel(event) {
  const pr = event.pull_request;
  return (
    pr?.user?.login !== "dependabot[bot]" &&
    (pr?.labels ?? []).some((label) => label.name === "skip-ci")
  );
}

function git(...args) {
  return execFileSync("git", args, {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
}

// --no-renames lists both sides of a move, so moving code into docs/ still
// counts as a code change. -z keeps unusual file names intact.
function changedFiles(base) {
  return git("diff", "--name-only", "--no-renames", "-z", base, "HEAD", "--")
    .split("\0")
    .filter(Boolean);
}

function main() {
  const { GITHUB_EVENT_NAME } = process.env;
  const stdin = 0;
  const event = GITHUB_EVENT_NAME ? JSON.parse(readFileSync(stdin, "utf8")) : {};
  const base = process.argv[2] ?? baseOf(GITHUB_EVENT_NAME, event);

  let files = [];
  if (base) {
    try {
      // A push can carry several commits, so its base may be missing from the
      // shallow checkout.
      if (GITHUB_EVENT_NAME === "push") {
        git("fetch", "--no-tags", "--depth=1", "origin", base);
      }
      files = changedFiles(base);
    } catch {
      console.error(`::warning::Could not compare with ${base}; running everything.`);
    }
  }

  const outputs = toOutputs(classify(files), { skipLabel: hasSkipLabel(event) });
  const text = Object.entries(outputs)
    .map(([key, value]) => `${key}=${value}\n`)
    .join("");

  // JSON keeps a hostile file name from being read as a workflow command.
  console.error(`Changed files: ${JSON.stringify(files, null, 2)}\n\n${text}`);
  process.stdout.write(text);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main();
