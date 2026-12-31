import assert from "node:assert/strict";
import { test } from "node:test";

import {
  enforceSanityProductionConfig,
  getSafeNewsletterHref,
  isExternalNewsletterHref,
  memoizePromise,
} from "../src/index.mjs";

test("newsletter links allow site paths, web and email, and nothing else", () => {
  for (const href of [
    "/events",
    "https://example.com/a",
    "http://example.com",
    "mailto:hello@example.com",
  ]) {
    assert.equal(getSafeNewsletterHref(href), href);
  }
  for (const href of [
    "javascript:alert(1)",
    " javascript:alert(1)",
    "data:text/html,hi",
    "//evil.example",
    "events",
    "",
    null,
    undefined,
    42,
  ]) {
    assert.equal(getSafeNewsletterHref(href), undefined, String(href));
  }
});

test("only web links count as external", () => {
  assert.equal(isExternalNewsletterHref("https://example.com"), true);
  assert.equal(isExternalNewsletterHref("/events"), false);
  assert.equal(isExternalNewsletterHref("mailto:hello@example.com"), false);
});

test("a memoized loader runs once, even for simultaneous callers", async () => {
  let calls = 0;
  const load = memoizePromise(async () => ++calls);
  assert.deepEqual(await Promise.all([load(), load()]), [1, 1]);
  assert.equal(await load(), 1);
});

test("production builds need complete, production-only configuration", () => {
  const config = {
    deployment: "production",
    projectId: "testproject",
    dataset: "production",
    label: "Test Site",
  };
  assert.equal(enforceSanityProductionConfig(config), true);
  assert.equal(
    enforceSanityProductionConfig({
      ...config,
      deployment: "preview",
      dataset: "development",
    }),
    false,
  );
  for (const [override, message] of [
    [{ projectId: undefined }, /PROJECT_ID is required to build Test Site/],
    [{ dataset: undefined }, /DATASET is required to build Test Site/],
    [{ dataset: "development" }, /must be production when deploying Test Site/],
  ]) {
    assert.throws(
      () => enforceSanityProductionConfig({ ...config, ...override }),
      message,
    );
  }
});
