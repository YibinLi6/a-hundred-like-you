// "Counted from 6,457 women with a disability who could not kneel down ...": the sentence that says who
// was counted. What it takes from the visitor is on a slip. A tap on it opens the answers to that
// question, so that somebody who hesitated between two can try the other and watch the hundred change.

import { groupOf } from "../../count/sentences.js";
import { calm, el, fill } from "../../ui/dom.js";
import { SPACE, t } from "../../ui/translate.js";
import { since } from "../since.js";
import { noteBelow } from "./notes.js";
import { inTwo, lower, smooth } from "./wording.js";

/** The answers keep this distance from the edge of the window, and nearly touch the sentence. In pixels. */
const EDGE = 12,
  BELOW = 6;
/** Phrases of fewer letters than this stay on one line. */
const SHORT = 16;

/** The name under which a visit keeps what somebody tapped about a trait. */
export const nameOf = (question, trait) => (trait === "now" ? `now:${question.id}` : trait);

/** What the visitor has said that the count of a question uses, such as { now: "0", disability: "yes" }. */
export function toldBy(visit, question) {
  return Object.fromEntries(
    question.traits.map((trait) => [trait, visit.tapped(nameOf(question, trait))]).filter(([, value]) => value),
  );
}

/**
 * Who is like the visitor, in so few words that they stand beside the number on a phone: "women with a disability who
 * started out the same". The sentence below the people says how they started out. Null while nothing is known.
 */
export function inShort(question, { match: { now, anxious, long, ...are } }) {
  const began = Boolean(now || anxious || long),
    people = groupOf(question, { match: are }).with(({ text }) => text);
  if (!began && Object.keys(are).length === 0) return null;
  return began ? t`${people} who started out the same` : people;
}

/** What the visitor was asked about a trait, with all the answers to choose from. */
function asked({ traits }, question, trait, whose) {
  if (trait === "now")
    return {
      ...inTwo(question.nowQuestion),
      answers: question.answers.map((label, level) => ({ value: question.levels[level], label: t(label) })),
    };
  const { ask, note, list, bins, answers } = traits[trait];
  const names =
    list &&
    t(
      `${list.map((_, i) => `{${i + 1}}`).join("; ")}.`,
      ...list.map((item, i) => (i === 0 ? t(item) : lower(t(item)))),
    );
  return {
    ask: t(ask),
    rest: noteBelow(trait, note, whose) || names,
    answers: bins
      .filter((value) => Object.hasOwn(answers, value))
      .map((value) => ({ value, label: t(answers[value]) })),
  };
}

/**
 * `onTry` hears of a new answer: (name, value) as Visit.tap takes them. It resolves when it is on stage.
 * `id` tells apart the views that have such a sentence.
 */
export function whom(page, { id, onTry }) {
  const { visit } = page;
  const sentence = el("p", { class: "whom", tabindex: "-1" });
  const hint = el("p", { class: "hint" });
  const title = el("p", { class: "t-sub", id: `${id}-tries` });
  const rest = el("p");
  const ballot = el("div", { class: "ballot", role: "group", "aria-labelledby": title.id });
  // What lies behind it can't be used meanwhile. Escape closes it, and so does a tap next to it.
  const tries = el(
    "dialog",
    {
      class: "tries",
      "aria-labelledby": title.id,
      onClick: ({ target }) => {
        if (target === tries) tries.close();
      },
    },
    el(
      "div",
      {},
      title,
      rest,
      ballot,
      el("button", { class: "words", type: "button", onClick: () => tries.close() }, t`Close`),
    ),
  );
  const element = el("div", {}, sentence, hint, tries);
  let question = null;

  /** Below the sentence, which stays readable, with its words on the same line, and never out of the window. */
  function place() {
    const { left, bottom } = sentence.getBoundingClientRect(),
      { paddingInlineStart: inset } = getComputedStyle(tries.firstElementChild);
    tries.style.setProperty(
      "--x",
      `${Math.max(EDGE, Math.min(left - parseFloat(inset), innerWidth - tries.offsetWidth - EDGE))}px`,
    );
    tries.style.setProperty(
      "--y",
      `${Math.max(EDGE, Math.min(bottom + BELOW, innerHeight - tries.offsetHeight - EDGE))}px`,
    );
  }
  addEventListener("resize", () => {
    if (tries.open) place();
  }); // somebody turns their tablet

  function open(trait) {
    const name = nameOf(question, trait),
      { ask, rest: more, answers } = asked(visit.catalogue, question, trait, page.whose);
    fill(title, ask);
    fill(rest, page.whose && [smooth(t`Answer for your ${t(page.whose)}.`), SPACE], more);
    rest.hidden = !rest.textContent;
    fill(
      ballot,
      answers.map(({ value, label }) =>
        el(
          "button",
          {
            type: "button",
            "aria-pressed": String(visit.tapped(name) === value),
            onClick: () => choose(trait, name, value),
          },
          label,
        ),
      ),
    );
    tries.showModal();
    place();
    (ballot.querySelector('[aria-pressed="true"]') ?? ballot.firstElementChild).focus({ preventScroll: true });
  }

  async function choose(trait, name, value) {
    const isStill = since(() => page.places.now);
    tries.close();
    if (visit.tapped(name) !== value) await onTry(name, value);
    if (!isStill()) return;
    // On a phone the figure is above the sentence, and what has changed is worth seeing.
    scrollTo({ top: 0, behavior: calm() ? "instant" : "smooth" });
    // The sentence is a new one. When too few people gave this answer, the phrase is not in it.
    (sentence.querySelector(`[data-trait="${trait}"]`) ?? sentence).focus({ preventScroll: true });
  }

  /** A phrase is a word of the sentence, so it is no real button. Whoever only hears "women, button" can't know what it is for. */
  function phrase({ trait, text }) {
    const act = () => open(trait);
    return el(
      "span",
      {
        class: text.length < SHORT && "short",
        role: "button",
        tabindex: "0",
        "aria-haspopup": "dialog",
        "aria-label": t`${text}, change this`,
        dataset: { trait },
        onClick: act,
        onKeydown: (event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          act();
        },
      },
      text,
    );
  }

  return {
    element,
    /** `too` gives what else can be tapped there, for a question. */
    draw(now, { from }, too = () => null) {
      question = now;
      fill(sentence, from && from.with(phrase));
      const other = too(now);
      fill(
        hint,
        page.whose ? t`Not quite right? Tap to change it.` : t`Not quite you? Tap to change it.`,
        other && [SPACE, other],
      );
      hint.hidden = !sentence.querySelector("[data-trait]");
    },
    close() {
      tries.close();
    },
  };
}
