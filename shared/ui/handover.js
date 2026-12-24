// Two of our people: one holds something out, the other takes it from behind a desk. For the moment
// when words leave a page.
//
//   giver({ who, colours })            one image, 150 by 210. It ends at the hand on its right side.
//   taker({ who, colours, desk })      one image, 210 by 210. It ends at the hand on its left side.
//
// `who` is one of our hundred, `colours` a scene of the crowd: { ground, quiet, accent, ink, wear }.

import { drawPerson, SvgPen } from "../crowd/draw.js";
import { el } from "./dom.js";

/** On the dark floor, where the panels are. */
export const FLOOR = { ground: "#14121F", dark: "#8E8AA8", ink: "#FFFFFF", accent: "#D7301F", quiet: "#3A3750", wear: ["#FFFFFF", "#F9C22E", "#3D86D6", "#E8604C"] };
/** Who sits at the desk of somebody else's website. At all of ours it is the same person. */
export const NEIGHBOUR = 71;
const SIZE = 200, FEET = 206;

/** What a pen has drawn, as an image that needs no words of its own. */
export const picture = (pen, name) => el("img", { class: name, src: `data:image/svg+xml,${encodeURIComponent(pen.toString())}`, width: pen.width, height: pen.height, alt: "" });

export function giver({ who = 33, colours = FLOOR } = {}) {
  const pen = new SvgPen(150, 210), pose = { who, pose: "give", size: SIZE, colours };
  const { right } = drawPerson(new SvgPen(1, 1), pose);
  drawPerson(pen, { ...pose, x: 150 - right.x, y: FEET });
  return picture(pen, "giver");
}

export function taker({ who = 26, colours = FLOOR, desk = "#F9C22E" } = {}) {
  const pen = new SvgPen(210, 210), pose = { who, pose: "give", facing: "left", size: SIZE, colours };
  const { left } = drawPerson(new SvgPen(1, 1), pose);
  drawPerson(pen, { ...pose, x: -left.x, y: FEET });
  // The desk, with a gap in the ground colour where it stands in front of the person.
  const box = (x, y, width, height, colour) => { pen.fillStyle = colour; pen.fillRect(x, y, width, height); };
  box(22, 116, 188, 94, colours.ground);
  box(26, 120, 184, 12, desk);
  box(38, 136, 172, 74, desk);
  return picture(pen, "taker");
}
