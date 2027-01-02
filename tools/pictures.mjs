// Takes all our still pictures again, with one command, so that they are right after any change:
//
//   npm run build && npm run pictures
//   node tools/pictures.mjs card tile     only those whose names contain one of these words
//   node tools/pictures.mjs --to <folder> puts those that aren't part of the project there, not into dist/pictures
//
// The posters are pages of their own in tools/pictures/, drawn with our people and fonts. Their numbers
// and tables come from the built sites. The others show the real pages, after a visit in
// tools/pictures/visits.mjs. The first one in the README has the guide's AI at work, so it is taken on the
// website that is online: after an upload, take it again. The link cards are part of the sites, so build once
// more after a change to them. It needs Chrome.

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { build } from "../examples/build.mjs";
import { inRoot, isStarted } from "./files.mjs";
import { openCamera, openLiveCamera } from "./pictures/camera.mjs";
import { png } from "./pictures/png.mjs";
import { VISITS } from "./pictures/visits.mjs";

const CARD = { width: 1200, height: 630, most: 300 };
/**
 * `most` is how large the file may be, in kilobytes. `density` is how many of its pixels stand for one of
 * the page, so that small text stays sharp. `live` is taken on the website that is online. Whatever has no
 * `to` isn't part of the project.
 */
export const PICTURES = [
  // What a link to one of our pages shows in a chat.
  { name: "card", ...CARD, to: "sites/main/card.png" },
  { name: "card-check", ...CARD, to: "sites/main/check/card.png" },
  { name: "card-kit", ...CARD, to: "sites/main/kit/card.png" },
  { name: "card-evidence", ...CARD, to: "sites/evidence/card.png" },
  { name: "card-recovery", ...CARD, to: "sites/recovery/card.png" },
  { name: "card-desks", ...CARD, to: "sites/desk/card.png" },
  { name: "icon", width: 180, height: 180, most: 20, to: "shared/ui/icon-180.png" },
  // In the README.
  { name: "answer", width: 1440, height: 900, density: 2, most: 1200, live: true, to: "docs/pictures/answer.png" },
  { name: "who-asks-whom", width: 1600, height: 1312, most: 700, to: "docs/pictures/who-asks-whom.png" },
  { name: "adding-up", width: 1600, height: 918, most: 700, to: "docs/pictures/adding-up.png" },
  { name: "without-us", width: 1600, height: 1700, most: 1000, to: "docs/pictures/without-us.png" },
  // In the README of the guard that others can take, and for our entry.
  { name: "guard", width: 960, height: 640, density: 1.5625, most: 1000, to: "docs/pictures/guard.png" },
  // For our entry, and for its video.
  { name: "tile", width: 1800, height: 1200, most: 1000 },
  { name: "video", width: 1280, height: 720, most: 1000 },
  { name: "asking-us", width: 1800, height: 1200, most: 1000 },
];

/** Takes the same picture again and again until nothing moves any more. */
async function whenStill(page) {
  let last = await page.screenshot();
  for (let i = 0; i < 40; i++) {
    await page.waitForTimeout(400);
    const next = await page.screenshot();
    if (next.equals(last)) return next;
    last = next;
  }
  throw new Error("The page never stood still.");
}

async function visit(camera, name, size) {
  const page = await camera.open(`${camera.sites.main}/`, size);
  await page.waitForFunction(() => document.getElementById("guide").childElementCount > 0);
  await VISITS[name](page);
  await page.mouse.move(0, 0); // nothing may look as if somebody were pointing at it
  return page;
}

async function poster(camera, name, size) {
  const page = await camera.open(`${camera.posters}/${name}.html`, size);
  await page.waitForFunction(() => document.documentElement.dataset.ready === "yes");
  return page;
}

/** The made-up shop with our guard. Its first answer has a price that is wrong. */
async function guard(camera, name, size) {
  await build({ example: "guarded-shop" });
  const page = await camera.open(`${camera.posters}/examples/guarded-shop/index.html`, size);
  await page.waitForSelector("#shown s");
  return page;
}

/** Everything is taken at twice its size. If it is to be smaller, small people get softer edges that way. */
async function take(camera, { name, width, height, density = 1 }) {
  const open = name === "guard" ? guard : VISITS[name] ? visit : poster;
  const page = await open(camera, name, { width, height, density: 2 });
  const wide = width * density,
    tall = height * density;
  const pixels = await page.evaluate(
    async ([large, wide, tall]) => {
      const image = new Image(),
        pen = new OffscreenCanvas(wide, tall).getContext("2d");
      image.src = `data:image/png;base64,${large}`;
      await image.decode();
      pen.imageSmoothingQuality = "high";
      pen.drawImage(image, 0, 0, wide, tall);
      return new Uint8Array(pen.getImageData(0, 0, wide, tall).data.buffer).toBase64();
    },
    [(await whenStill(page)).toString("base64"), wide, tall],
  );
  await page.context().close();
  return png(wide, tall, Buffer.from(pixels, "base64"));
}

async function main() {
  const { values, positionals: words } = parseArgs({
    allowPositionals: true,
    options: { to: { type: "string", default: inRoot("dist", "pictures") } },
  });
  const wanted = PICTURES.filter(({ name }) => words.length === 0 || words.some((word) => name.includes(word)));
  if (wanted.length === 0)
    throw new Error(`There is no such picture. There are: ${PICTURES.map(({ name }) => name).join(", ")}.`);
  const cameras = {};
  const cameraFor = ({ live }) => (live ? (cameras.live ??= openLiveCamera()) : (cameras.here ??= openCamera()));
  try {
    for (const picture of wanted) {
      const { name, width, height, density = 1, most, to } = picture;
      const bytes = await take(await cameraFor(picture), picture),
        size = Math.ceil(bytes.length / 1000);
      const file = to ? inRoot(to) : path.resolve(values.to, `${name}.png`);
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, bytes);
      console.log(`${name.padEnd(14)} ${width * density} x ${height * density}, ${size} KB  ${file}`);
      if (size > most) throw new Error(`${name} is larger than ${most} KB.`);
    }
  } finally {
    for (const camera of await Promise.allSettled(Object.values(cameras))) await camera.value?.close();
  }
}

if (isStarted(import.meta)) {
  await main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
