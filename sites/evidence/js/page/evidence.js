// The page of the evidence desk. Its cards are in the page already. This draws the people who took
// part, keeps the list of goals and the address in step, and opens the guide.

import { drawCrowd } from "./people.js";
import { countCards, followAddress } from "./goals.js";

const widths = new WeakMap();
const resized = new ResizeObserver((entries) => {
  for (const { target, contentRect: { width } } of entries) {
    if (width === 0 || widths.get(target) === width) continue;
    widths.set(target, width);
    drawCrowd(target);
  }
});
const near = new IntersectionObserver((entries) => {
  for (const { isIntersecting, target } of entries) isIntersecting ? resized.observe(target) : resized.unobserve(target);
}, { rootMargin: "1000px" });
const crowds = document.querySelectorAll("[data-figures]");
for (const people of crowds) near.observe(people);
// On paper everyone is there, also on the cards nobody has scrolled to.
addEventListener("beforeprint", () => { for (const people of crowds) if (people.clientWidth) drawCrowd(people, { onPaper: true }); });

countCards();
followAddress();
import("./voice.js").then(({ openVoice }) => openVoice()).catch(() => {
  document.getElementById("guide").textContent = "The guide could not be loaded. All cards can be read without it.";
});
