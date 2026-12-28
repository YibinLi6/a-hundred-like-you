/** Longer than any frame takes, in milliseconds. After that the browser has stopped drawing. */
const PAUSE = 250;

/**
 * Calls `draw(now)` once for every frame, as long as it returns true. `now` is the time the browser
 * gives the frame, in milliseconds. Everything that moves is worked out from it and nothing counts
 * frames, so a movement takes the same time on every screen.
 *
 * What the page has to say comes with the last frame of a movement. But a browser can stop drawing: for a
 * while when the computer is busy, or altogether in a tab that nobody looks at. Then a timer calls `draw`,
 * and the words come all the same.
 */
export class Frames {
  #draw;
  #asked = false;
  #now = 0;

  constructor(draw) {
    this.#draw = draw;
  }

  wake() {
    if (this.#asked) return;
    this.#asked = true;
    const frame = requestAnimationFrame((now) => {
      clearTimeout(timer);
      this.#go(now);
    });
    const timer = setTimeout(() => {
      cancelAnimationFrame(frame);
      this.#go(performance.now());
    }, PAUSE);
  }

  #go(now) {
    this.#asked = false;
    this.#now = Math.max(this.#now, now); // a frame can be a little older than the timer before it
    if (this.#draw(this.#now)) this.wake();
  }
}

/**
 * Calls `fit` as soon as `element` has a size, and again whenever it gets another one.
 *
 * Both the watching and `fit` begin in a frame. A browser tells one element after the other its new size. If the
 * page changes in between, by `fit` or by what was waiting for a file, it may have to tell an outer one again. It
 * does that a frame later, and reports it as an error.
 */
export function watch(element, fit) {
  requestAnimationFrame(() =>
    new ResizeObserver((entries) => requestAnimationFrame(() => fit(entries))).observe(element),
  );
}

const within = (t) => Math.min(1, Math.max(0, t));

/** How far a movement of `length` that began at `start` has come at `now`: 0 to 1. */
export const progress = (now, start, length) => within(length > 0 ? (now - start) / length : 1);

/** Starts gently and stops gently. */
export const smooth = (t) => {
  const x = within(t);
  return x * x * x * (x * (6 * x - 15) + 10);
};

/** Sets off at speed and settles. */
export const settle = (t) => 1 - (1 - within(t)) ** 3;
