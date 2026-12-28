// The scene of the page for the fridge. The visitor says in which month the operation is and says yes once.
// Then this page asks our two desks, and Sow Clock for a gardener who wants to kneel. Code words the request and
// code answers it, so no AI is needed. Whoever has answered writes its lines into the rows, one website after
// the other, so that everybody can see who says what.
//
// What a desk answers only says which of its lines fit. The page shows them from the desk's plan.json, checked
// against the hash that epoch.json has for it, as it does with the cards. Of Sow Clock it takes the names of
// plants that it knows.
//
// What stands on the page is the answer to exactly these words. With another goal or another joint they are
// others, and the page is empty again.

import { askBridge } from "../../agents/bridge.js";
import { calm, el, fill } from "../../ui/dom.js";
import { tell } from "../../ui/ears.js";
import { capital, inEnglish, list, SPACE, spokenNow, t, together } from "../../ui/translate.js";
import { operationMonth } from "../errands.js";
import { isForNow, knownOf, requestFor, rowsOf, sayPlants, suffixOf } from "../fridge-plan.js";
import { learnLife } from "../life.js";
import { pageOf } from "./asking.js";
import { atFridge, inRow } from "./fridge-people.js";
import {
  aboutOf,
  asText,
  CALLS,
  dateOf,
  desksOf,
  OTHER_TEAM,
  sayFilled,
  smallType,
  SOURCE,
  timeOf,
} from "./fridge-words.js";
import { NARROW } from "./narrow.js";
import { figure } from "./sheet-words.js";
import { isAboutGarden } from "./sowing.js";
import { waysToTake } from "./take.js";
import { DESKS, MY_JOINT } from "./wording.js";

/** So long a website has time to answer, in milliseconds. The page is good without it. */
const PATIENCE = 12_000;
/** What we call on the bridges of our two desks. */
const PLAN = "plan_months";
const MONTHS = 12;

/** So many empty lines a row has before anything stands in it. */
const EMPTY = { before: 2, "first 2 weeks": 3, "weeks 2 to 6": 2, "weeks 6 to 12": 1, "3 months": 1, "6 months": 1 };
/** What somebody does in these months, and in the last ones, when their first goal is about it. */
const POSES = {
  before: "bag",
  "first 2 weeks": "walkFrame",
  "weeks 2 to 6": "walkStick",
  "weeks 6 to 12": "walk",
  "3 months": "stroll",
  sowing: "kneelOne",
  "6 months": "danceAlone",
};
const AT_GOAL = {
  wash: "bath",
  transport: "ride",
  walk: "stroll",
  stand: "rise",
  work: "sweep",
  shop: "carry",
  stairs: "climb",
  socks: "pullSock",
};

/** What a printed page holds without its margins, and the property that says how large the type on it can be. */
const PAPERS = { "--type-a4": ["188mm", "274mm"], "--type-letter": ["193.9mm", "256.5mm"] };
const LARGEST = 13,
  SMALLEST = 6,
  STEP = 0.1; // points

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
  t`The hospital desks are still counting.`,
  t`One website is on it.`,
  t`Two websites are on it.`,
  t`Three websites are on it.`,
];

/** Puts nodes into a parent in this order, and nothing else. What was there already is not moved, so that nothing on its way begins again and the focus stays. */
function place(parent, nodes) {
  for (const node of [...parent.childNodes]) if (!nodes.includes(node)) node.remove();
  nodes.forEach((node, i) => {
    if (parent.childNodes[i] !== node) parent.insertBefore(node, parent.childNodes[i] ?? null);
  });
}

export function fridgePage(page, { section, kitchen, words }) {
  const { visit, voice } = page,
    { agents } = voice;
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
    owner = el("div", { class: "spot" });
  words.append(el("div", { class: "fridge-side" }, lead, choice, doing, goesOut, taken), owner);
  kitchen.append(door, below);
  section.append(trial);

  const plans = {}; // the lines of our desks, as they published them
  let partners = null,
    clock = null,
    now = null; // who can be asked, and what would go out: see asking()
  let isReady = false; // whether all of that is here, and what stood on the paper before a reload, too. The page can turn into another language meanwhile, and is drawn once more
  let waiting = new Set(),
    open = new Set(); // who has been asked and has not answered, and whose lines are not on the paper yet
  let writing = null; // whose lines come in just now
  let late = null; // whose place is kept until they answer, or null when somebody is asked again: other lines have it by then, and the last one gives way
  const rows = new Map(),
    lines = new Map(); // what is on the paper, by what it is for

  // --- What there is to ask, and whom ------------------------------------------------------------------

  /** The month they chose, or told: { year, month }, or null. */
  function planned() {
    const { month } = page.fridge;
    if (month === "") return null; // they don't know it yet
    if (month) return { year: Number(month.slice(0, 4)), month: Number(month.slice(5)) };
    const told = operationMonth(visit),
      today = new Date();
    return told && { year: today.getFullYear() + (told < today.getMonth() + 1), month: told };
  }

  /** What goes out, and to whom: { id, request, asked: [{ who, site, ask }] }, or null while nobody knows the joint. */
  function asking() {
    const { joint } = visit;
    if (!joint || !partners) return null;
    const { life, goals } = knownOf(visit, page.goals, agents.askedBack.entry?.asks),
      request = requestFor({ joint, life, goals }),
      sentence = inEnglish(request);
    const asked = ["recovery", "evidence"].map((who) => ({
      who,
      site: partners.desk(who),
      ask: (one) => askDesk(one, sentence),
    }));
    if (clock && goals.some((id) => clock.goals.includes(id)) && isAboutGarden(visit.text, clock))
      asked.push({ who: "garden", site: clock.site, ask: askGarden });
    return { request, asked, id: `${sentence} ${asked.map(({ who }) => who).join(" ")}` };
  }

  const isAsked = () => now !== null && page.fridge.id === now.id;
  /** What came back so far: { who: what they said, or null }. Empty before the visitor has said yes. */
  const said = () => (isAsked() ? page.fridge.said : {});
  /** When no region answered there is a count, too, of no desks at all. */
  const isCounted = () => page.goals.length === 0 || visit.shown(page.goals[0].question)?.answer.desks > 0;
  /** Those who were asked and did not answer. The desks of the hospitals are one of them. */
  const silent = () => [...now.asked.filter(({ who }) => !said()[who]), ...(isCounted() ? [] : [HOSPITALS])];

  // --- Asking ----------------------------------------------------------------------------------------------

  /** Every request stands in "Who was asked", like those of the guide. */
  async function send({ site }, action, args, what) {
    const entry = agents.notes(site, what);
    voice.asked.update();
    try {
      return {
        entry,
        reply: await askBridge({
          address: site.url,
          label: site.name,
          action,
          args,
          signal: AbortSignal.timeout(PATIENCE),
        }),
      };
    } catch (error) {
      entry.failed = "The site did not answer.";
      throw error;
    }
  }

  const nameOfLine = ({ ref, when, do: { en } }) => `${ref} ${when} ${en}`;
  const readPlan = async (desk) => {
    plans[desk] ??= await partners.plan(desk);
  };

  async function askDesk(one, sentence) {
    const [{ reply, entry }] = await Promise.all([send(one, PLAN, { about: sentence }, sentence), readPlan(one.who)]);
    const theirs = new Set(reply.lines.map(nameOfLine));
    entry.reply = { text: String(reply.report), shown: reply.lines.map(({ ref }) => ref) };
    return plans[one.who].map(nameOfLine).filter((name) => theirs.has(name));
  }

  /** Its list is the same for everybody. If they have asked for it already, it is here (sow-clock.js). */
  const askGarden = async () => (await page.sowClock.ask()) !== null;

  /** The answer of people like them. It is counted as for the page with that answer, and nothing about them goes out. */
  async function count() {
    if (isCounted()) return;
    const [{ question }] = page.goals,
      onRegion = (region) => page.heardFrom(region);
    const { missing } = await visit.answer(question, { onRegion });
    if (missing) await visit.answer(question, { onRegion, group: "everyone" });
  }
  const HOSPITALS = { who: "hospitals", ask: count };

  /** The visitor has said yes. */
  async function ask(some) {
    const isAgain = isAsked();
    if (!isAgain) page.keepFridge({ id: now.id, said: {} });
    const { said: answers } = page.fridge,
      isStill = () => page.fridge.said === answers;
    [waiting, open, writing] = [new Set(some.map(({ who }) => who)), new Set(some.map(({ who }) => who)), null];
    late = isAgain ? null : waiting;
    draw();
    title.focus({ preventScroll: true }); // the button is gone
    if (NARROW.matches) door.scrollIntoView({ behavior: calm() ? "instant" : "smooth", block: "start" });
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

  /** What a desk said, in the language of the page: [{ id, who, when, for, last, text, lang, by, link }]. */
  function linesFrom(desk) {
    const { code } = spokenNow(),
      byName = new Map(plans[desk]?.map((line) => [nameOfLine(line), line]));
    return (said()[desk] ?? [])
      .flatMap((name) => byName.get(name) ?? [])
      .map((line) => ({
        ...line,
        id: `${nameOfLine(line)} ${code}`,
        who: desk,
        text: line.do[code] ?? line.do.en,
        lang: code in line.do ? null : "en",
        by: SOURCE[desk],
        link: `${pageOf(partners.desk(desk))}#${line.ref}`,
      }));
  }

  function gardenLine(when) {
    const { plants } = page.sowClock,
      text = said().garden && plants && sayPlants(plants, when?.month);
    return text ? { id: `garden ${inEnglish(text)}`, who: "garden", text, by: clock.name, link: clock.page } : null;
  }

  function countLine() {
    const [goal] = page.goals,
      it =
        isAsked() && !waiting.has("hospitals") && goal && figure(visit, visit.questions.get(goal.question), page.whose);
    if (!it) return null;
    const { desks } = visit.shown(goal.question).answer,
      text = together(it.of, it.some);
    return { id: `count ${text} ${desks}`, who: "hospitals", tells: true, text, by: desksOf(desks), desks };
  }

  const wants = (goal) => page.goals.some(({ question }) => suffixOf(question) === goal);
  function poseOf(when) {
    if (when === "3 months" && wants("kneel")) return POSES.sowing;
    if (when === "weeks 2 to 6" && wants("night")) return "sleep";
    return (when === "6 months" && page.goals.length > 0 && AT_GOAL[suffixOf(page.goals[0].question)]) || POSES[when];
  }

  /** The page as it is now: { title, about, rows, calls, from, small, desks }. A line of a website that has not had its turn is there, too. */
  function says() {
    const { joint } = visit,
      when = planned(),
      count = countLine();
    const there = new Set(late && [...lines].filter(([, element]) => element.isConnected).map(([id]) => id));
    const all = rowsOf({
      month: when?.month ?? null,
      lines: ["recovery", "evidence"].flatMap(linesFrom),
      garden: gardenLine(when),
      count,
      late: late ?? undefined,
      there,
    });
    // When nobody has answered, the empty lines stay. They can be written on.
    const isFull = isAsked() && waiting.size === 0 && all.some((row) => row.lines.some((line) => line !== count));
    const isLate = when !== null && isForNow(when, new Date());
    const some = all
      .map((row) => ({
        ...row,
        time: timeOf(row, isLate && row.when === "before"),
        pose: poseOf(row.when),
        empty: isFull ? 0 : Math.max(0, (EMPTY[row.when] ?? 0) - row.lines.length),
      }))
      .filter((row) => row.lines.length + row.empty > 0);
    const from = ["recovery", "evidence", "garden", "hospitals"].filter((who) =>
      some.some((row) => row.lines.some((line) => line.who === who)),
    );
    return {
      title: page.whose ? t`For the fridge` : t`For my fridge`,
      about: joint ? aboutOf(joint, when) : "",
      rows: some,
      calls: CALLS[joint ?? "either"],
      from,
      desks: count?.desks,
      small: smallType({ from, clock: clock?.name, desks: count?.desks }),
      note: page.example?.note,
    };
  }

  /** `news` is whose turn it is. Their lines come in from the right, one after the other. */
  function draw(news = null) {
    now = isReady ? asking() : null;
    const it = says();
    drawPaper(it, news);
    drawSide(it);
    if (section.hidden) return;
    fitWindow();
    fitPaper();
  }

  function drawPaper(it, news) {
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
            if (isAsked() && open.has(line.who)) return blank(line);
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
    fill(
      calls,
      it.calls.map(([number, signs]) => el("div", {}, el("a", { href: `tel:${number}` }, number), el("p", {}, signs))),
    );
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

  const sexOf = () => (["woman", "man"].includes(visit.tapped("sex")) ? visit.tapped("sex") : null);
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
  const nameOf = ({ who, site }) =>
    who === "hospitals" ? t`the desks of the hospitals` : (DESKS[who] ?? t`${site.name}`);

  function drawSide(it) {
    const isKnown = Boolean(visit.joint),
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
          one ? t`${capital(nameOf(one))} is writing.` : t`${it.desks} hospital desks are writing.`,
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
    else fill(doing, now && button(ASK[now.asked.length], () => ask([...now.asked, HOSPITALS])));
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
    const missing = silent(),
      names = list(missing.map(nameOf));
    fill(
      lead,
      it.from.length === 0
        ? t`Nobody answered. Ask again, or print the page and write on it yourself.`
        : together(
            sayFilled(it, clock?.name),
            missing.length > 0 && t`No answer came from ${names}. The page is good without it.`,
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
    fill(doing, ways(taken), missing.length > 0 && button(t`Ask again`, () => ask(missing), "btn line"));
    fill(goesOut);
    const note = el("p");
    fill(below, el("div", { class: "do" }, ways(note)), note);
    if (owner.dataset.of === String(sexOf())) return;
    owner.dataset.of = String(sexOf());
    fill(owner, atFridge(sexOf()));
  }

  /** On a laptop the whole page can be seen in one look. When it is long, all of it is a little smaller. */
  function fitWindow() {
    kitchen.style.removeProperty("--fits");
    const room = parseFloat(getComputedStyle(paper).minHeight);
    if (room > 0 && paper.offsetHeight > room)
      kitchen.style.setProperty("--fits", (room / paper.offsetHeight).toFixed(3));
  }
  addEventListener("resize", () => {
    if (section.hidden) return;
    voice.guide.keepRoom(); // the paper is as high as the bar leaves room
    fitWindow();
  });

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
  }

  // --- When it comes and goes -----------------------------------------------------------------------------

  /** Finds out who can be asked, and brings back what stood here before the page was loaded again. */
  async function prepare() {
    partners = await page.partners();
    const { finder, text } = visit;
    const [all] = await Promise.all([
      partners.neighbours().catch(() => []),
      learnLife(finder, text),
      finder.learn(text),
      document.fonts.ready,
    ]);
    clock = all.find(({ name }) => name === "Sow Clock") ?? null;
    now = asking();
    if (!isAsked()) return;
    await Promise.all(
      ["recovery", "evidence"].filter((desk) => said()[desk]).map((desk) => readPlan(desk).catch(() => {})),
    );
    if (open.size === 0) await count().catch(() => {});
  }

  async function show() {
    fill(taken);
    draw();
    await prepare().catch(() => {});
    isReady = true;
    if (!section.hidden) draw();
  }

  // What they write or tap meanwhile can change what there is to ask.
  visit.on("change", ({ what }) => {
    if (!section.hidden && ["words", "joint", "goals", "taps"].includes(what)) show();
  });
  return { show, leave() {} };
}
