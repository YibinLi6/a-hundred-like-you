// The desk's agent on its own page. What an answer is about comes into view, marked.

import { el } from "../../ui/dom.js";
import { mountRequest } from "../../ui/request.js";
import { SETUP_WORDS } from "../../ui/setup.js";
import { HAS_FREE_AI, MAIN_PAGE } from "../../bridge/main-page.js"; // written by build.mjs
import { openDesk } from "../site.js";
import { speak } from "./speak.js";
import { showTogether } from "./together.js";

const WORDS = {
  box: "Ask this desk, in any language",
  boxNarrow: "Ask this desk",
  who: { guide: "This desk", page: "This desk" },
  doing: {
    guide: "The desk is reading what you wrote",
    desk: "The desk is reading what you wrote",
    how_did_it_go: "The desk is looking for the question",
  },
};
/** Whose website it is that this desk asks, by its kind. An address alone tells nobody that. */
const WHOSE = { people: "our own website, where all desks count together" };
/** For the question whether something may go there. */
const REQUEST_WORDS = {
  title: "May this desk send this?",
  from: ["This desk", "on this page"],
  to: ({ name, kind, host }) => [name, WHOSE[kind], host],
};
const ASKED_WORDS = { sites: { whose: ({ whose }) => WHOSE[whose] } };
const INSTEAD = `Ask on A Hundred Like You instead${HAS_FREE_AI ? ": an AI is on there" : ""}`;

export async function openVoice() {
  const agents = await openDesk({ main: `${MAIN_PAGE}/` });
  const { code, catalogue, figures } = agents.outcome;
  const questions = new Map(catalogue.questions.map((question) => [question.id, question]));
  const there = (id) => `${MAIN_PAGE}/#${id}`;
  /** The way to an AI that needs no key. The hospital goes along behind the "#", which no server gets to see. */
  const toAnAi = (look) => el("a", { class: look, href: there(`hospital=${code.toLowerCase()}`) }, INSTEAD);
  // Where hardly anyone answered, some questions are not on the page. Their joint is.
  const here = (id) => (document.getElementById(id) ? id : questions.get(id).joint);
  const told = new Set(); // the questions that all desks have answered here
  let found = [], together = null;
  agents.on("shown", ({ questions: ids }) => { found = ids; });
  // The figure for everybody comes into view before the visitor is asked about the others.
  agents.on("some", ({ plan, answer, said }) => {
    if (!answer) return goTo(here(plan.shown[0]));
    told.add(plan.ask.text);
    together = showTogether(answer, { said, left: plan.left, there: there(plan.ask.question.id) });
  });
  mountRequest({ agents, words: REQUEST_WORDS });

  const guide = speak({
    agents,
    words: WORDS,
    asked: ASKED_WORDS,
    setup: { now: { ...SETUP_WORDS.now, none: [SETUP_WORDS.now.none, toAnAi("words")] } },
    offersSetup: !HAS_FREE_AI,
    first: firstToAsk(figures),
    card(ref) {
      const question = ref.startsWith(`${code}:`) && questions.get(ref.slice(code.length + 1));
      // The desk's agent says the name of the question itself: "[RVR:knee-kneel] shows how ... went".
      return question ? { title: figures[question.id] ? "This figure" : "England's figure", href: `#${here(question.id)}` } : null;
    },
    onTurn(turn) {
      const [first, ...others] = found, answer = together;
      found = [];
      together = null;
      // The guide has its new height a moment after its words. Until then it could cover the end.
      if (answer) setTimeout(() => answer.scrollIntoView({ block: "nearest" }), 100);
      if (turn.some) {
        // Whoever uses the keyboard goes on at the answer, or at what the bar offers instead of one.
        if ([document.body, guide.element].includes(document.activeElement)) (answer ?? guide.element).focus({ preventScroll: true });
        return waysAfter(turn.some);
      }
      if (first) goTo(here(first));
      return [
        // Without an AI the words may fit two questions, for a knee and for a hip.
        ...(turn.byWords ? others.map(linkTo) : []),
        ...(turn.error?.code === "no-ai" ? [toAnAi("btn small")] : []),
      ];
    },
  });

  function linkTo(id) {
    const { name, joint } = questions.get(id);
    return el("a", { class: "btn small", href: `#${here(id)}` }, `${name}, after a new ${joint}`);
  }

  /** What helps on after a question about some of the people. */
  function waysAfter({ plan, state }) {
    const ask = ({ label, text }) => el("button", { class: "btn small", type: "button", onClick: () => guide.send(text) }, label);
    const look = el("a", { class: "btn small", href: there(plan.shown[0]) }, "Look on A Hundred Like You");
    const isNew = ({ text }) => !told.has(text), ways = plan.ways.filter(isNew);
    const next = (ways.length ? ways : plan.more.filter(isNew).slice(0, 1)).map(ask);
    switch (state) {
      case "answered": return next; // The way there stands next to the answer.
      case "declined": return [look];
      case "failed": return [ask({ label: "Try again", text: plan.ask.text }), look];
      default: return [...(next.length ? next : plan.shown.slice(1).map(linkTo)), look];
    }
  }
}

/**
 * What to ask when one has no idea what to ask: about people that no desk can speak for alone. It is
 * about kneeling, or about socks where only hips are operated on.
 */
const firstToAsk = (figures) => (figures["hip-socks"] && !figures["knee-kneel"] ? "How many people with a disability could put on their own socks?" : "How many women with a disability could kneel?");

/** Shows a question, marked as the one it is about. */
function goTo(id) {
  location.hash = id;
  document.getElementById(id).scrollIntoView();
}
