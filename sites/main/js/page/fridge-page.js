// The scene of the page for the fridge. The visitor says in which month the operation is and says yes once.
// Then this page asks our two desks, and Sow Clock for a gardener who wants to kneel. Code words the request and
// code answers it, so no AI is needed. Each line falls into its row as soon as its website has answered.
//
// What a desk answers only says which of its lines fit. The page shows them from the desk's plan.json, checked
// against the hash that epoch.json has for it, as it does with the cards. Of Sow Clock it takes the names of
// plants that it knows.
//
// What stands on the page is the answer to exactly these words. With another goal or another joint they are
// others, and the page is empty again.

import { askBridge } from "../../agents/bridge.js";
import { topicsIn } from "../../agents/topics.js";
import { calm, el, fill } from "../../ui/dom.js";
import { tell } from "../../ui/ears.js";
import { capital, inEnglish, list, spokenNow, t, together } from "../../ui/translate.js";
import { operationMonth } from "../errands.js";
import { plantsIn, requestFor, rowsOf, sayPlants, suffixOf } from "../fridge-plan.js";
import { learnLife, lifeIn } from "../life.js";
import { atFridge, inRow } from "./fridge-people.js";
import { aboutOf, asText, CALLS, dateOf, desksOf, OTHER_TEAM, OWN_FIRST, sayFilled, smallType, SOURCE, timeOf } from "./fridge-words.js";
import { NARROW } from "./narrow.js";
import { figure } from "./sheet-words.js";
import { isAboutGarden } from "./sowing.js";
import { waysToTake } from "./take.js";
import { DESKS, MY_JOINT } from "./wording.js";

/** So long a website has time to answer, in milliseconds. The page is good without it. */
const PATIENCE = 12_000;
/** What we call on the bridges of the others. */
const PLAN = "plan_months", CATALOGUE = "get_crop_catalog";
const MONTHS = 12;

/** So many empty lines a row has before anything stands in it. */
const EMPTY = { before: 2, "first 2 weeks": 3, "weeks 2 to 6": 2, "weeks 6 to 12": 1, "3 months": 1, "6 months": 1 };
/** What somebody does in these months. In the last ones it is what their first goal is about, unless they do that further up already. */
const POSES = { before: "bag", "first 2 weeks": "walkFrame", "weeks 2 to 6": "walkStick", "weeks 6 to 12": "walk", "3 months": "stroll", sowing: "kneelOne" };
const AT_GOAL = { wash: "bath", transport: "ride", walk: "stroll", stand: "rise", work: "sweep", shop: "carry", stairs: "climb", socks: "pullSock" };

/** What a printed page holds without its margins, and the property that says how large the type on it can be. */
const PAPERS = { "--type-a4": ["188mm", "274mm"], "--type-letter": ["193.9mm", "256.5mm"] };
const LARGEST = 15, SMALLEST = 7, STEP = 0.25; // points

const ASK = [null, t`Ask one website`, t`Ask two websites`, t`Ask three websites`];
const MORE = [null, t`One more is on it.`, t`Two more are on it.`, t`Three more are on it.`];

/** Puts nodes into a parent in this order. Whatever is in its place stays there, so that nothing on its way begins again. */
function place(parent, nodes) {
  nodes.forEach((node, i) => { if (parent.children[i] !== node) parent.insertBefore(node, parent.children[i] ?? null); });
  while (parent.children.length > nodes.length) parent.lastElementChild.remove();
}

export function fridgePage(page, { section, kitchen, words }) {
  const { visit, voice } = page, { agents } = voice;
  const paper = el("article", { class: "fridge-paper" }), header = el("header"), body = el("div", { class: "rows" }), calls = el("div", { class: "fridge-calls" }), small = el("p", { class: "origin" });
  const door = el("div", { class: "fridge-door" }, el("span", { class: "magnet" }), paper);
  const trial = el("div", { class: "fridge-trial", "aria-hidden": "true", inert: true }); // as large as a printed page, and nobody sees it
  const lead = el("p", { class: "fridge-lead" }), choice = el("div", { class: "which-month" }), doing = el("div", { class: "do" }), exact = el("div", { class: "goes-out" }), taken = el("p");
  const side = el("div", { class: "fridge-side" }, lead, choice, doing, exact, taken);
  words.append(side);
  kitchen.append(door);
  section.append(trial);
  fill(paper, header, body, calls, small);

  let partners = null, clock = null, plans = {}; // who can be asked, and the lines of our desks as they published them
  let life = [], now = null; // what they told about their life, and what would go out now: see asking()
  let waiting = new Set(); // who has been asked and has not answered
  const rows = new Map(), lines = new Map(); // the elements on the paper, by what they are for

  // --- What there is to ask, and to whom -------------------------------------------------------------

  /** The month they chose, or told: { year, month }, or null. */
  function planned() {
    const { month } = page.fridge;
    if (month === "") return null;
    if (month) return { year: Number(month.slice(0, 4)), month: Number(month.slice(5)) };
    const told = operationMonth(visit), today = new Date();
    return told && { year: today.getFullYear() + (told < today.getMonth() + 1), month: told };
  }

  function asking() {
    const { joint } = visit, goals = page.goals.map(({ question }) => question);
    if (!joint || !partners) return null;
    const request = requestFor({ joint, life, goals });
    const sites = ["recovery", "evidence"].map((kind) => ({ who: kind, site: partners.desk(kind) }));
    if (clock && goals.some((id) => clock.goals.includes(id)) && isAboutGarden(visit.text, clock)) sites.push({ who: "garden", site: clock.site });
    return { request, sites, id: `${inEnglish(request)} ${sites.map(({ who }) => who).join(" ")}` };
  }

  /** What came back so far: { who: what they said, or null }. Empty before the visitor has said yes. */
  const said = () => (now && page.fridge.id === now.id ? page.fridge.said : {});
  const isAsked = () => Boolean(now) && page.fridge.id === now.id;
  const silent = () => now.sites.filter(({ who }) => !waiting.has(who) && !said()[who]);

  // --- Asking ----------------------------------------------------------------------------------------

  /** Every request stands in "Who was asked", like those of the guide. */
  async function send({ site }, action, args, what) {
    const entry = agents.notes?.(site, what) ?? {};
    voice.asked.update();
    try {
      const reply = await askBridge({ address: site.url, label: site.name, action, args, signal: AbortSignal.timeout(PATIENCE) });
      return { reply, entry };
    } catch (error) {
      entry.failed = "The site did not answer.";
      throw error;
    }
  }

  const nameOfLine = ({ ref, when }) => `${ref} ${when}`;
  async function askDesk(one, request) {
    const [{ reply, entry }] = await Promise.all([send(one, PLAN, { about: request }, request), readPlan(one.who)]);
    const theirs = new Set(reply.lines.map(({ ref, when, do: { en } }) => `${ref} ${when} ${en}`));
    entry.reply = { text: String(reply.report), shown: reply.lines.map(({ ref }) => ref) };
    return plans[one.who].filter((line) => theirs.has(`${nameOfLine(line)} ${line.do.en}`)).map((line) => `${nameOfLine(line)} ${line.do.en}`);
  }

  async function askGarden(one) {
    const { reply, entry } = await send(one, CATALOGUE, {}, CATALOGUE);
    entry.reply = { text: `${reply.catalog.map(({ name }) => String(name)).join(", ").slice(0, 400)} […]`, shown: [] };
    return plantsIn(reply);
  }

  async function readPlan(desk) {
    plans[desk] ??= await partners.plan(desk);
  }

  /** The answer of people like them. It is counted as for the page with that answer, and nothing about them goes out. */
  async function countThem() {
    const [goal] = page.goals;
    if (!goal || visit.shown(goal.question)) return;
    const onRegion = (region) => page.heardFrom(region);
    const answer = await visit.answer(goal.question, { onRegion });
    if (answer.missing) await visit.answer(goal.question, { onRegion, group: "everyone" });
  }

  /** The visitor has said yes. Asks these websites, and the desks of the hospitals. */
  async function ask(some) {
    const { id, request } = now, words = inEnglish(request);
    if (page.fridge.id !== id) page.keepFridge({ id, said: {} });
    const { said: answers } = page.fridge, isStill = () => page.fridge.said === answers;
    waiting = new Set([...some.map(({ who }) => who), "hospitals"]);
    draw();
    header.querySelector("h2").focus({ preventScroll: true }); // the button is gone
    if (NARROW.matches) door.scrollIntoView({ behavior: calm() ? "instant" : "smooth", block: "start" });
    const arrived = (who) => {
      if (!isStill()) return;
      waiting.delete(who);
      voice.asked.update();
      draw(who);
    };
    await Promise.all([
      ...some.map(async (one) => {
        answers[one.who] = await (one.who === "garden" ? askGarden(one) : askDesk(one, words)).catch(() => null);
        if (isStill()) page.keepFridge({ said: answers });
        arrived(one.who);
      }),
      countThem().catch(() => {}).then(() => arrived("hospitals")),
    ]);
    if (isStill() && !section.hidden) tell(String(together(lead.textContent)));
  }

  // --- What stands on the paper ----------------------------------------------------------------------

  const inTheirLanguage = (words) => words[spokenNow().code] ?? words.en;

  function countLine() {
    const [goal] = page.goals;
    const it = isAsked() && !waiting.has("hospitals") && goal && figure(visit, visit.questions.get(goal.question), page.whose);
    if (!it) return null;
    const desks = page.asked().filter(({ ok }) => ok).reduce((sum, region) => sum + region.desks, 0);
    return { id: "count", from: "hospitals", text: together(it.of, it.some), by: desksOf(desks), desks };
  }

  /** The page as it is now: { title, about, rows, calls, from, small }. */
  function says() {
    const { joint } = visit, when = planned(), answers = said();
    const theirs = ["recovery", "evidence"].flatMap((desk) => (answers[desk] ?? []).map((name) => plans[desk]?.find((line) => `${nameOfLine(line)} ${line.do.en}` === name)).filter(Boolean).map((line) => ({
      ...line, id: `${nameOfLine(line)} ${line.do.en} ${spokenNow().code}`, from: desk, text: inTheirLanguage(line.do), lang: spokenNow().code in line.do ? null : "en", by: SOURCE[desk], link: `${partners.desk(desk).url}#${line.ref}`,
    })));
    const garden = answers.garden?.length > 0 ? { id: `garden ${Boolean(when)}`, from: "garden", text: sayPlants(answers.garden, when), by: clock.name, link: clock.page } : null;
    const count = countLine(), isOver = isAsked() && waiting.size === 0;
    const all = rowsOf({ month: when?.month ?? null, lines: theirs, garden, count });
    const nothing = all.every((row) => row.lines.length === 0 || row.lines[0] === count);
    const goal = page.goals[0] && suffixOf(page.goals[0].question);
    const filled = all.map((row) => ({
      ...row, time: timeOf(row), pose: poseOf(row, goal),
      empty: isOver && !nothing ? 0 : Math.max(0, (EMPTY[row.when] ?? 0) - row.lines.length),
    })).filter((row) => row.lines.length + row.empty > 0);
    const shown = filled.flatMap((row) => row.lines.map((line) => line.from));
    const from = ["recovery", "evidence", "garden", "hospitals"].filter((who) => shown.includes(who));
    return {
      title: page.whose ? t`For the fridge` : t`For my fridge`, about: joint ? aboutOf(joint, when) : "", rows: filled, calls: CALLS[joint ?? "either"],
      from, small: smallType({ from, clock: clock?.name, desks: count?.desks }), note: page.example?.note,
    };
  }

  /** What the person in a row does. Whoever may try to kneel by then, or has something to sow, kneels. */
  function poseOf({ when, lines: some }, goal) {
    if (some.some(({ from, ref }) => from === "garden" || (ref === "H21" && when === "3 months"))) return "kneelOne";
    if (some.some(({ ref }) => ref === "E16")) return "sleep";
    return when === "6 months" ? AT_GOAL[goal] ?? "danceAlone" : POSES[when];
  }

  /** `news` is who has just answered. Their lines come in from the right, one after the other. */
  function draw(news = null) {
    now = asking();
    const page_ = says();
    drawPaper(page_, news);
    drawSide(page_);
    fit();
    return page_;
  }

  function drawPaper({ title, about, rows: all, calls: numbers, small: words, note }, news) {
    fill(header, note && el("p", { class: "fridge-note" }, note), el("h2", { tabindex: "-1" }, title), about && el("p", {}, about));
    let count = 0;
    place(body, all.map((row) => {
      const { when, time, pose, lines: some, empty } = row;
      const parts = rows.get(when) ?? { element: el("section", { class: "fridge-row" }), who: el("div", { class: "doer" }), head: el("div", { class: "time" }), list: el("ul") };
      if (!rows.has(when)) {
        fill(parts.element, parts.who, parts.head, parts.list);
        rows.set(when, parts);
      }
      const sex = visit.tapped("sex"), figureOf = `${sex} ${pose}`;
      if (parts.figure !== figureOf) fill(parts.who, inRow(["woman", "man"].includes(sex) ? sex : null, pose));
      parts.figure = figureOf;
      fill(parts.head, el("h3", {}, time.title), time.below && el("p", {}, time.below));
      place(parts.list, [
        ...some.map((line) => {
          const isNew = !lines.has(line.id);
          const element = isNew ? lineOf(line) : lines.get(line.id);
          if (line.id === "count") fillLine(element, line);
          lines.set(line.id, element);
          if (isNew && news && !calm()) {
            element.classList.add("comes");
            element.style.setProperty("--nth", count++);
          }
          return element;
        }),
        ...Array.from({ length: empty }, () => el("li", { class: "blank", "aria-hidden": "true" }, el("i"), el("span"))),
      ]);
      return parts.element;
    }));
    fill(calls, numbers.map(([number, signs]) => el("div", {}, el("a", { href: `tel:${number}` }, number), el("p", {}, signs))));
    fill(small, words);
  }

  const lineOf = (line) => fillLine(el("li", { class: line.from === "hospitals" ? "count" : null }), line);
  function fillLine(element, { from: who, text, by, link, lang }) {
    const name = link ? el("a", { href: link, target: "_blank", rel: "noopener noreferrer" }, by) : by;
    return fill(element, who !== "hospitals" && el("i", { "aria-hidden": "true" }), el("p", { lang }, text),
      el("small", { class: who === "garden" ? "other" : null }, name, who === "garden" && el("span", {}, ", ", OTHER_TEAM)));
  }

  // --- Beside it --------------------------------------------------------------------------------------

  const months = el("select", { "aria-label": t`Month of the operation`, onChange: () => {
    page.keepFridge({ month: months.value === "?" ? null : months.value });
    draw();
  } });
  fill(choice, months);

  function drawMonths() {
    const today = new Date(), when = planned(), chosen = when ? `${when.year}-${String(when.month).padStart(2, "0")}` : page.fridge.month === "" ? "" : "?";
    const next = Array.from({ length: MONTHS }, (_, i) => new Date(Date.UTC(today.getFullYear(), today.getMonth() + i, 15))).map((date) => ({ year: date.getUTCFullYear(), month: date.getUTCMonth() + 1 }));
    fill(months, el("option", { value: "?", hidden: chosen !== "?" }, t`Which month?`), el("option", { value: "" }, t`I don't know yet`),
      next.map((one) => el("option", { value: `${one.year}-${String(one.month).padStart(2, "0")}` }, dateOf(one))));
    months.value = chosen;
  }

  const button = (name, onClick, look = "btn") => el("button", { class: look, type: "button", onClick }, name);
  const nameOf = ({ who, site }) => DESKS[who] ?? t`${site.name}`;
  let owner = null;

  function drawSide(it) {
    drawMonths();
    const { joint } = visit;
    choice.hidden = !joint;
    if (!joint) {
      fill(lead, t`What to do before and after, month by month. Which joint is it?`);
      fill(doing, ["knee", "hip"].map((one) => button(MY_JOINT[one], () => visit.setJoint(one))));
      fill(exact);
      return;
    }
    const isBusy = waiting.size > 0, isOver = isAsked() && !isBusy;
    section.classList.toggle("filled", isOver && it.from.length > 0);
    if (!isAsked()) {
      fill(lead, t`What to do before and after, month by month.`);
      fill(doing, now && button(ASK[now.sites.length], () => ask(now.sites)));
      fill(exact, now && [
        el("p", {}, t`Only this goes to them: “${now.request}”`),
        spokenNow().code !== "en" && el("p", { lang: "en" }, t`In English: ${inEnglish(now.request)}`),
        now.sites.some(({ who }) => who === "garden") && el("p", {}, t`${clock.name} only gets asked for its list of plants. It is another team's website.`),
      ]);
      return;
    }
    const open = now.sites.filter(({ who }) => waiting.has(who)), there = now.sites.filter(({ who }) => said()[who]);
    if (isBusy) {
      fill(lead, there.length > 0 && t`${capital(list(there.map(nameOf)))} answered.`, " ", open.length > 0 ? MORE[open.length] : t`The hospital desks are still counting.`);
      fill(doing);
      fill(exact);
      return;
    }
    const missing = silent();
    fill(lead, together(it.from.length > 0 && sayFilled(it.from, clock?.name), missing.length > 0 && t`No answer came from ${list(missing.map(nameOf))}. The page is good without it.`, OWN_FIRST));
    fill(doing, waysToTake({ sheets: () => [says()], write: asText, tell: (text) => { fill(taken, text); tell(text); } }), missing.length > 0 && button(t`Ask again`, () => ask(missing), "btn line"));
    fill(exact);
    if (!owner?.isConnected) {
      const sex = visit.tapped("sex");
      owner = el("div", { class: "spot" }, atFridge(["woman", "man"].includes(sex) ? sex : null));
      words.append(owner);
    }
  }

  /** The largest type with which it is still one page, for both sizes of paper. */
  function fit() {
    const copy = paper.cloneNode(true);
    fill(trial, copy);
    for (const [name, [width, height]] of Object.entries(PAPERS)) {
      Object.assign(trial.style, { width, height });
      let size = LARGEST;
      for (; size > SMALLEST; size -= STEP) {
        trial.style.setProperty("--type", `${size}pt`);
        if (copy.offsetHeight <= trial.clientHeight) break;
      }
      section.style.setProperty(name, `${size}pt`);
    }
    fill(trial);
  }

  // --- When it comes and goes ---------------------------------------------------------------------------

  /** Finds out who can be asked, and brings back what stood here before the page was loaded again. */
  async function prepare() {
    partners = await page.partners();
    const [all] = await Promise.all([partners.neighbours(), learnLife(visit.finder, visit.text), visit.finder.learn(visit.text), document.fonts.ready]);
    clock = all.find(({ name }) => name === "Sow Clock") ?? null;
    life = [...lifeIn(visit.finder, visit.text).keys()];
    if (topicsIn(visit.text).includes("stairs") && !life.includes("upstairs")) life.push("upstairs");
    now = asking();
    await Promise.all(["recovery", "evidence"].filter((desk) => said()[desk]).map(readPlan)).catch(() => {});
    if (isAsked() && waiting.size === 0) await countThem().catch(() => {});
  }

  async function show() {
    fill(taken);
    draw();
    await prepare().catch(() => {});
    if (!section.hidden) draw();
  }

  visit.on("change", ({ what }) => { if (!section.hidden && what !== "scene" && what !== "sheet") show(); });
  return { show, leave() {} };
}
