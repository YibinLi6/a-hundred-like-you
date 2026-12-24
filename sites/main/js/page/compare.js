// "Why 12 and not 30?": the figure on the stage, counted again for other people. Here is what the answer needs of that from
// the beginning: its place right below the hundred, the quiet link to it in the first look, and the group that a tap on
// one of its rows has put on the stage. The rows come when somebody is near, or when the guide has counted (compared.js).

import { CLOSE, sayNumber } from "../../count/sentences.js";
import { ofHundred } from "../../kit/lib/answer.js";
import { calm, el, fill } from "../../ui/dom.js";
import { t } from "../../ui/translate.js";
import { forWhom, fromMe } from "./wording.js";

/** What this part begins with: why, or how it was at each age for whoever has told us nothing about themselves. */
export function firstTitle(page, { answer, step }) {
  const mine = answer.steps[step], { everyone } = answer;
  if (!mine) return fromMe(t`What was it at my age?`, page.whose);
  const isClose = Math.abs(ofHundred(mine.share) - ofHundred(everyone.share)) <= CLOSE;
  return isClose ? t`How was it for others?` : t`Why ${sayNumber(mine.share)} and not ${sayNumber(everyone.share)}?`;
}

/** `draw` draws the whole answer anew, and `toPart` goes to one of its parts. */
export function compare(page, { draw, toPart }) {
  const { visit } = page;
  const title = el("h2", { class: "t-title", tabindex: "-1" }), body = el("div", { class: "compared" });
  const element = el("section", { class: "part", id: "compare" }, title, body);
  const link = el("button", { class: "words", type: "button", onClick: () => toPart("compare") });
  let question = null; // the one that is on the stage
  let staged = null; // the other people who are on the stage: { step, said }
  let rows = null, coming = null;

  /** Puts a group of other people on the stage, or takes them off again. What the visitor said about themselves stays as it is. */
  function stage(group) {
    staged = group;
    draw();
    scrollTo({ top: 0, behavior: calm() ? "instant" : "smooth" });
    document.getElementById("answer-title").focus({ preventScroll: true });
  }

  /** Draws the rows. The first time this fetches what that needs, and after a failure the next call tries again. */
  async function show() {
    coming ??= Promise.all([import("./compared.js"), visit.compared()]).then(([{ compared }]) => compared(page, { title, body, stage }));
    try {
      rows = await coming;
      await rows.draw(question, staged);
    } catch {
      coming = rows = null; // the next call begins anew
      body.removeAttribute("aria-busy");
      fill(body, el("p", {}, t`These figures can't be loaded right now. Check your connection.`, " ", el("button", { class: "words", type: "button", onClick: show }, t`Try again`)));
    }
  }

  const near = new IntersectionObserver((entries) => {
    if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
    near.disconnect();
    show();
  }, { rootMargin: "50%" });
  near.observe(element);

  visit.on("change", ({ what, byGuide }) => {
    if (what !== "comparison" || !question || !element.offsetParent) return;
    show();
    if (byGuide) element.scrollIntoView({ behavior: calm() ? "instant" : "smooth", block: "start" });
  });

  return {
    element,
    link,
    draw(all) {
      question = all.question;
      const first = firstTitle(page, visit.shown(question.id));
      fill(link, el("span", {}, first));
      if (rows) show();
      else fill(title, first);
    },
    /** The other people who are on the stage, or null for people like the visitor and everyone. */
    get onStage() {
      return staged;
    },
    /** The way back from them to whom the visitor has chosen on the switch, or nothing. */
    get back() {
      if (!staged) return null;
      const isEveryone = visit.shown(question.id).group === "everyone";
      return el("button", { class: "words way-back", type: "button", onClick: () => stage(null) }, el("span", {}, isEveryone ? t`Back to everyone` : forWhom(t`Back to people like you`, page.whose)));
    },
    leave() {
      staged = null;
    },
  };
}
