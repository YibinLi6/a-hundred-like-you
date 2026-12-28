// The way in without typing: a picture for each thing people were asked about.

import { el, fill } from "../../ui/dom.js";
import { t } from "../../ui/translate.js";
import { colours, person } from "./figures.js";
import { askForWhom } from "./for-whom.js";
import { widestWord } from "./widest.js";
import { fromMe, MY_JOINT, smooth } from "./wording.js";

const MOST = 6;

export function pictures(page) {
  const { visit } = page;
  const section = document.getElementById("pictures");
  const title = el("h1", { class: "t-say", id: "pictures-title", tabindex: "-1" });
  const note = el("p", { role: "status" });
  const grid = el("div", { class: "tiles", role: "group", "aria-labelledby": "pictures-title" });
  const joints = el(
    "div",
    { class: "switch across", role: "group", "aria-label": t`Which joint?` },
    ["knee", "hip"].map((joint) =>
      el("button", { type: "button", dataset: { joint }, onClick: () => visit.setJoint(joint) }),
    ),
  );
  const go = el(
    "button",
    {
      class: "btn",
      type: "button",
      onClick: () => (chosen().length ? page.goOn() : say(t`Tap at least one picture first.`)),
    },
    t`Go on`,
  );
  const forWhom = askForWhom(page, draw);
  fill(
    section,
    el("div", { class: "head" }, title, joints),
    forWhom.element,
    grid,
    el("div", { class: "foot" }, go, note),
  );

  const goalFor = (id) => visit.goals.find((goal) => goal.question === id && goal.state !== "dropped");
  const chosen = () => visit.goals.filter((goal) => goal.question && goal.state !== "dropped");
  const say = (text) => fill(note, text);
  const says = () =>
    page.whose ? smooth(t`Tap what your ${t(page.whose)} wants to do again`) : t`Tap what you want to do again`;

  function toggle(id) {
    const goal = goalFor(id);
    if (goal) visit.drop(goal.id);
    else if (chosen().length < MOST) visit.add(id);
    else say(t`That makes ${MOST}, which is enough for one visit. Tap one of them again to take it out.`);
  }

  function tiles(joint) {
    const goals = visit.catalogue.questions.filter((question) => question.joint === joint && question.kind === "goal");
    return goals.map((goal) =>
      el(
        "button",
        {
          class: "tile",
          type: "button",
          dataset: { id: goal.id },
          style: colours(goal.scene),
          onClick: () => toggle(goal.id),
        },
        el("span", {}, t(goal.name)),
        person(goal, { size: 190 }),
      ),
    );
  }

  function draw() {
    const joint = visit.joint ?? "knee";
    if (grid.dataset.joint !== joint) {
      grid.dataset.joint = joint;
      fill(grid, tiles(joint));
    }
    grid.style.setProperty("--widest", Math.max(...Array.from(grid.children, (tile) => widestWord(tile.textContent))));
    fill(title, says());
    forWhom.draw();
    for (const button of joints.children) {
      fill(button, fromMe(MY_JOINT[button.dataset.joint], page.whose));
      button.setAttribute("aria-pressed", String(button.dataset.joint === joint));
    }
    for (const tile of grid.children) tile.setAttribute("aria-pressed", String(Boolean(goalFor(tile.dataset.id))));
    const count = chosen().length;
    say(count ? t`${count} chosen, up to ${MOST}.` : t`Choose up to ${MOST}.`);
  }

  let watching = null;
  return {
    section,
    get title() {
      return says();
    },
    show() {
      page.stage.arrive();
      page.stage.stand(null);
      watching ??= visit.on("change", ({ what }) => {
        if (what === "goals" || what === "joint") draw();
      });
      draw();
    },
    leave() {
      watching?.();
      watching = null;
    },
  };
}
