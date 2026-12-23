// Scene 5: one page for the appointment. It is made to be printed, also badly and without colour.
// The visit chooses the questions, three for a goal at most. When they are too many for one page,
// some wait below it. The visitor can put any of them on the page and take any off.

import { el, fill } from "../../ui/dom.js";
import { arrange, drawPaper, sources } from "./paper.js";

/** The size of the type on paper, in points. As large as the page has room for. */
const LARGE = [12, 11, 10.2, 9.6], SMALL = 9, SMALLEST = [8.4, 8];
/** The room for writing an answer, as a multiple of that. The page takes as much as it has. */
const ROOM = [7, 5.6, 4.6, 3.8, 3, 2.5, 2.1];

/** What a printed page holds, A4 and Letter, without the margins in sheet.css. */
const PAGES = [["184mm", "274mm"], ["189mm", "257mm"]];

const idOf = ({ id }) => id;

export function sheet(page) {
  const { visit, stage } = page;
  const note = page.example?.note;
  const section = document.getElementById("sheet");
  const paper = el("article", { class: "paper", lang: "en-GB" });
  // A second one as large as a printed page, which nobody sees, to find out what fits.
  const trial = el("article", { class: "paper", lang: "en-GB" });
  const frame = el("div", { class: "trial", "aria-hidden": "true", inert: true }, trial);
  const stand = el("div", { class: "stand", dataset: { stand: "" } });
  const waiting = el("p", { role: "status" });
  const long = el("p", { role: "status" });
  const again = el("div", { class: "again" });
  let on = []; // the questions on the paper
  let busy = false;
  fill(section,
    el("div", { class: "table" }, paper,
      el("div", { class: "side" },
        el("p", { class: "t-title" }, "Take this with you."),
        el("div", { class: "do" },
          el("button", { class: "btn", type: "button", onClick: () => window.print() }, "Print"),
          el("button", { class: "btn line", type: "button", onClick: () => page.places.go({ scene: "heard" }) }, "Change something")),
        waiting, long,
        el("p", {}, "It is only in this browser tab. Nobody else has it."), again)),
    frame, stand);

  /** Starting again can't be taken back, so it takes two taps. */
  function askAgain(sure = false) {
    const button = (label, look, onClick) => el("button", { class: look, type: "button", onClick }, label);
    if (!sure) return fill(again, button("Start again", "words", () => askAgain(true)));
    fill(again, el("p", { id: "again-says" }, "This clears everything you said and tapped, and this sheet."),
      el("div", { class: "do" }, button("Clear it", "btn", () => page.startAgain()), button("Keep it", "btn line", () => { askAgain(); again.querySelector("button").focus(); })));
    again.querySelector("button").setAttribute("aria-describedby", "again-says");
    again.querySelector("button").focus();
  }

  /**
   * Finds out what fits on one page. Before the type gets small, the third question of a goal goes,
   * from the last goal up, then what belongs to no goal, then the second. What the visitor put on the
   * page stays.
   * Returns { wait, fits }: the questions that have to wait, and whether the rest fits.
   */
  function fit() {
    const { questions } = visit.sheet;
    const wished = new Map(visit.snapshot().sheet.wishes);
    const wait = new Set();
    const set = (name, value) => section.style.setProperty(name, value);
    const show = (one, shown) => {
      trial.querySelector(`[data-id="${CSS.escape(one.id)}"]`).hidden = !shown;
      wait[shown ? "delete" : "add"](one);
      trial.querySelector(".sources").textContent = sources(visit, questions.filter((other) => !wait.has(other)));
      arrange(trial);
    };
    const full = () => PAGES.some(([width, height]) => {
      Object.assign(frame.style, { width, height });
      return trial.offsetHeight > frame.clientHeight;
    });
    const nth = (n) => visit.goals.map(({ id }) => questions.filter((one) => one.goal === id)[n]).reverse();
    const leave = (list) => list.filter((one) => one && !wished.get(one.id)).map((one) => () => show(one, false));
    const type = (size) => () => set("--type", `${size}pt`);

    drawPaper(trial, { visit, on: questions, note });
    set("--room", ROOM.at(-1));
    const steps = [...LARGE.map(type), ...leave(nth(2)), type(SMALL), ...leave(questions.filter((one) => one.goal === null)), ...leave(nth(1)), ...SMALLEST.map(type)];
    do steps.shift()(); while (full() && steps.length);
    const fits = !full();
    // Next to a tall neighbour a short part may have had room all the time.
    for (const one of [...wait].reverse()) {
      show(one, true);
      if (full()) show(one, false);
    }
    if (fits) ROOM.find((room) => { set("--room", room); return !full(); });
    fill(trial);
    return { wait: [...wait], fits };
  }

  function draw() {
    const { wait, fits } = fit();
    const more = [...wait, ...visit.sheet.more];
    on = visit.sheet.questions.filter((one) => !wait.includes(one));
    const change = (one, words, act) => el("button", { class: "words", type: "button", "aria-label": `${words}: ${one.ask}`, onClick: () => { act(one); focus(one.id); } }, words);
    const open = [...paper.querySelectorAll("details[open]")].map((one) => one.dataset.goal);
    const reading = paper.querySelector("h1") === document.activeElement;
    drawPaper(paper, {
      visit, on, note, title: "sheet-title",
      button: (one) => change(one, "Take it off", takeOff),
      below(goal) {
        const mine = more.filter((one) => one.goal === goal);
        return mine.length > 0 && el("details", { dataset: { goal }, open: open.includes(String(goal)) },
          el("summary", { class: "words" }, `${mine.length} more you could ask`),
          el("ul", {}, mine.map((one) => el("li", { dataset: { id: one.id } }, el("p", {}, one.ask), change(one, "Put it on", putOn)))));
      },
    });
    if (reading) paper.querySelector("h1").focus({ preventScroll: true });
    long.textContent = fits ? "" : "This will print on more than one page. Take something off to get it back on one.";
  }

  // From here on the visitor chooses. Nothing else comes or goes by itself.
  function byHand(act) {
    busy = true;
    act();
    busy = false;
    draw();
  }
  const putOn = ({ id }) => byHand(() => [...on.map(idOf), id].forEach((one) => visit.addToSheet(one)));
  const takeOff = ({ id }) => byHand(() => {
    const stay = on.map(idOf).filter((one) => one !== id);
    stay.forEach((one) => visit.addToSheet(one));
    for (let extra = [id]; extra.length; extra = visit.sheet.questions.map(idOf).filter((one) => !stay.includes(one))) extra.forEach((one) => visit.takeOffSheet(one));
  });

  /** The button that was tapped has moved with its question. */
  function focus(id) {
    const button = paper.querySelector(`[data-id="${CSS.escape(id)}"] button`);
    (button.closest("details:not([open])")?.firstElementChild ?? button).focus();
  }

  /** Somebody can come here without having seen every answer, or after loading the page again. */
  async function count() {
    const open = page.goals.filter((goal) => !visit.shown(goal.question));
    if (open.length === 0) return;
    waiting.textContent = "One moment. The desks are still counting.";
    const onRegion = (region) => page.heardFrom(region);
    await Promise.all(open.map(async ({ question }) => {
      const answer = await visit.answer(question, { onRegion });
      // For a goal without answers about the visitor, what is known has to do.
      if (answer.missing) await visit.answer(question, { onRegion, group: "everyone" });
    }).map((one) => one.catch(() => null)));
    waiting.textContent = page.goals.every((goal) => visit.shown(goal.question)?.answer.everyone.people) ? "" : "Some numbers are missing, because the desks can't be reached right now.";
  }

  /** The two partner desks have questions worth asking, also about goals whose answer nobody has looked at yet. */
  const gather = () => page.partners().then(() => visit.gather()).catch(() => {}); // the sheet is whole without them

  visit.on("change", ({ what }) => { if (what === "sheet" && !busy && !section.hidden) draw(); });
  return {
    section,
    title: "For my appointment",
    show() {
      stage.arrive();
      stage.stand(stand);
      askAgain();
      visit.draftSheet();
      for (const work of [count(), gather(), document.fonts.ready]) work.then(() => { if (!section.hidden) visit.draftSheet(); });
    },
  };
}
