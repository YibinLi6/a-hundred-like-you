// Weighs the people of a crowd as somebody sees them who only glances at it: do the counted ones come first?
//
//   node tools/crowd-weight.mjs             all scenes, as a table
//   node tools/crowd-weight.mjs cheer walk  only these
//
// At a glance nobody sees a face or a button, only how much a place differs from the ground. So the picture is
// blurred by 8 pixels. The weight of a group is the mean distance of its people from the ground, in CIE Lab. In
// each scene the counted ones have to weigh 3.5 times as much as those for whom it did not go well, and 3 times as
// much on a phone, whether they are 2 or 88 of a hundred. Each group is weighed by itself, with everybody else in
// the colour of the ground: where 88 bright ones stand around the last 4, their light falls on those, too, and
// even somebody nobody can see would seem to weigh something. The second number has this light in it. It needs Chrome.

import { SCENES } from "../shared/crowd/scenes.js";
import { inRoot, isStarted } from "./files.mjs";
import { addressOf, serveSite } from "./serve.mjs";

/** The room a crowd has in a wide window and on a phone, and how many times as much the counted ones have to weigh there. */
export const WINDOWS = {
  wide: { width: 1440, height: 372, density: 1, least: 3.5 },
  phone: { width: 390, height: 250, density: 2, least: 3 },
};
/** How many of a hundred are counted, and how many do it with more trouble. */
const SHARES = [
  [2, 10],
  [12, 30],
  [45, 28],
  [74, 14],
  [88, 8],
];

/** Every picture the scenes have, for a knee and for a hip where these differ: { name, joint, question }. */
export const WAYS = Object.entries(SCENES)
  .filter(([name]) => name !== "arrive")
  .flatMap(([name, { can, partly, cannot, own }]) => [
    ...([can, partly, cannot].every(Array.isArray) ? ["knee"] : ["knee", "hip"]).map((joint) => ({ name, joint })),
    ...Object.keys(own ?? {}).map((question) => ({ name, joint: question.split("-")[0], question })),
  ]);

/** Runs in the page: how many times the weight of the others the counted ones have, by themselves and with the light of their neighbours. */
async function weighHere({ name, joint, question }, [counted, partly], { width, height, density }) {
  const [{ cast, sceneOf }, { arrange, costume }, { paintCrowd }, { random, shuffle }] = await Promise.all(
    ["draw", "stage", "paint", "people"].map((part) => import(`/crowd/${part}.js`)),
  );
  const scene = sceneOf(name, question),
    { ground } = scene,
    people = cast(7),
    w = width * density,
    h = height * density;
  const items = arrange(
    { name, joint, question, mode: "show", share: 1, front: counted, partly },
    people,
    shuffle([...people.keys()], random(10)),
    { x: 0, y: 0, w: width, h: height },
    7,
  )
    .map((goal, i) => ({ ...goal, who: costume(people[i], name) }))
    .sort((a, b) => a.z - b.z);
  const flat = { ...scene, shade: null, seat: ground, accent: ground },
    unseen = { ...flat, quiet: ground },
    marked = { ...flat, quiet: ground === "#000000" ? "#FFFFFF" : "#000000" };

  /** The picture as pixels. `look` says for each person in which colours: those of the scene, or as a flat shape. */
  const pixels = (look, blur = 0) => {
    const [sharp, soft] = [0, 1].map(() => new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true }));
    for (const pen of [sharp, soft]) {
      pen.fillStyle = ground;
      pen.fillRect(0, 0, w, h);
    }
    for (const item of items) {
      const colours = look(item);
      paintCrowd(sharp, [colours === scene ? item : { ...item, tone: 0, pale: 0 }], colours, density);
    }
    sharp.resetTransform();
    if (blur) soft.filter = `blur(${blur * density}px)`;
    soft.drawImage(sharp.canvas, 0, 0);
    return soft.getImageData(0, 0, w, h).data;
  };
  const linear = (v) => (v <= 10.31 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4),
    root = (v) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116);
  const lab = (red, green, blue) => {
    const [r, g, b] = [red, green, blue].map(linear),
      [x, y, z] = [
        (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047,
        0.2126 * r + 0.7152 * g + 0.0722 * b,
        (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883,
      ].map(root);
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  };
  const soil = [1, 3, 5].map((i) => parseInt(ground.slice(i, i + 2), 16)),
    below = lab(...soil),
    all = pixels(() => scene, 8);
  const weight = (group) => {
    const where = pixels((item) => (group(item) ? marked : unseen)),
      alone = pixels((item) => (group(item) ? scene : unseen), 8),
      sums = [0, 0];
    let count = 0;
    for (let y = 0; y < h; y += 3)
      for (let x = 0; x < w; x += 3) {
        const i = (y * w + x) * 4;
        if (Math.hypot(...soil.map((v, c) => v - where[i + c])) < Math.hypot(...soil) / 2) continue; // nobody of them is here
        count++;
        [alone, all].forEach((picture, n) => {
          sums[n] += Math.hypot(...lab(picture[i], picture[i + 1], picture[i + 2]).map((v, c) => v - below[c]));
        });
      }
    return sums.map((sum) => sum / count);
  };
  const bright = weight(({ tone }) => tone === 1),
    others = weight(({ tone, pale }) => tone === 0 && !pale);
  return bright.map((v, i) => v / others[i]);
}

/** Opens the drawings of the crowd in a browser of Playwright: { weigh(way, window, shares), close() }. */
export async function openScales(browser) {
  const server = await serveSite(inRoot("shared"), 0),
    page = await browser.newPage();
  await page.goto(`${addressOf(server)}/crowd/scenes.js`); // any file of ours, so that the page may import the others
  return {
    /** The least of all shares: { alone, among }, each as { ratio, counted }. */
    async weigh(way, window, shares = SHARES) {
      const found = [];
      for (const share of shares)
        found.push({
          counted: share[0],
          ratios: await page.evaluate(`(${weighHere})(...${JSON.stringify([way, share, window])})`),
        });
      const [alone, among] = [0, 1].map(
        (n) => found.map(({ counted, ratios }) => ({ counted, ratio: ratios[n] })).sort((a, b) => a.ratio - b.ratio)[0],
      );
      return { alone, among };
    },
    async close() {
      await page.close();
      server.closeAllConnections();
      server.close();
    },
  };
}

if (isStarted(import.meta)) {
  const { openChrome } = await import("../tests/chrome.mjs"),
    browser = await openChrome(),
    scales = await openScales(browser),
    wanted = process.argv.slice(2);
  const say = ({ ratio, counted }) => `${ratio.toFixed(2)} (${counted})`.padEnd(11);
  let light = 0;
  console.log("The least weight of the counted people against the others, and with how many of 100 counted\n");
  console.log(
    `${"".padEnd(18)}${Object.entries(WINDOWS)
      .map(([name, { least }]) => `${name}, at least ${least}`.padEnd(24))
      .join("")}\n${"".padEnd(18)}${"alone      in the crowd ".repeat(2)}`,
  );
  for (const way of WAYS.filter(({ name }) => !wanted.length || wanted.includes(name))) {
    let line = `${way.question ?? way.name}, ${way.joint}`.padEnd(18);
    for (const window of Object.values(WINDOWS)) {
      const { alone, among } = await scales.weigh(way, window);
      line += `${say(alone)}${say(among)}  `;
      if (alone.ratio < window.least) light++;
    }
    console.log(line);
  }
  await scales.close();
  await browser.close();
  if (light) {
    console.log(`\nToo light in ${light} cases.`);
    process.exitCode = 1;
  }
}
