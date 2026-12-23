// The sheet of paper itself: what stands on it, in black and white. `sheet.js` decides which
// questions are on it, and this draws them.

import { sayAnswer } from "../../count/say.js";
import { el, fill } from "../../ui/dom.js";
import { curly } from "../../ui/parts.js";
import { tally } from "./figures.js";
import { asMe, SAY } from "./wording.js";

const today = () => new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

/** The visitor's own count first and everyone's second, whatever the switch on the stage shows. */
function figure(asked, answer) {
  const mine = sayAnswer(asked, answer);
  const everyone = sayAnswer(asked, { ...answer, chosen: "everyone" });
  const count = Math.round((answer.steps[answer.chosen] ?? answer.everyone).share * 100), of = asMe(mine.of);
  return [
    tally(count, { perRow: 25, alt: `${mine.number} ${of}`, name: "deep" }), tally(count, { perRow: 50, name: "flat" }),
    el("p", {}, el("b", {}, `${mine.number} ${of}`), ` ${mine.did}, ${mine.when}.`, answer.chosen !== "everyone" && ` Of everyone, it was ${everyone.number}.`),
    // What the page says next to the figure goes with it.
    el("p", { class: "fine" }, asMe([mine.from, mine.unused, mine.still, mine.note].filter(Boolean).join(" "))),
  ];
}

/**
 * Two parts of the sheet stand side by side. The only goal with a figure, or a part that has nobody
 * next to it, takes the whole width. Call it again when questions were hidden.
 */
export function arrange(paper) {
  const also = paper.querySelector(".also");
  also?.classList.toggle("none", !also.querySelector(":scope > div > ul > li:not([hidden])"));
  const parts = [...paper.querySelectorAll(".goals > section:not(.none)")];
  const tall = parts.filter((part) => part.querySelector("img")), short = parts.filter((part) => !tall.includes(part));
  const beside = tall.length % 2 === 1 && tall.length > 1 && short.length > 0;
  const wide = [tall.length % 2 === 1 && !beside && tall.at(-1), (short.length - beside) % 2 === 1 && short.at(-1), also?.matches(".none") && also];
  for (const part of paper.querySelectorAll(".goals > section")) part.classList.toggle("wide", wide.includes(part));
  paper.classList.toggle("many", tall.length > 1 && parts.length > 2);
}

/** Where the questions on the sheet come from, as one line, or "". */
export function sources({ cards }, on) {
  const names = cards.filter((card) => on.some((one) => one.source === card.ref)).map((card) => [card.source, card.year].filter(Boolean).join(", "));
  return names.length > 0 ? `Questions from: ${[...new Set(names)].join("; ")}.` : "";
}

/**
 * Fills `paper`.
 *
 *   visit    the visit with its goals, answers and cards
 *   on       what is to ask: [{ id, goal, source, ask, askEn }]
 *   button   (question) => a button next to it, or null
 *   below    (goal id or null) => what comes below the questions of a goal, or null
 *   title    the id of the headline
 *   note     a line that has to stand above everything else
 */
export function drawPaper(paper, { visit, on, button = () => null, below = () => null, title = null, note = "" }) {
  const { language } = visit.sheet;
  const goals = visit.goals.filter((goal) => goal.state !== "dropped").sort((one, other) => (one.question === null) - (other.question === null));
  const counted = goals.filter(({ question }) => question && visit.shown(question)?.answer.everyone.people);

  // With room for the answer. In two languages when they wrote in another.
  const item = (one) => el("li", { dataset: { id: one.id } },
    el("p", { lang: one.ask === one.askEn ? null : language }, curly(one.ask)),
    one.ask !== one.askEn && el("p", { class: "english" }, curly(one.askEn)),
    el("span", { class: "answer-line" }), button(one));
  const asks = (goal) => {
    const mine = on.filter((one) => one.goal === goal);
    return [mine.length > 0 && el("ul", {}, mine.map(item)), below(goal)].filter(Boolean);
  };

  function section(goal) {
    const asked = visit.questions.get(goal.question);
    const name = el("h2", {}, goal.quote ? el("q", {}, goal.quote) : asked.name);
    if (!asked) return el("section", {}, name, el("div", {}, el("p", {}, "Nobody has counted this, so I am asking you."), asks(goal.id)));
    return el("section", {}, name, el("div", {}, counted.includes(goal) && figure(asked, visit.shown(goal.question).answer)), el("div", {}, asks(goal.id)));
  }

  const loose = asks(null);
  fill(paper,
    note && el("p", { class: "note" }, note),
    el("header", {}, el("h1", { id: title, tabindex: "-1" }, "For my appointment"), el("p", {}, `About a new ${visit.joint ?? "joint"}`, el("br"), today())),
    el("div", { class: "goals" }, goals.map(section),
      loose.length > 0 && el("section", { class: "also" }, el("h2", {}, "Also"), el("div", {}, loose))),
    el("footer", {},
      el("p", {}, el("b", {}, SAY.forecast), counted.length > 1 && ` People who can do one of these can often do the ${counted.length > 2 ? "others" : "other"}, too.`),
      counted.length > 0 && el("p", {}, "The black figures are the people each sentence counts. Counted from answers NHS England publishes about first operations in 2022/23 and 2023/24. Only people who answered both before and about six months after are in it."),
      el("p", { class: "sources" }, sources(visit, on)),
      el("p", {}, "Made with A Hundred Like You, ", location.host, ".")));
  arrange(paper);
}
