// The folder that somebody gets for their own website: that it is whole, small, and never written over something else.

import assert from "node:assert/strict";
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";
import { copyGuard } from "../../examples/guard/copy.mjs";
import { inRoot } from "../../tools/files.mjs";

const GUARD = inRoot("examples", "guard");

/** Gives `then` an empty website, and takes it away again. */
async function inWebsite(then) {
  const site = await mkdtemp(path.join(tmpdir(), "website-"));
  try {
    await then(site, path.join(site, "guard"));
  } finally {
    await rm(site, { recursive: true, force: true });
  }
}
const textsIn = async (folder) =>
  Promise.all(
    (await readdir(folder))
      .filter((name) => name.endsWith(".js"))
      .map(async (name) => ({ name, text: await readFile(path.join(folder, name), "utf8") })),
  );

test("the folder has the licence and all files, and none of them asks for a file elsewhere", async () => {
  await inWebsite(async (site, out) => {
    const { files } = await copyGuard(site);
    assert.deepEqual((await readdir(out)).toSorted(), [...files, "LICENSE"].toSorted());
    assert.equal(await readFile(path.join(out, "LICENSE"), "utf8"), await readFile(inRoot("LICENSE"), "utf8"));
    for (const { name, text } of await textsIn(out)) {
      assert.match(text, /^\/\/ From A Hundred Like You, Apache-2\.0\./, name);
      const asked = [...text.matchAll(/(?:^(?:import|export)\b[^"';]*\bfrom |\bimport\()"([^"]+)"/gm)].map(
        ([, from]) => from,
      );
      assert.deepEqual(
        asked.filter((from) => !files.includes(from.replace("./", ""))),
        [],
        name,
      );
      assert.doesNotMatch(
        text,
        /\bfetch\(|XMLHttpRequest|sendBeacon|localStorage|\beval\(/,
        `${name} sends and keeps nothing`,
      );
    }
  });
});

test("a second copy takes the place of the first, but a folder of somebody's own is left alone", async () => {
  await inWebsite(async (site, out) => {
    await copyGuard(site);
    await writeFile(path.join(out, "old.js"), "");
    await copyGuard(site);
    assert.ok(!(await readdir(out)).includes("old.js"));
  });
  await inWebsite(async (site, out) => {
    await mkdir(out);
    await writeFile(path.join(out, "dogs.js"), "// guard dogs for hire");
    await assert.rejects(copyGuard(site), /is there already/);
    assert.deepEqual(await readdir(out), ["dogs.js"]);
  });
  await assert.rejects(copyGuard("no-such-folder"), /There is no folder/);
});

test("whoever hands over something else than the engine reads what is missing", async () => {
  await inWebsite(async (site, out) => {
    await copyGuard(site);
    const { guardAnswers } = await import(pathToFileURL(path.join(out, "page.js")));
    for (const wrong of [undefined, { engine: {} }])
      assert.throws(() => guardAnswers(wrong), /guardAnswers\(booted\.engine\)/);
  });
});

test("the README names the size that the guard adds to a page, and the number of its files", async () => {
  await inWebsite(async (site, out) => {
    await copyGuard(site);
    const size = (files) => Math.round(files.reduce((sum, { text }) => sum + gzipSync(text).length, 0) / 1000),
      files = await textsIn(out);
    const [first, later] = [true, false].map((isFirst) =>
      size(files.filter(({ name }) => (name === "page.js") === isFirst)),
    );
    const readme = (await readFile(path.join(GUARD, "README.md"), "utf8")).replace(/\s+/g, " ");
    assert.ok(
      readme.includes(`Your page grows by ${first} KB, and it loads ${later} KB more with the first question (gzip).`),
      `${first} KB, then ${later} KB`,
    );
    assert.ok(readme.includes("with ten files and the licence") && files.length === 10, `${files.length} files`);
  });
});

test("whoever opens the folder has at most 1,100 lines to read, and none that is too long", async () => {
  const names = await readdir(GUARD),
    texts = await Promise.all(names.map((name) => readFile(path.join(GUARD, name), "utf8")));
  const lines = texts.flatMap((text) => text.trimEnd().split("\n"));
  assert.ok(lines.length <= 1100, `${lines.length} lines`);
  assert.deepEqual(
    lines.filter((line) => line.length > 140),
    [],
  );
});
