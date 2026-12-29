import assert from "node:assert/strict";
import { test } from "node:test";

import { getChurchMainSanityClient } from "../src/data/sanity.ts";

test("server client uses published uncached reads and enforces production configuration", () => {
  const env = {
    PUBLIC_SANITY_PROJECT_ID: "testproject",
    PUBLIC_SANITY_DATASET: "development",
  };
  const config = getChurchMainSanityClient(env).config();
  assert.equal(config.useCdn, false);
  assert.equal(config.perspective, "published");
  assert.equal(config.apiVersion, "2026-08-13");
  assert.equal(config.token, undefined);
  assert.throws(() => getChurchMainSanityClient({}), /requires PUBLIC_SANITY/);
  assert.throws(
    () => getChurchMainSanityClient({ ...env, VERCEL_ENV: "production" }),
    /must be production/,
  );
  const anonymous = getChurchMainSanityClient({
    ...env,
    PUBLIC_SANITY_DATASET: "production",
    VERCEL_ENV: "production",
  }).config();
  assert.equal(anonymous.dataset, "production");
  assert.equal(anonymous.token, undefined);
  const blankToken = getChurchMainSanityClient({
    ...env,
    PUBLIC_SANITY_DATASET: "production",
    SANITY_API_READ_TOKEN: "   ",
  }).config();
  assert.equal(blankToken.token, undefined);
  const production = getChurchMainSanityClient({
    ...env,
    PUBLIC_SANITY_DATASET: "production",
    VERCEL_ENV: "production",
    SANITY_API_READ_TOKEN: "test-read-token",
  }).config();
  assert.equal(production.dataset, "production");
  assert.equal(production.token, "test-read-token");
});
