// The desk's agent on its own page. What an answer is about comes into view, marked.

import { el } from "../../ui/dom.js";
import { openDesk } from "../site.js";
import { speak } from "./speak.js";

const WORDS = {
  box: "Ask this desk, in any language",
  boxNarrow: "Ask this desk",
  who: { guide: "This desk" },
  doing: {
    guide: "The desk is reading what you wrote",
    desk: "The desk is reading what you wrote",
    how_did_it_go: "The desk is looking for the question",
  },
};

export async function openVoice() {
  const agents = await openDesk();
  const { code, catalogue, figures } = agents.outcome;
  const questions = new Map(catalogue.questions.map((question) => [question.id, question]));
  let found = [];
  agents.on("shown", ({ questions: ids }) => { found = ids; });

  speak({
    agents,
    words: WORDS,
    card(ref) {
      const question = ref.startsWith(`${code}:`) && questions.get(ref.slice(code.length + 1));
      // The desk's agent says the name of the question itself: "[RVR:knee-kneel] shows how ... went".
      return question ? { title: figures[question.id] ? "This figure" : "England's figure", href: `#${question.id}` } : null;
    },
    onTurn(turn) {
      const [first, ...others] = found;
      found = [];
      if (!first) return [];
      location.hash = first; // marks it as the one in question
      document.getElementById(first).scrollIntoView();
      // Without an AI the words may fit two questions, for a knee and for a hip.
      return turn.byWords ? others.map((id) => el("a", { class: "btn small", href: `#${id}` }, `${questions.get(id).name}, after a new ${questions.get(id).joint}`)) : [];
    },
  });
}
