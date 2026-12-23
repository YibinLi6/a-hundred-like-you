// Takes all our still pictures again, with one command, so that they are right after any change:
//
//   npm run build && npm run pictures
//   node tools/pictures.mjs card tile     only those whose names contain one of these words
//   node tools/pictures.mjs --to <folder> puts those that aren't part of the project there, not into dist/pictures
//
// The posters are pages of their own in tools/pictures/, drawn with our people and fonts. Their numbers
// and tables come from the built sites. It needs Chrome.

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { inRoot, isStarted } from "./files.mjs";
import { openCamera } from "./pictures/camera.mjs";
import { png } from "./pictures/png.mjs";

const CARD = { width: 1200, height: 630, most: 300 };
/** `most` is how large the file may be, in kilobytes. */
export const PICTURES = [
  // What a link to one of our pages shows in a chat.
  { name: "card", ...CARD, to: "sites/main/card.png" },
  { name: "card-check", ...CARD, to: "sites/main/check/card.png" },
  { name: "card-kit", ...CARD, to: "sites/main/kit/card.png" },
  { name: "card-evidence", ...CARD, to: "sites/evidence/card.png" },
  { name: "card-recovery", ...CARD, to: "sites/recovery/card.png" },
  { name: "card-desks", ...CARD, to: "sites/desk/card.png" },
  { name: "icon", width: 180, height: 180, to: "shared/ui/icon-180.png" },
];

/** Takes a poster at twice its size and makes it smaller, because small people get softer edges that way. */
async function takePoster(camera, { name, width, height }) {
  const page = await camera.open(`${camera.posters}/${name}.html`, { width, height, density: 2 });
  await page.waitForFunction(() => document.documentElement.dataset.ready === "yes");
  const pixels = await page.evaluate(async ([large, width, height]) => {
    const image = new Image(), pen = new OffscreenCanvas(width, height).getContext("2d");
    image.src = `data:image/png;base64,${large}`;
    await image.decode();
    pen.imageSmoothingQuality = "high";
    pen.drawImage(image, 0, 0, width, height);
    return new Uint8Array(pen.getImageData(0, 0, width, height).data.buffer).toBase64();
  }, [(await page.screenshot()).toString("base64"), width, height]);
  await page.context().close();
  return png(width, height, Buffer.from(pixels, "base64"));
}

async function main() {
  const { values, positionals: words } = parseArgs({ allowPositionals: true, options: { to: { type: "string", default: inRoot("dist", "pictures") } } });
  const wanted = PICTURES.filter(({ name }) => words.length === 0 || words.some((word) => name.includes(word)));
  if (wanted.length === 0) throw new Error(`There is no such picture. There are: ${PICTURES.map(({ name }) => name).join(", ")}.`);
  const camera = await openCamera();
  try {
    for (const picture of wanted) {
      const bytes = await takePoster(camera, picture), size = Math.ceil(bytes.length / 1000);
      const file = picture.to ? inRoot(picture.to) : path.resolve(values.to, `${picture.name}.png`);
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, bytes);
      console.log(`${path.relative(inRoot(), file).padEnd(32)} ${picture.width} x ${picture.height}, ${size} KB`);
      if (size > picture.most) throw new Error(`${picture.name} is larger than ${picture.most} KB.`);
    }
  } finally {
    await camera.close();
  }
}

if (isStarted(import.meta)) {
  await main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
