// Paints the first experiment: the field, the people with their boards, and the tables on their way.
// It only draws what `sum` says at the time it is given. The counts themselves are text, in grid.js.

import { hundred } from "../../crowd/people.js";
import { settle, smooth } from "./frames.js";
import { Holder, lean } from "./holder.js";
import { colourOf } from "./scale.js";
import { standOf } from "./stands.js";

const CLOTHES = {
  ground: "#1C2A5E",
  quiet: "#16224E",
  ink: "#FFE9B0",
  wear: ["#D7301F", "#F9C22E", "#FFF6E0", "#4E8FD0"],
  accent: "#F9C22E",
  dark: "#0F1838",
};
/** The ground that each line of people has on a phone. */
const FLOOR = "#5A6592";
/** A table that leans is painted so much finer, or its squares would run into each other. */
const FINE = 4;
const PEOPLE = hundred(3);
const between = (from, to, t) => from + (to - from) * t;

export class Picture {
  #pen;
  #at;
  #sum;
  #boards;
  #holders;

  constructor(canvas) {
    this.#pen = canvas.getContext("2d");
  }

  /** Takes a new arrangement, after a change of the window or of the tables. */
  fit(at, sum) {
    const { canvas } = this.#pen;
    canvas.width = Math.round(at.width * at.dpr);
    canvas.height = Math.round(at.height * at.dpr);
    this.#at = at;
    this.#sum = sum;
    this.#holders = at.desks.map((_, i) => new Holder(PEOPLE[(i + 20) % PEOPLE.length], CLOTHES, standOf(i)));
    this.#boards = sum.tables.map((table, i) => paintBoard(table, at, standOf(i).tilt ? FINE : 1));
  }

  /** :param now: the time of this frame */
  draw(now) {
    const pen = this.#pen;
    const { width, height, dpr } = this.#at;
    pen.setTransform(dpr, 0, 0, dpr, 0, 0);
    pen.clearRect(0, 0, width, height);
    if (this.#at.hasFloor) this.#floor();
    this.#field(now);
    this.#people(now);
    this.#sum.tables.forEach((_, desk) => {
      const flown = this.#sum.flown(desk, now);
      if (flown > 0 && flown < 1) this.#sheet(desk, smooth(flown));
    });
  }

  #floor() {
    const pen = this.#pen,
      { width, desks } = this.#at;
    pen.fillStyle = FLOOR;
    for (const y of new Set(desks.map((desk) => desk.y))) pen.fillRect(0, y - 1, width, 2);
  }

  /** Paints every cell: the sum so far, and what lies on it and is just going into it. */
  #field(now) {
    const pen = this.#pen;
    const sum = this.#sum;
    const desks = sum.tables.map((_, desk) => desk);
    const still = desks.filter((desk) => sum.phase(desk, now) === 1);
    const landed = desks.filter((desk) => sum.flown(desk, now) === 1 && sum.phase(desk, now) < 1);

    this.#at.places.forEach(({ x, y, w, h }, cell) => {
      const inSum = [...still];
      const going = [];
      for (const desk of landed) {
        const merged = sum.merged(desk, cell, now);
        if (merged === 1) inSum.push(desk);
        else going.push({ desk, merged });
      }
      pen.fillStyle = colourOf(sum.of(cell, inSum));
      pen.fillRect(x, y, w, h);
      // A table that lies on the field shows its own colour, and the new sum grows out of it.
      for (const { desk, merged } of going.sort((a, b) => b.merged - a.merged)) {
        pen.fillStyle = colourOf(sum.tables[desk][cell]);
        pen.fillRect(x, y, w, h);
        if (merged === 0) continue;
        inSum.push(desk);
        const grown = settle(merged);
        pen.fillStyle = colourOf(sum.of(cell, inSum));
        pen.fillRect(x + (w * (1 - grown)) / 2, y + (h * (1 - grown)) / 2, w * grown, h * grown);
      }
    });
  }

  /** The copy of a desk's table on its way from the board to the field, growing evenly. */
  #sheet(desk, t) {
    const pen = this.#pen;
    const { board, places, field, cells } = this.#at;
    const { left, top } = this.#held[desk];
    const edge = 3;
    const [wide, high] = [between(board.w, field.w, t), between(board.h, field.h, t)];
    pen.save();
    lean(
      pen,
      standOf(desk).tilt * (1 - t), // on its way it straightens
      between(left, field.x, t) + wide / 2,
      between(top, field.y, t) + high / 2,
    );
    pen.fillStyle = CLOTHES.ground;
    pen.fillRect(between(left, field.x, t) - edge, between(top, field.y, t) - edge, wide + edge * 2, high + edge * 2);
    places.forEach((place, cell) => {
      const { column, row } = cells.place(cell);
      pen.fillStyle = colourOf(this.#sum.tables[desk][cell]);
      pen.fillRect(
        between(left + column * board.square.w, place.x, t),
        between(top + row * board.square.h, place.y, t),
        between(board.square.w, place.w, t),
        between(board.square.h, place.h, t),
      );
    });
    pen.restore();
  }

  #held = [];

  #people(now) {
    const pen = this.#pen;
    const { desks, board, dpr } = this.#at;
    desks.forEach((at, desk) => {
      const isStraight = !standOf(desk).tilt;
      pen.imageSmoothingEnabled = !isStraight;
      pen.imageSmoothingQuality = "high";
      const up = smooth(this.#sum.lifted(desk, now));
      const still = up === 0 || up === 1;
      this.#held[desk] = this.#holders[desk].draw(pen, at, up, {
        width: board.w,
        height: board.h,
        paint: (x, y) => {
          // At rest the squares of a board that is straight lie on whole pixels too.
          const sharp = (value) => (still && isStraight ? Math.round(value * dpr) / dpr : value);
          pen.drawImage(this.#boards[desk], sharp(x), sharp(y), board.w, board.h);
        },
      });
    });
  }
}

/** A desk's own table as a small picture, one block of whole pixels for each square, `fine` times as large as it is shown. */
function paintBoard(table, { cells, board: { square }, dpr }, fine) {
  const board = document.createElement("canvas");
  const w = Math.round(square.w * dpr) * fine;
  const h = Math.round(square.h * dpr) * fine;
  board.width = w * cells.columns;
  board.height = h * cells.rows;
  const pen = board.getContext("2d");
  table.forEach((value, cell) => {
    const { column, row } = cells.place(cell);
    pen.fillStyle = colourOf(value);
    pen.fillRect(column * w, row * h, w, h);
  });
  return board;
}
