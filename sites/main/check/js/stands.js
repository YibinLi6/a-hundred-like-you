// How the people with their tables stand: each a little differently, some of them turned to their neighbour, as people do who
// have come by themselves. It goes by the place in the line, so the same person looks the same after each press.

/**
 * space   how much of the free room lies between them and the next one, against the others
 * near    how much nearer to us they stand, 0 to 1
 * turn    how far they turn, in degrees: to the right, or below 0 to the left
 * look    how far the head turns on, likewise
 * legs    what the legs do, as angles of a pose (body.js)
 * hold    how much higher they hold the table in front of them, and `raise` over the head, in body units
 * tilt    how the table leans, in degrees
 */
export const STANDS = [
  { space: 1.5, near: 0.3, turn: -6, look: -8, legs: { wideR: 9, wideL: 9 }, hold: 2, raise: 1, tilt: -1.6 },
  { space: 0.2, near: 0, turn: 24, look: 34, legs: { thighL: 9, shinL: 2 }, hold: -5, raise: -3, tilt: 2.4 },
  { space: 1.9, near: 0.8, turn: -22, look: -30, legs: { thighR: 10, shinR: 3 }, hold: 3, raise: 2, tilt: -1 },
  { space: 0.5, near: 0.1, turn: 4, look: 4, legs: { wideL: 15, shinL: -9 }, hold: -2, raise: 0, tilt: 0 },
  { space: 0.3, near: 1, turn: 14, look: -26, legs: { thighL: 14, shinL: 4, shinR: -8 }, hold: 4, raise: 3, tilt: 2 },
  { space: 1.7, near: 0.4, turn: -26, look: -24, legs: { thighL: 6 }, hold: -4, raise: -2, tilt: -2.8 },
  { space: 0.8, near: 0.6, turn: 10, look: 16, legs: { wideR: 14, shinR: -10 }, hold: 0, raise: 1, tilt: 1.2 },
];
export const standOf = (desk) => STANDS[desk % STANDS.length];
