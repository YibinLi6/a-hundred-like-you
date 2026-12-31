// What all posters share: a canvas as large as the window, and rows of people.

import { drawPerson } from "/shared/crowd/draw.js";

/**
 * Calls `draw(pen, { width, height, top, number })` once the fonts are there. `top` is where the words end.
 * Then the page says that it is ready to be taken.
 *
 * No poster knows a number by itself: `number("example")` is what facts.json of the built site says, and
 * so is what stands in an element with data-number="example".
 */
export async function poster(draw) {
  const canvas = document.querySelector("canvas"),
    pen = canvas.getContext("2d"),
    width = innerWidth,
    height = innerHeight;
  const facts = await (await fetch("/built/main/catalogue/facts.json")).json(),
    number = (name) => facts[name].value;
  for (const place of document.querySelectorAll("[data-number]")) place.textContent = number(place.dataset.number);
  await Promise.all(["660 80px Jost", "760 80px Jost", "400 40px Atkinson"].map((font) => document.fonts.load(font)));
  canvas.width = width * devicePixelRatio;
  canvas.height = height * devicePixelRatio;
  pen.scale(devicePixelRatio, devicePixelRatio);
  await draw(pen, { width, height, number, top: document.querySelector("h1")?.getBoundingClientRect().bottom ?? 0 });
  document.documentElement.dataset.ready = "yes";
}

/**
 * A flat box, and lines of text. A drawing in a README is 1600 wide and shown at about 830, so 31 pixels are as
 * large there as the README's own text. `name` is for headings and names.
 */
export const tools = (pen, { size: usual = 31, leading: apart = 37, ink = "#1D1B2E" } = {}) => ({
  box(x, y, wide, tall, colour) {
    pen.fillStyle = colour;
    pen.fillRect(x, y, wide, tall);
  },
  say(lines, x, y, { size = usual, name = false, colour = ink, leading = apart } = {}) {
    pen.font = name ? `660 ${size}px Jost` : `400 ${size}px Atkinson`;
    pen.fillStyle = colour;
    lines.forEach((line, i) => pen.fillText(line, x, y + i * leading));
  },
});

/** Always the same irregularity, between 0 and 1, so that people don't stand in ranks. */
export const scatter = (n) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;

/**
 * Places for `count` people in rows between `left` and `right`. The front row stands at `ground`. Each
 * row behind it is `deeper` times as large and closer together, so that everybody fits in.
 *
 * :param size: the height of a person in the front row
 * :param pitch: from one person to the next, in their own height
 * :param up: how far the next row stands higher, in the height of a person
 * :param lean: how far the left end moves to the right towards the horizon, in heights of the front row
 * :return: { x, y, size, row, i } for each, from the front row's left on. Draw them from the last to the first
 */
export function rows({ count = 100, left, right, ground, size, pitch = 0.27, deeper = 0.87, up = 0.2, lean = 0 }) {
  const places = [];
  for (let row = 0, y = ground; places.length < count; row++) {
    const tall = size * deeper ** row,
      step = tall * pitch,
      start = left + (size - tall) * lean;
    const fits = Math.min(Math.floor((right - start) / step), count - places.length);
    for (let i = 0; i < fits; i++) {
      const aside = (scatter(row * 57 + i) - 0.5) * 0.22;
      places.push({
        x: start + (i + 0.5 + aside) * step,
        y: y - scatter(row * 31 + i * 7) * tall * 0.03,
        size: tall,
        row,
        i,
      });
    }
    y -= tall * up;
  }
  return places;
}

/** Draws those in `places`, each as `look(index, place)` says: { who, pose, colours, facing, quiet, pale }. */
export function people(pen, places, look) {
  for (let i = places.length - 1; i >= 0; i--) {
    const { x, y, size } = places[i];
    drawPerson(pen, { x, y, size, edge: true, ...look(i, places[i]) });
  }
}

/** Another one of the hundred for each number from 0 to 99, so that neighbours in a row don't look alike. */
export const mixed = (i) => (i * 37 + 11) % 100;
