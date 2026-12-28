// The one person of this page, drawn while the site is built: on the line of weeks, where she gets
// further each time, and next to each card, doing what it is about.

import { cast, drawPerson, SCENES, SvgPen } from "../../../../../shared/crowd/draw.js";
import { html, markup } from "../../../../desk/js/page/build/html.mjs";

const WHO = 40,
  HELPER = 52;
const PARTNER = { ...cast()[47], tall: cast()[WHO].tall }; // as tall as she is, so that their two seats make one bench
const COLOURS = {
  ground: "#1A5595",
  quiet: "#123F72",
  accent: "#F9C22E",
  ink: "#FFF6E0",
  dark: "#14233F",
  wear: ["#F9C22E", "#D7301F", "#FFF6E0", "#1D1B2E"],
  leaf: "#4FB06A",
  bloom: ["#F9C22E", "#FFF6E0", "#D7301F"],
};
/** The room of a figure on the line. Whatever she holds may reach out of it on the right. */
const ROOM = { width: 230, height: 262, x: 66, y: 258 };
const SIZE = 250;
/** Pictures with more than her in them. All others are a pose of shared/crowd/. */
const TOGETHER = {
  helped: [
    { who: WHO, pose: "rise", x: ROOM.x },
    { who: HELPER, pose: "give", facing: "left", x: ROOM.x + 135 },
  ],
  guided: [
    { who: HELPER, pose: "give", x: ROOM.x - 105 },
    { who: WHO, pose: "walkFrame", x: ROOM.x },
  ],
  close: [
    { who: PARTNER, pose: "bench", x: ROOM.x + 100 },
    { who: WHO, pose: "bench", x: ROOM.x },
  ],
  danced: [
    { who: PARTNER, pose: "dance", facing: "left", x: ROOM.x + 93 },
    { who: WHO, pose: "dance", x: ROOM.x },
  ],
};

/** Draws each picture once. `sheet` belongs into the page, and the other two show a picture from it. */
export function drawFigures(names) {
  const drawn = new Map(
    [...new Set(names)].map((name) => {
      const pen = new SvgPen(ROOM.width, ROOM.height);
      for (const one of TOGETHER[name] ?? [{ who: WHO, pose: name, x: ROOM.x }])
        drawPerson(pen, { ...one, y: ROOM.y, size: SIZE, colours: COLOURS });
      return [name, { shapes: markup(pen.toString().replace(/^<svg[^>]*>|<\/svg>$/g, "")), bounds: pen.bounds }];
    }),
  );
  return {
    sheet: html`<svg class="ears" aria-hidden="true">
      ${[...drawn].map(([name, { shapes }]) => html`<g id="person-${name}">${shapes}</g>`)}
    </svg>`,
    /** In a narrow place she gets smaller and still stands on the line. */
    onLine: (name) =>
      html`<svg viewBox="0 0 ${ROOM.width} ${ROOM.height}" preserveAspectRatio="xMinYMax" aria-hidden="true">
        <use href="#person-${name}" />
      </svg>`,
    /** As large as the picture itself. She is 1em tall in all of them. */
    onCard(name) {
      const [left, top, right, bottom] = drawn.get(name).bounds,
        em = (units) => (units / SIZE).toFixed(3);
      return html`<svg
        class="picture"
        viewBox="${left} ${top} ${right - left} ${bottom - top}"
        style="width:${em(right - left)}em;height:${em(bottom - top)}em"
        aria-hidden="true"
      >
        <use href="#person-${name}" />
      </svg>`;
    },
  };
}

/** A row of people for the end of the page, as an SVG file of its own. */
export function peopleFile({ count, width, height }) {
  const pen = new SvgPen(width, height),
    place = width / count,
    size = height / 1.12;
  for (let i = count - 1; i >= 0; i -= 1) {
    const who = cast()[i];
    drawPerson(pen, {
      who,
      pose: who.habit,
      facing: who.left ? "left" : "right",
      x: (i + 0.5) * place,
      y: height - 2,
      size,
      colours: SCENES.arrive,
      edge: true,
    });
  }
  return pen.toString();
}
