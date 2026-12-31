import assert from "node:assert/strict";
import { access, readdir, readFile } from "node:fs/promises";
import { test } from "node:test";

import { albums, conference2026DayOne, conference2026DayTwo, sistersCirclePhotos } from "../src/data/gallery.ts";
import { extractYouTubeVideoId } from "../src/data/youtube.ts";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("every album has its own id and only its own photos", async () => {
  assert.equal(new Set(albums.map((album) => album.id)).size, albums.length);
  const items = albums.flatMap((album) => album.items);
  const photos = items.filter((item) => item.type === "photo");

  assert.equal(new Set(photos.map((photo) => photo.src)).size, photos.length);
  for (const album of albums) assert.ok(album.items.length > 0, album.id);
  for (const item of items) assert.ok(item.alt.trim(), JSON.stringify(item));
  for (const photo of photos) await access(new URL(`../public${photo.src}`, import.meta.url));
  for (const item of items) if (item.type === "video") assert.ok(extractYouTubeVideoId(item.youtube), item.youtube);
});

test("every Sisters Circle photo in the folder is in the album, with no holes in the grid", async () => {
  const onDisk = (await readdir(new URL("../public/images/gatherings/", import.meta.url))).filter((f) => /^sisters-circle-\d+\.jpg$/.test(f));
  assert.deepEqual(sistersCirclePhotos.map((photo) => photo.src.split("/").pop()), onDisk.sort());

  const span = { group: 3, wide: 2, tall: 1 };
  for (const columns of [6, 4, 2]) {
    let filled = 0;
    for (const { src, shape } of sistersCirclePhotos) {
      const width = shape === "group" && columns < 6 ? columns : span[shape];
      assert.ok((filled % columns) + width <= columns, `${src} at ${columns} columns`);
      filled += width;
    }
    assert.equal(filled % columns, 0, `last row at ${columns} columns`);
  }
});

test("every Woman Excel 2026 photo in the folder is in the album", async () => {
  const onDisk = (await readdir(new URL("../public/images/conference/2026/", import.meta.url))).filter((f) => /^day-(one|two)-.+\.jpg$/.test(f)).sort();
  const inAlbum = [...conference2026DayOne, ...conference2026DayTwo].map((photo) => photo.src.split("/").pop()).sort();
  assert.deepEqual(inAlbum, onDisk);
});

test("links into the gallery point at a real album", async () => {
  const sources = await Promise.all(["../src/components/home/gatherings.astro", "../src/components/home/sisters-circle-preview.astro"].map(read));
  const linked = sources.flatMap((source) => [...source.matchAll(/\/gallery#([a-z0-9-]+)/g)].map((m) => m[1]));

  assert.ok(linked.length >= 2);
  for (const id of linked) assert.ok(albums.some((album) => album.id === id), id);
});
