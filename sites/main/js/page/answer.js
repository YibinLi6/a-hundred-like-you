// Scene 4: how it went. The desks answer region by region, then the hundred show the result. Below
// that, on scrolling: how easily, how sure, what might help, your hospital, the first weeks.

import { sayAnswer, sayRegion } from "../../count/say.js";
import { calm, el, fill, number } from "../../ui/dom.js";
import { aloud } from "./aloud.js";
import { help, weeks } from "./cards.js";
import { hospital } from "./hospital.js";
import { levels } from "./levels.js";
import { limits } from "./limits.js";
import { onward } from "./onward.js";
import { whom } from "./whom.js";
import { lower } from "./wording.js";
import { wrong } from "./wrong.js";

/** The regions often answer all at once. This gives each its moment, in milliseconds. It is longer while people come in. */
const BEAT = 130, COMING = 230;
/** No answer waits longer than this for the last of them. */
const PATIENCE = 2600;
/** With less height than this it is hard to see what a hundred people do, in pixels. */
const LOW = 200;
/** Windows as wide as this have another layout for that (answer.css). */
const LAPTOP = matchMedia("(min-width: 78.01rem)");

/** "13", or "fewer than 1". */
const DIGITS = /^(\D*)(\d+)$/;

const pause = (time) => new Promise((resolve) => setTimeout(resolve, time));

export function answer(page) {
  const { visit, stage } = page;
  const section = document.getElementById("answer");
  const small = el("span", { class: "than t-sub" });
  const figure = el("span", { class: "t-number" });
  const of100 = el("span", { class: "t-say" });
  const what = el("span", { class: "rest" });
  const still = el("span", { class: "still" }); // for somebody who can do it now: what they could lose
  const title = el("h1", { class: "result", id: "answer-title", tabindex: "-1" }, el("span", { class: "figure" }, small, " ", figure), " ", el("span", { class: "sentence" }, of100, " ", what, " ", still));
  const like = el("button", { type: "button", onClick: () => choose("mine") });
  const everyone = el("button", { type: "button", onClick: () => choose("everyone") });
  const meanwhile = el("p", { class: "meanwhile" }); // which region has just answered
  const sides = el("div", { class: "sides" }, el("div", { class: "switch", role: "group", "aria-label": "Whom to show" }, like, everyone), meanwhile);
  const stand = el("div", { class: "stand", dataset: { stand: "" } });
  const next = el("div", { class: "next" });
  const counted = whom(page, { onTry: tryIt }); // who was counted
  const sure = el("p");
  const steps = el("p", { class: "steps" });
  const regions = el("p");
  const heard = el("p", { class: "ears", role: "status" }); // the result as a sentence, for a screen reader
  const toHelp = el("button", { class: "words", type: "button", onClick: () => toPart("help") });
  const reader = aloud();
  const both = wrong(page); // what went well, what went wrong
  const parts = [levels(page), limits(page), both, help(page), hospital(page), weeks(page), onward(page)];
  const below = el("div", { class: "below" }, parts.map(({ element }) => element));
  const info = el("div", { class: "info" }, counted.element, sure, steps, regions);
  const first = el("div", { class: "first" }, el("div", { class: "look" }, title, sides, stand, next), info);
  fill(section, first, heard, below);

  visit.on("change", ({ what }) => {
    if (section.hidden) return;
    if (what === "cards") drawBrought();
    // The guide can change whom the page shows, as the visitor can.
    if (what === "answer" && !section.classList.contains("asking") && visit.shown(page.places.now.question)) draw();
  });

  let run = 0; // which visit to this scene is on stage, so that a late answer does not draw over a newer one

  /** The first digit starts exactly on the page's left line, whatever its shape. */
  const pen = document.createElement("canvas").getContext("2d");
  function show(text, smaller = "") {
    pen.font = "700 100px Jost";
    figure.textContent = text;
    figure.style.marginInlineStart = `${pen.measureText(text).actualBoundingBoxLeft / 100}em`;
    small.textContent = smaller;
  }

  /**
   * Whoever switches to and fro finds everything where it was. So the words of both sides are written,
   * those to be shown last, and keep the room of the side that needs more. The switch stays under the
   * finger, and people stay where they stand.
   */
  function keepingRoom(question, writes) {
    const high = (part) => part.getBoundingClientRect().height;
    const measure = () => writes.map((write) => {
      write();
      return { title: high(title), info: high(info), people: high(stand), more: still.textContent !== "" };
    });
    if (crowded !== question) freeRoom();
    for (const part of [title, info]) part.style.removeProperty("--spare");
    let needs = measure();
    if (!crowded && LAPTOP.matches && needs.some(({ more, people }) => more || people < LOW)) {
      crowded = question;
      first.classList.add("much");
      needs = measure();
    }
    const least = Math.min(...needs.map(({ people }) => people));
    const spare = (part, name) => part.style.setProperty("--spare", `${Math.max(...needs.map((need) => need[name])) - needs.at(-1)[name]}px`);
    spare(title, "title");
    if (high(stand) > least + .5) spare(info, "info"); // where it is what holds people down
  }
  let crowded = null; // the question with so much to say that its answer is laid out another way
  function freeRoom() {
    crowded = null;
    first.classList.remove("much");
    for (const part of [title, info]) part.style.removeProperty("--spare");
  }

  /** Somebody who is at one of the controls beside the number stays there when they are written anew. */
  function holdingFocus(write) {
    const at = info.contains(document.activeElement) ? document.activeElement : null;
    const nameOf = (control) => control.dataset.trait ?? control.textContent.replace(/:.*/, "");
    write();
    if (!at || at.isConnected) return;
    const same = [...info.querySelectorAll("[data-trait], button")].find((control) => nameOf(control) === nameOf(at));
    (same ?? info.querySelector(".whom")).focus({ preventScroll: true });
  }

  let words = null; // writes the answer that stands there
  let wide = innerWidth;
  addEventListener("resize", () => {
    if (innerWidth === wide && !LAPTOP.matches) return; // only the bars of a phone's browser
    wide = innerWidth;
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

  /** Asks all regions, and tells of each as it answers. `again` asks those that did not. */
  async function ask(question, { again = false } = {}) {
    const mine = ++run;
    const coming = stage.gather(question, { sex: question.traits.includes("sex") ? visit.tapped("sex") : null });
    const patience = pause(PATIENCE);
    if (visit.shown(question.id) && !again) return draw();
    section.classList.add("asking");
    words = null;
    freeRoom();
    sides.hidden = false;
    const all = visit.count.regions.reduce((sum, region) => sum + region.desks, 0);
    show("0");
    fill(of100, `of ${all} desks`);
    fill(what, "have answered. Too few people alone, enough together.");
    fill(still);
    fill(meanwhile);
    heard.textContent = `Asking ${all} hospital desks.`;
    let desks = 0, turn = Promise.resolve();
    const onRegion = (region) => {
      page.heardFrom(region);
      turn = turn.then(async () => {
        if (mine !== run) return;
        if (region.ok) desks += region.desks;
        show(number(desks));
        meanwhile.textContent = sayRegion(region);
        if (!coming) stage.crowd.known(desks / all);
        if (!calm()) await pause(coming ? COMING : BEAT);
      });
    };
    await visit.answer(question.id, { onRegion, group: page.places.now.everyone ? "everyone" : null });
    await turn;
    await Promise.race([coming, patience]);
    if (mine === run) draw();
  }

  function draw() {
    section.classList.remove("asking");
    const question = visit.questions.get(page.places.now.question);
    const { answer, step, group: shown } = visit.shown(question.id);
    const chosen = shown === "everyone" ? "everyone" : step;
    const said = (side) => sayAnswer(question, { ...answer, chosen: side });
    const result = said(chosen);
    const group = chosen === "everyone" ? answer.everyone : answer.steps[chosen];
    if (!group.people) return nothing(question, result);

    sides.hidden = step === "everyone" || Boolean(page.places.now.everyone);
    if (!sides.hidden) {
      for (const [button, name, side] of [[like, "People like you ", step], [everyone, "Everyone ", "everyone"]]) {
        fill(button, el("span", {}, name), el("b", {}, lower(said(side).number)));
        button.setAttribute("aria-pressed", String(side === chosen));
      }
    }
    fill(next, ways(question), reader.button(result.aloud), toHelp);
    drawBrought();
    const both = sides.hidden ? [chosen] : [chosen === "everyone" ? step : "everyone", chosen];
    words = () => keepingRoom(question, both.map((side) => () => write(question, answer, side, said(side))));
    holdingFocus(words);
    heard.textContent = [result.sentence, result.still].filter(Boolean).join(" ");
    below.hidden = false;
    for (const part of parts) part.draw({ question, answer, chosen, counted: group, said: result });
    const [, than, digits] = DIGITS.exec(result.number);
    stage.show({ counted: than ? (digits === "1" ? 0 : 100) : Number(digits), sex: group.match?.sex });
  }

  /** The number, its sentence, and who was counted, for one side of the switch. */
  function write(question, answer, side, said) {
    const [, than, digits] = DIGITS.exec(said.number);
    show(digits, than.trim());
    fill(of100, said.of);
    fill(what, `${said.did}, ${said.when}.`);
    fill(still, said.still);
    counted.draw(question, said);
    fill(sure, [said.unused, said.range].filter(Boolean).join(" "));
    fill(steps, groups(question, answer, side));
    fill(regions, answer.regions.leftOut.length > 0 && [said.regions, " ", askAgain("words")]);
  }

  /** What the desks have sent so far, also when the guide has just asked them. */
  function drawBrought() {
    const cards = visit.cards.filter((card) => card.desk === "evidence" && (card.goals.includes(page.places.now.question) || !card.goal)).length;
    fill(toHelp, "What might help?", cards > 0 && ` ${cards} ${cards === 1 ? "card" : "cards"}`);
  }

  /** No region can be reached. Everything the visitor said and tapped is still there. */
  function nothing(question, result) {
    words = null;
    freeRoom();
    show("0");
    fill(of100, "desks can be reached");
    fill(what, result.regions);
    fill(still);
    sides.hidden = true;
    counted.draw(question, { from: "" });
    fill(sure);
    fill(steps);
    fill(regions);
    below.hidden = true;
    fill(next, askAgain("btn"));
  }

  const askAgain = (look) => el("button", { class: look, type: "button", onClick: () => ask(visit.questions.get(page.places.now.question), { again: true }) }, "Ask them again");

  /** Narrower and wider groups of people like the visitor, with their size. */
  function groups(question, answer, chosen) {
    if (chosen === "everyone") return [];
    const step = (to, label) => answer.steps[to] && el("button", { class: "words", type: "button", onClick: () => visit.choose(question.id, to) }, `${label}: ${number(answer.steps[to].people)}`);
    return [step(chosen + 1, "Closer to you"), step(chosen - 1, "More people")];
  }

  function ways(question) {
    const back = both.wayBack(question);
    const way = page.places.now.everyone ? { place: { scene: "about", question: question.id }, say: "Find people like me" } : !back && page.after(question.id);
    return [back, way && el("button", { class: back ? "btn line" : "btn", type: "button", onClick: () => page.places.go(way.place) }, way.say)];
  }

  function toPart(name) {
    const part = section.querySelector(`#${name}`);
    part.scrollIntoView({ behavior: calm() ? "instant" : "smooth", block: "start" });
    part.querySelector("h2").focus({ preventScroll: true });
  }

  return {
    section,
    title: "How it went",
    show({ question }) {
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
