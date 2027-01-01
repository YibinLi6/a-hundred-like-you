// Scene 4: how it went. The tables of all desks are added up, then the hundred show the result. The first
// look says what became of all hundred, and how it went with the pain. Below that, on scrolling: how
// easily, how sure, what might help, your hospital, the first weeks.

import { sayAnswer } from "../../count/sentences.js";
import { ofHundred } from "../../kit/lib/answer.js";
import { calm, el, fill, label } from "../../ui/dom.js";
import { t, together } from "../../ui/translate.js";
import { adding } from "./adding.js";
import { aloud } from "./aloud.js";
import { cardsFor, help, weeks } from "./cards.js";
import { compare } from "./compare.js";
import { headline } from "./headline.js";
import { heights } from "./heights.js";
import { hers } from "./hers.js";
import { hospital } from "./hospital.js";
import { isInLastLine } from "./last-line.js";
import { levels } from "./levels.js";
import { FORECAST, limits } from "./limits.js";
import { many } from "./many.js";
import { memory } from "./memory.js";
import { NEVER_TRIED, aboutTrying } from "./notes.js";
import { onward } from "./onward.js";
import { painLine } from "./pain.js";
import { inShort, whom } from "./whom.js";
import { forWhom, fromMe, lower, onlyClosest, smooth } from "./wording.js";
import { wrong } from "./wrong.js";

/** No answer waits longer than this for people to come in, in milliseconds. The first ones are there by then, and whoever is still on their way does what the number says when they arrive. */
const PATIENCE = 1700;
/** With less height than this it is hard to see what a hundred people do, in pixels. */
const LOW = 180;
/** Windows as wide as this have another layout for that (answer.css). */
const LAPTOP = matchMedia("(min-width: 78.01rem)");

/** The others did not answer both times, or could not be matched to their hospital record. */
const COUNTED = t`About one in four told the NHS how it went.`;

const pause = (time) => new Promise((resolve) => setTimeout(resolve, time));

export function answer(page) {
  const { visit, stage } = page;
  const section = document.getElementById("answer");
  const result = headline("answer-title"),
    title = result.element;
  const like = el("button", { type: "button", onClick: () => choose("mine") });
  const everyone = el("button", { type: "button", onClick: () => choose("everyone") });
  const sides = el("div", { class: "switch", role: "group", "aria-label": t`Whom to show` }, like, everyone);
  const second = el("div", { class: "second" }); // the same in the visitor's language
  const close = el("p", { class: "close t-label" }); // when there is hardly a difference
  const sum = adding();
  const stand = el("div", { class: "stand", dataset: { stand: "" } });
  const pain = painLine(page);
  const next = el("div", { class: "next" });
  const counted = whom(page, { id: "answer", onTry: tryIt }); // who was counted
  const sure = el("p");
  const regions = el("p");
  const toHelp = el("button", { class: "words to-help", type: "button", onClick: () => toPart("help") });
  const toLimits = el(
    "button",
    { class: "words", type: "button", onClick: () => toPart("limits") },
    el("span", {}, t`How sure is this?`),
  );
  const down = el("p", { class: "down" }); // to more about it, one beside the other
  const reader = aloud();
  const both = wrong(page); // what went well, what went wrong
  const others = compare(page, { draw, toPart }); // why 12 and not 30
  const hospitals = many(page); // why 256 of them
  const parts = [
    others,
    hospitals,
    levels(page),
    limits(page),
    both,
    help(page),
    hospital(page),
    weeks(page),
    onward(page),
  ];
  const below = el(
    "div",
    { class: "below" },
    parts.map(({ element }) => element),
  );
  const info = el("div", { class: "info" }, counted.element, sure, regions);
  const beside = el("div", { class: "sides" }, sides, close);
  const look = el(
    "div",
    { class: "look" },
    title,
    second,
    beside,
    stand,
    el("div", { class: "go" }, pain.element, next),
  );
  const first = el("div", { class: "first" }, look, info, down, sum.element);
  fill(section, first, below);

  const high = heights({ look, stand, next, beside, words: [title, pain.element, beside] });

  visit.on("change", ({ what }) => {
    if (section.hidden) return;
    if (what === "cards") drawBrought();
    // The guide can change whom the page shows, as the visitor can.
    if (what === "answer") others.leave();
    if (what === "figure" && others.onStage) {
      // the guide speaks of the visitor's own again
      others.leave();
      draw();
    }
    if (what === "answer" && !section.classList.contains("asking") && visit.shown(page.places.now.question)) draw();
  });
  let hasSaidNo = false; // just now, to what the guide has offered
  page.voice.agents.on("decided", ({ yes }) => {
    hasSaidNo = !yes;
  });
  for (const event of ["partner-reply", "offers", "offering", "change"])
    page.voice.agents.on(event, () => {
      if (section.hidden) return;
      // "offering" is her "Something else". It and a "No" are the taps that may give the row another line.
      drawBrought({ byHer: event === "offering" || (event === "offers" && hasSaidNo) });
      if (event === "offers") hasSaidNo = false;
    });

  let isSettled = false; // the number stands there, and nothing moves by itself any more
  let run = 0; // which visit to this scene is on stage, so that a late answer does not draw over a newer one

  /**
   * Whoever switches to and fro finds everything where it was. So the words of both sides are written,
   * those to be shown last, and keep the room of the side that needs more. The switch stays under the
   * finger, and people stay where they stand.
   */
  function keepingRoom(question, writes) {
    const heightOf = (part) => part.getBoundingClientRect().height;
    const measure = () =>
      writes.map((write) => {
        write();
        // On a phone only the first part of it is above the people.
        const inHers = heightOf(second) || (second.firstChild ? heightOf(second.firstChild) : 0);
        return { title: heightOf(title), inHers, info: heightOf(info), people: heightOf(stand) };
      });
    if (crowded !== question) freeRoom();
    for (const part of [title, second, info]) part.style.removeProperty("--spare");
    let needs = high.makeRoom(measure);
    if (!crowded && LAPTOP.matches && (first.classList.contains("loss") || needs.some(({ people }) => people < LOW))) {
      crowded = question;
      first.classList.add("much");
      needs = measure();
    }
    const least = Math.min(...needs.map(({ people }) => people));
    const spare = (part, name) =>
      part.style.setProperty("--spare", `${Math.max(...needs.map((need) => need[name])) - needs.at(-1)[name]}px`);
    spare(title, "title");
    spare(second, "inHers");
    high.tell();
    if (LAPTOP.matches && heightOf(stand) > least) spare(info, "info"); // where it is what holds people down
  }
  let crowded = null; // the question with so much to say that its answer is laid out another way
  function freeRoom() {
    crowded = null;
    first.classList.remove("much");
    for (const part of [title, second, info]) part.style.removeProperty("--spare");
  }

  /** Somebody who is at one of the controls beside the number, or in the row below it, stays there when they are written anew. */
  function holdingFocus(write) {
    const at = [info, down].some((part) => part.contains(document.activeElement)) ? document.activeElement : null;
    const nameOf = (control) => control.dataset.trait ?? control.textContent;
    write();
    if (!at || at.isConnected) return;
    const same = [...first.querySelectorAll(".info [data-trait], .info button, .down > *")].find(
      (control) => nameOf(control) === nameOf(at),
    );
    (same ?? info.querySelector(".whom")).focus({ preventScroll: true });
  }

  let words = null; // writes the answer that stands there
  const sizeOf = ({ clientWidth, clientHeight }) => `${clientWidth}x${clientHeight}`;
  let size = sizeOf(document.documentElement);
  addEventListener("resize", () => {
    const before = size;
    size = sizeOf(document.documentElement);
    if (size === before) return; // only the bars of a phone's browser
    freeRoom();
    if (words && !section.hidden) holdingFocus(words);
  });

  function choose(group) {
    const { question } = page.places.now;
    visit.choose(question, group === "everyone" ? "everyone" : visit.shown(question).step);
  }

  /** Another answer about the visitor. The tables are here already, so the people change at once. */
  async function tryIt(name, value) {
    visit.tap(name, value);
    await visit.answer(page.places.now.question);
  }

  /**
   * Fetches the tables of all regions and adds them up. `again` asks those regions that did not answer.
   *
   * The answer is written as soon as it is there, but not shown yet. So everything has its place already
   * while the regions are added up, and people come in to where they will stand.
   */
  async function ask(question, { again = false } = {}) {
    const mine = ++run;
    isSettled = false;
    const desksKnown = page.partners().catch(() => {}); // without them nobody knows what the guide will offer
    const coming = stage.gather(question, { sex: question.traits.includes("sex") ? visit.tapped("sex") : null });
    const patience = pause(PATIENCE);
    others.prepare(question);
    if (visit.shown(question.id) && !again) return draw({ isBack: true });
    const desks = visit.count.regions.reduce((all, region) => all + region.desks, 0);
    section.classList.add("asking");
    words = null;
    freeRoom();
    result.wait(desks);
    sum.begin(desks);
    const { about } = await visit.answer(question.id, {
      onRegion: (region) => page.heardFrom(region),
      group: page.places.now.everyone ? "everyone" : null,
      again,
    });
    if (mine !== run) return;
    const { answer, group } = visit.shown(question.id);
    if (answer.everyone.people) {
      say();
      await sum.run(visit.count.byRegion(question.id, group === "everyone" ? {} : about), {
        like: group !== "everyone",
        desks: answer.desks,
        whose: page.whose,
        onStep: (part) => {
          if (mine === run && !coming) stage.crowd.known(part);
        },
      });
    }
    await Promise.race([Promise.all([coming, desksKnown]), patience]);
    if (mine === run) draw();
  }

  /** Which of the groups in the answer is on stage, as `sayAnswer` wants to know it, or "others": one of those in compare.js. */
  function onStage(question) {
    const { answer, step, group } = visit.shown(question.id),
      theirs = others.onStage;
    const chosen = theirs ? "others" : group === "everyone" ? "everyone" : step;
    const counted = (side) =>
      side === "others" ? theirs.step : side === "everyone" ? answer.everyone : answer.steps[side];
    const said = (side) =>
      side === "others" ? theirs.said : forWhom(sayAnswer(question, { ...answer, chosen: side }), page.whose);
    return { answer, step, chosen, counted, said };
  }

  const alike = () => (page.whose ? smooth(t`Like your ${t(page.whose)}`) : t`People like you`); // on the switch, and before who they are

  /** Writes the answer that is on stage. Returns what the picture needs. */
  function say() {
    const question = visit.questions.get(page.places.now.question);
    const { answer, step, chosen, counted: people, said } = onStage(question);
    const mine = said(chosen);
    const alone = step === "everyone" || Boolean(page.places.now.everyone); // there is nobody to compare with
    fill(close, mine.close);
    sides.hidden = alone || Boolean(mine.close);
    beside.hidden = sides.hidden && !mine.close;
    if (!sides.hidden) {
      for (const [button, name, side] of [
        [like, alike(), step],
        [everyone, t`Everyone`, "everyone"],
      ]) {
        const number = lower(said(side).number);
        // "Everyone 30" could be thirty of them, or the thirty in "30 more could".
        const share = t`${{ text: number }} of 100`.with(({ text }) => el("b", {}, text));
        fill(button, el("span", {}, name, " "), el("span", {}, share));
        label(button, "aria-label", t`${name}: ${number} of 100`);
        button.setAttribute("aria-pressed", String(side === chosen));
      }
    }
    down.hidden = false;
    pain.draw(question);
    fill(next, ways(question));
    const instead = onlyClosest(visit.standsFor(question.id))?.whole;
    fill(
      down,
      toLimits,
      others.linkFor(question),
      reader.button(together(mine.aloud, instead)),
      toHelp, // last, because it comes and goes
    );
    drawBrought();
    const both = sides.hidden ? [chosen] : [chosen === "everyone" ? step : "everyone", chosen];
    first.classList.toggle(
      "loss",
      both.some((side) => said(side).still),
    ); // it needs more room, on both sides of the switch
    words = () =>
      keepingRoom(
        question,
        both.map((side) => () => write(question, answer, side, people(side), said(side))),
      );
    holdingFocus(words);
    result.tell(
      together(
        mine.sentence,
        instead,
        ...mine.others.map(({ text }) => text),
        mine.still,
        answer.regions.leftOut.length > 0 && mine.regions,
      ),
    ); // whoever sees finds that beside the number
    return { question, answer, chosen, counted: people(chosen), said: mine };
  }

  /** `isBack` is for somebody who comes back to an answer: all of it comes with the scene. */
  function draw({ isBack = false } = {}) {
    const isNew = section.classList.contains("asking"),
      was = isNew || isBack ? null : result.old();
    section.classList.remove("asking");
    const question = visit.questions.get(page.places.now.question);
    const { answer, said } = onStage(question);
    if (!answer.everyone.people) return nothing(question, said("everyone"));
    const all = say(),
      { match, people, can } = all.counted;
    memory.shown = {
      question: question.id,
      about: answer.about,
      match,
      people,
      can,
      leftOut: answer.regions.leftOut.map(({ id }) => id),
    };
    below.hidden = false;
    for (const part of parts) part.draw(all);
    if (isNew) result.come({ after: [beside, pain.element, next, info, down] });
    else if (was && was.textContent !== result.number) result.come({ was });
    stage.show({ counted: ofHundred(all.counted.share), partly: all.said.partly, sex: all.counted.match?.sex });
    isSettled = true;
    page.voice.stands();
  }

  /** The number, its sentence, and who was counted, for one side of the switch, or for a group of other people. */
  function write(question, answer, side, group, said) {
    result.write({
      share: ofHundred(group.share),
      of: said.among,
      what: said.what ?? t`${said.did}, ${said.when}.`,
      more: said.others.map(({ text }) => text).filter(Boolean),
      aside: aboutTrying(question) && NEVER_TRIED,
      loss: said.still,
      name: alike(),
      like: typeof side === "number" ? inShort(question, group) : null,
      instead: onlyClosest(visit.standsFor(question.id)),
    });
    const { whole } = onlyClosest(visit.standsFor(question.id)) ?? {};
    const became = said.others.map(({ text }) => text),
      forecast = forWhom(FORECAST, page.whose);
    fill(
      second,
      hers.line("main", said.sentence),
      hers.line("rest-of-it", whole, ...became, aboutTrying(question) && NEVER_TRIED, said.still, forecast),
      hers.madeBy(true),
    );
    first.classList.toggle("in-two", second.childElementCount > 0);
    counted.draw(question, said, others.atAnyAge);
    fill(sure, together(others.back, said.unused, giveOrTake(group), COUNTED));
    const { leftOut } = answer.regions,
      canStillCome = leftOut.some(({ reason }) => reason !== "apart"); // numbers that don't fit would be the same again
    fill(regions, leftOut.length > 0 && together(said.regions, canStillCome && askAgain("words")));
  }

  /**
   * The way to what might help, with how many cards the evidence desk has sent on this. It isn't there while the guide
   * offers to ask that desk: the same would stand there twice. Once the number is there, the link comes and goes only where
   * the row stays as high as it is. Only when she has turned the offer down does it take a line of its own, as on a phone,
   * and whoever reads below keeps their place.
   */
  function drawBrought({ byHer = false } = {}) {
    const cards = cardsFor(page, "evidence", visit.questions.get(page.places.now.question)).length;
    const howMany = cards > 0 && el("span", { class: "how-many" }, cards === 1 ? t`1 card` : t`${cards} cards`);
    fill(toHelp, together(t`What might help?`, howMany));
    const hidden = cards === 0 && page.voice.isOffering("evidence");
    if (hidden === toHelp.hidden) return;
    if (!isSettled || isInLastLine(toHelp, down)) toHelp.hidden = hidden;
    else if (byHer && !hidden) page.voice.stay(() => (toHelp.hidden = false));
  }

  /** No region can be used. Everything the visitor said and tapped is still there. */
  function nothing(question, said) {
    words = null;
    memory.shown = null;
    freeRoom();
    first.classList.remove("loss", "in-two");
    fill(second);
    result.write({ share: null, of: t`hospitals can be counted`, what: said.regions });
    result.tell(together(t`${0} hospitals can be counted.`, said.regions));
    for (const part of [close, sure, regions]) fill(part);
    beside.hidden = pain.element.hidden = down.hidden = true;
    counted.draw(question, { from: "" });
    below.hidden = true;
    fill(next, askAgain("btn"));
    high.makeRoom(() => [{ title: 0 }]); // these words have one side only, and stand there already
  }

  const askAgain = (looks) =>
    el(
      "button",
      {
        class: looks,
        type: "button",
        onClick: () => {
          ask(visit.questions.get(page.places.now.question), { again: true });
          title.focus(); // the button goes while they are asked, and here is what comes of it
        },
      },
      t`Ask them again`,
    );

  function ways(question) {
    const back = both.wayBack(question);
    const way = page.places.now.everyone
      ? { place: { scene: "about", question: question.id }, say: fromMe(t`Find people like me`, page.whose) }
      : !back && page.after(question.id);
    const fridge =
      way &&
      way.place.scene === "sheet" &&
      el(
        "button",
        { class: "too", type: "button", onClick: () => page.places.go({ scene: "sheet", view: "fridge" }) },
        t`And one for the fridge`,
      );
    return [
      back,
      way &&
        el(
          "button",
          { class: back ? "btn line" : "btn", type: "button", onClick: () => page.places.go(way.place) },
          way.say,
        ),
      fridge,
    ];
  }

  function toPart(name) {
    const part = section.querySelector(`#${name}`);
    part.scrollIntoView({ behavior: calm() ? "instant" : "smooth", block: "start" });
    part.querySelector("h2").focus({ preventScroll: true });
  }

  /** To "Why 256 hospitals?", from the window behind the line on top. From another scene the answer comes first. */
  page.showWhy = (question) => {
    hospitals.unfold();
    if (section.hidden) page.places.go({ scene: "answer", question, part: "many" });
    else toPart("many");
  };

  return {
    section,
    title: t`How it went`,
    show({ question }) {
      others.leave();
      ask(visit.questions.get(question));
      stage.stand(stand);
    },
    leave() {
      run += 1;
      counted.close();
      reader.stop();
    },
  };
}

/** The range of `said.range`, in few words. */
const giveOrTake = ({ low, high }) =>
  t`Give or take a few: ${Math.floor(low * 100)} to ${Math.ceil(high * 100)} of 100.`;
