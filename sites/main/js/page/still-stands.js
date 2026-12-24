// Beside the page for the appointment: whether the studies behind its questions still stand. CiteGuard can look that up
// after one tap (citeguard.js). For each study there is a small sheet, which gets its tick or its cross.

import { el, fill } from "../../ui/dom.js";
import { tell } from "../../ui/ears.js";
import { t, together } from "../../ui/translate.js";
import { source } from "./cards.js";
import { sayStudies, withdrawnIn } from "./studies-words.js";

const ASK = t`Ask CiteGuard`;
const OUT_OF_REACH = t`CiteGuard can't be reached right now. That says nothing about the studies.`;
const ON_PAPER = t`The page says so, too.`;

const question = (n) => (n === 1 ? t`Has the study behind these questions been withdrawn?` : t`Has one of the ${n} studies behind these questions been withdrawn?`);
const offer = (n) => (n === 1 ? t`CiteGuard, another team's website, can look it up. Only the number of the study goes there.` : t`CiteGuard, another team's website, can look it up. Only the numbers of the studies go there.`);
const askRest = (n) => (n === 1 ? t`Ask about the other one` : t`Ask about the other ${n}`);
const noRest = (n) => (n === 1 ? t`It gave no answer about the other one. That says nothing about it.` : t`It gave no answer about the other ${n}. That says nothing about them.`);

export function stillStands(page) {
  const { visit, citeGuard } = page;
  let cards = []; // those with a question on the paper
  const sheets = el("div", { class: "sheets", "aria-hidden": "true" }), says = el("div", { tabindex: "-1" });
  const button = el("button", { class: "btn line", type: "button", onClick: ask });
  const element = el("section", { class: "still-stands" }, sheets, says, button);

  async function ask() {
    element.style.minHeight = `${element.offsetHeight}px`; // whoever taps twice must not hit what comes up from below
    const asking = citeGuard.ask(sayStudies(visit, cards).open);
    says.focus({ preventScroll: true }); // the button is gone
    tell(t`CiteGuard is looking.`, () => citeGuard.now !== null);
    await asking;
    element.style.minHeight = "";
    const heard = [...says.children].map((one) => one.textContent).join(" ");
    tell(heard, () => !element.closest("[hidden]")); // they may have gone on to another scene
  }

  /** What came from a withdrawn study is off the page. That comes first, and it says why. */
  const sayGone = (gone) => [
    el("p", { class: "t-label gone" }, gone.length === 1 ? t`This study has been withdrawn. Don't rely on it.` : t`These studies have been withdrawn. Don't rely on them.`),
    gone.map((study) => el("p", {}, source(study))),
    el("p", {}, gone.length === 1 ? t`Its question is not on the page any more.` : t`Their questions are not on the page any more.`),
  ];

  function draw() {
    const { now } = citeGuard, gone = withdrawnIn(visit, visit.takenOff), { studies, open, says: none, who, more } = sayStudies(visit, cards), isSilent = citeGuard.isSilentOn(open);
    element.hidden = studies.length + gone.length === 0;
    fill(sheets, [...gone, ...studies].map(({ url }) => {
      const said = visit.saidOf(url) ?? now?.said.get(url);
      return el("span", { class: said && (said.isWithdrawn ? "gone" : "stands") });
    }));
    fill(says, gone.length > 0 && sayGone(gone),
      now ? [el("p", { class: "t-label" }, t`CiteGuard has looked up ${now.done}\u00A0of\u00A0${now.studies.length}.`), el("p", {}, now.doi)]
        : none ? [el("p", { class: "t-label" }, none), el("p", {}, together(who, ...more, ON_PAPER)), isSilent && el("p", {}, noRest(open.length))]
          : studies.length > 0 && [el("p", { class: "t-label" }, question(studies.length)), el("p", {}, isSilent ? OUT_OF_REACH : offer(studies.length))]);
    button.hidden = now !== null || open.length === 0;
    fill(button, none ? askRest(open.length) : ASK);
  }
  citeGuard.onChange(draw);

  return {
    element,
    /** Draws it for the cards that have a question on the paper now. */
    draw(some) {
      cards = some;
      draw();
    },
  };
}
