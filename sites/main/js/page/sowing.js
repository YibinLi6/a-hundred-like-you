// One more thing next to the advice on kneeling: what can be sown once the knee may kneel again. The visitor
// chooses the month of the operation. The card beside it says how long people wait before they try kneeling.
// What can be sown then is for Sow Clock to say, a website of another team. Its list is about the time around
// the last spring frost. So the guide is offered for the months that lead there, and gets the sentence as if
// they had typed it. For all others the page says when people can try, with a link to that website, and
// asks nobody. Without an AI it always does.

import { Reading } from "../../agents/urgent/reading.js";
import { el, fill } from "../../ui/dom.js";
import { tell } from "../../ui/ears.js";
import { moment, t, together } from "../../ui/translate.js";
import { operationMonth } from "../errands.js";
import { learnLife } from "../life.js";
import { kneelingFrom } from "../months.js";
import { NARROW } from "./narrow.js";
import { isInTime, sowingQuestion } from "./sowing-words.js";
import { forWhom } from "./wording.js";

/** March, until we know better: three months after it there is a lot to sow. */
const EXAMPLE = 3;

const NAMES = Array.from({ length: 12 }, (_, i) => moment(new Date(Date.UTC(2026, i, 15)), { month: "long", timeZone: "UTC" }));
const nameOf = (month) => NAMES[month - 1];

/** Whether a text is about a garden, by the words that Sow Clock's entry in neighbours.json has for it. */
export const isAboutGarden = (text, { itsWords }) => Object.values(itsWords).some((garden) => new Reading([text], { garden }).mentions("garden"));

export function sowing(page) {
  const { visit, voice } = page, { agents } = voice;
  const element = el("article", { class: "rule sowing", hidden: true });
  let goal = null;
  let clock = null; // Sow Clock, as neighbours.json tells of it
  let advice = null; // the card on kneeling
  let told = EXAMPLE, chosen = null; // the month in what they wrote, and the one they chose here
  let isOpen = false; // in a single column it is folded up like the cards around it

  /** People kneel to pray, too. What they wrote decides whether this is about a garden. */
  function isInGarden(clock) {
    const inTheirWords = visit.goals.some(({ question, quote }) => question === goal && quote);
    return !inTheirWords || isAboutGarden(visit.text, clock);
  }

  const link = () => el("a", { href: clock.page, target: "_blank", rel: "noopener noreferrer" }, clock.name);

  /** The question with the months in it, and below it whatever goes with the chosen one. */
  function form() {
    const month = () => chosen ?? told, isToAsk = () => agents.mode !== "none" && isInTime(clock, advice, month());
    const when = () => t`After an operation in ${nameOf(month())}, people can try kneeling in ${nameOf(kneelingFrom(advice, month()))} at the earliest.`;
    const rest = el("div");
    const drawRest = () => fill(rest, isToAsk() ? [
      el("button", { class: "btn", type: "submit" }, t`Ask the guide`),
      el("p", {}, t`It asks the recovery desk first, and then ${link()}, a website of another team in this challenge.`),
    ] : [
      el("p", {}, when()),
      el("p", {}, t`${link()} says what can be sown around the last spring frost, and how many days it takes until the first harvest. It is a website of another team in this challenge. We don't run it and haven't checked it.`),
    ]);
    const months = el("select", { "aria-label": t`Month of the operation`, onChange: () => {
      const now = chosen = Number(months.value);
      drawRest();
      if (!isToAsk()) tell(when(), () => chosen === now);
    } }, NAMES.map((name, i) => el("option", { value: i + 1, selected: i + 1 === month() }, name)));
    const send = (event) => {
      event.preventDefault();
      if (isToAsk()) page.say(String(together(...sowingQuestion(nameOf(month()), page.whose))));
    };
    const [planned, question] = sowingQuestion(months, page.whose);
    drawRest();
    return el("form", { onSubmit: send }, el("p", { class: "t-label" }, planned), el(NARROW.matches ? "p" : "h3", { class: "t-label" }, question), rest);
  }

  function show() {
    element.hidden = !clock || !advice;
    if (element.hidden) return;
    element.classList.toggle("folds", NARROW.matches);
    fill(element, el("p", { class: "when" }, t`And then`), NARROW.matches
      ? el("details", { open: isOpen, onToggle: (event) => { isOpen = event.target.open; } },
        el("summary", {}, el("h3", { class: "t-label" }, forWhom(t`What could you sow then?`, page.whose))), form())
      : form());
  }

  agents.on("change", ({ mode }) => { if (mode) show(); });
  NARROW.addEventListener("change", show);
  return {
    /** Stands beside these cards of the recovery desk. Where none of them says when, it is hidden. */
    beside(cards) {
      advice = cards.find((card) => kneelingFrom(card, EXAMPLE) !== null) ?? null;
      show();
      return element;
    },
    async draw({ question }) {
      goal = question.id;
      const [all] = await Promise.all([page.partners().then((partners) => partners.neighbours(), () => []), voice.ready, learnLife(visit.finder, visit.text)]);
      if (goal !== question.id) return; // they are at another goal by now
      clock = all.find((one) => one.name === "Sow Clock" && one.goals.includes(goal) && isInGarden(one)) ?? null;
      told = operationMonth(visit, { neighbours: all }) ?? EXAMPLE;
      show();
    },
  };
}
