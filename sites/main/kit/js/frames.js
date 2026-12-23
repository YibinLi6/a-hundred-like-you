/**
 * Calls `draw(now)` once for every frame for as long as it returns true. Everything that moves is
 * worked out from `now`, the time the browser gives the frame, so a movement takes the same time on
 * every screen and in every recording.
 */
export class Frames {
  #draw;
  #asked = 0;

  constructor(draw) {
    this.#draw = draw;
  }

  wake() {
    this.#asked ||= requestAnimationFrame((now) => {
      this.#asked = 0;
      if (this.#draw(now)) this.wake();
    });
  }
}

const within = (t) => Math.min(1, Math.max(0, t));

/** How far a movement of `length` that began at `start` has come at `now`: 0 to 1. */
export const progress = (now, start, length) => within(length > 0 ? (now - start) / length : now >= start ? 1 : 0);

/** Starts gently and stops gently. */
export const smooth = (t) => t * t * t * (t * (6 * t - 15) + 10);

export const between = (from, to, t) => from + (to - from) * t;
