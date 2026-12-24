// What the two partner desks have on a goal: research on what might help, and official advice for
// the first weeks. The page picks by goal. When the guide has asked a desk, its choice comes first.
//
// The desks write in English. What stands in t() here is shown in the visitor's language if somebody has
// translated the card, and otherwise as it is, marked as English. A line above the cards says so.

import { findCards } from "../../agents/cards.js";
import { callsForHelp } from "../../agents/help.js";
import { el, fill } from "../../ui/dom.js";
import { textOf } from "../../ui/parts.js";
import { canSay, capital, SPACE, spokenNow, t, together, whole } from "../../ui/translate.js";
import { NARROW } from "./narrow.js";
import { aboutTrying } from "./notes.js";
import { sowing } from "./sowing.js";
import { DESKS, fromMe } from "./wording.js";

const MOST = 3;
const CAN_CALL = matchMedia("(hover: none) and (pointer: coarse)"); // as in answer.css

/** What the visitor told us about their life that decides which advice fits. English words only. */
const SITUATIONS = [
  [/\b(?:alone|on my own|by myself)\b/i, "alone"],
  [/\b(?:stairs|staircase|upstairs|steps)\b/i, "stairs at home"],
  [/\b(?:mum|mam|mom|mother|dad|father|husband|wife|partner)\b/i, "carer"],
  [/\b(?:my job|back to work|working)\b/i, "working"],
  [/\b(?:drive|driving)\b/i, "driving"],
];

const ORDER = ["before", "first days", "weeks 1 to 2", "weeks 2 to 6", "weeks 6 to 12", "later"];

/**
 * A lasting mark for the cards the guide asked a desk for: "2 cards from the evidence desk", as a
 * button that shows them. `which` chooses among them. Null when there are none.
 */
export function broughtBy(page, which) {
  const marks = Object.entries(DESKS).map(([desk, name]) => {
    const refs = page.visit.cards.filter((card) => card.desk === desk && page.brought.includes(card.ref) && which(card)).map((card) => card.ref);
    return refs.length > 0 && el("button", { class: "words", type: "button", onClick: () => page.show(refs) }, refs.length === 1 ? t`1 card from ${name}` : t`${refs.length} cards from ${name}`);
  }).filter(Boolean);
  return marks.length > 0 ? el("p", { class: "brought" }, marks) : null;
}

/** For somebody who may not read them: that these cards are in English, and who can help. Null when they aren't, or when all of the page is. */
export function onlyInEnglish(page, cards) {
  if (cards.every(({ title }) => canSay(title))) return null;
  return el("p", { class: "t-label in-english" }, together(t`What follows is in English.`, page.voice.agents.mode !== "none" && t`Ask the guide, and it tells you what it says.`));
}

const isFor = (question) => (card) => card.goals?.includes(question.id) || card.goals?.length === 0;
export const source = ({ url, source: name, year }) => el("a", { href: url, target: "_blank", rel: "noopener noreferrer", lang: "en" }, [name, year].filter(Boolean).join(", "));
/** On whom it was tried. Official advice was tried on nobody. It is for somebody. */
export const triedOn = ({ people, appliesTo }) => [people === null ? t`For:` : t`Tried on:`, SPACE, t(appliesTo)];
export const keepInMind = ({ limits }) => el("p", {}, el("b", {}, t`Keep in mind:`, SPACE), t(limits));

/** A part of the page that shows one desk's cards for the goal on stage. */
function shelf(page, { desk, element, list, situations = () => [], empty, unreachable, draw }) {
  const { visit } = page;
  let goal = null;
  let answered = false; // until the desk has answered, nobody knows that it has nothing
  let shownIn = null; // the language of the page by then. In every other one it says that the cards are in English
  const open = new Map(); // which cards the visitor has unfolded or folded up again, by reference

  /** A card in a single column shows its head, and one tap unfolds the rest. One that somebody asked for lies open. */
  const fold = ({ ref }, summary, ...rest) => el("details", { open: open.get(ref) ?? page.brought.includes(ref), onToggle: (event) => open.set(ref, event.target.open) }, summary, rest);

  async function load(question) {
    goal = question.id;
    answered = false;
    fill(list, el("p", { class: "t-lead" }, t`One moment.`));
    try {
      const partners = await page.partners();
      const all = await partners.cards(desk);
      const picked = findCards(all, visit.finder, { joint: question.joint, about: question.id, situations: situations() }).filter((card) => card.when !== "urgent").slice(0, MOST);
      const urgent = all.find((card) => card.when === "urgent" && card.joints.includes(question.joint));
      await visit.showCards([...picked, urgent].filter(Boolean).map((card) => card.ref));
      if (goal !== question.id) return;
      answered = true;
      show(question);
    } catch {
      if (goal !== question.id) return;
      const retry = () => {
        element.querySelector("h2").focus({ preventScroll: true }); // the button is about to go
        load(question);
      };
      fill(list, el("p", { class: "t-lead" }, unreachable), el("button", { class: "btn line", type: "button", onClick: retry }, t`Try again`));
    }
  }

  function show(question) {
    // A card the guide asked for stays in sight, also when it belongs to none of the goals.
    shownIn = spokenNow();
    const fitting = visit.cards.filter((card) => card.desk === desk && card.joints.includes(question.joint)).filter((card) => isFor(question)(card) || !card.goal);
    fill(list, fitting.length ? [onlyInEnglish(page, fitting), draw(fitting, NARROW.matches ? fold : null)] : el("p", { class: "t-lead" }, empty(question)));
  }

  const again = () => { if (answered && element.isConnected) show(visit.questions.get(goal)); };
  visit.on("change", ({ what }) => { if (what === "cards") again(); });
  NARROW.addEventListener("change", again);
  // By then the page knows which cards the guide has asked for (voice.js).
  page.voice.agents.on("partner-reply", ({ shown = [] }) => {
    for (const { ref } of shown) open.delete(ref);
    again();
  });
  return { element, draw({ question }) {
    if (goal !== question.id) load(question);
    else if (shownIn !== spokenNow()) again();
  } };
}

/** One piece of research: what was found, on whom, and what it does not show. `fold` puts all but its head behind a tap. */
export function evidenceCard(card, { large = false, fold = null, whose = null } = {}) {
  const title = el(large ? "h2" : "h3", { class: large ? "t-say" : "t-head" }, t(card.title));
  const strong = capital(t(card.strength));
  const strength = el("p", { class: "t-label" }, card.people ? whole(t`${strong}, ${card.people} people`) : strong);
  const says = el("p", {}, t(card.says));
  const ask = card.ask && el("p", { class: "t-label" }, t`Ask: ${fromMe(t(card.ask), whose)}`);
  const [tried, ...whom] = triedOn(card), rest = [el("p", {}, el("b", {}, tried), whom), keepInMind(card), el("p", {}, source(card))];
  if (fold) return el("article", { class: "folds rule", id: `card-${card.ref}` }, title, strength, ask, fold(card, el("summary", { class: "words" }, t`Read more`, el("span", { class: "ears" }, ": ", t(card.title))), says, rest));
  return el("article", { class: `card pair rule${large ? " large" : ""}`, id: large ? null : `card-${card.ref}` }, el("div", {}, title, says, ask), el("div", {}, strength, rest));
}

/** One piece of advice for the time around the operation. */
export function recoveryCard(card, { large = false, fold = null, whose = null } = {}) {
  if (card.when === "urgent") return signs(card, { large });
  const when = el("p", { class: "when" }, capital(t(card.when)));
  const title = el(large ? "h2" : "h3", { class: large ? "t-say" : "t-label" }, t(card.title));
  const says = [el("p", {}, t(card.says)), keepInMind(card)];
  if (fold) return el("article", { class: "folds rule", id: `card-${card.ref}` }, when, fold(card, el("summary", {}, title), says, el("p", {}, source(card))));
  return el("article", { class: large ? "card rule large" : "rule", id: large ? null : `card-${card.ref}` },
    when, title, says, large && card.ask && el("p", { class: "t-label" }, t`Ask: ${fromMe(t(card.ask), whose)}`), el("p", {}, source(card)));
}

/**
 * The signs that can't wait. Somebody who is frightened finds the number first, then what it is for. On a phone
 * a tap on the number calls, because the button below the signs can be some screens away.
 */
export function signs(card, { large }) {
  const row = (heading, ...content) => el("section", {}, el(large ? "h3" : "h4", {}, heading), el("div", {}, content));
  return el("article", { class: "signs", id: large ? null : `card-${card.ref}` },
    el(large ? "h2" : "h3", { class: "t-head" }, t(card.title)),
    card.signs.map(({ call, if: those, why }) => {
      const [number] = /999|111/.exec(call);
      // The number has a line of its own, but a single word such as "if" stays beside it.
      const heading = t(`${call.replace(number, "{1}")} if`, { text: number }).with(({ text }) => el("b", {}, CAN_CALL.matches ? el("a", { href: `tel:${number}` }, text) : text))
        .changed((text, i) => (i > 0 && !/\S\s+\S/.test(text) ? text : el("span", {}, text)));
      return row(heading, el("ul", {}, those.map((sign) => el("li", {}, t(sign)))), el("p", {}, t(why)), el("a", { class: "btn dial", href: `tel:${number}` }, t`Call ${number}`));
    }),
    row(t`Not sure?`, el("p", {}, t(card.limits)), el("p", {}, source(card))));
}

export function help(page) {
  const list = el("div", { class: "cards" });
  const trying = el("p", { class: "t-label" }); // it may help to know that some never try
  const element = el("section", { class: "part", id: "help" },
    el("h2", { class: "t-title", tabindex: "-1" }, t`What might help?`),
    trying,
    el("p", { class: "t-lead" }, t`From the evidence desk, which reads the research and says whom it was tried on.`),
    list);
  const cards = shelf(page, {
    desk: "evidence", element, list,
    empty: ({ kind }) => (kind === "worry" ? t`We have not looked for research on this. You can ask about it at your appointment.`
      : t`The evidence desk has found no good research on this yet. That is worth asking about too.`),
    unreachable: t`The evidence desk can't be reached right now.`,
    draw: (all, fold) => all.map((card) => evidenceCard(card, { fold, whose: page.whose })),
  });
  return {
    element,
    draw(answer) {
      const { question } = answer;
      fill(trying, aboutTrying(question) && t(question.note));
      cards.draw(answer);
    },
  };
}

export function weeks(page) {
  const list = el("div", { class: "cards" });
  const element = el("section", { class: "part", id: "weeks" },
    el("h2", { class: "t-title", tabindex: "-1" }, t`The first weeks at home`),
    el("p", { class: "t-lead" }, t`From the recovery desk: what official advice in England says. Your hospital's own instructions come first.`),
    list);

  // Such a list frightens people who only think about an operation, so it waits behind its own line. Once
  // anybody here has spoken of calling for help, it stands open.
  const calls = el("details", { class: "calls" });
  const { visit, voice: { agents } } = page;
  const listen = ({ who, parts }) => { if (who !== "visitor" && callsForHelp(textOf(parts))) calls.open = true; };
  agents.transcript.forEach(listen);
  agents.on("said", listen);

  const garden = sowing(page);
  const cards = shelf(page, {
    desk: "recovery", element, list,
    situations: () => SITUATIONS.filter(([words]) => words.test(visit.text)).map(([, situation]) => situation),
    empty: () => t`The recovery desk has nothing on this yet.`,
    unreachable: t`The recovery desk can't be reached right now.`,
    draw(all, fold) {
      const steps = all.filter((card) => card.when !== "urgent").sort((one, other) => ORDER.indexOf(one.when) - ORDER.indexOf(other.when));
      const urgent = all.find((card) => card.when === "urgent");
      if (urgent) fill(calls, el("summary", {}, t`After the operation: when to call 999 or 111`), recoveryCard(urgent));
      return [el("div", { class: "weeks" }, steps.map((card) => recoveryCard(card, { fold })), garden.beside(steps)), urgent && calls];
    },
  });
  return {
    element,
    draw(answer) {
      garden.draw(answer);
      cards.draw(answer);
    },
  };
}
