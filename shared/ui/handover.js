// Two of our people: one holds something out, the other takes it from behind a desk. For the moment
// when words leave a page.
//
//   giver({ who, colours })            one image, 150 by 210. It ends at the hand on its right side.
//   taker({ who, colours, desk })      one image, 210 by 210. It ends at the hands on its left side.
//                                      `desk` is a colour. Somebody else's desk, with null, is only an outline.
//                                      With `waits` nothing is handed over, and the hands lie on the desk.
//   reaching({ who, colours, atDesk })  either of them, without any room around them, for a large picture.
//
// `who` is one of our hundred, `colours` a scene of the crowd: { ground, quiet, accent, ink, wear }.

import { drawPerson, SvgPen } from "../crowd/person.js";
import { el } from "./dom.js";

/** On the dark floor, where the panels are. */
export const FLOOR = {
  ground: "#14121F",
  dark: "#8E8AA8",
  ink: "#FFFFFF",
  accent: "#D7301F",
  quiet: "#3A3750",
  wear: ["#FFFFFF", "#F9C22E", "#3D86D6", "#E8604C"],
};
/** Who sits at which desk, by the kind of website. They are always the same. "people" is A Hundred Like You, with the one on our sign. */
export const CLERKS = { people: 12, recovery: 26, evidence: 41, hospital: 40, partner: 71 };
/** Our two other websites have a colour each, the same as in our drawings. Another team's desk is only an outline. */
export const DESKS = { recovery: "#C3A8EA", evidence: "#FA7F46", partner: null };
/** The scenes whose ground is nearly one of these colours. There the desk stays yellow. */
export const NEAR = { lilac: ["stride"], orange: ["ease", "walk", "cheer"] };
/** Who takes what goes to a website of this kind, at the desk it has. */
export const clerkOf = (kind) => taker({ who: CLERKS[kind], ...(kind in DESKS && { desk: DESKS[kind] }) });
const SIZE = 200,
  FEET = 206,
  DESK = 86, // how high a desk is
  ON_DESK = 58; // how far from the edge of the picture hands lie on it

/** What a pen has drawn, as an image that needs no words of its own. */
export const picture = (pen, name) =>
  el("img", {
    class: name,
    src: `data:image/svg+xml,${encodeURIComponent(pen.toString())}`,
    width: pen.width,
    height: pen.height,
    alt: "",
  });

export function giver({ who = 33, colours = FLOOR } = {}) {
  const pen = new SvgPen(150, 210),
    pose = { who, pose: "give", size: SIZE, colours };
  const { right } = drawPerson(new SvgPen(1, 1), pose);
  drawPerson(pen, { ...pose, x: 150 - right.x, y: FEET });
  return picture(pen, "giver");
}

/** One image that ends at their head and at their hand, and below at their feet, or where their desk begins. */
export function reaching({ who = 33, colours = FLOOR, atDesk = false } = {}) {
  const pen = new SvgPen(1, 1);
  const how = atDesk ? { pose: "take", facing: "left" } : { pose: "give" };
  drawPerson(pen, { who, ...how, size: SIZE, colours });
  pen.crop();
  if (atDesk) pen.height = -DESK - pen.top;
  return picture(pen, "reaching");
}

export function taker({ who = 26, colours = FLOOR, desk = "#F9C22E", waits = false } = {}) {
  const pen = new SvgPen(210, 210),
    pose = { who, pose: waits ? "attend" : "take", facing: "left", size: SIZE, colours };
  const { left } = drawPerson(new SvgPen(1, 1), pose);
  drawPerson(pen, { ...pose, x: (waits ? ON_DESK : 0) - left.x, y: FEET });
  // The desk, with a gap in the ground colour where it stands in front of the person. The gap also hides the tip of a shoe.
  const box = (x, y, width, height, colour) => {
    pen.fillStyle = colour;
    pen.fillRect(x, y, width, height);
  };
  box(18, 116, 192, 94, colours.ground);
  for (const [x, y, width, height] of [
    [26, 120, 184, 12],
    [38, 136, 172, 74],
  ]) {
    box(x, y, width, height, desk ?? colours.ink);
    if (!desk) box(x + 4, y + 4, width - 8, height - 8, colours.ground);
  }
  return picture(pen, "taker");
}
