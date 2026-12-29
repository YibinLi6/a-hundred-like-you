// The recovery desk's agent on its own page. After an answer the card it is about comes into view, and once in a visit the
// desk asks something back. All its cards are here, so for that answer nobody has to look for one.

import { QUESTIONS } from "../../agents/asks-back.js";
import { el } from "../../ui/dom.js";
import { t } from "../../ui/translate.js";
import { HAS_FREE_AI } from "../../bridge/main-page.js"; // written by build.mjs
import { openDesk } from "../site.js";
import { unfold } from "./fold.js";
import { pageIn, speakLikeThePage, wordsIn } from "./language.js";
import { isOnPhone, speak } from "./speak.js";

const WORDS = {
  box: t`Ask about the first weeks, such as “When can I drive?”`,
  boxNarrow: t`Ask about these weeks`,
  who: { guide: t`The recovery desk` },
  doing: {
    guide: t`The recovery desk is reading what you wrote`,
    recovery_desk: t`The recovery desk is reading what you wrote`,
    first_weeks: t`The recovery desk is looking through its cards`,
  },
};

export async function openVoice() {
  const [agents] = await Promise.all([
    openDesk({ hasFreeAi: HAS_FREE_AI, language: document.documentElement.lang, wordsIn }),
    speakLikeThePage(),
  ]);
  let found = [],
    hasAsked = false;
  agents.on("shown", ({ cards }) => {
    found = cards;
  });

  function leadTo(ref) {
    const writing = document.activeElement;
    location.hash = ref; // marks it
    writing.focus({ preventScroll: true }); // Chrome takes the focus away with every new address
    unfold(ref); // also when it was marked before, and folded since
    document.getElementById(ref).scrollIntoView();
  }

  /** What the desk asks back, in the language of its answer, with a button for a yes and one for a no. */
  function asksBack() {
    if (!agents.question || hasAsked) return null;
    const { asks, yes, no, without } = QUESTIONS[agents.question],
      say = (text) => agents.inTheirs(text);
    if (say(asks) === asks && (agents.language?.code ?? "en") !== "en") return null; // we have no words in their language
    hasAsked = true;
    const button = (words, answer) =>
      el(
        "button",
        {
          class: "btn small",
          type: "button",
          onClick: () => {
            if (answer) {
              leadTo(answer.card);
              document.querySelector(`#${answer.card} summary`).focus({ preventScroll: true }); // the button is about to go, and whoever listens is at the card then
            }
            guide.say(say(answer ? "Then take this card, too." : without));
          },
        },
        say(words),
      );
    agents.note(say(asks));
    return el(
      "div",
      { class: "asks-back", role: "group", "aria-labelledby": "asks-back" },
      el("p", { id: "asks-back" }, say(asks)),
      button("Yes", yes),
      button("No", no),
    );
  }

  const guide = speak({
    agents,
    words: WORDS,
    card(ref) {
      const card = agents.cards.find((card) => card.ref === ref);
      return card ? { title: agents.inTheirs(card.title), href: `#${ref}` } : null;
    },
    onTurn(turn) {
      const [first, ...others] = found;
      found = [];
      if (turn.stopped || !first) return [];
      leadTo(first.ref);
      const translated = pageIn(agents.language?.code, first.ref);
      const question = translated ? null : asksBack(); // in their own language they can be asked there
      if (question && isOnPhone()) return [question]; // there is no room for more
      // An answer in words has links to the other cards already.
      const more = turn.byWords
        ? others.map(({ ref, title }) => el("a", { class: "btn small", href: `#${ref}` }, agents.inTheirs(title)))
        : [];
      return [question, translated, ...more];
    },
  });
}
