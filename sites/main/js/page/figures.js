// Drawn people as pictures: one person for a row or a tile, some in a line, a hundred on paper.
// They are images, not markup, because our security policy lets nothing write markup into a page. None has a
// text of its own: what it shows stands in words beside it, and a screen reader would say it twice.

import { drawPerson, icon, picture as crowd, row, SCENES, SvgPen } from "../../crowd/draw.js";
import { el } from "../../ui/dom.js";

export { SCENES };

const addressOf = (svg) => `data:image/svg+xml,${encodeURIComponent(svg)}`;
const image = (src, { width, height, name = null }) =>
  el("img", { src, alt: "", width, height, class: name, draggable: "false" });
const picture = (svg, options) => image(addressOf(svg), options);

/**
 * Many people take a phone a moment to draw, and most of them are needed again: when somebody comes back to an
 * answer, and for the page for the appointment, in two languages and for every question that comes. So these are kept.
 */
const drawn = new Map(),
  MOST = 120; // a window that is pulled larger needs other ones for every width

/** The picture that `draw` makes, { svg, width, height }. It does so only the first time that somebody asks for `key`. */
function once(key, draw, name) {
  if (!drawn.has(key)) {
    const { svg, width, height } = draw();
    drawn.set(key, { src: addressOf(svg), width, height });
    if (drawn.size > MOST) drawn.delete(drawn.keys().next().value); // the oldest
  }
  const { src, width, height } = drawn.get(key);
  return image(src, { width, height, name });
}

/** The six colours of a scene as custom properties, for a part of the page that is in that world. */
export function colours(scene) {
  const { ground, ink, accent, quiet, paper, pen } = SCENES[scene];
  return { "--ground": ground, "--ink": ink, "--accent": accent, "--quiet": quiet, "--paper": paper, "--pen": pen };
}

/** One person who does what a question of the catalogue is about. */
export function person({ id, scene, joint }, { size }) {
  return picture(icon(scene, { joint, question: id, size, ground: SCENES[scene].ground }), {
    width: size,
    height: size,
  });
}

/** Somebody in the shade of the first scene, with a hand up. */
export function handUp({ size }) {
  const pen = new SvgPen(size, size);
  drawPerson(pen, {
    who: 12,
    pose: "handUp",
    x: size * 0.5,
    y: size * 0.98,
    size: size * 0.78,
    colours: SCENES.arrive,
    quiet: true,
  });
  return picture(pen.toString(), { width: size, height: size });
}

/**
 * `count` people close together, `pitch` pixels apart, starting with number `from` of the hundred.
 * With `doing` they are in colour and do what the question is about. With `partly` they do it with more
 * trouble, in the half light of the big picture. Otherwise they stand in the shade.
 */
export function line({ id, scene, joint }, { from, count, doing, partly = false, pitch, size }) {
  return once(`line ${[id, from, count, doing, partly, pitch, size]}`, () =>
    row(scene, { joint, question: id, from, count, counted: doing, partly, pitch, size }),
  );
}

/** All hundred in the world of a question: `counted` of them do it, the next `partly` with more trouble. */
export function hundred({ id, scene, joint }, { counted, partly, width, height }) {
  return once(`hundred ${[id, counted, partly, width, height]}`, () => ({
    svg: crowd({ scene, joint, question: id, counted, partly, width, height }),
    width,
    height,
  }));
}

/**
 * A hundred single figures for paper, with a gap after every fifth: black for those who are counted, grey
 * for the next `partly` of them, an outline for the others. The grey is no darker because a copier that
 * knows only black and white must turn it into white: too few is honest, too many is not.
 */
export function tally(counted, { partly = 0, perRow, name = null }) {
  return once(
    `tally ${[counted, partly, perRow]}`,
    () => {
      const cell = 14,
        gap = 6,
        tall = 38,
        rows = 100 / perRow,
        width = cell * perRow + gap * (perRow / 5 - 1),
        height = tall * rows,
        pen = new SvgPen(width, height, { digits: 2 });
      for (let i = 0; i < 100; i++) {
        const tones = {
          ...SCENES.arrive,
          shade: null,
          ground: "#000000",
          quiet: i < counted ? "#000000" : i < counted + partly ? "#9A9A9A" : "#FFFFFF",
        };
        drawPerson(pen, {
          who: i,
          pose: "stand",
          x: ((i % perRow) + 0.5) * cell + gap * Math.floor((i % perRow) / 5),
          y: (Math.floor(i / perRow) + 1) * tall - 1.5,
          size: 33,
          quiet: true,
          edge: true,
          colours: tones,
        });
      }
      return { svg: pen.toString(), width, height };
    },
    name,
  );
}
