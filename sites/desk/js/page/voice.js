// The desk's agent on its own page. What an answer is about comes into view, marked, and what one can
// do next stands on buttons.

import { el } from "../../ui/dom.js";
import { mountRequest } from "../../ui/request.js";
import { SETUP_WORDS } from "../../ui/setup.js";
import { HAS_FREE_AI, SITES } from "../../bridge/sites.js"; // written by build.mjs
import { openDesk } from "../site.js";
import { unfold } from "./fold.js";
import { isOnPhone, speak } from "./speak.js";
import { showTogether } from "./together.js";

const WORDS = {
  box: "Ask this desk, such as “How many could kneel?”",
  boxNarrow: "Ask this desk",
  who: { guide: "This desk", page: "This desk" },
  doing: {
    guide: "The desk is reading what you wrote",
    desk: "The desk is reading what you wrote",
    how_did_it_go: "The desk is looking for the question",
  },
};
/** Whose website it is that this desk asks, by its kind. An address alone tells nobody that. */
const WHOSE = {
  people: "our own website, which adds up all the hospitals",
  recovery: "our own website, for the first weeks",
  evidence: "our own website, with what research found",
};
/** For the question whether something may go there. */
const REQUEST_WORDS = {
  title: "May this desk send this?",
  from: ["This desk", "on this page"],
  to: ({ name, kind, host }) => [name, WHOSE[kind], host],
};
const ASKED_WORDS = { sites: { whose: ({ whose }) => WHOSE[whose] } };
const INSTEAD = `Ask on A Hundred Like You instead${HAS_FREE_AI ? ": an AI is on there" : ""}`,
  INSTEAD_SHORT = "On A Hundred Like You";
/** Where an answer stands, and where one can look when there is none. */
const THERE = {
  main: { read: "Look on A Hundred Like You", look: "Look on A Hundred Like You" },
  recovery: { read: "Read it at the recovery desk", look: "Look at the recovery desk" },
  evidence: { read: "Read it at the evidence desk", look: "Look at the evidence desk" },
};

export async function openVoice() {
  const agents = await openDesk({ sites: SITES });
  const { code, catalogue, figures } = agents.outcome;
  const questions = new Map(catalogue.questions.map((question) => [question.id, question]));
  /** This hospital, for the main page. It goes along behind the "#", which no server gets to see. */
  const thisHospital = `#hospital=${code.toLowerCase()}`;
  const onMainPage = (people) => `${SITES.main}/${people}`;
  const told = new Set(); // the questions that all desks have answered here
  let found = [],
    together = null;
  agents.on("shown", ({ questions: ids }) => {
    found = ids;
  });
  // The figure for everybody comes into view before the visitor is asked about the others.
  agents.on("some", ({ plan, answer, said }) => {
    if (!answer) return goTo(plan.shown[0]);
    told.add(plan.ask.text);
    together = showTogether(answer, { said, left: plan.left, there: onMainPage(`#${plan.ask.question.id}`) });
  });
  mountRequest({ agents, words: REQUEST_WORDS });

  const guide = speak({
    agents,
    words: WORDS,
    asked: ASKED_WORDS,
    setup: {
      now: {
        ...SETUP_WORDS.now,
        none: [SETUP_WORDS.now.none, el("a", { class: "words", href: onMainPage(thisHospital) }, INSTEAD)],
      },
    },
    offersSetup: !HAS_FREE_AI,
    first: firstToAsk(figures),
    card(ref) {
      const question = ref.startsWith(`${code}:`) && questions.get(ref.slice(code.length + 1));
      // The desk's agent says the name of the question itself: "[RVR:knee-kneel] shows how ... went".
      return question
        ? { title: figures[question.id] ? "This figure" : "England's figure", href: `#${question.id}` }
        : null;
    },
    onTurn(turn) {
      const [first] = found,
        block = together;
      found = [];
      together = null;
      if (turn.stopped) return [];
      // The guide has its new height a moment after its words. Until then it could cover the end.
      if (block) setTimeout(() => block.scrollIntoView({ block: "nearest" }), 100);
      else if (!turn.asked && (turn.answer?.place ?? first)) goTo(turn.answer?.place ?? first);
      // Whoever uses the keyboard goes on at the answer, or at what the bar offers next.
      if (turn.asked && [document.body, guide.element].includes(document.activeElement))
        (block ?? guide.element).focus({ preventScroll: true });
      return waysAfter(turn).map(button);
    },
  });

  /** What helps on after an answer, as in answers.js. */
  function waysAfter({ answer, asked, error }) {
    const isNew = ({ text }) => !told.has(text),
      { ways = [], more = [], shown = [] } = answer ?? {};
    const questionsLeft = ways.filter((way) => way.text && isNew(way)),
      others = ways.filter((way) => !way.text);
    // An AI may see that it is about some of the people where our word lists don't.
    const toAll =
      answer?.ask && !asked && isNew(answer.ask) ? [{ label: "Ask A Hundred Like You", text: answer.ask.text }] : [];
    const next = [...toAll, ...(questionsLeft.length ? questionsLeft : more.filter(isNew).slice(0, 1)), ...others];
    if (error?.code === "no-ai")
      return [
        ...next.filter(({ people }) => people !== thisHospital),
        { label: INSTEAD, short: INSTEAD_SHORT, people: thisHospital },
      ];
    if (!asked) return next;
    const { who, request, state, url } = asked,
      { read, look } = THERE[who];
    const there =
      who === "main"
        ? { label: look, people: shown.length ? `#${shown[0]}` : "" }
        : { label: url ? read : look, url: url ?? `${SITES[who]}/` };
    switch (state) {
      case "answered":
        return who === "main" && answer ? next : [there]; // The way to the main page stands next to the answer.
      case "failed":
        return [{ label: "Try again", ...(who === "main" ? { text: request } : { desk: who, request }) }, there];
      default:
        return [there];
    }
  }

  // What reads a question is large. It comes, all at once, when somebody turns to the bar, or while the
  // first question stands there on its button: on a slow phone they would wait for it otherwise.
  const load = () => document.head.append(document.getElementById("reads").content);
  for (const turned of ["pointerover", "pointerdown", "focusin"])
    guide.element.addEventListener(turned, load, { once: true });
  let soon = 0;
  new IntersectionObserver((changes) => {
    clearTimeout(soon);
    if (changes.at(-1).isIntersecting) soon = setTimeout(load, 500); // An address may lead further down, and then the button goes.
  }).observe(guide.element.querySelector(".to-begin"));

  function button({ short, text, place, url, people, desk, request, ...way }) {
    const label = isOnPhone() && short ? short : way.label;
    if (text)
      return el(
        "button",
        { class: "btn small", type: "button", onClick: () => guide.send(text, { byButton: true }) },
        label,
      );
    if (desk)
      return el(
        "button",
        {
          class: "btn small",
          type: "button",
          onClick: () =>
            guide.send(request, {
              byButton: true,
              with: (words, options) => agents.send(words, { ...options, to: desk }),
            }),
        },
        label,
      );
    return el("a", { class: "btn small", href: place ? `#${place}` : (url ?? onMainPage(people)) }, label);
  }
}

/**
 * What to ask when one has no idea what to ask: about people that no desk can speak for alone. It is
 * about kneeling, or about socks where only hips are operated on.
 */
const firstToAsk = (figures) =>
  figures["hip-socks"] && !figures["knee-kneel"]
    ? "How many people with a disability could put on their own socks?"
    : "How many women with a disability could kneel?";

/** Shows a part of the page, marked as what the answer is about. A question unfolds. */
function goTo(id) {
  const writing = document.activeElement;
  unfold(id);
  location.hash = id;
  writing.focus({ preventScroll: true }); // Chrome takes the focus away with every new address
  document.getElementById(id).scrollIntoView();
}
