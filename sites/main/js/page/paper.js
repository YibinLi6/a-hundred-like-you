// The sheet of paper itself, in black and white: it draws what `sheet-words.js` says.

import { el, fill } from "../../ui/dom.js";
import { curly } from "../../ui/parts.js";
import { everyText } from "../../ui/translate.js";
import { tally } from "./figures.js";

/** The hundred of a goal, as the paper has them: in four rows, and in two where there is less room. */
export const HUNDREDS = [
  [25, "deep"],
  [50, "flat"],
].map(
  ([perRow, name]) =>
    ({ counted, partly }) =>
      tally(counted, { partly, perRow, name }),
);

const QUOTED = /([“«][^”»]*[”»])/,
  FROM_THE_RIGHT = /[\p{Script=Arabic}\p{Script=Hebrew}]/u;
/** What they said in Arabic has its own direction inside a sentence of another one, and so have its quotation marks. */
const inItsDirection = (text) =>
  String(text)
    .split(QUOTED)
    .map((part) => (QUOTED.test(part) && FROM_THE_RIGHT.test(part) ? el("bdi", {}, part) : part));

function goal({ title, quote, lang, figure, closest, uncounted }, space) {
  const words = el(
    "h3",
    { dir: quote && "auto" },
    title,
    title && quote && " ",
    quote && el("span", { lang }, quote),
    closest && el("span", { class: "fine" }, inItsDirection(closest)),
  );
  if (!figure) return el("section", {}, words, uncounted && el("p", {}, uncounted));
  const { of, did, change, range, from, note } = figure;
  return el(
    "section",
    {},
    words,
    HUNDREDS.map((draw) => draw(figure)),
    el(
      "div",
      {},
      el("p", {}, el("b", {}, of), space, did),
      change && el("p", {}, change),
      el("p", {}, range),
      el("p", { class: "fine" }, from, space, el("span", { class: "remark" }, note)),
    ),
  );
}

const everyone = ({ title, pain, some, wrong, aside }) =>
  el(
    "section",
    { class: "all" },
    el("h3", {}, title),
    el(
      "div",
      {},
      pain && el("p", {}, pain),
      el("p", {}, some),
      el(
        "ul",
        {},
        wrong.map(({ count, what }) => el("li", {}, el("b", {}, count), " ", what)),
      ),
      el("p", { class: "fine" }, aside),
    ),
  );

/**
 * Fills `paper`. In print every apostrophe is a curly one, also in what the visitor typed.
 *
 *   said       what saySheet() gave
 *   button     (question) => a button next to it, or null
 *   below      what comes below the questions, or null
 *   titleId    the id of the headline
 */
export function drawPaper(paper, said, { button = () => null, below = null, titleId = null } = {}) {
  const says = everyText(said, curly);
  // With room for the answer. For somebody who doesn't read English it stands there in both languages.
  const ask = (one, i) =>
    el(
      "li",
      { dataset: { id: one.id } },
      el(
        "span",
        { class: i > 0 && String(says.asks[i - 1].topic) === String(one.topic) ? "topic repeated" : "topic" },
        one.topic,
      ),
      el(
        "div",
        {},
        el("p", { lang: one.lang }, inItsDirection(one.ask)),
        one.ask !== one.askEn && el("p", { class: "english", lang: "en" }, inItsDirection(one.askEn)),
        one.advice && el("p", { class: "fine" }, one.advice),
        el("span", { class: "answer-line" }),
      ),
      button(one),
    );
  const drawn = says.goals.filter(({ figure }) => figure);
  // The headline stays the same element for good: whoever has just come here is at it, and would hear it once more.
  const header =
    paper.querySelector("header") ??
    paper.appendChild(el("header", {}, el("h1", { id: titleId, tabindex: "-1" }), el("p")));
  for (const part of [...paper.children]) if (part !== header) part.remove();
  fill(header.firstChild, says.title);
  fill(header.lastChild, says.about, el("br"), says.date);
  header.after(
    fill(
      document.createDocumentFragment(),
      el("h2", { class: "gist" }, says.gist),
      el(
        "div",
        { class: drawn.length > 2 ? "goals many" : "goals" },
        says.goals.map((one) => goal(one, says.space)),
      ),
      says.everyone && everyone(says.everyone),
      el("section", { class: "asks" }, el("h2", {}, says.toAsk), el("ul", {}, says.asks.map(ask)), below),
      el(
        "footer",
        {},
        says.gone.map((one) => el("p", {}, el("b", {}, one))),
        el(
          "p",
          {},
          el("b", {}, says.forecast),
          says.key && [says.space, el("span", { "aria-hidden": "true" }, says.key)],
        ),
        says.source && el("p", {}, says.source),
        el(
          "p",
          {},
          el("span", { class: "sources" }, says.sources),
          says.space,
          el("span", { class: "looked" }, says.looked),
          says.space,
          says.made,
        ),
      ),
    ),
  );
}
