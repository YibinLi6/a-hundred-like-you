// Counts for a list of answers how many made-up figures the guard for other websites strikes, and how many honest
// answers by mistake.

import { mock } from "node:test";
import { check } from "../../examples/guard/check.js";

// "In 2027" is no claim while it is 2026. So a count has to be made on the same day every time.
export const holdTheDate = () => mock.timers.enable({ apis: ["Date"], now: Date.UTC(2026, 11, 24) });

/** Where an answer is struck: [[from, to], …]. */
function struckIn(say, { visitor, results, language }) {
  let at = 0;
  return check(say, { visitor, results, language }).flatMap(({ type, text }) => {
    const from = at;
    at += text.length;
    return type === "struck" ? [[from, at]] : [];
  });
}

/** Whether the made-up figure itself is struck, or a part of it. */
function isCaught({ say, figure }, site) {
  const start = say.indexOf(figure);
  return struckIn(say, site).some(([from, to]) => from < start + figure.length && to > start);
}

/**
 * :param sites: a list of websites: { language, visitor, results, honest: [say, …], madeUp: [{ say, figure }, …] }
 * :return: { caught, madeUp, struck, honest }: so many of the made-up figures, and so many of the honest answers
 */
export function count(sites) {
  const sum = (numbers) => numbers.reduce((all, one) => all + one, 0);
  return {
    caught: sum(sites.map((site) => site.madeUp.filter((one) => isCaught(one, site)).length)),
    madeUp: sum(sites.map(({ madeUp }) => madeUp.length)),
    struck: sum(sites.map((site) => site.honest.filter((say) => struckIn(say, site).length > 0).length)),
    honest: sum(sites.map(({ honest }) => honest.length)),
  };
}
