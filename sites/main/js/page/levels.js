// "How easily?", "How often?": all the answers people could give, each as a line of the same hundred,
// and how many did better than before their own operation.

import { sayChange } from "../../count/sentences.js";
import { othersOf } from "../../kit/lib/layout.js";
import { el, fill, onResize } from "../../ui/dom.js";
import { curly } from "../../ui/parts.js";
import { t, together } from "../../ui/translate.js";
import { line } from "./figures.js";
import { told } from "./wording.js";

export function levels(page) {
  const { visit } = page;
  const rows = el("ol", { class: "levels", role: "list", "aria-label": t`Of 100 people` });
  const counts = el("p", { class: "t-lead" });
  const better = el("p", { class: "t-head" });
  const element = el(
    "section",
    { class: "part", id: "levels" },
    el("h2", { class: "t-title", tabindex: "-1" }),
    counts,
    rows,
    better,
  );
  let last = null,
    drawnFor = ""; // what stands there, and for which width and size of letters
  const widthNow = () => `${rows.clientWidth} ${getComputedStyle(document.documentElement).fontSize}`;

  /** Each one's answer next to their own from before. It is counted only for a group with enough people. */
  function change(question, group) {
    const { everyone, steps, chosen } = visit.count.answer(question.id, group.match);
    return (steps[chosen] ?? everyone).people === group.people
      ? sayChange(question, visit.count.change(question.id, group.match))
      : [];
  }

  function draw({ question, counted, said }) {
    last = { question, counted, said };
    drawnFor = widthNow();
    fill(element.querySelector("h2"), told(question));
    fill(counts, curly(said.counts));
    fill(better, together(...change(question, counted)));
    const widest = Math.max(...counted.hundred);
    // The longest line, its number and the words before it share the width. The last person needs more than the others.
    const wide = rows.clientWidth > 700,
      size = wide ? 62 : 50,
      em = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const room = rows.clientWidth - (wide ? 18.5 * em : 0) - 4.5 * em - 1.2 * size;
    const pitch = Math.min(17, room / widest);
    const almost = othersOf(question)
      .slice(0, -1)
      .flatMap((group) => group.levels); // with more trouble, in the light tone of the picture
    let from = 0;
    fill(
      rows,
      question.answers.map((label, i) => {
        const count = counted.hundred[i],
          level = question.levels[i],
          doing = question.counted.includes(level);
        const people = count > 0 && line(question, { from, count, doing, partly: almost.includes(level), pitch, size });
        from += count;
        return el("li", { class: doing ? "counts" : "" }, el("span", {}, t(label)), people, " ", el("b", {}, count));
      }),
    );
  }

  // The page gets longer and shorter all the time. The people have to be drawn again only when it gets wider or narrower.
  onResize(document.documentElement, () => {
    if (last && element.offsetParent && widthNow() !== drawnFor) draw(last);
  });
  return { element, draw };
}
