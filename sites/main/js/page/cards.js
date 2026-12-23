// What the two partner desks have on a goal: research on what might help, and official advice for
// the first weeks. The page picks by goal. When the guide has asked a desk, its choice comes first.

import { findCards } from "../../agents/cards.js";
import { callsForHelp } from "../../agents/urgent.js";
import { el, fill, number } from "../../ui/dom.js";
import { textOf } from "../../ui/parts.js";
import { NARROW } from "./narrow.js";
import { aboutTrying } from "./notes.js";
import { fromMe } from "./wording.js";

const MOST = 3;

/** What the visitor told us about their life that decides which advice fits. English words only. */
const SITUATIONS = [
  [/\b(?:alone|on my own|by myself)\b/i, "alone"],
  [/\b(?:stairs|staircase|upstairs|steps)\b/i, "stairs at home"],
  [/\b(?:mum|mam|mom|mother|dad|father|husband|wife|partner)\b/i, "carer"],
  [/\b(?:my job|back to work|working)\b/i, "working"],
  [/\b(?:drive|driving)\b/i, "driving"],
];

const ORDER = ["before", "first days", "weeks 1 to 2", "weeks 2 to 6", "weeks 6 to 12", "later"];

const NAMES = { evidence: "the evidence desk", recovery: "the recovery desk" };

/**
 * A lasting mark for the cards the guide asked a desk for: "2 cards from the evidence desk", as a
 * button that shows them. `which` chooses among them. Null when there are none.
 */
export function broughtBy(page, which) {
  const marks = Object.entries(NAMES).map(([desk, name]) => {
    const refs = page.visit.cards.filter((card) => card.desk === desk && page.brought.includes(card.ref) && which(card)).map((card) => card.ref);
    return refs.length > 0 && el("button", { class: "words", type: "button", onClick: () => page.show(refs) }, `${refs.length} ${refs.length === 1 ? "card" : "cards"} from ${name}`);
  }).filter(Boolean);
  return marks.length > 0 ? el("p", { class: "brought" }, marks) : null;
}

const isFor = (question) => (card) => card.goals?.includes(question.id) || card.goals?.length === 0;
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const source = ({ url, source: name, year }) => el("a", { href: url, target: "_blank", rel: "noopener noreferrer" }, [name, year].filter(Boolean).join(", "));
const keepInMind = ({ limits }) => el("p", {}, el("b", {}, "Keep in mind: "), limits);

/** A part of the page that shows one desk's cards for the goal on stage. */
function shelf(page, { desk, element, list, about, empty, unreachable, draw }) {
  const { visit } = page;
  let goal = null;
  let answered = false; // until the desk has answered, nobody knows that it has nothing
  const open = new Map(); // which cards the visitor has unfolded or folded up again, by reference

  /** A card in a single column shows its head, and one tap unfolds the rest. One that somebody asked for lies open. */
  const fold = ({ ref }, summary, ...rest) => el("details", { open: open.get(ref) ?? page.brought.includes(ref), onToggle: (event) => open.set(ref, event.target.open) }, summary, rest);

  async function load(question) {
    goal = question.id;
    answered = false;
    fill(list, el("p", { class: "t-lead" }, "One moment."));
    try {
      const partners = await page.partners();
      const all = await partners.cards(desk);
      const picked = findCards(all, visit.finder, { joint: question.joint, about: about(question) }).filter((card) => card.when !== "urgent").slice(0, MOST);
      const urgent = all.find((card) => card.when === "urgent" && card.joints.includes(question.joint));
      await visit.showCards([...picked, urgent].filter(Boolean).map((card) => card.ref));
      if (goal !== question.id) return;
      answered = true;
      show(question);
    } catch {
      if (goal !== question.id) return;
      fill(list, el("p", { class: "t-lead" }, unreachable), el("button", { class: "btn line", type: "button", onClick: () => load(question) }, "Try again"));
    }
  }

  function show(question) {
    // A card the guide asked for stays in sight, also when it belongs to none of the goals.
    const fitting = visit.cards.filter((card) => card.desk === desk && card.joints.includes(question.joint)).filter((card) => isFor(question)(card) || !card.goal);
    fill(list, fitting.length ? draw(fitting, NARROW.matches ? fold : null) : el("p", { class: "t-lead" }, empty(question)));
  }

  const again = () => { if (answered && element.isConnected) show(visit.questions.get(goal)); };
  visit.on("change", ({ what }) => { if (what === "cards") again(); });
  NARROW.addEventListener("change", again);
  // By then the page knows which cards the guide has asked for (voice.js).
  page.voice.agents.on("partner-reply", ({ shown = [] }) => {
    for (const { ref } of shown) open.delete(ref);
    again();
  });
  return { element, draw: ({ question }) => { if (goal !== question.id) load(question); } };
}

/** One piece of research: what was found, on whom, and what it does not show. `fold` puts all but its head behind a tap. */
export function evidenceCard(card, { large = false, fold = null, whose = null } = {}) {
  const title = el(large ? "h2" : "h3", { class: large ? "t-say" : "t-head" }, card.title);
  const strength = el("p", { class: "t-label" }, `${capital(card.strength)}${card.people ? `, ${number(card.people)} people` : ""}`);
  const says = el("p", {}, card.says);
  const ask = card.ask && el("p", { class: "t-label" }, `Ask: ${fromMe(card.ask, whose)}`);
  const rest = [el("p", {}, el("b", {}, "Tried on: "), card.appliesTo), keepInMind(card), el("p", {}, source(card))];
  if (fold) return el("article", { class: "folds rule", id: `card-${card.ref}` }, title, strength, ask, fold(card, el("summary", { class: "words" }, "Read more", el("span", { class: "ears" }, `: ${card.title}`)), says, rest));
  return el("article", { class: `card pair rule${large ? " large" : ""}`, id: large ? null : `card-${card.ref}` }, el("div", {}, title, says, ask), el("div", {}, strength, rest));
}

/** One piece of advice for the time around the operation. */
export function recoveryCard(card, { large = false, fold = null, whose = null } = {}) {
  if (card.when === "urgent") return signs(card, { large });
  const when = el("p", { class: "when" }, capital(card.when));
  const title = el(large ? "h2" : "h3", { class: large ? "t-say" : "t-label" }, card.title);
  const says = [el("p", {}, card.says), keepInMind(card)];
  if (fold) return el("article", { class: "folds rule", id: `card-${card.ref}` }, when, fold(card, el("summary", {}, title), says, el("p", {}, source(card))));
  return el("article", { class: large ? "card rule large" : "rule", id: large ? null : `card-${card.ref}` },
    when, title, says, large && card.ask && el("p", { class: "t-label" }, `Ask: ${fromMe(card.ask, whose)}`), el("p", {}, source(card)));
}

/** The signs that can't wait. Somebody who is frightened finds the number first, then what it is for. */
function signs(card, { large }) {
  const row = (heading, ...content) => el("section", {}, el(large ? "h3" : "h4", {}, heading), el("div", {}, content));
  return el("article", { class: "signs", id: large ? null : `card-${card.ref}` },
    el(large ? "h2" : "h3", { class: "t-head" }, card.title),
    card.signs.map(({ call, if: those, why }) => {
      const [before, number, after] = call.split(/(999|111)/);
      return row([el("span", {}, before), el("b", {}, number), after ? el("span", {}, `${after} if`) : " if"],
        el("ul", {}, those.map((sign) => el("li", {}, sign))), el("p", {}, why), el("a", { class: "btn dial", href: `tel:${number}` }, `Call ${number}`));
    }),
    row("Not sure?", el("p", {}, card.limits), el("p", {}, source(card))));
}

export function help(page) {
  const list = el("div", { class: "cards" });
  const trying = el("p", { class: "t-label" }); // it may help to know that some never try
  const element = el("section", { class: "part", id: "help" },
    el("h2", { class: "t-title", tabindex: "-1" }, "What might help?"),
    trying,
    el("p", { class: "t-lead" }, "From the evidence desk, which reads the research and says whom it was tried on."),
    list);
  const cards = shelf(page, {
    desk: "evidence", element, list,
    about: (question) => question.id,
    empty: ({ kind }) => (kind === "worry" ? "We have not looked for research on this. You can ask about it at your appointment."
      : "The evidence desk has found no good research on this yet. That is worth asking about too."),
    unreachable: "The evidence desk can't be reached right now.",
    draw: (all, fold) => all.map((card) => evidenceCard(card, { fold, whose: page.whose })),
  });
  return {
    element,
    draw(answer) {
      fill(trying, aboutTrying(answer.question));
      cards.draw(answer);
    },
  };
}

export function weeks(page) {
  const list = el("div", { class: "cards" });
  const element = el("section", { class: "part", id: "weeks" },
    el("h2", { class: "t-title", tabindex: "-1" }, "The first weeks at home"),
    el("p", { class: "t-lead" }, "From the recovery desk: what official advice in England says. Your hospital's own instructions come first."),
    list);
  const said = () => SITUATIONS.filter(([words]) => words.test(page.visit.text)).map(([, situation]) => situation);

  // Such a list frightens people who only think about an operation, so it waits behind its own line. Once
  // anybody here has spoken of calling for help, it stands open.
  const calls = el("details", { class: "calls" });
  const { agents } = page.voice;
  const listen = ({ who, parts }) => { if (who !== "visitor" && callsForHelp(textOf(parts))) calls.open = true; };
  agents.transcript.forEach(listen);
  agents.on("said", listen);

  return shelf(page, {
    desk: "recovery", element, list,
    about: (question) => [question.id, ...said()].join(" "),
    empty: () => "The recovery desk has nothing on this yet.",
    unreachable: "The recovery desk can't be reached right now.",
    draw(cards, fold) {
      const steps = cards.filter((card) => card.when !== "urgent").sort((one, other) => ORDER.indexOf(one.when) - ORDER.indexOf(other.when));
      const urgent = cards.find((card) => card.when === "urgent");
      if (urgent) fill(calls, el("summary", {}, "After the operation: when to call 999 or 111"), recoveryCard(urgent));
      return [el("div", { class: "weeks" }, steps.map((card) => recoveryCard(card, { fold }))), urgent && calls];
    },
  });
}
