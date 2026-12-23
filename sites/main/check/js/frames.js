/**
 * Calls `draw(now)` once for every frame, as long as it returns true. `now` is the time the browser
 * gives the frame, in milliseconds. Everything that moves is worked out from it and nothing counts
 * frames, so a movement takes the same time on every screen.
 */
export class Frames {
  #draw;
  #asked = 0;

  constructor(draw) {
    this.#draw = draw;
  }

  wake() {
    if (this.#asked) return;
    this.#asked = requestAnimationFrame((now) => {
      this.#asked = 0;
      if (this.#draw(now)) this.wake();
    });
  }
}

const within = (t) => Math.min(1, Math.max(0, t));

/** How far a movement of `length` that began at `start` has come at `now`: 0 to 1. */
export const progress = (now, start, length) => within(length > 0 ? (now - start) / length : 1);

/** Starts gently and stops gently. */
export const smooth = (t) => { const x = within(t); return x * x * x * (x * (6 * x - 15) + 10); };

/** Sets off at speed and settles. */
export const settle = (t) => 1 - (1 - within(t)) ** 3;
