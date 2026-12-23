// Scene 2: the visitor's own words, each next to the question people were really asked. Every goal
// is a band in the colours of its world, the same it will have on stage later. What nobody was ever
// asked has no world and no number, so its band has no colour.

import { calm, el, fill } from "../../ui/dom.js";
import { broughtBy } from "./cards.js";
import { colours, handUp, person } from "./figures.js";
import { widestIn } from "./widest.js";
import { askedOthers, fromMe, lower } from "./wording.js";

const COUNT = ["", "", "two", "three", "four", "five", "six"];
/** Why nobody is asked anything before the number for most worries: no answer helped (research/README.md). */
const noQuestions = (several) => `No questions this time. Whatever people said before the operation, ${several ? "these numbers were" : "this number was"} much the same.`;

/** The title counts, because on a phone the second band can lie below the edge of the screen. */
function titleFor(goals) {
  const said = goals.some((goal) => goal.quote);
  if (goals.length < 2) return said ? "Here is what I heard" : "Here is what you chose";
  return `${said ? "I heard" : "You chose"} ${COUNT[goals.length] ?? goals.length} things`;
}

export function heard(page) {
  const { visit } = page;
  const section = document.getElementById("heard");
  const title = el("h1", { class: "t-title", id: "heard-title", tabindex: "-1" });
  const under = el("p", { class: "t-lead" });
  const bands = el("ul", { class: "bands" });
  const foot = el("div", { class: "foot" });
  const below = el("button", { class: "words", type: "button", hidden: true, onClick: down }); // "1 more below"
  const stand = el("div", { class: "stand", dataset: { stand: "" } });
  fill(section, el("div", { class: "head" }, title, under), bands, foot, stand);

  /** The goals that the foot covers, because the list is too long for the window. */
  const covered = () => [...bands.children].filter((band) => band.getBoundingClientRect().bottom > foot.getBoundingClientRect().top + 1);
  function look() {
    const { length } = covered();
    below.hidden = length === 0;
    if (length > 0) below.textContent = `${length} more below`;
  }
  function down() {
    const [next] = covered();
    scrollBy({ top: next.getBoundingClientRect().bottom - foot.getBoundingClientRect().top, behavior: calm() ? "instant" : "smooth" });
    next.querySelector("button").focus({ preventScroll: true });
  }
  new ResizeObserver(look).observe(section);

  function band(goal) {
    const question = visit.questions.get(goal.question);
    const words = goal.quote ? el("q", {}, goal.quote) : question.name;
    if (goal.state === "dropped") {
      return el("li", { class: "band out", dataset: { goal: goal.id } },
        el("p", { class: "t-lead" }, "Left out: ", words),
        el("button", { class: "words", type: "button", onClick: () => visit.keep(goal.id) }, "Put it back"));
    }
    const choice = el("div", { class: "keep" },
      el("button", { class: "btn small", type: "button", "aria-pressed": "true", onClick: () => visit.keep(goal.id) }, "Keep"),
      el("button", { class: "btn small line", type: "button", "aria-pressed": "false", onClick: () => visit.drop(goal.id) }, "Not this"));
    if (!question) return unasked(goal, words, choice);
    const { when, what } = askedOthers(question);
    return el("li", { class: "band", dataset: { goal: goal.id }, style: colours(question.scene) },
      person(question, { size: 190 }),
      el("div", { class: "said" },
        el("h2", { style: { "--widest": widestIn(goal.quote || words) } }, words),
        el("p", {}, when, el("b", {}, what)),
        broughtBy(page, (card) => card.goal === goal.id)),
      choice);
  }

  function unasked(goal, words, choice) {
    const inUse = (id) => visit.goals.some((other) => other.question === id && other.state !== "dropped");
    const closest = goal.closest.map((id) => visit.questions.get(id)).filter(Boolean);
    return el("li", { class: "band unasked", dataset: { goal: goal.id } },
      handUp({ size: 190 }),
      el("div", { class: "said" },
        el("h2", { style: { "--widest": widestIn(goal.quote || words) } }, words),
        el("p", {}, el("b", {}, "Nobody was asked about this, so there is no number for it."), " It goes on the page for the appointment, as a question for the surgeon.")),
      choice,
      closest.length > 0 && el("div", { class: "closest" }, el("p", {}, closest.length === 1 ? "The closest question is" : "The closest questions are"),
        closest.map((question) => el("button", {
          class: "btn small line", type: "button", "aria-pressed": String(inUse(question.id)), onClick: () => visit.add(question.id, { from: goal.id }),
        }, lower(question.name)))));
  }

  function sayJoint(joint) {
    visit.setJoint(joint);
    const { agents, guide } = page.voice;
    if (!agents.busy) guide.hush(); // it asked the same, or said something before that
    title.focus();
  }

  function askJoint() {
    title.textContent = "Is it a knee or a hip?";
    fill(under);
    fill(bands);
    fill(foot, el("div", { class: "switch across huge" },
      ["knee", "hip"].map((joint) => el("button", { type: "button", onClick: () => sayJoint(joint) }, fromMe(`My ${joint}`, page.whose)))),
    el("p", { class: "t-lead" }, "People were asked different things about each."));
  }

  /** The button says what comes next, so that nobody is surprised by questions. */
  function whatNext(questions) {
    const { size } = new Set(questions.flatMap(({ id }) => visit.toAsk(id).map(({ name }) => name)));
    if (questions.length === 0) return "Make a page for my appointment";
    return size === 0 ? "Next: how it went" : `Next: ${size} short ${size === 1 ? "question" : "questions"}`;
  }

  function draw() {
    if (!visit.joint) return askJoint();
    const kept = visit.goals.filter((goal) => goal.state !== "dropped"), questions = kept.filter(({ question }) => question).map(({ question }) => visit.questions.get(question));
    title.textContent = titleFor(visit.goals);
    fill(under, questions.length > 0 && `Under ${visit.goals.length === 1 ? "it" : "each"} is what people were asked.`);
    const loose = broughtBy(page, (card) => !card.goal);
    fill(bands, visit.goals.map(band), loose && el("li", { class: "band more" }, loose));
    fill(foot, kept.length > 0 && el("button", { class: "btn", type: "button", onClick: () => page.goOn() }, whatNext(questions)),
      el("button", { class: kept.length > 0 ? "btn line" : "btn", type: "button", onClick: () => page.places.go({ scene: "heard", view: "pictures" }) }, "Something else"),
      below, questions.length > 0 && questions.every(({ traits }) => traits.length === 0) && el("p", {}, noQuestions(questions.length > 1)));
    look();
  }

  let watching = null;
  return {
    section,
    title: "Here is what I heard",
    show() {
      page.stage.arrive();
      page.stage.stand(stand);
      watching ??= visit.on("change", ({ what }) => { if (["goals", "joint", "cards"].includes(what)) draw(); });
      addEventListener("scroll", look, { passive: true });
      draw();
    },
    leave() {
      watching?.();
      watching = null;
      removeEventListener("scroll", look);
    },
  };
}
