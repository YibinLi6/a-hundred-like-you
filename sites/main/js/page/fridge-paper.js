// The paper of the page for the fridge: its rows, the lines that come in one after the other, and how large the type can
// be on a printed page. What stands on it is for fridge-page.js to say.

import { calm, el, fill } from "../../ui/dom.js";
import { inRow } from "./fridge-people.js";
import { OTHER_TEAM } from "./fridge-words.js";

/** What a printed page holds without its margins, and the property that says how large the type on it can be. */
const PAPERS = { "--type-a4": ["188mm", "274mm"], "--type-letter": ["193.9mm", "256.5mm"] };
const LARGEST = 13,
  SMALLEST = 6,
  STEP = 0.1; // points

/** Puts nodes into a parent in this order, and nothing else. What was there already is not moved, so that nothing on its way begins again and the focus stays. */
function place(parent, nodes) {
  for (const node of [...parent.childNodes]) if (!nodes.includes(node)) node.remove();
  nodes.forEach((node, i) => {
    if (parent.childNodes[i] !== node) parent.insertBefore(node, parent.childNodes[i] ?? null);
  });
}

/**
 * :param kitchen: the element that the paper hangs in
 * :param section: the scene, whose style says how large the printed type is
 * :param sexOf: a function for whom the people in the rows look like: "woman", "man" or null
 */
export function fridgePaper({ kitchen, section, sexOf }) {
  const title = el("h2", { tabindex: "-1" }),
    about = el("p"),
    note = el("p", { class: "fridge-note" }),
    header = el("header", {}, note, title, about);
  const body = el("div", { class: "rows" }),
    calls = el("div", { class: "fridge-calls" }),
    origin = el("p", { class: "origin" });
  const paper = el("article", { class: "fridge-paper" }, header, body, calls, origin);
  const door = el("div", { class: "fridge-door" }, el("span", { class: "magnet" }), paper);
  const trial = el("div", { class: "fridge-trial", "aria-hidden": "true", inert: true }); // as large as a printed page, and nobody sees it
  const rows = new Map(),
    lines = new Map(); // what is on the paper, by what it is for

  /**
   * :param it: { title, about, note, rows, calls, small }, as fridge-content.js makes it
   * :param news: whose turn it is. Their lines come in from the right, one after the other
   * :param isToCome: whether a line keeps its place only, because its website has not had its turn
   */
  function draw(it, { news = null, isToCome = () => false } = {}) {
    fill(title, it.title);
    fill(about, it.about);
    fill(note, it.note);
    note.hidden = !it.note;
    let coming = 0;
    place(
      body,
      it.rows.map(({ when, time, pose, lines: some, empty }) => {
        const parts = rows.get(when) ?? newRow(when);
        drawPerson(parts, pose);
        fill(parts.time, el("h3", {}, time.title), time.below && el("p", {}, time.below));
        place(parts.list, [
          ...some.map((line) => {
            if (isToCome(line)) return blank(line);
            const isNew = !lines.has(line.id),
              element =
                lines.get(line.id) ??
                el("li", {
                  class: [line.who === "hospitals" && "count", line.tells && "told"].filter(Boolean).join(" ") || null,
                });
            if (isNew) fillLine(element, line);
            lines.set(line.id, element);
            if (isNew && news && !calm()) {
              element.classList.add("comes");
              element.style.setProperty("--nth", coming++);
            }
            return element;
          }),
          ...Array.from({ length: empty }, () => blank()),
        ]);
        return parts.element;
      }),
    );
    const toCall = it.calls.map(([number, signs]) =>
      el("div", {}, el("a", { href: `tel:${number}` }, number), el("p", {}, signs)),
    );
    const inWords = (some) => some.map(({ textContent }) => textContent).join("\n");
    if (inWords(toCall) !== inWords([...calls.children])) fill(calls, toCall); // whoever is at one of the links stays there
    fill(
      origin,
      it.small.with(({ text }) => el("span", {}, text)),
    ); // our address
  }

  /** A line to write on. When somebody will write one that we know already, it is as high as that one, so that nothing jumps. */
  const blank = ({ who, tells = false, text, by } = {}) =>
    el(
      "li",
      {
        class: ["blank", who === "hospitals" && "count", tells && "told"].filter(Boolean).join(" "),
        "aria-hidden": "true",
      },
      el("i"),
      el("p", {}, text),
      el("small", {}, by),
    );

  function newRow(when) {
    const doer = el("div", { class: "doer" }),
      time = el("div", { class: "time" }),
      list = el("ul");
    rows.set(when, {
      element: el("section", { class: "fridge-row" }, doer, time, list),
      doer,
      time,
      list,
      drawn: null,
    });
    return rows.get(when);
  }

  function drawPerson(parts, pose) {
    const wanted = `${sexOf()} ${pose}`;
    if (parts.drawn === wanted) return;
    fill(parts.doer, inRow(sexOf(), pose));
    parts.drawn = wanted;
  }

  function fillLine(element, { who, text, by, link, lang }) {
    const name = link ? el("a", { href: link, target: "_blank", rel: "noopener noreferrer" }, by) : by;
    fill(
      element,
      el("i", { "aria-hidden": "true" }),
      el("p", { lang }, text),
      el(
        "small",
        { class: who === "garden" ? "other" : null },
        name,
        who === "garden" && el("span", {}, ", ", OTHER_TEAM),
      ),
    );
  }

  /** On a laptop the whole page can be seen in one look. When it is long, all of it is a little smaller. */
  function fitWindow() {
    kitchen.style.removeProperty("--fits");
    const room = parseFloat(getComputedStyle(paper).minHeight);
    if (room > 0 && paper.offsetHeight > room)
      kitchen.style.setProperty("--fits", (room / paper.offsetHeight).toFixed(3));
  }

  /** The largest type with which it is still one page, for both sizes of paper. */
  function fitPaper() {
    const copy = paper.cloneNode(true);
    fill(trial, copy);
    for (const [name, [width, height]] of Object.entries(PAPERS)) {
      Object.assign(trial.style, { width, height });
      let fits = SMALLEST,
        tooLarge = LARGEST + STEP;
      while (tooLarge - fits > STEP) {
        const size = (fits + tooLarge) / 2;
        trial.style.setProperty("--type", `${size}pt`);
        if (copy.offsetHeight <= trial.clientHeight) fits = size;
        else tooLarge = size;
      }
      section.style.setProperty(name, `${fits.toFixed(2)}pt`);
    }
    fill(trial);
    Object.assign(trial.style, { width: "", height: "" }); // nothing of it on paper
  }

  return {
    door,
    title,
    trial,
    draw,
    fitWindow,
    fitPaper,
    /** The ids of the lines that stand on it. */
    get there() {
      return new Set([...lines].filter(([, element]) => element.isConnected).map(([id]) => id));
    },
  };
}
