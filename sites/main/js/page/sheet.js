// Scene 5: one page for the appointment. It is made to be printed, also badly and without colour.
// The visit chooses the questions, three for a goal at most. When they are too many for one page,
// some wait below it. The visitor can put any of them on the page and leave any out.

import { el, fill } from "../../ui/dom.js";
import { startingAgain } from "./again.js";
import { facts } from "./facts.js";
import { drawPaper } from "./paper.js";
import { linesOf, RISKS, saySheet, sources, withAdvice } from "./sheet-words.js";
import { waysToTake } from "./take.js";
import { fromMe } from "./wording.js";

/** The size of the type on paper, in points. As large as the page has room for. Below NOTES the notes are not to get. */
const LARGE = [12, 11, 10.2, 9.6], SMALL = 9, SMALLEST = [8.4, 8, 7.7, 7.4], NOTES = [9, 8];
/** The room for writing an answer, as a multiple of that: at most, enough, and when nothing else helps. */
const ROOM = { most: 7, enough: 2.1, least: 1.6 };

/** What a printed page holds without the margins in sheet.css, and the property that says how much room it has for writing. */
const PAGES = { "--room-a4": ["188mm", "274.6mm"], "--room-letter": ["193.9mm", "257mm"] };

/** Closing the page clears it, but a browser can bring back what it had open. So this promises no more than is true. */
const STAYS = "It is only on this screen. Nobody else has it, and this page sends it nowhere. If others use this phone or computer, tap “Start again” when you are done.";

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
  const taken = el("p", { role: "status" });
  const again = el("div", { class: "again", id: "sheet-again" });
  const calm = startingAgain(again, page, () => el("p", {}, STAYS));
  let lines = []; // every question there is
  let on = []; // those on the paper
  let known = null, pain = null; // what is the same for everyone: the facts, and how pain changed
  let busy = false;
  const says = (some) => saySheet(visit, { lines: some, known, pain, note, whose: page.whose });
  fill(section,
    el("div", { class: "table" }, paper,
      el("div", { class: "side" },
        el("p", { class: "t-title" }, "Take this with you."),
        el("div", { class: "do" },
          waysToTake({ says: () => says(on), tell: (text) => { taken.textContent = text; } }),
          el("button", { class: "btn line", type: "button", onClick: () => page.places.go({ scene: "heard" }) }, "Change something")),
        taken, waiting, long, again)),
    frame, stand);

  /**
   * Finds out what fits on one page. Before the type gets small, the third question of a goal goes,
   * from the last goal up. Then the lines move closer to each other, what belongs to no goal goes, the
   * second question of each, and the remarks about the figures. What the visitor put on the page stays,
   * and one piece of advice. What is left of the page after that is room for writing.
   * Returns { wait, fits }: the questions that have to wait, and whether the rest fits.
   */
  function fit(wanted) {
    const wished = new Map(visit.snapshot().sheet.wishes);
    const stays = ({ ids }) => ids.some((id) => wished.get(id));
    const wait = new Set(), advised = withAdvice(wanted);
    const set = (name, value) => section.style.setProperty(name, value);
    const show = (one, shown) => {
      trial.querySelector(`.asks [data-id="${CSS.escape(one.id)}"]`).hidden = !shown;
      wait[shown ? "delete" : "add"](one);
      trial.querySelector(".sources").textContent = sources(wanted.filter((other) => !wait.has(other)));
    };
    const left = ([width, height]) => { // of a page, in pixels
      Object.assign(frame.style, { width, height });
      return frame.clientHeight - trial.offsetHeight;
    };
    const full = () => Object.values(PAGES).some((size) => left(size) < 0);
    const nth = (n) => visit.goals.map(({ id }) => wanted.filter(({ goals }) => goals.includes(id))[n]).reverse();
    const leave = (some) => some.filter((one) => one && one !== advised && !stays(one)).map((one) => () => show(one, false));
    const type = (size) => () => set("--type", `${size}pt`);
    let room;
    const write = (some) => () => { room = some; for (const name in PAGES) set(name, some); };

    drawPaper(trial, says(wanted));
    write(ROOM.enough)();
    set("--notes", `${NOTES[0]}pt`);
    section.classList.remove("tight", "brief");
    const loose = wanted.filter(({ goals, id }) => goals.length === 0 && id !== RISKS);
    const steps = [...LARGE.map(type), ...leave(nth(2)), type(SMALL), () => section.classList.add("tight"), ...leave(loose), ...leave(nth(1)), () => section.classList.add("brief"), ...SMALLEST.map(type), () => set("--notes", `${NOTES[1]}pt`), write(ROOM.least)];
    do steps.shift()(); while (full() && steps.length);
    const fits = !full();
    // Next to a tall neighbour a short part may have had room all the time.
    for (const one of [...wait].reverse()) {
      show(one, true);
      if (full()) show(one, false);
    }
    const unit = parseFloat(getComputedStyle(trial).getPropertyValue("--type")) * 4 / 3, asks = wanted.length - wait.size; // points as pixels
    const rooms = Object.entries(PAGES).map(([name, size]) => [name, room + (left(size) - 1) / asks / unit]);
    if (fits) for (const [name, all] of rooms) set(name, Math.min(all, ROOM.most).toFixed(2));
    fill(trial);
    return { wait: [...wait], fits };
  }

  function draw() {
    lines = linesOf(visit, page.whose);
    const wanted = lines.filter((one) => one.on);
    const { wait, fits } = fit(wanted);
    on = wanted.filter((one) => !wait.includes(one));
    const more = lines.filter((one) => !on.includes(one));
    const change = (one, words, act) => el("button", { class: "words", type: "button", "aria-label": `${words}: ${one.ask}`, onClick: () => { act(one); focus(one.id); } }, words);
    const open = paper.querySelector("details")?.open ?? false;
    const reading = paper.querySelector("h1") === document.activeElement;
    drawPaper(paper, says(on), {
      language: visit.sheet.language,
      titleId: "sheet-title",
      button: (one) => change(one, "Leave this out", leaveOut),
      below: more.length > 0 && el("details", { open },
        el("summary", { class: "words" }, `${more.length} more you could ask`),
        el("ul", {}, more.map((one) => el("li", { dataset: { id: one.id } }, el("p", {}, one.topic && `${one.topic}: `, one.ask), change(one, "Put it on", putOn))))),
    });
    if (reading) paper.querySelector("h1").focus({ preventScroll: true });
    long.textContent = fits ? "" : "This may need a second page. Leave something out to get it back on one.";
  }

  // From here on the visitor chooses. Nothing else comes or goes by itself.
  function byHand(act) {
    busy = true;
    act();
    busy = false;
    draw();
  }
  const putOn = ({ ids }) => byHand(() => [...on.flatMap((one) => one.ids), ...ids].forEach((id) => visit.addToSheet(id)));
  const leaveOut = ({ ids }) => byHand(() => {
    const stay = on.flatMap((one) => one.ids).filter((id) => !ids.includes(id));
    stay.forEach((id) => visit.addToSheet(id));
    for (let extra = ids; extra.length; extra = visit.sheet.questions.map(({ id }) => id).filter((id) => !stay.includes(id))) extra.forEach((id) => visit.takeOffSheet(id));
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

  /** What is the same for everyone. Whoever has pain as a goal has their own figure for it. */
  async function readRest() {
    const { joint } = visit, id = `${joint}-pain`;
    if (!joint) return;
    known = await facts().catch(() => null);
    const isGoal = visit.goals.some(({ question, state }) => question === id && state !== "dropped"), now = visit.tapped(`now:${id}`);
    pain = isGoal || now === "4" ? null : await visit.count.table(id).then(() => visit.count.change(id, now ? { now } : {})).catch(() => null);
  }

  /** The two partner desks have questions worth asking, also about goals whose answer nobody has looked at yet. */
  const gather = () => page.partners().then(() => visit.gather()).catch(() => {}); // the sheet is whole without them

  visit.on("change", ({ what }) => { if (what === "sheet" && !busy && !section.hidden) draw(); });
  return {
    section,
    get title() {
      return fromMe("For my appointment", page.whose);
    },
    show() {
      stage.arrive();
      stage.stand(stand);
      calm();
      taken.textContent = "";
      visit.draftSheet();
      for (const work of [count(), readRest(), gather(), document.fonts.ready]) work.then(() => { if (!section.hidden) visit.draftSheet(); });
    },
  };
}
