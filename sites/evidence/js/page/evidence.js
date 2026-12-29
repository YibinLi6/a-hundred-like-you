// The page of the evidence desk. Its cards are in the page already. This draws the people who took part once
// their card is unfolded, keeps the choices and the address in step, has the studies looked up for whoever asks for
// it, and opens the guide.

import { countOnce } from "../../ui/once.js";
import { openGuide } from "./early.js";
import { unfoldOnPaper } from "./fold.js";
import { countCards, foldGoals, followAddress } from "./goals.js";
import "./language.js";
import { drawCrowd } from "./people.js";
import { standing } from "./standing.js";

countOnce(document); // a double click on a line would fold it again
const widths = new WeakMap(),
  paper = matchMedia("print");
const resized = new ResizeObserver((entries) => {
  if (paper.matches) return; // what is printed has been drawn for it, below
  for (const {
    target,
    contentRect: { width },
  } of entries) {
    if (width === 0 || widths.get(target) === width) continue;
    widths.set(target, width);
    drawCrowd(target);
  }
});
const near = new IntersectionObserver(
  (entries) => {
    for (const { isIntersecting, target } of entries)
      isIntersecting ? resized.observe(target) : resized.unobserve(target);
  },
  { rootMargin: "1000px" },
);
const crowds = document.querySelectorAll("[data-figures]");
for (const people of crowds) near.observe(people);
// On paper everyone is there, also on the cards nobody has unfolded.
unfoldOnPaper();
addEventListener("beforeprint", () => {
  for (const people of crowds) if (people.clientWidth) drawCrowd(people, { onPaper: true });
});

countCards();
foldGoals();
followAddress();
const logWith = standing();
openGuide(async () => {
  const { openVoice } = await import("./voice.js");
  return { openVoice: async () => logWith(await openVoice()) };
});
