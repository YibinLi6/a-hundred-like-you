// Before anything goes to another site, the visitor reads the whole request, word for word, sees who
// sends it to whom, and decides. This is that question.
//
//   mountRequest({ agents, words, other });
//
// From then on it answers agents.askVisitor. A question to another site may bring a `title` of its own,
// and a sentence that says `why` it is asked. The answer is "allow", "decline" or "another": the visitor
// means another site than this one. A yes is for these words alone, because nobody can say yes to the next
// ones before they have read them. `other` can take over a kind of question the site wants to ask in its
// own way: { hospital: ({ request, signal }) => "allow" | "decline" }.

import { el, fill } from "./dom.js";
import { CLERKS, giver, taker } from "./handover.js";
import { panel } from "./panel.js";
import { readOn } from "./read-on.js";
import { langOf, t } from "./translate.js";

export const REQUEST_WORDS = {
  title: t`May the guide send this?`,
  from: [t`The guide`, t`on this page`],
  /** Who gets the words, whose website that is, and its address. */
  to: (site) => [site.name, t`somebody else's website`, site.host],
  /** Next to a site that we only took from the visitor's words (site.guessed). */
  another: t`Not this one`,
  only: t`We send these words and nothing else.`,
  send: t`Send it`,
  decline: t`Don't send`,
  action: t`May the guide do this?`,
  allow: t`Do it`,
  refuse: t`Don't do it`,
};

/** The more characters a request has, the smaller it is set, so that the buttons below it stay in the window. */
const sizeOf = ({ length }) => (length > 140 ? "t-label" : length > 90 ? "t-head" : "t-say");
// Two questions in a row look like one that did not take the answer, and a double click would
// answer both. So the panel is gone for a moment in between.
const BETWEEN = 600; // ms

export function mountRequest({ agents, words = {}, other = {} }) {
  const say = { ...REQUEST_WORDS, ...words };
  let decision, answer;
  // The answer goes out when the browser reports the panel closed. An agent that had it sooner could
  // put its next question first, and the late report would then answer that one, unseen.
  const sheet = panel({ name: "request", title: say.title, half: true, close: "", onClose: () => answer(decision) });
  sheet.element.setAttribute("aria-describedby", "request-why request-words request-to"); // so a screen reader says what goes to whom
  const reading = readOn(sheet.element, sheet.body, "#request-words, #request-to");
  const decide = (chosen) => {
    decision = chosen;
    sheet.close();
  };
  const button = (label, chosen, look = "btn line") =>
    el("button", { class: look, type: "button", dataset: { careful: "" }, onClick: () => decide(chosen) }, label);
  const party = ([name, whose, address], { id = null, more = null } = {}) =>
    el(
      "p",
      {},
      el(
        "span",
        { id },
        el("b", { class: "t-label" }, name),
        el("br"),
        whose,
        address && [el("br"), el("span", { class: "address" }, address)],
      ),
      more && [el("br"), more],
    );

  function draw({ kind, site, request, title, why }) {
    const partner = kind === "partner";
    const words = el(
      "blockquote",
      { class: sizeOf(request), id: "request-words", dir: "auto", lang: langOf(request) },
      request,
    );
    fill(sheet.title, partner ? (title ?? say.title) : say.action);
    fill(
      sheet.body,
      why && el("p", { class: "t-lead", id: "request-why" }, why),
      partner
        ? el(
            "div",
            { class: "handover" },
            el("div", { class: "from" }, giver(), party(say.from)),
            el("div", { class: "slip" }, words, el("p", { class: "t-lead" }, say.only)),
            el(
              "div",
              { class: "to" },
              taker({ who: CLERKS[site.kind], ...(site.kind === "partner" && { desk: null }) }),
              party(say.to(site), { id: "request-to", more: site.guessed && button(say.another, "another", "words") }),
            ),
          )
        : words,
      el(
        "div",
        { class: "row yes-no" },
        reading.place(button(partner ? say.send : say.allow, "allow", "btn")),
        button(partner ? say.decline : say.refuse, "decline"),
      ),
    );
  }

  function put(question) {
    if (question.signal?.aborted) return "decline";
    question.signal?.addEventListener("abort", () => sheet.close(), { once: true });
    draw(question);
    decision = "decline"; // closing it with Escape means no
    sheet.open();
    reading.look();
    return new Promise((resolve) => {
      answer = resolve;
    });
  }

  const pause = () => new Promise((go) => setTimeout(go, BETWEEN));
  let before = Promise.resolve(); // the question before the next one, and the moment after it
  agents.askVisitor = (question) => {
    if (other[question.kind]) return other[question.kind](question);
    const answered = before.then(() => put(question));
    before = answered.then(pause, pause);
    return answered;
  };
}
