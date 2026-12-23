// The people we don't see. A hundred who had the operation: those whose answers are in the records
// stand in front, the others are shadows. The reader says how the others may have done.

import { drawPeople } from "../../crowd/draw.js";
import { el, fill } from "../../ui/dom.js";

const COLOURS = { ground: "#8FC6E8", ink: "#1D1B2E", accent: "#D7301F", quiet: "#6FACD3", wear: ["#FFFFFF", "#F9C22E", "#1F5FA8", "#1D1B2E"] };

export class Unseen {
  #parts;
  #seen;
  #ifWorse;
  #everyone;

  /**
   * :param part: the element of this part
   * :param who: research/results/who_answers.json
   * :param everyone: of 100 people who could be counted, how many could kneel
   */
  constructor(part, { who, everyone }) {
    this.#parts = Object.fromEntries(["crowd", "worse", "then", "aloud"].map((name) => [name, part.querySelector(`[data-${name}]`)]));
    const { of_100_operated_we_do_not_see: unseen, if_they_did_this_many_points_worse: worse, the_figure_for_everyone_would_be_lower_by: lower } = who.what_if;
    this.#seen = 100 - unseen;
    this.#ifWorse = worse.map((points, i) => ({ points, lower: lower[i] }));
    this.#everyone = everyone;
    this.#say(this.#ifWorse[1]);
    new ResizeObserver(() => this.#draw()).observe(this.#parts.crowd);
  }

  #press(chosen) {
    this.#say(chosen);
    this.#parts.worse.querySelector('[aria-pressed="true"]').focus();
    this.#parts.aloud.textContent = this.#parts.then.textContent;
  }

  #say(chosen) {
    const { worse, then } = this.#parts;
    fill(worse, this.#ifWorse.map((one) => el("button", { type: "button", "aria-pressed": String(one === chosen), onClick: () => this.#press(one) }, String(one.points))));
    then.textContent = `Then it was not ${Math.round(this.#everyone)} of 100 people who could kneel after a new knee, but ${Math.round(this.#everyone - chosen.lower)}.`;
  }

  #draw() {
    const { crowd } = this.#parts;
    const { width, height } = crowd.getBoundingClientRect();
    if (width === 0) return;
    const pen = crowd.getContext("2d");
    crowd.width = Math.round(width * devicePixelRatio);
    crowd.height = Math.round(height * devicePixelRatio);
    pen.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    // Room at the edges, so that everybody can be counted.
    const rows = width < 660 ? 8 : 4;
    const room = width * (rows / 100) * 0.35;
    drawPeople(pen, { doing: this.#seen, rows, x: room, y: room / 2, width: width - 2 * room, height: height - room / 2, colours: COLOURS });
    crowd.setAttribute("aria-label", `A hundred people. ${this.#seen} of them can be seen, the other ${100 - this.#seen} are shadows.`);
  }
}
