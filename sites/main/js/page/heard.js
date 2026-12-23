// Scene 2: the visitor's own words, each next to the question people were really asked. Every goal
// is a band in the colours of its world, the same it will have on stage later. What nobody was ever
// asked has no world and no number, so its band has no colour.

import { el, fill } from "../../ui/dom.js";
import { broughtBy } from "./cards.js";
import { colours, handUp, person } from "./figures.js";
import { widestIn } from "./widest.js";
import { askedOthers, lower } from "./wording.js";

const COUNT = ["", "", "two", "three", "four", "five", "six"];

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
  const bands = el("ul", { class: "bands" });
  const foot = el("div", { class: "foot" });
  const stand = el("div", { class: "stand", dataset: { stand: "" } });
  fill(section, el("div", { class: "head" }, title), bands, foot, stand);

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
        el("p", {}, when, ": ", el("b", {}, what)),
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
        el("p", {}, el("b", {}, "Nobody was asked about this, so there is no number for it."), " It goes on your sheet as a question for the surgeon.")),
      choice,
      closest.length > 0 && el("div", { class: "closest" }, el("p", {}, closest.length === 1 ? "The closest question is" : "The closest questions are"),
        closest.map((question) => el("button", {
          class: "btn small line", type: "button", "aria-pressed": String(inUse(question.id)), onClick: () => visit.add(question.id, { from: goal.id }),
        }, lower(question.name)))));
  }

  function askJoint() {
    title.textContent = "Is it a knee or a hip?";
    fill(bands);
    fill(foot, el("div", { class: "switch across huge" },
      ["knee", "hip"].map((joint) => el("button", { type: "button", onClick: () => { visit.setJoint(joint); title.focus(); } }, `My ${joint}`))),
    el("p", { class: "t-lead" }, "People were asked different things about each."));
  }

  function draw() {
    if (!visit.joint) return askJoint();
    title.textContent = titleFor(visit.goals);
    // On a phone the foot has room for one button only, so the other one is the end of the list there.
    const kept = visit.goals.filter((goal) => goal.state !== "dropped").length;
    const other = (look) => el("button", { class: `btn ${look}`, type: "button", onClick: () => page.places.go({ scene: "heard", view: "pictures" }) }, "Something else");
    const loose = broughtBy(page, (card) => !card.goal), more = kept > 0 && other("line small narrow-only");
    fill(bands, visit.goals.map(band), (more || loose) && el("li", { class: `band more${loose ? "" : " narrow-only"}` }, more, loose));
    fill(foot, kept > 0 && el("button", { class: "btn", type: "button", onClick: () => page.goOn() }, kept === 1 ? "This matters to me" : "These matter to me"),
      other(kept > 0 ? "line wide-only" : ""));
  }

  let watching = null;
  return {
    section,
    title: "Here is what I heard",
    show() {
      page.stage.arrive();
      page.stage.stand(stand);
      watching ??= visit.on("change", ({ what }) => { if (["goals", "joint", "cards"].includes(what)) draw(); });
      draw();
    },
    leave() {
      watching?.();
      watching = null;
    },
  };
}
