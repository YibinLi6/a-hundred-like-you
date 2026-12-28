// What people say before they ask, in the ten languages we have sentences for: "Sorry, one more thing: …"

import { read } from "./source.mjs";

/** By language: { first, asked, next }. first: what may stand before a question. asked: questions, with the desk each is for. */
export const OPENINGS = JSON.parse(read("tests/agents/fixtures/openings.json"));

/** A question right after one of these, the way people type it: "By the way, when can I drive?" */
export const opened = (first, question, code) =>
  first +
  (/[.!?。！？:：]\s*$/.test(first) ? question : question.replace(/^¿?./u, (start) => start.toLocaleLowerCase(code)));
