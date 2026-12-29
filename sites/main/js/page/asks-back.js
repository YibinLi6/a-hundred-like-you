// Our recovery desk asks one thing back: a bubble at the mouth of the one behind it, over what came from there. One tap
// answers, and what a tap sends stands there before. The bubble has its place from the start. So nothing moves when our
// guide has made up its mind, whether it passes the question on or keeps it back (../asked-back.js).

import { QUESTIONS } from "../../agents/asks-back.js";
import { el, fill, label } from "../../ui/dom.js";
import { tell } from "../../ui/ears.js";
import { SPACE, t } from "../../ui/translate.js";
import { sayAskedBack } from "./asking.js";
import { OUT_OF_REACH, wordsOf } from "./letters.js";
import { smooth } from "./wording.js";

/** The bubble of the one question of a visit: { element, draw() }. */
export function bubble(page) {
  const { agents } = page.voice;
  const element = el("div", { class: "bubble", role: "group", tabindex: "-1" });
  let hadDots = false; // then its place stays as high as the question
  let isHeard = false;
  agents.askedBack.isInSight = () => element.offsetHeight > 0;

  const button = (words, look, which) =>
    el(
      "button",
      {
        class: look,
        type: "button",
        "aria-describedby": `${which}-sends`,
        dataset: { careful: "" },
        onClick: () => agents.askedBack.answer(which),
      },
      words,
    );
  const sends = (which, words) => el("span", { id: `${which}-sends` }, words); // whoever comes with the Tab key hears it at the button
  const out = ({ says }) => wordsOf({ request: says, says: t(says) });
  const inTurn = (...sentences) =>
    sentences.filter(Boolean).flatMap((sentence, i) => [i > 0 && SPACE, el("span", {}, sentence)]);

  function draw() {
    const { entry } = agents.askedBack,
      { question, state, isSilent } = entry.asks,
      { asks, yes, no, without } = QUESTIONS[question];
    const isAt = element.contains(document.activeElement),
      heard = t`The recovery desk asks: ${t(asks)}`;
    const says =
      state === "yes" || (state === "no" && no) ? t`Then take this card, too.` : state === "no" ? t(without) : null;
    const whole = () =>
      el(
        "div",
        { class: "question" },
        el("p", { class: "t-sub" }, t(asks)),
        el(
          "p",
          {},
          inTurn(
            isSilent && OUT_OF_REACH.recovery,
            page.whose && smooth(t`Answer for your ${t(page.whose)}.`),
            sends("yes", t`If you say yes, we send only this: ${out(yes)}`),
            sends("no", no ? t`If you say no, we send only this: ${out(no)}` : t`If you say no, nothing is sent.`),
          ),
        ),
        el("div", { class: "row" }, button(t`Yes`, "btn small", "yes"), button(t`No`, "btn small line", "no")),
      );

    hadDots ||= state === "open";
    element.className = `bubble ${state}`;
    label(element, "aria-label", says ?? (state === "asked" ? heard : state === "kept" ? "" : t`One moment.`));
    if (says) fill(element, el("p", { class: "t-sub" }, says));
    else if (state === "kept") fill(element, hadDots && whole(), el("p", {}, sayAskedBack(entry)));
    else
      fill(
        element,
        whole(),
        state !== "asked" &&
          el(
            "p",
            { class: "dots", "aria-hidden": "true" },
            [0, 1, 2].map(() => el("i")),
          ),
      );
    if (isAt) element.focus({ preventScroll: true });
    if (state === "asked" && !isHeard) {
      isHeard = true;
      tell(heard, () => element.offsetHeight > 0 && agents.askedBack.entry.asks.state === "asked");
    }
  }
  return { element, draw };
}
