import assert from "node:assert/strict";
import { test } from "node:test";

import {
  createSanityImageHelpers,
  getSanityImageDimensions,
  getSanityImageObjectPosition,
} from "../src/sanity-image.ts";

const { getSanityImageUrl, getSanityImageSrcSet } = createSanityImageHelpers({
  projectId: "testproject",
  dataset: "development",
  label: "Test Site",
});

const image = {
  asset: { _ref: "image-abcdef-2000x1000-jpg" },
  dimensions: { width: 2000, height: 1000 },
};
const noCrop = { left: 0, right: 0, top: 0, bottom: 0 };
const cropped = { ...image, crop: { ...noCrop, left: 0.25, right: 0.25 } };

const paramsOf = (url) => new URL(url).searchParams;

test("URLs point at the configured project and dataset", () => {
  const url = new URL(getSanityImageUrl(image, { width: 1200 }));
  assert.equal(url.origin, "https://cdn.sanity.io");
  assert.equal(
    url.pathname,
    "/images/testproject/development/abcdef-2000x1000.jpg",
  );
});

test("missing configuration names the site, but only once a real image needs a URL", () => {
  for (const config of [
    { projectId: undefined, dataset: "development" },
    { projectId: "testproject", dataset: undefined },
  ]) {
    const helpers = createSanityImageHelpers({ ...config, label: "Test Site" });
    assert.equal(helpers.getSanityImageUrl(null), undefined);
    assert.throws(
      () => helpers.getSanityImageUrl(image),
      /Test Site requires PUBLIC_SANITY_PROJECT_ID and PUBLIC_SANITY_DATASET/,
    );
  }
});

test("one-axis resizing uses the editor's crop and never upscales", () => {
  const byWidth = paramsOf(getSanityImageUrl(cropped, { width: 1200 }));
  assert.equal(byWidth.get("rect"), "500,0,1000,1000");
  assert.equal(byWidth.get("w"), "1000");
  assert.equal(byWidth.get("h"), null);
  assert.equal(byWidth.get("fit"), "max");
  assert.equal(byWidth.get("auto"), "format");

  const byHeight = paramsOf(getSanityImageUrl(cropped, { height: 4000 }));
  assert.equal(byHeight.get("h"), "1000");
  assert.equal(byHeight.get("w"), null);
  assert.equal(byHeight.get("fit"), "max");

  for (const [source, options, expected] of [
    [cropped, undefined, { width: 1000, height: 1000 }],
    [cropped, { width: 1200 }, { width: 1000, height: 1000 }],
    [cropped, { height: 600 }, { width: 600, height: 600 }],
    [image, { width: 1200 }, { width: 1200, height: 600 }],
    [image, { height: 4000 }, { width: 2000, height: 1000 }],
  ]) {
    assert.deepEqual(getSanityImageDimensions(source, options), expected);
  }
});

test("srcset widths are sorted, unique and capped at the cropped source", () => {
  const entries = getSanityImageSrcSet(
    cropped,
    [1536, 1200, 480, 480, 0.1, -10, 0, NaN],
  )
    .split(", ")
    .map((entry) => entry.split(" "));
  assert.deepEqual(
    entries.map(([, descriptor]) => descriptor),
    ["480w", "1000w"],
  );
  for (const [url, descriptor] of entries) {
    assert.equal(`${paramsOf(url).get("w")}w`, descriptor);
    assert.equal(paramsOf(url).get("rect"), "500,0,1000,1000");
  }
});

test("the asset reference supplies the size when dimensions are missing", () => {
  const small = { asset: { _ref: "image-small-300x200-jpg" } };
  assert.equal(paramsOf(getSanityImageUrl(small, { width: 1200 })).get("w"), "300");
  assert.deepEqual(getSanityImageDimensions(small, { width: 1200 }), {
    width: 300,
    height: 200,
  });
  assert.match(getSanityImageSrcSet(small, [640, 1024]), /^\S+ 300w$/);
});

test("two-axis crops follow the hotspot and stay inside the editor's crop", () => {
  const square = { width: 240, height: 240 };
  const focused = {
    ...image,
    hotspot: { x: 0.8, y: 0.5, width: 0.1, height: 0.1 },
  };
  const params = paramsOf(getSanityImageUrl(focused, square));
  assert.equal(params.get("rect"), "1000,0,1000,1000");
  assert.equal(params.get("w"), "240");
  assert.equal(params.get("h"), "240");
  assert.equal(params.get("fit"), "crop");
  assert.deepEqual(getSanityImageDimensions(focused, square), square);

  const insideCrop = {
    ...image,
    crop: { ...noCrop, left: 0.1, right: 0.1 },
    hotspot: { x: 0.75, y: 0.3, width: 0.2, height: 0.2 },
  };
  assert.equal(
    paramsOf(getSanityImageUrl(insideCrop, square)).get("rect"),
    "800,0,1000,1000",
  );
});

test("object-position is the hotspot relative to the delivered crop", () => {
  assert.equal(getSanityImageObjectPosition(image), "50% 50%");
  assert.equal(
    getSanityImageObjectPosition({
      ...cropped,
      hotspot: { x: 0.625, y: 0.25, width: 0.1, height: 0.1 },
    }),
    "75% 25%",
  );
});

test("missing and malformed assets return undefined so the fallback renders", () => {
  for (const source of [
    undefined,
    null,
    {},
    { asset: null },
    { asset: { _ref: null } },
    { asset: { _ref: "bad-ref" } },
    { asset: { _ref: "image-abcdef-0x1000-jpg" } },
  ]) {
    assert.equal(getSanityImageUrl(source, { width: 1200 }), undefined);
    assert.equal(getSanityImageSrcSet(source, [480, 1200]), undefined);
  }
  assert.deepEqual(getSanityImageDimensions({}), {});
  assert.deepEqual(
    getSanityImageDimensions({ dimensions: { width: 0, height: 1000 } }),
    {},
  );
});

test("malformed crops fall back to the full image", () => {
  for (const crop of [
    { ...noCrop, left: 0.5, right: 0.5 },
    { ...noCrop, top: 0.7, bottom: 0.6 },
    { ...noCrop, left: NaN },
    { ...noCrop, left: -0.1 },
    // Valid fractions that still round down to a zero-pixel width.
    { ...noCrop, left: 0.5, right: 0.4999 },
    { left: 0.25 },
  ]) {
    const source = {
      ...image,
      crop,
      hotspot: { x: 0.75, y: 0.5, width: 0.1, height: 0.1 },
    };
    const label = JSON.stringify(crop);
    const params = paramsOf(getSanityImageUrl(source, { width: 1200 }));
    assert.equal(params.get("rect"), null, label);
    assert.equal(params.get("w"), "1200", label);
    assert.deepEqual(
      getSanityImageDimensions(source, { width: 1200 }),
      { width: 1200, height: 600 },
      label,
    );
    assert.equal(getSanityImageObjectPosition(source), "75% 50%", label);
  }
});

test("malformed hotspots fall back to the center", () => {
  for (const hotspot of [
    { x: NaN, y: 0.5, width: 0.1, height: 0.1 },
    { x: 1.5, y: 0.5, width: 0.1, height: 0.1 },
    { x: 0.8, y: 0.5, width: Infinity, height: 0.1 },
    { x: 0.8, y: 0.5, width: -0.1, height: 0.1 },
    { x: 0.8 },
  ]) {
    const source = { ...image, hotspot };
    const label = JSON.stringify(hotspot);
    assert.equal(getSanityImageObjectPosition(source), "50% 50%", label);
    assert.equal(
      paramsOf(getSanityImageUrl(source, { width: 600, height: 600 })).get("rect"),
      "500,0,1000,1000",
      label,
    );
  }
});

test("invalid target sizes are ignored", () => {
  for (const invalid of [0, -5, NaN, Infinity, 0.1]) {
    const options = { width: invalid, height: invalid };
    assert.deepEqual(
      [...paramsOf(getSanityImageUrl(image, options)).keys()],
      ["auto"],
    );
    assert.deepEqual(getSanityImageDimensions(image, options), {
      width: 2000,
      height: 1000,
    });
    assert.equal(getSanityImageSrcSet(image, [invalid]), undefined);
  }
});
