import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { test } from "node:test";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("every Sisters Circle gallery tile has its photo, and the photo it opens", async () => {
  const gallery = await read("../src/components/home/sisters-circle-gallery.astro");
  const files = [...gallery.matchAll(/file: "(\d+)", shape: "(group|wide|tall)", caption: "([^"]+)"/g)];
  const onDisk = (await readdir(new URL("../public/images/gatherings/", import.meta.url))).filter((f) => /^sisters-circle-\d+\.jpg$/.test(f));

  assert.deepEqual(files.map((m) => `sisters-circle-${m[1]}.jpg`), onDisk.sort());
  assert.equal(new Set(files.map((m) => m[3])).size, files.length);
  for (const m of files) assert.ok(gallery.includes(`{ asset: photo${m[1]}, file: "${m[1]}"`), m[1]);

  // Wide tiles must not leave holes in the grid at 6, 4 or 2 columns
  const span = { group: 3, wide: 2, tall: 1 };
  for (const columns of [6, 4, 2]) {
    let filled = 0;
    for (const [, file, shape] of files) {
      const width = shape === "group" && columns < 6 ? columns : span[shape];
      assert.ok((filled % columns) + width <= columns, `photo ${file} at ${columns} columns`);
      filled += width;
    }
    assert.equal(filled % columns, 0, `last row at ${columns} columns`);
  }
});
