// The scene of the page for the fridge. The visitor says in which month the operation is and says yes once.
// Then this page asks our two desks, and Sow Clock for a gardener who wants to kneel. Code words the request and
// code answers it, so no AI is needed. Whoever has answered writes its lines into the rows, one website after
// the other, so that everybody can see who says what.
//
// Whom it asks and what they said is in fridge-asks.js, what stands on the page then in fridge-content.js, and the paper
// itself in fridge-paper.js. Here is when each of them has its turn, and what stands beside the paper.
//
// What stands on the page is the answer to exactly these words. With another goal or another joint they are
// others, and the page is empty again.

import { calm, el, fill } from "../../ui/dom.js";
import { tell } from "../../ui/ears.js";
import { capital, inEnglish, list, SPACE, spokenNow, t, together } from "../../ui/translate.js";
import { operationMonth } from "../errands.js";
import { fridgeAsks } from "./fridge-asks.js";
import { contentOf } from "./fridge-content.js";
import { fridgePaper } from "./fridge-paper.js";
import { atFridge } from "./fridge-people.js";
import { asText, dateOf, sayFilled, SOURCE } from "./fridge-words.js";
import { NARROW } from "./narrow.js";
import { waysToTake } from "./take.js";
import { DESKS, MY_JOINT } from "./wording.js";

const MONTHS = 12;

/** How the lines come in, in milliseconds: so long the page waits for both of our desks at most, and then for the others, a name stands there alone, comes after line, and the last one settles. */
const DESKS_COME = 2000,
  GATHER = 700,
  NAME = 350,
  LINE = 150,
  SETTLES = 600;
const pause = (time) =>
  new Promise((done) => {
    setTimeout(done, time);
  });

const ASK = [null, t`Ask one website`, t`Ask two websites`, t`Ask three websites`];
const ON_IT = [
  t`The hospitals are still being added up.`,
  t`One website is on it.`,
  t`Two websites are on it.`,
  t`Three websites are on it.`,
];

export function fridgePage(page, { section, kitchen, words }) {
  const { visit, voice } = page,
    asks = fridgeAsks(page),
    { HOSPITALS, isAsked } = asks;
  const sexOf = () => (["woman", "man"].includes(visit.tapped("sex")) ? visit.tapped("sex") : null),
    paper = fridgePaper({ kitchen, section, sexOf });
  const lead = el("p", { class: "fridge-lead" }),
    doing = el("div", { class: "do" }),
    goesOut = el("div", { class: "goes-out" }),
    taken = el("p");
  const below = el("div", { class: "fridge-below" }); // the same buttons for whoever has read to the end on a phone
  const months = el("select", {
    "aria-label": t`Month of the operation`,
    onChange: () => {
      page.keepFridge({ month: months.value });
      draw();
    },
  });
  const choice = el("div", { class: "which-month" }, months),
    owner = el("div", { class: "by-fridge" });
  words.append(el("div", { class: "fridge-side" }, lead, choice, doing, goesOut, taken), owner);
  kitchen.append(paper.door, below);
  section.append(paper.trial);

  let isReady = false; // whether it is known who can be asked, and what stood on the paper before a reload, too. The page can turn into another language meanwhile, and is drawn once more
  let waiting = new Set(),
    open = new Set(); // who has been asked and has not answered, and whose lines are not on the paper yet
  let writing = null; // whose lines come in just now
  let late = null; // whose place is kept until they answer, or null when somebody is asked again: other lines have it by then, and the last one gives way

  /** The month they chose, or told: { year, month }, or null. */
  function planned() {
    const { month } = page.fridge;
    if (month === "") return null; // they don't know it yet
    if (month) return { year: Number(month.slice(0, 4)), month: Number(month.slice(5)) };
    const told = operationMonth(visit),
      today = new Date();
    return told && { year: today.getFullYear() + (told < today.getMonth() + 1), month: told };
  }

  // --- Asking ----------------------------------------------------------------------------------------------

  /** The visitor has said yes. */
  async function ask(some) {
    const isAgain = isAsked();
    if (!isAgain) page.keepFridge({ id: asks.now.id, said: {} });
    const { said: answers } = page.fridge,
      isStill = () => page.fridge.said === answers;
    [waiting, open, writing] = [new Set(some.map(({ who }) => who)), new Set(some.map(({ who }) => who)), null];
    late = isAgain ? null : waiting;
    draw();
    paper.title.focus({ preventScroll: true }); // the button is gone
    if (NARROW.matches) paper.door.scrollIntoView({ behavior: calm() ? "instant" : "smooth", block: "start" });
    let heard = () => {};
    const next = () =>
      new Promise((done) => {
        heard = done;
      });
    const answered = some.map(async (one) => {
      const answer = await one.ask(one).catch(() => null);
      if (!isStill()) return; // they want something else by now
      if (one !== HOSPITALS) page.keepFridge({ said: Object.assign(answers, { [one.who]: answer }) });
      waiting.delete(one.who);
      voice.asked.update();
      heard();
    });
    // With both desks the page knows which of their lines it has room for. For the others it keeps a place.
    await Promise.race([Promise.all(answered.filter((_, i) => some[i].who in SOURCE)), pause(DESKS_COME)]);
    if (waiting.size === some.length) await next();
    if (!calm()) await Promise.race([Promise.all(answered), pause(GATHER)]);
    while (isStill() && open.size > 0) {
      const { who } = some.find((one) => open.has(one.who) && !waiting.has(one.who)) ?? {};
      if (who) {
        await write(who);
        continue;
      }
      draw(); // the others are still on it
      await next();
    }
    if (!isStill()) return;
    draw();
    if (!section.hidden) tell(lead.textContent);
  }

  /** One of them has its turn: first its name stands there, then its lines come in. Whoever has nothing for them has no turn. */
  async function write(who) {
    open.delete(who);
    const lines = says()
      .rows.flatMap((row) => row.lines)
      .filter((line) => line.who === who).length;
    if (lines > 0) {
      writing = who;
      draw(who);
      if (!calm()) await pause(NAME + lines * LINE + (open.size > 0 ? 0 : SETTLES));
      writing = null;
    }
  }

  // --- What stands on the paper --------------------------------------------------------------------------

  const says = () => contentOf(page, asks, { when: planned(), waiting, late, there: late ? paper.there : new Set() });

  /** `news` is whose turn it is. */
  function draw(news = null) {
    asks.update(isReady);
    const it = says();
    paper.draw(it, { news, isToCome: ({ who }) => isAsked() && open.has(who) });
    drawSide(it);
    if (section.hidden) return;
    paper.fitWindow();
    paper.fitPaper();
  }

  // --- Beside it --------------------------------------------------------------------------------------------

  const keyOf = ({ year, month }) => `${year}-${String(month).padStart(2, "0")}`;
  /** The next twelve months. The one that they chose or told is always one of them. */
  function drawMonths() {
    const today = new Date(),
      when = planned();
    const next = Array.from({ length: MONTHS }, (_, i) => ({
      year: today.getFullYear() + Math.floor((today.getMonth() + i) / 12),
      month: ((today.getMonth() + i) % 12) + 1,
    }));
    if (!months.length)
      fill(
        months,
        el("option", { value: "?" }, t`Which month?`),
        el("option", { value: "" }, t`I don't know yet`),
        next.map((one) => el("option", { value: keyOf(one) }, dateOf(one))),
      );
    months.value = when ? keyOf(when) : page.fridge.month === "" ? "" : "?";
    months.options[0].hidden = months.value !== "?";
  }

  const button = (name, onClick, look = "btn") =>
    el("button", { class: look, type: "button", dataset: { careful: "" }, onClick }, name);
  /** One with which they have `some` of them asked. */
  const askButton = (name, some, look) =>
    button(
      name,
      () => {
        page.story.press(name);
        ask(some);
      },
      look,
    );
  const nameOf = ({ who, site }) =>
    who === "hospitals" ? t`our websites for the hospitals` : (DESKS[who] ?? t`${site.name}`);

  function drawSide(it) {
    const { now, clock } = asks,
      isKnown = Boolean(visit.joint),
      isBusy = (isAsked() && open.size > 0) || writing !== null;
    drawMonths();
    choice.hidden = !isKnown;
    if (isAsked() && !isBusy) return drawOver(it);
    for (const one of [taken, below]) fill(one);
    if (isAsked()) {
      const one = now.asked.find(({ who }) => who === writing);
      if (writing === null) fill(lead, ON_IT[now.asked.filter(({ who }) => waiting.has(who)).length]);
      else
        fill(
          lead,
          one ? t`${capital(nameOf(one))} is writing.` : t`Counting the NHS answers.`,
          writing === "garden" && together(SPACE, t`It is another team's website.`),
        );
      fill(doing);
      return fill(goesOut);
    }
    fill(
      lead,
      isKnown
        ? t`What to do before and after, month by month.`
        : t`What to do before and after, month by month. Which joint is it?`,
    );
    if (!isKnown)
      fill(
        doing,
        ["knee", "hip"].map((one) => button(MY_JOINT[one], () => visit.setJoint(one))),
      );
    else fill(doing, now && askButton(ASK[now.asked.length], [...now.asked, HOSPITALS]));
    return fill(
      goesOut,
      now && [
        el("p", {}, t`Only this goes to them:`, SPACE, t`“${now.request}”`),
        spokenNow().code !== "en" &&
          el("p", {}, t`It goes out in English:`, SPACE, el("span", { lang: "en" }, `“${inEnglish(now.request)}”`)),
        now.asked.some(({ who }) => who === "garden") &&
          el("p", {}, t`${clock.name} only gets asked for its list of plants. It is another team's website.`),
      ],
    );
  }

  function drawOver(it) {
    const missing = asks.silent(),
      names = list(missing.map(nameOf));
    fill(
      lead,
      it.from.length === 0
        ? t`Nobody answered. Ask again, or print the page and write on it yourself.`
        : together(
            sayFilled(it, asks.clock?.name),
            ...asks
              .leftOut(it)
              .map((one) =>
                one.sent
                  ? t`There was no room left for what ${nameOf(one)} sent.`
                  : t`${capital(nameOf(one))} had nothing for it.`,
              ),
            missing.length > 0 &&
              (missing.length > 1 || missing[0] === HOSPITALS
                ? t`No answer came from ${names}. The page is good without them.`
                : t`No answer came from ${names}. The page is good without it.`),
          ),
    );
    const ways = (note) =>
      waysToTake({
        sheets: () => [says()],
        write: asText,
        tell: (text) => {
          fill(note, text);
          tell(text);
        },
      });
    fill(doing, ways(taken), missing.length > 0 && askButton(t`Ask again`, missing, "btn line"));
    fill(goesOut);
    const note = el("p");
    fill(below, el("div", { class: "do" }, ways(note)), note);
    if (owner.dataset.of === String(sexOf())) return;
    owner.dataset.of = String(sexOf());
    fill(owner, atFridge(sexOf()));
  }

  addEventListener("resize", () => {
    if (section.hidden) return;
    voice.guide.keepRoom(); // the paper is as high as the bar leaves room
    paper.fitWindow();
  });

  // --- When it comes and goes -----------------------------------------------------------------------------

  async function show() {
    fill(taken);
    draw();
    await asks.prepare(() => open.size > 0).catch(() => {});
    isReady = true;
    section.classList.add("ready");
    if (!section.hidden) draw();
  }

  // What they write or tap meanwhile can change what there is to ask.
  visit.on("change", ({ what }) => {
    if (!section.hidden && ["words", "joint", "goals", "taps"].includes(what)) show();
  });
  return { show, leave() {} };
}
