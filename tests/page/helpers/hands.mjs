// A finger and a mouse whose presses come at exact moments. Whether a second press was meant, the page judges by the time
// between the two (shared/ui/once.js), and no test may depend on how busy the computer is.

import { setTimeout as sleep } from "node:timers/promises";

const HOLDS = 50; // ms from down to up
const SLIPS = 15; // px a finger moves before the page goes with it

/**
 * The hand of a visitor. `at` is the moment, in milliseconds from now on.
 *
 * press(place, at)       taps or clicks at { x, y }
 * push(place, by, at)    pushes the page on by about so many pixels: with a finger that begins at `place`, or with the wheel there
 */
export async function handOn(page, { isFinger }) {
  const devtools = await page.context().newCDPSession(page),
    begin = Date.now();
  const send = async (what, type, at, more) => {
    await sleep(Math.max(0, begin + at - Date.now())); // the page doesn't go with a finger from the future
    await devtools.send(`Input.dispatch${what}Event`, { type, timestamp: (begin + at) / 1000, ...more });
  };
  const mouse = (type, at, { x, y }, more = { button: "left", clickCount: 1 }) =>
    send("Mouse", type, at, { x, y, ...more });
  if (!isFinger)
    return {
      async press(place, at) {
        await mouse("mousePressed", at, place);
        await mouse("mouseReleased", at + HOLDS, place);
      },
      push: (place, by, at) => mouse("mouseWheel", at, place, { deltaX: 0, deltaY: by }),
    };
  const touch = (type, at, ...touchPoints) => send("Touch", type, at, { touchPoints });
  return {
    async press(place, at) {
      await touch("touchStart", at, place);
      await touch("touchEnd", at + HOLDS);
    },
    /** It rests before it goes, or the page would glide on. */
    async push({ x, y }, by, at) {
      const steps = 8,
        way = by + SLIPS;
      await touch("touchStart", at, { x, y });
      for (let i = 1; i <= steps; i += 1) await touch("touchMove", at + 15 * i, { x, y: y - (i * way) / steps });
      await touch("touchEnd", at + 15 * steps + 150);
    },
  };
}
