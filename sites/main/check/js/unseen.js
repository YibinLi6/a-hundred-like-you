// The people we don't see. A hundred women like the one in our example: the ones in the records stand
// in front, in colour, the others are shadows. Whoever could kneel, kneels. How many of the shadows do
// is for the reader to say, because the records can't.

import { cast, drawPerson } from "../../crowd/draw.js";
import { rowsOf } from "../../crowd/layout.js";
import { random, shuffle } from "../../crowd/people.js";
import { calm, el, fill } from "../../ui/dom.js";
import { VISITOR } from "./example.js";
import { Frames, progress, smooth, watch } from "./frames.js";

const COLOURS = {
  ground: "#8FC6E8",
  ink: "#1D1B2E",
  accent: "#D7301F",
  quiet: "#6FACD3",
  wear: ["#FFFFFF", "#F9C22E", "#1F5FA8", "#1D1B2E"],
};
const KNEELING = ["kneel", "kneelOne"];
/** Kneeling down takes one person this long, and not everybody starts at once. In milliseconds. */
const DOWN = { one: 700, all: 1200 };
/** The room for somebody who kneels, next to somebody who stands. */
const WIDE = 1.7;

export class Unseen {
  #parts;
  #choices;
  #shown = false;
  /** The hundred, the front row from the left first: { who, seen, first, turn, late, pose, down, from, to, start, at } */
  #people;
  #front = el("canvas");
  #size = { width: 0, height: 0 };
  #frames = new Frames((now) => this.#draw(now));

  /**
   * :param part: the element of this part
   * :param who: research/results/who_answers.json
   * :param example: how many people the example was counted from, and how many of them could kneel: { people, can }
   */
  constructor(part, { who, example }) {
    this.#parts = Object.fromEntries(
      ["crowd", "others", "then", "aloud"].map((name) => [name, part.querySelector(`[data-${name}]`)]),
    );
    const unseen = who.what_if.of_100_operated_we_do_not_see;
    const { seen, kneeling } = inRecords(who, example);
    this.#choices = [
      { words: "none could", kneeling },
      { words: "just as many", kneeling: Math.round((100 * example.can) / example.people), same: true },
      { words: "all could", kneeling: kneeling + unseen },
    ];
    const chance = random(5);
    const spread = Array.from({ length: kneeling }, (_, i) => Math.floor(((i + 0.5) * seen) / kneeling));
    const order = [
      ...spread,
      ...shuffle(
        Array.from({ length: unseen }, (_, i) => seen + i),
        random(6),
      ),
    ];
    this.#people = cast(7, VISITOR.sex).map((person, i) => ({
      who: person,
      seen: i < seen,
      first: spread.includes(i),
      turn: order.indexOf(i),
      late: chance(),
      pose: KNEELING[i % KNEELING.length],
      down: 0,
      from: 0,
      to: 0,
      start: 0,
    }));
    this.#show(this.#choices[1]);
    watch(this.#parts.crowd, ([{ contentRect }]) => this.#fit(contentRect));
  }

  #press(choice) {
    this.#show(choice);
    this.#parts.others.querySelector('[aria-pressed="true"]').focus();
    this.#parts.aloud.textContent = this.#parts.then.textContent;
  }

  #show(choice) {
    const { crowd, others, then } = this.#parts;
    fill(
      others,
      this.#choices.map((one) =>
        el(
          "button",
          { type: "button", "aria-pressed": String(one === choice), onClick: () => this.#press(one) },
          one.words,
        ),
      ),
    );
    const say = this.#choices.find(({ same }) => same).kneeling;
    then.textContent = choice.same
      ? `Then it is ${say} of 100, the figure we show.`
      : `Then ${choice.kneeling} of 100 could kneel, not ${say}.`;
    const now = performance.now();
    for (const person of this.#people) {
      person.from = person.down;
      person.to = person.turn >= 0 && person.turn < choice.kneeling ? 1 : 0;
      person.start = this.#shown && !calm() ? now + person.late * (DOWN.all - DOWN.one) : -Infinity;
    }
    this.#shown = true;
    this.#frames.wake();
    const count = (wanted) => this.#people.filter(wanted).length;
    crowd.setAttribute(
      "aria-label",
      `A hundred women. ${count(({ seen }) => seen)} of them are in the records, and ${count(({ seen, to }) => seen && to)} of those kneel. The other ${count(({ seen }) => !seen)} are shadows, and ${count(({ seen, to }) => !seen && to)} of them kneel.`,
    );
  }

  /** Gives the picture its size. The ones in the records never move, so they are painted once, in a picture of their own. */
  #fit({ width, height }) {
    this.#size = { width, height };
    for (const canvas of [this.#parts.crowd, this.#front]) {
      canvas.width = Math.round(width * devicePixelRatio);
      canvas.height = Math.round(height * devicePixelRatio);
      canvas.getContext("2d").setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    }
    if (width === 0) return;
    const places = stand(this.#people, width, height);
    for (const [i, person] of this.#people.entries())
      person.at = {
        who: person.who,
        facing: person.who.left ? "left" : "right",
        ...places[i],
        colours: COLOURS,
        quiet: !person.seen,
        edge: true,
      };
    const pen = this.#front.getContext("2d");
    for (const { at, who, first, pose } of this.#people.filter(({ seen }) => seen).reverse())
      drawPerson(pen, { ...at, pose: first ? pose : who.habit });
    this.#frames.wake();
  }

  #draw(now) {
    const { width, height } = this.#size;
    if (width === 0) return false;
    const pen = this.#parts.crowd.getContext("2d");
    pen.clearRect(0, 0, width, height);
    const shadows = this.#people.filter(({ seen }) => !seen).reverse(); // those at the back first
    for (const person of shadows) {
      const { at, who, pose, from, to, start } = person;
      const far = smooth(progress(now, start, DOWN.one));
      person.down = far === 1 ? to : from + (to - from) * far;
      // Halfway down people hold nothing yet. The flowers come when they kneel.
      if (person.down === 1) drawPerson(pen, { ...at, pose });
      else drawPerson(pen, { ...at, pose: who.habit, from: pose, t: 1 - person.down });
    }
    pen.drawImage(this.#front, 0, 0, width, height);
    return shadows.some(({ down, to }) => down !== to);
  }
}

/** Of a hundred women like the one in our example: how many are in the records, and how many of those could kneel. */
export function inRecords(who, { people, can }) {
  const seen = 100 - who.what_if.of_100_operated_we_do_not_see;
  return { seen, kneeling: Math.round((seen * can) / people) };
}

/** Rows that can be counted. Whoever is in the records and kneels has more room. */
function stand(people, width, height) {
  const rows = width < 660 ? 8 : 4;
  const side = width * (rows / 100) * 0.35; // so that nobody at the ends is cut off
  const places = rowsOf({ x: side, y: side / 2, w: width - 2 * side, h: height - side / 2 }, people.length, rows);
  for (let row = 0; row < rows; row += 1) {
    const here = places
      .map((place, i) => ({ place, room: people[i].first ? WIDE : 1 }))
      .filter(({ place }) => place.row === row);
    const all = here.reduce((sum, { room }) => sum + room, 0);
    const [left, right] = [here[0].place.x, here.at(-1).place.x];
    if (all === here.length) continue;
    const pitch = (right - left) / (here.length - 1);
    let x = left - pitch / 2;
    for (const { place, room } of here) {
      const share = (room * pitch * here.length) / all;
      place.x = x + share / 2;
      x += share;
    }
  }
  return places;
}

/** The answer to our example, at hospitals of which we see more and more: the rows of a table. */
export function groups(who) {
  const { four_groups: four } = who.hospitals_with_many_and_with_few.in_the_files.our_example;
  const line = (words, key) =>
    el(
      "tr",
      {},
      el("th", { scope: "row" }, words),
      four.map((group) => el("td", {}, String(Math.round(group[key])))),
    );
  return [
    line("Of 100 people operated on, we see", "of_100"),
    line("Of 100 women like our example, this many could kneel", "points"),
  ];
}
