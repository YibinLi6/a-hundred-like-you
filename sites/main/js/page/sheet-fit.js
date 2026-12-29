// What of the page for the appointment fits on one printed page, in how large a type, and with how much room for writing.

import { el, fill } from "../../ui/dom.js";
import { inEnglish } from "../../ui/translate.js";
import { drawPaper } from "./paper.js";
import { fromWhere, RISKS, withAdvice } from "./sheet-words.js";

/** The size of the type on paper, in points. As large as the page has room for. Below NOTES the notes are not to get. */
const LARGE = [12, 11, 10.2, 9.6],
  SMALL = 9,
  SMALLEST = [8.4, 8, 7.7, 7.4],
  NOTES = [9, 8];
/** The room for writing an answer, as a multiple of that: at most, enough, and when nothing else helps. */
const ROOM = { most: 7, enough: 2.1, least: 1.6 };

/** What a printed page holds without the margins in sheet.css, and the property that says how much room it has for writing. */
const PAGES = { "--room-a4": ["188mm", "274.6mm"], "--room-letter": ["193.9mm", "257mm"] };

/**
 * Finds out what fits on one page. Before the type gets small, the third question of a goal goes,
 * from the last goal up. Then the lines move closer to each other, what belongs to no goal goes, the
 * second question of each, and the remarks about the figures. What the visitor put on the page stays,
 * and one piece of advice. What is left of the page after that is room for writing.
 *
 * :param wanted: the questions, as linesOf() of sheet-words.js returns them
 * :param sheets: (questions) => what the papers say: the visitor's own, and the surgeon's if there is one
 * :param settled: the ids of questions that stay
 * :param section: the scene, whose style says how large the type is, and frame an element in it for papers that nobody sees
 * :return: { wait, fits }: the questions that have to wait, and whether the rest fits
 */
export function fitSheet({ wanted, visit, sheets, settled, section, frame }) {
  const wished = new Map(visit.snapshot().sheet.wishes);
  const stays = ({ ids }) => ids.some((id) => wished.get(id) || settled.includes(id));
  const wait = new Set(),
    advised = withAdvice(wanted);
  const trials = sheets(wanted).map((says) => {
    const trial = el("article", { class: "paper" });
    drawPaper(trial, says);
    return trial;
  });
  fill(frame, trials);
  const set = (name, value) => section.style.setProperty(name, value);
  const show = (one, shown) => {
    wait[shown ? "delete" : "add"](one);
    const from = Object.entries(
      fromWhere(
        visit,
        wanted.filter((other) => !wait.has(other)),
      ),
    );
    trials.forEach((trial, i) => {
      trial.querySelector(`.asks [data-id="${CSS.escape(one.id)}"]`).hidden = !shown;
      for (const [what, left] of from) fill(trial.querySelector(`.${what}`), i ? inEnglish(left) : left);
    });
  };
  const left = ([width, height]) => {
    // of a page, in pixels
    Object.assign(frame.style, { width, height });
    return frame.clientHeight - Math.max(...trials.map((trial) => trial.offsetHeight));
  };
  const full = () => Object.values(PAGES).some((size) => left(size) < 0);
  const nth = (n) => visit.goals.map(({ id }) => wanted.filter(({ goals }) => goals.includes(id))[n]).reverse();
  const leave = (some) =>
    some.filter((one) => one && one !== advised && !stays(one)).map((one) => () => show(one, false));
  const type = (size) => () => set("--type", `${size}pt`);
  let room;
  const write = (some) => () => {
    room = some;
    for (const name in PAGES) set(name, some);
  };

  write(ROOM.enough)();
  set("--notes", `${NOTES[0]}pt`);
  section.classList.remove("tight", "brief");
  const loose = wanted.filter(({ goals, id }) => goals.length === 0 && id !== RISKS);
  const steps = [
    ...LARGE.map(type),
    ...leave(nth(2)),
    type(SMALL),
    () => section.classList.add("tight"),
    ...leave(loose),
    ...leave(nth(1)),
    () => section.classList.add("brief"),
    ...SMALLEST.map(type),
    () => set("--notes", `${NOTES[1]}pt`),
    write(ROOM.least),
  ];
  do steps.shift()();
  while (full() && steps.length);
  const fits = !full();
  // Next to a tall neighbour a short part may have had room all the time.
  for (const one of [...wait].reverse()) {
    show(one, true);
    if (full()) show(one, false);
  }
  const unit = (parseFloat(getComputedStyle(frame).getPropertyValue("--type")) * 4) / 3,
    asks = wanted.length - wait.size; // points as pixels
  const rooms = Object.entries(PAGES).map(([name, size]) => [name, room + (left(size) - 1) / asks / unit]);
  if (fits) for (const [name, all] of rooms) set(name, Math.min(all, ROOM.most).toFixed(2));
  fill(frame);
  Object.assign(frame.style, { width: "", height: "" }); // nothing of it on paper
  return { wait: [...wait], fits };
}
