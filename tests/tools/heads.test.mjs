// What a link to one of our pages shows in a chat: a picture, a title and a sentence.

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { inRoot } from "../../tools/files.mjs";
import { withWholeAddresses } from "../../tools/heads.mjs";
import { PICTURES } from "../../tools/pictures.mjs";

/** Every kind of page somebody may send to somebody else, and the folder it stands in once it is built. */
const PAGES = {
  "sites/main/index.html": "sites/main",
  "sites/main/check/index.html": "sites/main/check",
  "sites/main/kit/index.html": "sites/main/kit",
  "sites/evidence/index.html": "sites/evidence",
  "sites/recovery/index.html": "sites/recovery",
  "sites/desk/index.html": "sites/desk/rj1",
  "sites/desk/region.html": "sites/desk",
};
const valuesIn = (page) =>
  Object.fromEntries(
    [...page.matchAll(/<meta (?:property|name)="((?:og|twitter):[\w:]+)" content="([^"]*)">/g)].map(
      ([, name, content]) => [name, content],
    ),
  );
/** The size that a PNG file says it has. */
const sizeOf = (bytes) => ({ width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) });

for (const [file, folder] of Object.entries(PAGES)) {
  test(`a chat has everything to show a link to ${file}`, async () => {
    const page = await readFile(inRoot(file), "utf8"),
      head = valuesIn(page);
    for (const name of ["og:site_name", "og:type", "og:url", "og:title", "og:description", "og:image", "og:image:alt"])
      assert.ok(head[name], name);
    assert.equal(head["twitter:card"], "summary_large_image", "large, not a stamp beside the words");
    const picture = await readFile(inRoot(folder, head["og:image"]));
    assert.deepEqual(sizeOf(picture), {
      width: Number(head["og:image:width"]),
      height: Number(head["og:image:height"]),
    });
    assert.ok(picture.length < 300_000, "some chats leave out a larger one");
    assert.match(page, /<link rel="apple-touch-icon" href="(?:\.\.\/)?ui\/icon-180\.png">/);
  });
}

test("addresses in the head become whole, and nothing else changes", () => {
  const page =
    '<meta property="og:image" content="../card.png"><meta property="og:image:alt" content="card.png"><meta property="og:url" content="./"><a href="card.png">';
  assert.equal(
    withWholeAddresses(page, "https://desks.example/rj1/index.html"),
    '<meta property="og:image" content="https://desks.example/card.png"><meta property="og:image:alt" content="card.png"><meta property="og:url" content="https://desks.example/rj1/"><link rel="canonical" href="https://desks.example/rj1/"><a href="card.png">',
  );
});

test("a page that search engines are not to list names no address of its own for them", () => {
  const page = '<meta name="robots" content="noindex"><meta property="og:url" content="./">';
  assert.doesNotMatch(withWholeAddresses(page, "https://desks.example/rj1/index.html"), /canonical/);
});

test("every picture that is part of the project is there, in the size that the tool gives it", async () => {
  for (const { name, width, height, density = 1, most, to } of PICTURES.filter(({ to }) => to)) {
    const picture = await readFile(inRoot(to));
    assert.deepEqual(
      sizeOf(picture),
      { width: width * density, height: height * density },
      `${name}: run "npm run pictures"`,
    );
    assert.ok(picture.length <= most * 1000, `${name} is too large`);
  }
});
