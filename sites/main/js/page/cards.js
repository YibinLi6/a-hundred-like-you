// What our two other websites have sent about a goal: research on what might help, and advice for the
// first weeks. Nothing of it is here before the visitor has asked for it. In the place of the research a letter waits
// until then, for one tap (letters.js). Only the signs that need a call are open to everybody, from a file of our own.
//
// The desks write in English, and send what a card says in the visitor's language as well. Each card tells which of
// both it is (original.js).

import { callsForHelp } from "../../agents/help.js";
import { el, fill } from "../../ui/dom.js";
import { textOf } from "../../ui/parts.js";
import { asItIs, capital, list, SPACE, spokenNow, t, whole } from "../../ui/translate.js";
import { clothes } from "./desk.js";
import { letters } from "./letters.js";
import { NARROW } from "./narrow.js";
import { aboutTrying } from "./notes.js";
import { onCard } from "./still-stands.js";
import { source } from "./studies-words.js";
import { DESKS, fromMe } from "./wording.js";

const CAN_CALL = matchMedia("(hover: none) and (pointer: coarse)"); // as in answer.css
const ORDER = ["before", "first days", "weeks 1 to 2", "weeks 2 to 6", "weeks 6 to 12", "later"];

/**
 * A lasting mark for the cards that a desk was asked for: "2 cards from the evidence desk", as a button
 * that shows them. `which` chooses among them. Null when there are none.
 */
export function broughtBy(page, which) {
  const marks = Object.entries(DESKS)
    .map(([desk, name]) => {
      const refs = page.visit.cards.filter((card) => card.desk === desk && which(card)).map((card) => card.ref);
      return (
        refs.length > 0 &&
        el(
          "button",
          { class: "words", type: "button", onClick: () => page.show(refs) },
          refs.length === 1 ? t`1 card from ${name}` : t`${refs.length} cards from ${name}`,
        )
      );
    })
    .filter(Boolean);
  return marks.length > 0 ? el("p", { class: "brought" }, marks) : null;
}

/**
 * The cards of a desk that belong to a goal: what it sent when it was asked about that, what it sent at another time
 * and is about it, too, and what is about none of the visitor's goals.
 */
export function cardsFor({ visit, voice }, desk, { id, joint }) {
  const sent = voice.agents.sentAbout(desk, id) ?? [];
  return visit.cards.filter(
    (card) =>
      card.desk === desk &&
      card.joints.includes(joint) &&
      (sent.includes(card.ref) || card.goals.includes(id) || card.goals.length === 0 || !card.goal),
  );
}

/** So many names stand on a card at first. Six of them are as long as the advice on a phone. */
const NAMED = 2;
/**
 * Whose advice it is, by name: the NHS once, however many of its pages say it. Each name leads to a page that does, and
 * one tap brings the names that are missing. A study among the sources advises nobody.
 */
export function adviceFrom({ source, url, also }, say) {
  const pages = new Map(),
    who = el("span");
  for (const page of [{ source, url }, ...also.filter(({ basis }) => basis === "official advice")]) {
    const [name] = page.source.split(", ");
    if (!pages.has(name)) pages.set(name, page);
  }
  const names = () =>
      [...pages].map(([name, page]) =>
        el(
          "a",
          { href: page.url, target: "_blank", rel: "noopener noreferrer", lang: "en", "aria-label": page.source },
          name,
        ),
      ),
    more = pages.size - NAMED;
  const all = () => {
    fill(who, say(list(names())));
    who.querySelectorAll("a")[NAMED].focus();
  };
  fill(
    who,
    say(
      list(
        more > 0
          ? [
              ...names().slice(0, NAMED),
              el("button", { class: "words", type: "button", onClick: all }, say(t`${more} more`)),
            ]
          : names(),
      ),
    ),
  );
  return [el("b", {}, say(t`Advice from:`)), say(SPACE), who];
}

/** On whom it was tried. Advice was tried on nobody. It is for somebody. `say` is as in inTheirLanguage. */
export const triedOn = ({ people, appliesTo }, say) => [
  say(people === null ? t`For:` : t`Tried on:`),
  say(SPACE),
  say(t(appliesTo)),
];
export const keepInMind = ({ limits }, say) =>
  el("p", {}, el("b", {}, say(t`Keep in mind:`), say(SPACE)), say(t(limits)));

/**
 * The cards of a desk on the goal on stage, drawn again whenever there is something new about them. Returns
 * { draw(answer), again() }: the first for the answer that comes on stage, the second for the one that is there.
 *
 * draw    (question, cards, fold) => puts them on the page. `fold` is null where there is room for all of each
 */
function shelf(page, desk, draw) {
  const {
    visit,
    voice: { agents },
  } = page;
  let goal = null; // the question on stage
  let shownIn = null; // the language of the page by then. In every other one it says who has translated the cards
  const open = new Map(); // which cards the visitor has unfolded or folded up again, by reference

  /** A card in a single column shows its head, and one tap unfolds the rest. */
  const fold = ({ ref }, summary, ...rest) =>
    el(
      "details",
      { open: open.get(ref) ?? false, onToggle: (event) => open.set(ref, event.target.open) },
      summary,
      rest,
    );

  function show() {
    if (!goal) return;
    shownIn = spokenNow();
    draw(
      goal,
      cardsFor(page, desk, goal).filter(({ when }) => when !== "urgent"),
      NARROW.matches ? fold : null,
    );
  }
  visit.on("change", ({ what }) => {
    if (what === "cards") show();
  });
  for (const event of ["partner-reply", "offers"]) agents.on(event, show);
  NARROW.addEventListener("change", show);
  return {
    again: show,
    draw({ question }) {
      const isNew = goal !== question || shownIn !== spokenNow();
      goal = question;
      if (isNew) show();
    },
  };
}

/**
 * Draws a card of our desks: draw({ say, first, last }) returns its element, and `say` takes every sentence on it. The
 * page's language brings along how a card comes to be in it (original.js). `first` and `last` tell about that, where there is
 * something to tell.
 */
export const inTheirLanguage = (card, draw, options) =>
  spokenNow().drawCard?.(card, draw, options) ?? draw({ say: asItIs });

/** One piece of research: what was found, on whom, and what it does not show. `fold` puts all but its head behind a tap. */
const evidenceCard = (page, card, fold) =>
  inTheirLanguage(
    card,
    ({ say, first, last }) => {
      const title = el("h3", { class: "t-head" }, say(t(card.title)));
      const strong = capital(t(card.strength));
      const strength = el(
        "p",
        { class: "t-label" },
        say(card.people ? whole(t`${strong}, ${card.people} people`) : strong),
      );
      const says = el("p", {}, say(t(card.says)));
      const ask = card.ask && el("p", { class: "t-label" }, say(t`Ask: ${fromMe(t(card.ask), page.whose)}`));
      const studies = onCard(page, card, ask);
      const [tried, ...whom] = triedOn(card, say),
        rest = [
          el("p", {}, el("b", {}, tried), whom),
          keepInMind(card, say),
          el("p", {}, source(card)),
          studies.last,
          last,
        ];
      if (fold)
        return el(
          "article",
          { class: "folds rule", id: `card-${card.ref}` },
          studies.first,
          first,
          title,
          strength,
          ask,
          fold(
            card,
            el("summary", { class: "words" }, t`Read more`, el("span", { class: "ears" }, ": ", say(t(card.title)))),
            says,
            rest,
          ),
        );
      return el(
        "article",
        { class: "card pair rule", id: `card-${card.ref}` },
        el("div", {}, studies.first, first, title, says, ask),
        el("div", {}, strength, rest),
      );
    },
    { hasAi: page.voice.agents.mode !== "none" },
  );

/** One piece of advice for the time around the operation. */
const recoveryCard = (card, { fold = null, hasAi } = {}) =>
  inTheirLanguage(
    card,
    ({ say, first, last }) => {
      const when = el("p", { class: "when" }, capital(say(t(card.when))));
      const title = el("h3", { class: "t-label" }, say(t(card.title)));
      const rest = [el("p", {}, say(t(card.says))), keepInMind(card, say), el("p", {}, source(card)), last];
      if (fold)
        return el(
          "article",
          { class: "folds rule", id: `card-${card.ref}` },
          first,
          when,
          fold(card, el("summary", {}, title), rest),
        );
      return el("article", { class: "rule", id: `card-${card.ref}` }, first, when, title, rest);
    },
    { hasAi },
  );

/**
 * The signs that can't wait. Somebody who is frightened finds the number first, then what it is for. On a phone
 * a tap on the number calls, because the button below the signs can be some screens away. `say` is as in inTheirLanguage.
 */
export function signs(card, { large = false, say = asItIs } = {}) {
  const row = (heading, ...content) => el("section", {}, el(large ? "h3" : "h4", {}, heading), el("div", {}, content));
  return el(
    "article",
    { class: "signs", id: large ? null : `card-${card.ref}` },
    el(large ? "h2" : "h3", { class: "t-head" }, say(t(card.title))),
    card.signs.map(({ call, if: those, why }) => {
      const [number] = /999|111/.exec(call);
      // The number has a line of its own, but a single word such as "if" stays beside it.
      const heading = t(`${call.replace(number, "{1}")} if`, { text: number })
        .with(({ text }) => el("b", {}, CAN_CALL.matches ? el("a", { href: `tel:${number}` }, text) : text))
        .changed((text, i) => (i > 0 && !/\S\s+\S/.test(text) ? text : el("span", { class: "whole-words" }, text)));
      return row(
        say(heading),
        el(
          "ul",
          {},
          those.map((sign) => el("li", {}, say(t(sign)))),
        ),
        el("p", {}, say(t(why))),
        el("a", { class: "btn dial", href: `tel:${number}` }, t`Call ${number}`),
      );
    }),
    row(say(t`Not sure?`), el("p", {}, say(t(card.limits))), el("p", {}, source(card))),
  );
}

let loading = null;
/** The signs for a new knee and for a new hip: signs.json, which the build makes from the recovery desk's cards. */
function openSigns() {
  loading ??= fetch(new URL("../../signs.json", import.meta.url))
    .then((file) => file.json())
    .catch(() => {
      loading = null;
      return [];
    });
  return loading;
}

export function help(page) {
  const { visit, voice } = page,
    { agents } = voice;
  const list = el("div", { class: "cards" });
  const title = el("h2", { class: "t-title", tabindex: "-1" }, t`What might help?`);
  const trying = el("p", { class: "t-label" }); // it may help to know that some never try
  const element = el(
    "section",
    { class: "part", id: "help" },
    title,
    trying,
    el(
      "p",
      { class: "t-lead" },
      t`The evidence desk is our own website about the research. It can tell you what has been tested, and what kind of people took part.`,
    ),
    list,
  );
  const toTitle = () => title.focus({ preventScroll: true }); // the button that was tapped is gone
  const letter = letters({ agents, ask: voice.askHere, onAsk: toTitle, onAnswer: () => again() });
  const say = (sentence, ...more) => fill(list, el("p", { class: "t-lead" }, sentence), more);

  function drawList(question, cards, fold) {
    if (letter.isAsking) return;
    if (!visit.partners) return open(); // the address of the desk stands on the letter
    const words = agents.letterTo("evidence", [question.id]);
    if (!words && cards.length === 0) {
      return say(
        question.kind === "worry"
          ? t`We have not looked for research on this. You can ask about it at your appointment.`
          : t`The evidence desk has found no good research on this yet. That is worth asking about too.`,
      );
    }
    fill(
      list,
      cards.map((card) => evidenceCard(page, card, fold)),
      words && letter.draw([words], clothes(question.scene)),
    );
  }
  const { draw: drawCards, again } = shelf(page, "evidence", drawList);

  /** Finds out where the desk is. Without that there is no letter. */
  function open() {
    say(t`One moment.`);
    page.partners().then(again, () =>
      say(
        t`Our other websites can't be reached right now.`,
        el(
          "button",
          {
            class: "btn line",
            type: "button",
            onClick: () => {
              toTitle();
              open();
            },
          },
          t`Try again`,
        ),
      ),
    );
  }
  return {
    element,
    draw(answer) {
      const { question } = answer;
      fill(trying, aboutTrying(question) && t(question.note));
      drawCards(answer);
    },
  };
}

export function weeks(page) {
  const list = el("div", { class: "cards" });
  // Nobody has asked the recovery desk, or it had nothing: then there is nothing about it here.
  const theirs = el(
    "div",
    { hidden: true },
    el("h2", { class: "t-title", tabindex: "-1" }, t`The first weeks at home`),
    el(
      "p",
      { class: "t-lead" },
      t`The recovery desk is our own website about the first weeks. It knows what the NHS and some of its hospitals advise. Your hospital's own instructions come first.`,
    ),
    list,
  );
  // The signs that need a call are open to everybody, and nobody has to ask for them. But such a list frightens
  // people who only think about an operation, so it waits behind its own line. Once anybody here has spoken of
  // calling for help, it stands open.
  const calls = el("details", { class: "calls", hidden: true });
  const element = el("section", { class: "part", id: "weeks" }, theirs, calls);
  const {
    voice: { agents },
  } = page;
  const listen = ({ who, parts }) => {
    if (who !== "visitor" && callsForHelp(textOf(parts))) calls.open = true;
  };
  agents.transcript.forEach(listen);
  agents.on("said", listen);

  let signsFor = null; // the joint whose signs stand there. If they can't be loaded, the next answer tries again
  async function drawSigns({ joint }) {
    if (signsFor === joint) return;
    signsFor = joint;
    const urgent = (await openSigns()).find(({ joints }) => joints.includes(joint));
    if (signsFor !== joint) return;
    calls.hidden = !urgent;
    if (urgent) fill(calls, el("summary", {}, t`After the operation: when to call 999 or 111`), signs(urgent));
    else signsFor = null;
  }

  // What could be sown then stands beside the first cards of this desk, and comes along with them. It is one thing more:
  // where it can't be loaded, nothing else is missing.
  let garden = null,
    opening = null,
    now = null;
  const openGarden = () =>
    (opening ??= import("./sowing.js").then(
      ({ sowing }) => {
        garden = sowing(page);
        garden.draw(now);
      },
      () => {
        opening = null;
      },
    ));

  const { draw: drawCards } = shelf(page, "recovery", async (question, cards, fold) => {
    theirs.hidden = cards.length === 0;
    if (theirs.hidden) return;
    const steps = [...cards].sort((one, other) => ORDER.indexOf(one.when) - ORDER.indexOf(other.when));
    const row = fill(
      el("div", { class: "weeks" }),
      steps.map((card) => recoveryCard(card, { fold, hasAi: agents.mode !== "none" })),
    );
    fill(list, row);
    if (!garden) await openGarden();
    if (!garden) return;
    row.append(garden.beside(steps));
    list.append(garden.bed);
  });
  return {
    element,
    draw(answer) {
      now = answer;
      garden?.draw(answer);
      drawCards(answer);
      drawSigns(answer.question);
    },
  };
}
