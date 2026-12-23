// Before anything goes to another site, the visitor reads the whole request, word for word, sees who
// sends it to whom, and decides. This is that question.
//
//   mountRequest({ agents, words, other });
//
// From then on it answers agents.askVisitor. `other` can take over a kind of question the site
// wants to ask in its own way: { hospital: ({ request, signal }) => "allow" | "decline" }.

import { el, fill } from "./dom.js";
import { giver, taker } from "./handover.js";
import { panel } from "./panel.js";

export const REQUEST_WORDS = {
  title: "May the guide send this?",
  from: ["The guide", "on this page"],
  to: (site) => [site.name, "another website", site.host],
  only: "Only these words go there. Everything else you wrote or tapped stays here.",
  send: "Send it",
  decline: "Don't send",
  always: "Send, and don't ask again today",
  action: "May the guide do this?",
  allow: "Do it",
  refuse: "Don't do it",
};

/** A request with more letters than this is set smaller. */
const LONG = 90;

export function mountRequest({ agents, words = {}, other = {} }) {
  const say = { ...REQUEST_WORDS, ...words };
  let answer = null;
  const done = (decision) => {
    answer?.(decision);
    answer = null;
    sheet.close();
  };
  // Closing it with Escape means no.
  const sheet = panel({ name: "request", title: say.title, half: true, close: "", onClose: () => done("decline") });
  const button = (label, decision, look = "btn line") => el("button", { class: look, type: "button", onClick: () => done(decision) }, label);
  const party = ([name, ...where]) => el("p", {}, el("b", { class: "t-label" }, name), where.map((one) => [el("br"), one]));

  function draw({ kind, site, request }) {
    const partner = kind === "partner";
    const words = el("blockquote", { class: request.length > LONG ? "t-head" : "t-say", dir: "auto" }, request);
    fill(sheet.title, partner ? say.title : say.action);
    fill(sheet.body,
      partner
        ? el("div", { class: "handover" },
          el("div", { class: "from" }, giver(), party(say.from)),
          el("div", { class: "slip" }, words, el("p", { class: "t-lead" }, say.only)),
          el("div", { class: "to" }, taker(), party(say.to(site))))
        : words,
      el("div", { class: "row" }, partner
        ? [button(say.send, "allow", "btn"), button(say.decline, "decline"), button(say.always, "always")]
        : [button(say.allow, "allow", "btn"), button(say.refuse, "decline")]));
  }

  agents.askVisitor = (question) => {
    if (other[question.kind]) return other[question.kind](question);
    if (question.signal?.aborted) return Promise.resolve("decline");
    return new Promise((resolve) => {
      answer = resolve;
      question.signal?.addEventListener("abort", () => done("decline"), { once: true });
      draw(question);
      sheet.open();
    });
  };
}
