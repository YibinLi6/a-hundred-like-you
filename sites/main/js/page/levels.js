// "How easily?", "How often?": all the answers people could give, each as a line of the same hundred.

import { el, fill } from "../../ui/dom.js";
import { curly } from "../../ui/parts.js";
import { line } from "./figures.js";
import { told } from "./wording.js";

export function levels() {
  const rows = el("ol", { class: "levels" });
  const counts = el("p", { class: "t-lead" });
  const element = el("section", { class: "part", id: "levels" }, el("h2", { class: "t-title", tabindex: "-1" }), counts, rows);
  let last = null;

  function draw({ question, counted, said }) {
    last = { question, counted, said };
    fill(element.querySelector("h2"), told(question));
    fill(counts, curly(said.counts));
    const widest = Math.max(...counted.hundred);
    // The longest line, its number and the words before it share the width. The last person needs more than the others.
    const wide = rows.clientWidth > 700, size = wide ? 62 : 50, em = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const room = rows.clientWidth - (wide ? 18.5 * em : 0) - 4.5 * em - 1.2 * size;
    const pitch = Math.min(17, room / widest);
    let from = 0;
    fill(rows, question.answers.map((label, level) => {
      const count = counted.hundred[level], doing = question.counted.includes(question.levels[level]);
      const people = count > 0 && line(question, { from, count, doing, pitch, size });
      from += count;
      return el("li", { class: doing ? "counts" : "" }, el("span", {}, label), people, " ", el("b", {}, count));
    }));
  }

  new ResizeObserver(() => { if (last && element.offsetParent) draw(last); }).observe(document.documentElement);
  return { element, draw };
}
