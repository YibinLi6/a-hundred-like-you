// Scene 5: one page for the appointment. It is made to be printed, also badly and without colour.
// The visit chooses the questions, three for a goal at most. When they are too many for one page,
// some wait below it. The visitor can put any of them on the page and leave any out.

import { el, fill } from "../../ui/dom.js";
import { tell } from "../../ui/ears.js";
import { FLOOR } from "../../ui/handover.js";
import { inEnglish, spokenNow, t } from "../../ui/translate.js";
import { startingAgain } from "./again.js";
import { nameOf } from "./asking.js";
import { facts } from "./facts.js";
import { letters } from "./letters.js";
import { drawPaper, HUNDREDS } from "./paper.js";
import { cardsOf, figure, forSurgeon, fromWhere, linesOf, RISKS, saySheet, withAdvice } from "./sheet-words.js";
import { stillStands } from "./still-stands.js";
import { waysToTake } from "./take.js";

/** The size of the type on paper, in points. As large as the page has room for. Below NOTES the notes are not to get. */
const LARGE = [12, 11, 10.2, 9.6],
  SMALL = 9,
  SMALLEST = [8.4, 8, 7.7, 7.4],
  NOTES = [9, 8];
/** The room for writing an answer, as a multiple of that: at most, enough, and when nothing else helps. */
const ROOM = { most: 7, enough: 2.1, least: 1.6 };

/** What a printed page holds without the margins in sheet.css, and the property that says how much room it has for writing. */
const PAGES = { "--room-a4": ["188mm", "274.6mm"], "--room-letter": ["193.9mm", "257mm"] };

/** Closing the page clears it, but a browser can bring back what it had open. So this promises no more than is true. */
const STAYS = t`It is only on this screen, and this page sends it nowhere. If others use this phone or computer, tap “Start again” when you are done.`;

const TOO_LONG = t`This may need a second page. Leave something out to get it back on one.`;
const WAIT = t`One moment. The desks are still counting.`;
const MISSING = t`Some numbers are missing, because the desks can't be reached right now.`;

/**
 * Draws the small people of the papers for every answer that comes, one picture whenever the browser has nothing else
 * to do. All of them take a slow phone up to a second, and it would stand still for that after the tap that opens this
 * page. figures.js keeps them until then.
 */
export function drawAhead(page) {
  const { visit } = page,
    rest = globalThis.requestIdleCallback ?? ((next) => setTimeout(next, 200)); // Safari has none
  let left = [],
    isAtWork = false;
  function next() {
    left.shift()?.();
    isAtWork = left.length > 0;
    if (isAtWork) rest(next);
  }
  function begin() {
    left = visit.goals.flatMap(({ question }) =>
      HUNDREDS.map((draw) => () => {
        const one = visit.shown(question) && figure(visit, visit.questions.get(question), page.whose);
        if (one) draw(one);
      }),
    );
    if (!isAtWork) rest(next);
    isAtWork = true;
  }
  visit.on("change", ({ what }) => {
    if (what === "answer") begin();
  });
  begin();
}

export function sheet(page) {
  const { visit, stage, voice } = page;
  const section = document.getElementById("sheet");
  const paper = el("article", { class: "paper" });
  // On a page in another language the same follows in English, for the surgeon.
  const copy = el("section", { class: "copy" }),
    both = el("p");
  // Papers as large as a printed page, which nobody sees, to find out what fits.
  const frame = el("div", { class: "trial", "aria-hidden": "true", inert: true });
  const stand = el("div", { class: "stand", dataset: { stand: "" } });
  const waiting = el("p");
  const long = el("p");
  const taken = el("p");
  const again = el("div", { class: "again", id: "sheet-again" });
  const calm = startingAgain(again, page, () => el("p", {}, STAYS));
  // The two desks know good questions, too. As long as nobody has asked them about these goals, that waits below the
  // visitor's own questions, on the screen only.
  const theirs = el("h2", { tabindex: "-1" }),
    whose = el("p");
  const letter = letters({
    agents: voice.agents,
    ask: voice.askHere,
    onAsk: () => theirs.focus({ preventScroll: true }),
    onAnswer: takeIn,
  });
  const desks = el("section", { class: "other-sites floor" }, theirs, whose, letter.element);
  const studies = stillStands(page);
  let lines = []; // every question there is
  let on = []; // those on the paper
  let settled = []; // the ids of those that were on it when CiteGuard answered. They don't go because that needs a line
  let known = null; // the facts, which are the same for everyone
  const tables = new Set(); // the questions about pain whose tables are here
  let busy = false;
  const isAbroad = () => spokenNow().code !== "en";
  /** What the papers say: the visitor's own, and the surgeon's if there is one. */
  const sheets = (some) => {
    const says = saySheet(visit, { lines: some, known, pain: pain(), whose: page.whose });
    return isAbroad() ? [says, forSurgeon(says)] : [says];
  };
  // Where there is no room beside the paper, what takes it along stands above it, and the rest below.
  const side = el(
    "div",
    { class: "side" },
    el(
      "div",
      { class: "takes" },
      el("p", { class: "t-title" }, t`Take this with you.`),
      el(
        "div",
        { class: "do" },
        waysToTake({
          sheets: () => sheets(on),
          tell: (text) => {
            fill(taken, text);
            tell(text);
          },
        }),
      ),
      taken,
      waiting,
      long,
    ),
    studies.element,
    el(
      "div",
      { class: "beneath" },
      both,
      el(
        "button",
        { class: "btn line", type: "button", onClick: () => page.places.go({ scene: "heard" }) },
        t`Change something`,
      ),
      el(
        "button",
        { class: "btn line", type: "button", onClick: () => page.places.go({ scene: "sheet", view: "fridge" }) },
        t`One for the fridge, too`,
      ),
      again,
    ),
  );
  fill(section, el("div", { class: "table" }, paper, side, copy), frame, stand);
  new ResizeObserver(() => {
    side.style.setProperty("--high", `${side.offsetHeight}px`);
    side.style.setProperty("--to-studies", `${studies.element.offsetTop + studies.element.offsetHeight}px`);
  }).observe(side);

  /**
   * Finds out what fits on one page. Before the type gets small, the third question of a goal goes,
   * from the last goal up. Then the lines move closer to each other, what belongs to no goal goes, the
   * second question of each, and the remarks about the figures. What the visitor put on the page stays,
   * and one piece of advice. What is left of the page after that is room for writing.
   * Returns { wait, fits }: the questions that have to wait, and whether the rest fits.
   */
  function fit(wanted) {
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
    return { wait: [...wait], fits };
  }

  function draw() {
    lines = linesOf(visit, page.whose);
    const wanted = lines.filter((one) => one.on);
    const { wait, fits } = fit(wanted);
    on = wanted.filter((one) => !wait.includes(one));
    const more = lines.filter((one) => !on.includes(one));
    const change = (one, words, act) =>
      el(
        "button",
        {
          class: "words",
          type: "button",
          "aria-label": t`${words}: ${one.ask}`,
          onClick: () => {
            act(one);
            focus(one.id, act === leaveOut);
          },
        },
        words,
      );
    const open = paper.querySelector("details")?.open ?? false;
    const [says, english] = sheets(on);
    paper.lang = english ? spokenNow().code : "en-GB";
    drawPaper(paper, says, {
      titleId: "sheet-title",
      button: (one) => change(one, t`Leave this out`, leaveOut),
      below:
        more.length > 0 &&
        el(
          "details",
          { open },
          el("summary", { class: "words" }, t`${more.length} more you could ask`),
          el(
            "ul",
            {},
            more.map((one) =>
              el(
                "li",
                { dataset: { id: one.id } },
                el("p", {}, t`${one.topic}: ${one.ask}`),
                change(one, t`Put it on`, putOn),
              ),
            ),
          ),
        ),
    });
    fill(both, english && t`The same page in English comes with it, for the surgeon.`);
    copy.hidden = both.hidden = !english;
    fill(
      copy,
      english && [
        el("h2", { class: "t-say" }, t`The same in English, for the surgeon`),
        el("article", { class: "paper", lang: "en-GB" }),
      ],
    );
    if (english) drawPaper(copy.lastChild, english);
    studies.draw(cardsOf(on));
    drawDesks();
    fill(long, !fits && TOO_LONG);
  }

  function drawDesks() {
    if (!letter.isAsking) {
      const goals = page.goals.map(({ question }) => question);
      const open = ["evidence", "recovery"].map((desk) => voice.agents.letterTo(desk, goals)).filter(Boolean);
      if (open.length === 0) return;
      const isOne = open.length === 1;
      fill(
        theirs,
        isOne ? t`${nameOf(open[0].site)} may know more to ask.` : t`Two other websites may know more to ask.`,
      );
      fill(
        whose,
        isOne
          ? t`It is another website of ours. The questions it sends come onto this page.`
          : t`Both are ours, each with its own subject. The questions they send come onto this page.`,
      );
      letter.draw(open, FLOOR);
    }
    paper.querySelector(".asks").after(desks);
  }

  /** They have answered, or nobody will. Where their letters were stand the questions now. */
  function takeIn() {
    if (section.hidden) return;
    visit.draftSheet();
    if (desks.isConnected) return;
    const title = paper.querySelector(".asks h2");
    title.tabIndex = -1;
    title.focus();
  }

  /** Something new has come in. Whoever is at a button in the paper stays at it. */
  function redraw() {
    const at = paper.contains(document.activeElement) ? document.activeElement : null;
    draw();
    if (at?.isConnected) at.focus({ preventScroll: true });
    else if (at) focus(at.closest("[data-id]")?.dataset.id);
  }

  // From here on the visitor chooses. Nothing else comes or goes by itself.
  function byHand(act) {
    const wasLong = long.textContent !== "";
    busy = true;
    act();
    busy = false;
    draw();
    if (long.textContent && !wasLong) tell(TOO_LONG);
  }
  const putOn = ({ ids }) =>
    byHand(() => [...on.flatMap((one) => one.ids), ...ids].forEach((id) => visit.addToSheet(id)));
  const leaveOut = ({ ids }) =>
    byHand(() => {
      const stay = on.flatMap((one) => one.ids).filter((id) => !ids.includes(id));
      stay.forEach((id) => visit.addToSheet(id));
      for (
        let extra = ids;
        extra.length;
        extra = visit.sheet.questions.map(({ id }) => id).filter((id) => !stay.includes(id))
      )
        extra.forEach((id) => visit.takeOffSheet(id));
    });

  /**
   * The button that was tapped has moved with its question. Without one it is the line that opens the others. That line only
   * tells how many there are, so whoever listens hears first that the question `isOut`.
   */
  function focus(id, isOut = false) {
    const button = id && paper.querySelector(`[data-id="${CSS.escape(id)}"] button`),
      line = button?.closest("details:not([open])")?.firstElementChild;
    if (isOut) line?.prepend(el("span", { class: "ears" }, t`Left out.`, " "));
    (line ?? button ?? paper.querySelector("summary") ?? paper.querySelector("h1")).focus();
  }

  /** Somebody can come here without having seen every answer, or after loading the page again. */
  async function count() {
    const open = page.goals.filter((goal) => !visit.shown(goal.question));
    if (open.length === 0) return;
    let isLate = false; // whether anybody has to wait for it
    fill(waiting, WAIT);
    tell(WAIT, () => (isLate = !section.hidden && waiting.textContent !== ""));
    const onRegion = (region) => page.heardFrom(region);
    await Promise.all(
      open
        .map(async ({ question }) => {
          const answer = await visit.answer(question, { onRegion });
          // For a goal without answers about the visitor, what is known has to do.
          if (answer.missing) await visit.answer(question, { onRegion, group: "everyone" });
        })
        .map((one) => one.catch(() => null)),
    );
    const isWhole = page.goals.every((goal) => visit.shown(goal.question)?.answer.everyone.people);
    fill(waiting, !isWhole && MISSING);
    if (isLate || !isWhole) tell(isWhole ? t`The numbers are here now.` : MISSING, () => !section.hidden);
  }

  /** The question about pain for their joint. Null for whoever has it as a goal, with a figure of their own, or has no pain to lose. */
  function painToTell() {
    const id = `${visit.joint}-pain`,
      isGoal = visit.goals.some(({ question, state }) => question === id && state !== "dropped");
    return !visit.joint || isGoal || visit.tapped(`now:${id}`) === "4" ? null : id;
  }

  /** How that changed for others. It is worked out whenever the sheet is drawn: the joint can be another one since its tables were asked for. */
  function pain() {
    const id = painToTell(),
      now = visit.tapped(`now:${id}`);
    return tables.has(id) ? visit.count.change(id, now ? { now } : {}) : null;
  }

  /** What the sheet has besides the goals. */
  async function readRest() {
    if (!visit.joint) return;
    known = await facts().catch(() => null);
    const id = painToTell();
    if (id)
      await visit.count.table(id, { again: false }).then(
        () => tables.add(id),
        () => {},
      );
  }

  let isDue = false;
  /** Something more is here. Most often all of it comes at once, and to try out what fits takes a phone half a second. So that is done once for all. */
  function draftSoon() {
    if (isDue) return;
    isDue = true;
    requestAnimationFrame(() => {
      isDue = false;
      if (!section.hidden) visit.draftSheet();
    });
  }

  visit.on("change", ({ what }) => {
    if (what === "studies") settled = on.flatMap(({ ids }) => ids);
    if ((what === "sheet" || what === "translation") && !busy && !section.hidden) redraw(); // after a reload the paper is here before what the cards say in its language
  });
  voice.agents.on("offers", () => {
    if (visit.sheet && !section.hidden) redraw();
  }); // a word of theirs that a desk knows about. On the way to this scene there is no sheet yet
  return {
    show() {
      stage.arrive();
      stage.stand(stand);
      calm();
      studies.giveBack();
      fill(taken);
      const { card } = voice.agents.askedBack.entry?.asks ?? {};
      if (card) visit.bringToSheet(card);
      settled = [];
      visit.draftSheet();
      for (const work of [count(), readRest(), page.partners().catch(() => {}), document.fonts.ready])
        work.then(draftSoon);
    },
  };
}
