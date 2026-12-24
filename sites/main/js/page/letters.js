// Letters to our two other websites that wait on the page for a yes: the exact words, held out to those behind
// their desks. It is the first half of the picture in found.js. One tap sends the words, so nobody is asked a second
// time, and what comes back takes their place.

import { reaching } from "../../ui/handover.js";
import { el, fill } from "../../ui/dom.js";
import { ENGLISH, SPACE, spokenNow, t } from "../../ui/translate.js";
import { nameOf, whileAsking } from "./asking.js";
import { deskOf } from "./desk.js";

/** What goes out. The desks read English. Whoever reads another language has to know what the words mean before they go. */
export const wordsOf = ({ request, says }) => (spokenNow() === ENGLISH ? el("q", {}, request)
  : [el("q", {}, says), SPACE, el("span", { class: "sent" }, t`It goes out in English:`, SPACE, el("q", { lang: ENGLISH.code }, request))]);

const ASK = { evidence: t`Ask the evidence desk`, recovery: t`Ask the recovery desk` };
const OUT_OF_REACH = { evidence: t`The evidence desk can't be reached right now.`, recovery: t`The recovery desk can't be reached right now.` };

/**
 * agents    the agents of the visit
 * ask       (ids) => sends these words. The promise settles when there is an answer, or none will come
 * onAsk     () => hears that somebody has said yes. The button they were at is gone
 * onAnswer  () => hears when that is over, and draws what there is by then
 */
export function letters({ agents, ask, onAsk, onAnswer }) {
  const picture = el("div", { class: "given waits" }), foot = el("div", { class: "row" });
  const element = el("div", { class: "letters" }, picture, foot);
  const button = el("button", { class: "btn", type: "button", onClick: send });
  let open = []; // the letters that can be read there: [[{ id, request, says, site }, …], …], one for each desk
  let asked = []; // the ids of those that were sent last. One that is still open got no answer
  let isAsking = false;

  async function send() {
    const offers = open.flat();
    isAsking = true;
    asked = offers.map(({ id }) => id);
    fill(foot, el("p", { class: "t-label" }, whileAsking(offers), t`.`));
    onAsk();
    const { stopped } = await ask(asked);
    isAsking = false;
    if (stopped) asked = [];
    onAnswer();
  }

  // While the guide has something else to ask, nothing more can go out.
  agents.on("change", ({ busy }) => { if (busy !== undefined) button.disabled = busy; });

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
      const desks = open.map(([{ site }]) => site.kind), missing = desks.filter((_, i) => open[i].some(({ id }) => asked.includes(id)));
      fill(picture, el("div", { class: "visitor" }, reaching({ colours })), el("div", { class: "over" }, open.map((letter) => {
        const [{ site }] = letter;
        return deskOf({ kind: site.kind, name: nameOf(site), url: site.url }, { colours, title: "p" }, el("blockquote", { class: "leaf", dir: "auto" }, letter.map((one) => el("p", {}, wordsOf(one)))));
      })));
      button.disabled = agents.busy;
      fill(button, missing.length > 0 ? t`Try again` : desks.length > 1 ? t`Ask both` : ASK[desks[0]]);
      fill(foot, missing.map((desk) => el("p", { class: "t-label" }, OUT_OF_REACH[desk])), button);
      if (isAtButton) button.focus({ preventScroll: true });
      return element;
    },
  };
}
