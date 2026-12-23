// Shows what all desks together said about some of the people, right under this hospital's own figure:
// a hundred people more, in the blue that all of England wears here.

import { el } from "../../ui/dom.js";
import { sayTogether } from "../together.js";
import { watch } from "./lines.js";

/**
 * Returns the new part of the page. One about the same question goes.
 *
 * :param answer: from the event "some"
 * :param left: what the visitor said that is not part of the count, as sentences
 * :param there: the address where the visitor can go on with it
 */
export function showTogether(answer, { left, there }) {
  const { question, of100, everyone } = answer, say = sayTogether(answer), id = `${question.id}-together`;
  document.getElementById(id)?.closest(".together").remove();
  const { heading, named, put } = placeFor(question);
  const line = el("div", { class: "hundred", "aria-hidden": "true", dataset: { scene: question.scene, joint: question.joint, count: of100, whose: "england" } },
    el("i", { class: everyone > 75 ? "england left" : "england", style: { "--at": everyone } }, "Everyone"));
  const part = el("section", { class: "together", "aria-labelledby": id },
    el("header", {},
      el(heading, { class: "t-sub", id }, named ? say.whom : `${question.name}: ${say.whom.charAt(0).toLowerCase()}${say.whom.slice(1)}`),
      el("p", { class: "figures" }, el("span", {}, el("b", {}, of100 || "Under 1"), " of\u00A0100 at all hospitals together"))),
    line,
    el("div", { class: "notes" },
      el("p", {}, [...say.others, say.wider, say.counted, say.missing].filter(Boolean).join(" ")),
      el("p", {}, [say.everyone, ...say.next, ...left].join(" "), " ", el("a", { href: there }, "Go on from here on A Hundred Like You"))));
  put(part);
  watch(line);
  return part;
}

/**
 * Where it goes, which heading it gets, and whether the question's name stands above it already.
 * A question that too few people answered here is only a line in a list, or not on the page at all.
 */
function placeFor({ id, joint, kind }) {
  const place = document.getElementById(id);
  if (place?.matches(".question")) {
    const heading = place.querySelector("h3") ? "h4" : "h5";
    return { heading, named: true, put: (part) => (place.closest(".everyone") ? place.after(part) : place.append(part)) };
  }
  if (place) return { heading: kind === "goal" ? "h3" : "h4", named: false, put: (part) => place.closest(".missing").after(part) };
  return { heading: "h3", named: false, put: (part) => document.getElementById(joint).append(part) };
}
