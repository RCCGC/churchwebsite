import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

import { baseOf, classify, hasSkipLabel, isDoc, toOutputs } from "./change-scope.mjs";

const script = fileURLToPath(new URL("./change-scope.mjs", import.meta.url));

// The checks that would run, as a short sorted list.
function runs(...files) {
  const scope = classify(files);
  return ["audit", "churchmain", "functions", "newsletters", "sermons", "studio", "typegen", "womanexcel"]
    .filter((key) => scope[key]);
}
const everything = [
  "audit", "churchmain", "functions", "newsletters", "sermons", "studio", "typegen", "womanexcel",
];

test("recognises documentation", () => {
  for (const file of [
    "AGENTS.md",
    "CLAUDE.md",
    "LICENSE",
    "docs/sermon-automation.md",
    "docs/diagram.png",
    ".github/pull_request_template.md",
    "apps/womanexcel/NEWSLETTERS.md",
  ]) {
    assert.equal(isDoc(file), true, file);
  }
  for (const file of [
    "apps/churchmain/src/content/post.md",
    "apps/churchmain/public/readme.md",
    "apps/churchmain/docs/page.ts",
    "package.json",
    "LICENSE.ts",
  ]) {
    assert.equal(isDoc(file), false, file);
  }
});

test("docs-only PRs skip CI and CodeQL", () => {
  const scope = classify(["AGENTS.md", "docs/a.md"]);
  assert.deepEqual(scope.labels, ["docs-only"]);
  assert.deepEqual(scope.codeql, []);
  const outputs = toOutputs(scope);
  assert.equal(outputs.run, "false");
  assert.match(outputs.skip_reason, /documentation/);
});

test("one non-doc file removes docs-only", () => {
  const files = ["AGENTS.md", "apps/womanexcel/src/pages/index.astro"];
  assert.deepEqual(classify(files).labels, ["womanexcel"]);
  assert.equal(toOutputs(classify(files)).run, "true");
});

test("docs inside a workspace keep its label but build nothing", () => {
  assert.deepEqual(classify(["apps/womanexcel/NEWSLETTERS.md"]).labels, [
    "docs-only",
    "womanexcel",
  ]);
  assert.deepEqual(runs("apps/womanexcel/NEWSLETTERS.md", "apps/studio/structure/index.ts"), [
    "studio",
    "typegen",
  ]);
});

test("single-surface PRs run only their own checks", () => {
  assert.deepEqual(runs("apps/churchmain/src/styles/global.css"), ["churchmain"]);
  assert.deepEqual(runs("apps/womanexcel/public/images/a.jpg"), ["womanexcel"]);
  assert.deepEqual(runs("apps/studio/schemaTypes/index.ts"), ["studio", "typegen"]);
  assert.deepEqual(runs("packages/sermon-pipeline/src/cli.ts"), ["sermons"]);
});

test("site scripts and Astro files can hold queries, so they check TypeGen", () => {
  assert.deepEqual(runs("apps/churchmain/src/data/messages.ts"), ["churchmain", "typegen"]);
  assert.deepEqual(runs("apps/womanexcel/src/sanity.types.ts"), ["typegen", "womanexcel"]);
  assert.deepEqual(runs("apps/churchmain/src/pages/index.astro"), ["churchmain", "typegen"]);
  assert.deepEqual(runs("apps/womanexcel/src/pages/index.astro"), ["typegen", "womanexcel"]);
});

test("workspace manifests add the audit", () => {
  assert.deepEqual(runs("apps/womanexcel/package.json"), ["audit", "womanexcel"]);
});

test("shared, root, unknown and CI-definition files run everything", () => {
  for (const file of [
    "packages/ui/src/Quote.astro",
    "packages/newsletters/src/index.mjs",
    "functions/route-site-deploy/index.ts",
    "package.json",
    "pnpm-lock.yaml",
    "pnpm-workspace.yaml",
    ".nvmrc",
    "sanity.blueprint.ts",
    "some-new-folder/file.ts",
  ]) {
    assert.deepEqual(runs(file), everything, file);
    assert.deepEqual(classify([file]).labels, ["shared"], file);
  }
  for (const file of [".github/workflows/ci.yml", ".github/scripts/change-scope.mjs"]) {
    assert.deepEqual(runs(file), everything, file);
    assert.deepEqual(classify([file]).labels, ["ci"], file);
  }
});

test("the route verifier builds both sites and nothing else", () => {
  assert.deepEqual(runs("scripts/verify-static-routes.mjs"), ["churchmain", "womanexcel"]);
  assert.deepEqual(classify(["scripts/verify-static-routes.mjs"]).labels, ["shared"]);
});

test("other workflow changes have nothing to build", () => {
  const outputs = toOutputs(classify([".github/workflows/sermon-ingest.yml"]));
  assert.equal(outputs.run, "false");
  assert.match(outputs.skip_reason, /covered/);
});

test("skip-ci overrides everything", () => {
  const outputs = toOutputs(classify(["pnpm-lock.yaml"]), { skipLabel: true });
  assert.equal(outputs.run, "false");
  assert.match(outputs.skip_reason, /skip-ci/);
});

test("an empty diff verifies everything", () => {
  assert.deepEqual(runs(), everything);
  assert.equal(toOutputs(classify([])).run, "true");
  assert.deepEqual(classify([]).labels, []);
});

test("outputs name the workspaces and sites to run", () => {
  const outputs = toOutputs(classify(["apps/womanexcel/src/pages/index.astro"]));
  assert.equal(outputs.build_filters, "--filter @churchwebsite/womanexcel");
  assert.equal(outputs.route_sites, "--site womanexcel");
  assert.equal(outputs.newsletters, "false");
  assert.equal(
    toOutputs(classify(["packages/newsletters/src/sanity-image.ts"])).newsletters,
    "true",
  );
});

test("CodeQL scans only the languages that changed", () => {
  const js = "javascript-typescript";
  assert.deepEqual(classify(["apps/churchmain/src/pages/index.astro"]).codeql, [js]);
  assert.deepEqual(classify(["packages/sermon-pipeline/scripts/voice_embed.py"]).codeql, ["python"]);
  assert.deepEqual(classify(["apps/womanexcel/public/a.jpg", "pnpm-lock.yaml"]).codeql, []);
  assert.deepEqual(classify([".github/workflows/codeql.yml"]).codeql, [js, "python"]);
});

test("labels to add and remove never include skip-ci", () => {
  const outputs = toOutputs(classify(["apps/studio/sanity.config.ts"]));
  assert.equal(outputs.labels, "studio");
  assert.equal(
    outputs.stale_labels,
    "docs-only churchmain womanexcel sermon-pipeline shared ci",
  );
});

test("skip-ci is honoured for people, not for Dependabot", () => {
  const labels = [{ name: "churchmain" }, { name: "skip-ci" }];
  const pr = (login, list) => ({ pull_request: { user: { login }, labels: list } });
  assert.equal(hasSkipLabel(pr("someone", labels)), true);
  assert.equal(hasSkipLabel(pr("someone", [])), false);
  assert.equal(hasSkipLabel(pr("dependabot[bot]", labels)), false);
  assert.equal(hasSkipLabel({}), false);
});

test("each event compares against the right commit", () => {
  assert.equal(baseOf("pull_request", {}), "HEAD^1");
  assert.equal(baseOf("push", { before: "abc" }), "abc");
  assert.equal(baseOf("schedule", {}), undefined);
});

test("command line: PRs, multi-commit pushes, renames and bad bases", (t) => {
  const root = mkdtempSync(path.join(tmpdir(), "change-scope-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const origin = path.join(root, "origin");
  const clone = path.join(root, "clone");
  mkdirSync(path.join(origin, "apps/churchmain/src"), { recursive: true });
  mkdirSync(path.join(origin, "docs"));

  const git = (cwd, ...args) =>
    execFileSync(
      "git",
      ["-c", "user.name=t", "-c", "user.email=t@example.invalid", "-c", "commit.gpgsign=false", ...args],
      { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
    ).trim();
  const commit = (message) => {
    git(origin, "add", ".");
    git(origin, "commit", "-qm", message);
    return git(origin, "rev-parse", "HEAD");
  };
  const run = (eventName, event) => {
    const result = spawnSync(process.execPath, [script], {
      cwd: clone,
      encoding: "utf8",
      env: { ...process.env, GITHUB_EVENT_NAME: eventName },
      input: JSON.stringify(event),
    });
    assert.equal(result.status, 0, result.stderr);
    // stdout becomes $GITHUB_OUTPUT, so it may only hold key=value lines.
    assert.match(result.stdout, /^(\w+=.*\n)+$/);
    return result;
  };

  git(origin, "init", "-q");
  writeFileSync(path.join(origin, "apps/churchmain/src/a.ts"), "export const a = 1;\n");
  const first = commit("one");
  renameSync(path.join(origin, "apps/churchmain/src/a.ts"), path.join(origin, "docs/a.md"));
  commit("two");
  writeFileSync(path.join(origin, "README.md"), "hi\n");
  commit("three");
  writeFileSync(path.join(origin, "README.md"), "hello\n");
  commit("four");
  // Same depth as the workflows, so `first` is genuinely missing here.
  git(root, "clone", "-q", "--depth=2", pathToFileURL(origin).href, clone);

  assert.match(run("pull_request", {}).stdout, /^labels=docs-only$/m);
  assert.match(run("push", { before: first }).stdout, /^labels=churchmain$/m);

  const unknown = run("push", { before: "0".repeat(40) });
  assert.match(unknown.stderr, /::warning::/);
  assert.match(unknown.stdout, /^run=true$/m);
  assert.match(run("schedule", {}).stdout, /^codeql=\["javascript-typescript","python"\]$/m);
});
