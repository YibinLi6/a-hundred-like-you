// Scene 5: one page for the appointment. It is made to be printed, also badly and without colour.
// The visit chooses the questions, three for a goal at most. When they are too many for one page,
// some wait below it. The visitor can put any of them on the page and leave any out.

import { el, fill } from "../../ui/dom.js";
import { tell } from "../../ui/ears.js";
import { spokenNow, t } from "../../ui/translate.js";
import { isExample } from "../early.js";
import { startingAgain } from "./again.js";
import { facts } from "./facts.js";
import { drawPaper, HUNDREDS } from "./paper.js";
import { askTheDesks } from "./sheet-desks.js";
import { fitSheet } from "./sheet-fit.js";
import { cardsOf, figure, forSurgeon, linesOf, NO_PAIN, saySheet } from "./sheet-words.js";
import { stillStands } from "./still-stands.js";
import { atFirst, waysToTake } from "./take.js";

/** Closing the page clears it, but a browser can bring back what it had open. So this promises no more than is true. */
const STAYS = t`It is only on this screen, and this page sends it nowhere. If others use this phone or computer, tap “Start again” when you are done.`;

const TOO_LONG = t`This may need a second page. Leave something out to get it back on one.`;
const WAIT = t`One moment. The hospitals are still being added up.`;
const MISSING = t`Some numbers are missing, because some of our websites can't be reached right now.`;
/** On the smallest phones a third button above the paper would push it out of sight. */
const SMALL = matchMedia("(max-width: 22rem)");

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
  const calm = isExample ? () => {} : startingAgain(again, page, () => el("p", {}, STAYS)); // the line at the top leads out of the example
  const desks = askTheDesks(page, { section, paper });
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
  const fridge = el(
    "button",
    { class: "btn line", type: "button", onClick: () => page.places.go({ scene: "sheet", view: "fridge" }) },
    t`One for the fridge, too`,
  );
  const [above, below] = [el("span", { class: "spot" }), el("span", { class: "spot" })];
  const settle = () => (SMALL.matches ? below : above).append(fridge);
  settle();
  SMALL.addEventListener("change", settle);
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
        above,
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
      below,
      el(
        "button",
        { class: "btn line", type: "button", onClick: () => page.places.go({ scene: "heard" }) },
        t`Change something`,
      ),
      again,
    ),
  );
  fill(section, el("div", { class: "table" }, paper, side, copy), frame, stand);
  new ResizeObserver(() => {
    side.style.setProperty("--high", `${side.offsetHeight}px`);
    side.style.setProperty("--to-studies", `${studies.element.offsetTop + studies.element.offsetHeight}px`);
  }).observe(side);

  function draw() {
    lines = linesOf(visit, page.whose);
    const wanted = lines.filter((one) => one.on);
    const { wait, fits } = fitSheet({ wanted, visit, sheets, settled, section, frame });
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
    studies.draw(cardsOf(lines).sort((one, other) => (one.ref < other.ref ? -1 : 1))); // which of them fit on the paper depends on their figures, and CiteGuard may not see that
    desks.draw();
    fill(long, !fits && TOO_LONG);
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
    byHand(() => {
      on.flatMap((one) => one.ids).forEach((id) => visit.addToSheet(id, { byPage: true }));
      ids.forEach((id) => visit.addToSheet(id));
    });
  const leaveOut = ({ ids }) =>
    byHand(() => {
      const stay = on.flatMap((one) => one.ids).filter((id) => !ids.includes(id));
      stay.forEach((id) => visit.addToSheet(id, { byPage: true }));
      for (
        let extra = ids;
        extra.length;
        extra = visit.sheet.questions.map(({ id }) => id).filter((id) => !stay.includes(id))
      )
        extra.forEach((id) => visit.takeOffSheet(id, { byPage: !ids.includes(id) }));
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

  /** The question about pain for their joint. Null for whoever has it as a goal, with a figure of their own. */
  function painToTell() {
    const id = `${visit.joint}-pain`,
      isGoal = visit.goals.some(({ question, state }) => question === id && state !== "dropped");
    return !visit.joint || isGoal ? null : id;
  }

  /** How that changed for others, or null for whoever has no pain to lose. It is worked out whenever the sheet is drawn: the joint can be another one since its tables were asked for. */
  function pain() {
    const id = painToTell(),
      now = visit.tapped(`now:${id}`);
    return tables.has(id) && now !== NO_PAIN ? visit.count.change(id, now ? { now } : {}) : null;
  }

  /** What the sheet has besides the goals. */
  async function readRest() {
    if (!visit.joint) return;
    known = await facts().catch(() => null);
    const id = painToTell(); // whatever they have tapped: without this request it would show that they have no pain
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
      fill(taken, atFirst());
      const { card } = voice.agents.askedBack.entry?.asks ?? {};
      if (card) visit.bringToSheet(card);
      settled = [];
      visit.draftSheet();
      for (const work of [count(), readRest(), page.partners().catch(() => {}), document.fonts.ready])
        work.then(draftSoon);
    },
  };
}
