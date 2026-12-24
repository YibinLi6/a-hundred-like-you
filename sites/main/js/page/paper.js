// The sheet of paper itself, in black and white: it draws what `sheet-words.js` says.

import { el, fill } from "../../ui/dom.js";
import { curly } from "../../ui/parts.js";
import { everyText, t } from "../../ui/translate.js";
import { tally } from "./figures.js";

function goal({ quote, name, figure, asked }) {
  const words = el("h3", {}, quote ? el("q", {}, quote) : name);
  if (!asked) return el("section", {}, words, el("p", {}, t`Nobody has counted this, so I am asking you.`));
  if (!figure) return el("section", {}, words);
  const { counted, partly, of, did, change, range, from, note } = figure;
  return el("section", {}, words,
    tally(counted, { partly, perRow: 25, name: "deep" }), tally(counted, { partly, perRow: 50, name: "flat" }),
    el("div", {}, el("p", {}, el("b", {}, of), " ", did), change && el("p", {}, change), el("p", {}, range), el("p", { class: "fine" }, from, " ", el("span", { class: "remark" }, note))));
}

const everyone = ({ title, pain, wrong }) => el("section", { class: "all" }, el("h3", {}, title),
  el("div", {}, pain && el("p", {}, pain),
    el("p", {}, t`What went wrong for some, of 100:`), el("ul", {}, wrong.map(({ count, what }) => el("li", {}, el("b", {}, count), " ", what)))));

/**
 * Fills `paper`. In print every apostrophe is a curly one, also in what the visitor typed.
 *
 *   says       what saySheet() gave
 *   language   what the questions are written in
 *   button     (question) => a button next to it, or null
 *   below      what comes below the questions, or null
 *   titleId    the id of the headline
 */
export function drawPaper(paper, said, { language = "en", button = () => null, below = null, titleId = null } = {}) {
  const says = everyText(said, curly);
  // With room for the answer. In two languages when they wrote in another.
  const ask = (one, i) => el("li", { dataset: { id: one.id } },
    el("span", { class: i > 0 && String(says.asks[i - 1].topic) === String(one.topic) ? "topic repeated" : "topic" }, one.topic),
    el("div", {},
      el("p", { lang: one.ask === one.askEn ? null : language }, one.ask),
      one.ask !== one.askEn && el("p", { class: "english" }, one.askEn),
      one.advice && el("p", { class: "fine" }, one.advice),
      el("span", { class: "answer-line" })),
    button(one));
  const drawn = says.goals.filter(({ figure }) => figure);
  // The headline stays the same element for good: whoever has just come here is at it, and would hear it once more.
  const header = paper.querySelector("header") ?? paper.appendChild(el("header", {}, el("h1", { id: titleId, tabindex: "-1" }), el("p")));
  for (const part of [...paper.children]) if (part !== header) part.remove();
  fill(header.firstChild, says.title);
  fill(header.lastChild, says.about, el("br"), says.date);
  if (says.note) header.before(el("p", { class: "note" }, says.note));
  header.after(fill(document.createDocumentFragment(),
    el("h2", { class: "gist" }, says.gist),
    el("div", { class: drawn.length > 2 ? "goals many" : "goals" }, says.goals.map(goal)),
    says.everyone && everyone(says.everyone),
    el("section", { class: "asks" }, el("h2", {}, t`What I want to ask`), el("ul", {}, says.asks.map(ask)), below),
    el("footer", {},
      el("p", {}, el("b", {}, says.forecast), drawn.length > 0 && [" ", el("span", { "aria-hidden": "true" }, t`Black figures are the first number, striped ones the next, empty ones the others.`)]),
      says.source && el("p", {}, says.source),
      el("p", {}, el("span", { class: "sources" }, says.sources), " ", says.made))));
}
