// Did the figures hold? For each goal, the figure the page would have told people in a year that
// nobody here had looked at, against what came true. One large picture to read, and a small one of every goal.

import { sceneOf } from "../../crowd/draw.js";
import { calm, el, fill, number } from "../../ui/dom.js";
import { shape } from "./svg.js";

/** Radius of the dot for the most people, in hundredths of a picture's width. */
const RADIUS = { small: 5.4, large: 2.6 };
/** Shares grow upwards, but the height of a picture is counted downwards. Works both ways. */
const up = (share) => 100 - share;

export class Held {
  #parts;
  #goals;
  #goal;
  #dot;

  /**
   * :param part: the element of this part
   * :param questions: the questions of the catalogue
   * :param tests: how each goal went, by its id: { off_by, chance_would_leave, tenths }
   */
  constructor(part, { questions, tests }) {
    this.#parts = Object.fromEntries(
      ["name", "field", "told", "off", "goals", "aloud"].map((name) => [name, part.querySelector(`[data-${name}]`)]),
    );
    this.#goals = questions
      .filter(({ kind }) => kind === "goal")
      .map((question) => ({ question, ...tests[question.id] }));
    fill(
      this.#parts.goals,
      [
        ["knee", "A new knee"],
        ["hip", "A new hip"],
      ].map(([joint, title]) =>
        el(
          "div",
          { class: "joint" },
          el("h3", { class: "t-sub" }, title),
          el(
            "div",
            { class: "smalls" },
            this.#goals.filter(({ question }) => question.joint === joint).map((goal) => this.#small(goal)),
          ),
        ),
      ),
    );
    this.#listen();
    this.#choose(this.#goals[0]);
  }

  /** One goal among all the others, as a button that shows it large. */
  #small(goal) {
    goal.button = el(
      "button",
      {
        type: "button",
        "aria-pressed": "false",
        onClick: () => {
          this.#choose(goal);
          this.#parts.aloud.textContent = [this.#parts.name, this.#parts.off, this.#parts.told]
            .map((node) => node.textContent)
            .join(" ");
          this.#parts.name.scrollIntoView({ block: "nearest", behavior: calm() ? "auto" : "smooth" });
        },
      },
      picture(goal, RADIUS.small),
      el("b", {}, goal.question.name),
      el("small", {}, `${goal.off_by.toFixed(1)} points off`),
    );
    paint(goal.button, goal);
    return goal.button;
  }

  #choose(goal) {
    this.#goal?.button.setAttribute("aria-pressed", "false");
    goal.button.setAttribute("aria-pressed", "true");
    this.#goal = goal;
    const { name, field, off } = this.#parts;
    paint(field, goal);
    name.textContent = `${goal.question.name}, a new ${goal.question.joint}.`;
    off.textContent = `Usually ${goal.off_by.toFixed(1)} points off. By chance alone it would be ${goal.chance_would_leave.toFixed(1)}.`;
    field.setAttribute("aria-valuemax", goal.tenths.length);
    // The first dot to look at is the one we got most wrong.
    const gaps = goal.tenths.map(({ said, happened }) => Math.abs(said - happened));
    this.#look(gaps.indexOf(Math.max(...gaps)), "Furthest off here: ");
  }

  /** Points at one dot, and says it in a sentence. */
  #look(dot, first = "") {
    const { field, told } = this.#parts;
    const { said, happened, people } = this.#goal.tenths[dot];
    this.#dot = dot;
    const drawing = picture(this.#goal, RADIUS.large, dot);
    fill(field.querySelector("[data-drawing]"), drawing);
    for (const [name, value] of [
      ["said", said],
      ["happened", happened],
    ]) {
      const tag = field.querySelector(`[data-${name}]`);
      tag.textContent = Math.round(value);
      tag.style.setProperty("--at", value);
    }
    told.textContent = `${first}${number(people)} people. We would have told them ${Math.round(said)} of 100. It was ${Math.round(happened)}.`;
    field.setAttribute("aria-valuenow", dot + 1);
    field.setAttribute("aria-valuetext", told.textContent);
  }

  #listen() {
    const { field } = this.#parts;
    field.addEventListener("pointermove", (event) => {
      const { left, top, width, height } = field.getBoundingClientRect();
      const x = (100 * (event.clientX - left)) / width;
      const y = up((100 * (event.clientY - top)) / height);
      const far = this.#goal.tenths.map(({ said, happened }) => Math.hypot(said - x, happened - y));
      const nearest = far.indexOf(Math.min(...far));
      if (nearest !== this.#dot) this.#look(nearest);
    });
    field.addEventListener("keydown", (event) => {
      const last = this.#goal.tenths.length - 1;
      const to = {
        ArrowRight: this.#dot + 1,
        ArrowUp: this.#dot + 1,
        ArrowLeft: this.#dot - 1,
        ArrowDown: this.#dot - 1,
        Home: 0,
        End: last,
      }[event.key];
      if (to === undefined) return;
      event.preventDefault();
      this.#look(Math.min(last, Math.max(0, to)));
    });
  }
}

/** Every goal has its own colours, the ones of its scene on the main page. */
function paint(node, { question }) {
  const { ground, ink, accent, quiet } = sceneOf(question.scene, question.id);
  for (const [name, colour] of Object.entries({ ground, ink, accent, quiet }))
    node.style.setProperty(`--${name}`, colour);
}

/** Ten dots and the line on which they would lie if every figure had come true to the point. */
function picture({ tenths }, radius, chosen) {
  const most = Math.max(...tenths.map(({ people }) => people));
  const { said, happened } = tenths[chosen] ?? {};
  return shape(
    "svg",
    { viewBox: "0 0 100 100", "aria-hidden": "true" },
    shape("path", { d: "M0 100L100 0", class: "line" }),
    ...(chosen === undefined ? [] : [shape("path", { d: `M0 ${up(happened)}H${said}V100`, class: "guide" })]),
    ...tenths.map((dot) => shape("path", { d: `M${dot.said} ${up(dot.said)}V${up(dot.happened)}`, class: "gap" })),
    ...tenths.map((dot, i) =>
      shape("circle", {
        cx: dot.said,
        cy: up(dot.happened),
        r: radius * Math.sqrt(dot.people / most),
        class: i === chosen ? "dot chosen" : "dot",
      }),
    ),
  );
}
