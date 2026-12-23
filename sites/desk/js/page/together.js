// Shows what all desks together said about some of the people, right under this hospital's own figure:
// a hundred people more, in the blue that all of England wears here.

import { el } from "../../ui/dom.js";
import { watch } from "./lines.js";

const NEVER_APART = "\u00A0"; // a space at which no line ends

/**
 * Returns the new part of the page. An earlier one about other people stays above it, so that one can
 * compare women with men. An earlier one about the same people goes.
 *
 * :param answer: the numbers, from the event "some"
 * :param said: the same in words, from there as well
 * :param left: what the visitor said that is not part of the count, as sentences
 * :param there: the address where the visitor can go on with it
 */
export function showTogether({ question, group, of100, others, everyone }, { said: say, left, there }) {
  const id = [question.id, ...Object.entries(group).flat()].join("-");
  const partly = others.slice(0, -1).reduce((sum, some) => sum + some, 0);
  document.getElementById(id)?.closest(".together").remove();
  const { heading, named, put } = placeFor(question), earlier = document.querySelectorAll(`.together[data-about="${question.id}"]`);
  const line = el("div", { class: "hundred", "aria-hidden": "true", dataset: { scene: question.scene, question: question.id, joint: question.joint, count: of100, partly, whose: "england" } },
    el("i", { class: everyone > 75 ? "england left" : "england", style: { "--at": everyone } }, "Everyone"));
  const part = el("section", { class: "together", tabindex: "-1", "aria-labelledby": id, dataset: { about: question.id } },
    el("header", {},
      el(heading, { class: "t-sub", id }, named ? say.whom : `${question.name}: ${say.whom.charAt(0).toLowerCase()}${say.whom.slice(1)}`),
      el("p", { class: "figures" }, el("span", {}, el("b", {}, of100 || "Under 1"), ` of${NEVER_APART}100 at all hospitals together`))),
    line,
    el("div", { class: "notes" },
      el("p", {}, [...say.others, say.wider, say.counted, say.missing].filter(Boolean).join(" ")),
      el("p", {}, [say.everyone, ...say.next, ...left].join(" "), " ", el("a", { href: there }, "Go on from here on A Hundred Like You"))));
  if (earlier.length) earlier[earlier.length - 1].after(part);
  else put(part);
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
