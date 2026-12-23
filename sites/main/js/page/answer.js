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

/** The regions often answer all at once. This gives each its moment, in milliseconds. It is longer while people come in. */
const BEAT = 130, COMING = 230;
/** No answer waits longer than this for the last of them. */
const PATIENCE = 2600;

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
  const parts = [levels(page), limits(page), help(page), hospital(page), weeks(page), onward(page)];
  const below = el("div", { class: "below" }, parts.map(({ element }) => element));
  fill(section, el("div", { class: "first" }, title, sides, stand, next, el("div", { class: "info" }, counted.element, sure, steps, regions)), heard, below);

  visit.on("change", ({ what }) => { if (what === "cards" && page.places.now.question && !section.hidden) drawBrought(); });

  let run = 0; // which visit to this scene is on stage, so that a late answer does not draw over a newer one

  /** The first digit starts exactly on the page's left line, whatever its shape. */
  const pen = document.createElement("canvas").getContext("2d");
  function show(text, smaller = "") {
    pen.font = "700 100px Jost";
    figure.textContent = text;
    figure.style.marginInlineStart = `${pen.measureText(text).actualBoundingBoxLeft / 100}em`;
    small.textContent = smaller;
  }

  function choose(group) {
    const { question } = page.places.now;
    visit.choose(question, group === "everyone" ? "everyone" : visit.shown(question).step);
    draw();
  }

  /** Another answer about the visitor. The tables are here already, so the people change at once. */
  async function tryIt(name, value) {
    const { question } = page.places.now, mine = run;
    visit.tap(name, value);
    await visit.answer(question);
    if (mine === run) draw();
  }

  /** Asks all regions, and tells of each as it answers. `again` asks those that did not. */
  async function ask(question, { again = false } = {}) {
    const mine = ++run;
    const coming = stage.gather(question, { sex: question.traits.includes("sex") ? visit.tapped("sex") : null });
    const patience = pause(PATIENCE);
    if (visit.shown(question.id) && !again) return draw();
    section.classList.add("asking");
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
    const answer = await visit.answer(question.id, { onRegion });
    await turn;
    await Promise.race([coming, patience]);
    if (mine !== run || answer.missing) return;
    draw();
  }

  function draw() {
    section.classList.remove("asking");
    const question = visit.questions.get(page.places.now.question);
    const { answer, step, group: shown } = visit.shown(question.id);
    const chosen = shown === "everyone" ? "everyone" : step;
    const result = sayAnswer(question, { ...answer, chosen });
    const group = chosen === "everyone" ? answer.everyone : answer.steps[chosen];
    if (!group.people) return nothing(question, result);

    const [, than, digits] = /^(\D*)(\d+)$/.exec(result.number);
    show(digits, than.trim());
    fill(of100, result.of);
    fill(what, `${result.did}, ${result.when}.`);
    fill(still, result.still);
    const of = (which) => sayAnswer(question, { ...answer, chosen: which }).number;
    sides.hidden = step === "everyone";
    if (!sides.hidden) fill(like, el("span", {}, "People like you "), el("b", {}, of(step)));
    fill(everyone, el("span", {}, "Everyone "), el("b", {}, of("everyone")));
    like.setAttribute("aria-pressed", String(chosen !== "everyone"));
    everyone.setAttribute("aria-pressed", String(chosen === "everyone"));
    counted.draw(question, result);
    fill(sure, [result.unused, result.range].filter(Boolean).join(" "));
    fill(steps, groups(question, answer, chosen));
    fill(regions, answer.regions.leftOut.length > 0 && [result.regions, " ", askAgain("words")]);
    fill(next, ways(question), reader.button(result.aloud), toHelp);
    drawBrought();
    heard.textContent = [result.sentence, result.still].filter(Boolean).join(" ");
    below.hidden = false;
    for (const part of parts) part.draw({ question, answer, chosen, counted: group, said: result });
    stage.show({ counted: than ? (digits === "1" ? 0 : 100) : Number(digits), sex: group.match?.sex });
  }

  /** What the desks have sent so far, also when the guide has just asked them. */
  function drawBrought() {
    const cards = visit.cards.filter((card) => card.desk === "evidence" && (card.goals.includes(page.places.now.question) || !card.goal)).length;
    fill(toHelp, "What might help?", cards > 0 && ` ${cards} ${cards === 1 ? "card" : "cards"}`);
  }

  /** No region can be reached. Everything the visitor said and tapped is still there. */
  function nothing(question, result) {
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
    const step = (to, label) => answer.steps[to] && el("button", { class: "words", type: "button", onClick: () => { visit.choose(question.id, to); draw(); } }, `${label}: ${number(answer.steps[to].people)}`);
    return [step(chosen + 1, "Closer to you"), step(chosen - 1, "More people")];
  }

  function ways(question) {
    const way = page.after(question.id);
    return el("button", { class: "btn", type: "button", onClick: () => page.places.go(way.place) }, way.say);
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
