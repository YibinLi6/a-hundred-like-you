// Shows what all desks together said about some of the people, right under this hospital's own figure:
// a hundred people more, in the blue that all of England wears here.

import { el } from "../../ui/dom.js";
import { unfold } from "./fold.js";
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
  const place = document.getElementById(question.id),
    heading = place.querySelector("h3") ? "h4" : "h5";
  const line = el(
    "div",
    {
      class: "hundred",
      "aria-hidden": "true",
      dataset: {
        scene: question.scene,
        question: question.id,
        joint: question.joint,
        count: of100,
        partly,
        whose: "england",
      },
    },
    el("i", { class: everyone > 75 ? "england left" : "england", style: { "--at": everyone } }, "Everyone"),
  );
  const part = el(
    "section",
    { class: "together", tabindex: "-1", "aria-labelledby": id },
    el(
      "header",
      {},
      el(heading, { class: "t-sub", id }, say.whom),
      el(
        "p",
        { class: "figures" },
        el("span", {}, el("b", {}, of100 || "Under 1"), ` of${NEVER_APART}100 at all hospitals together`),
      ),
    ),
    line,
    el(
      "div",
      { class: "notes" },
      el("p", {}, [...say.others, say.wider, say.counted, say.missing].filter(Boolean).join(" ")),
      el(
        "p",
        {},
        [say.everyone, ...say.next, ...left].join(" "),
        " ",
        el("a", { href: there }, "Go on from here on A Hundred Like You"),
      ),
    ),
  );
  place.append(part);
  unfold(question.id);
  watch(line);
  return part;
}
