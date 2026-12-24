// The person on the page for the fridge: the same in every row, in black and white as it is printed, and once
// more in colour beside the fridge. What they do stands in words beside them, so the pictures have no text.

import { cast, drawPerson, PRINT, SCENES, SvgPen } from "../../crowd/draw.js";
import { el } from "../../ui/dom.js";

/** Somebody of the hundred with grey hair, by what the visitor said of themselves. */
const WHO = { woman: 75, man: 17 };
const RED = "#D7301F";

function draw({ sex, pose, facing, size, colours, name }) {
  const pen = new SvgPen(1, 1);
  drawPerson(pen, { who: sex ? cast(7, sex)[WHO[sex]] : cast()[WHO.woman], pose, facing, size, colours });
  pen.crop();
  return el("img", { class: name, alt: "", width: pen.width, height: pen.height, style: { "--w": pen.width }, draggable: "false", src: `data:image/svg+xml,${encodeURIComponent(pen.toString())}` });
}

/** In a row, as high as 100 units for somebody who stands. */
export const inRow = (sex, pose) => draw({ sex, pose, size: 100, colours: PRINT, name: null });

/** With a hand on the fridge, which is on the left. */
export const atFridge = (sex) => draw({ sex, pose: "give", facing: "left", size: 268, colours: { ...SCENES.arrive, accent: RED }, name: "owner" });
