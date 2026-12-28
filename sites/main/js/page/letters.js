// Letters to our two other websites that wait on the page for a yes: the exact words, held out to those behind
// their desks. It is the first half of the picture in found.js. One tap sends the words, so nobody is asked a second
// time, and what comes back takes their place.

import { reaching } from "../../ui/handover.js";
import { el, fill } from "../../ui/dom.js";
import { ENGLISH, SPACE, spokenNow, t } from "../../ui/translate.js";
import { inWhichLanguage, nameOf, pageOf, whileAsking } from "./asking.js";
import { deskOf } from "./desk.js";

/** What goes out. The desks read English. Whoever reads another language has to know what the words mean before they go. */
export const wordsOf = ({ request, says }) =>
  spokenNow() === ENGLISH
    ? el("q", {}, request)
    : [
        el("q", { class: "whole-words" }, says),
        SPACE,
        el("span", { class: "sent" }, t`It goes out in English:`, SPACE, el("q", { lang: ENGLISH.code }, request)),
      ];

const ASK = { evidence: t`Ask the evidence desk`, recovery: t`Ask the recovery desk` };
export const OUT_OF_REACH = {
  evidence: t`The evidence desk can't be reached right now.`,
  recovery: t`The recovery desk can't be reached right now.`,
};

/**
 * agents    the agents of the visit
 * ask       (ids) => sends these words. The promise settles when there is an answer, or none will come
 * onAsk     () => hears that somebody has said yes. The button they were at is gone
 * onAnswer  () => hears when that is over, and draws what there is by then
 */
export function letters({ agents, ask, onAsk, onAnswer }) {
  const picture = el("div", { class: "given waits" }),
    foot = el("div", { class: "row" });
  const element = el("div", { class: "letters" }, picture, foot);
  const button = el("button", { class: "btn", type: "button", dataset: { careful: "" }, onClick: send });
  let open = []; // the letters that can be read there, one for each desk: [{ id, request, says, site }]
  let asked = []; // the ids of those that were sent last. One that is still open got no answer
  let isAsking = false;

  async function send() {
    isAsking = true;
    asked = open.map(({ id }) => id);
    fill(foot, el("p", { class: "t-label" }, whileAsking(open), t`.`));
    onAsk();
    const { stopped } = await ask(asked);
    isAsking = false;
    if (stopped) asked = [];
    onAnswer();
  }

  // While the guide has something else to ask, nothing more can go out.
  agents.on("change", ({ busy }) => {
    if (busy !== undefined) button.disabled = busy;
  });

  return {
    element,
    /** As long as somebody is being asked, their letters stay as they are. */
    get isAsking() {
      return isAsking;
    },
    /** Draws these letters, in `colours` from desk.js, unless some are on their way. Returns the element. */
    draw(letters, colours) {
      if (isAsking) return element;
      const isAtButton = document.activeElement === button;
      open = letters;
      fill(
        picture,
        el("div", { class: "visitor" }, reaching({ colours })),
        el(
          "div",
          { class: "over" },
          open.map(({ site, ...letter }) =>
            deskOf(
              { kind: site.kind, name: nameOf(site), url: pageOf(site) },
              { colours, title: "p" },
              el("blockquote", { class: "leaf", dir: "auto" }, wordsOf(letter)),
            ),
          ),
        ),
      );
      const missing = open.filter(({ id }) => asked.includes(id)),
        language = inWhichLanguage(open.map(({ site }) => site));
      button.disabled = agents.busy;
      fill(button, missing.length > 0 ? t`Try again` : open.length > 1 ? t`Ask both` : ASK[open[0].site.kind]);
      fill(
        foot,
        [...missing.map(({ site }) => OUT_OF_REACH[site.kind]), language].map(
          (line) => line && el("p", { class: "t-label" }, line),
        ),
        button,
      );
      if (isAtButton) button.focus({ preventScroll: true });
      return element;
    },
  };
}
