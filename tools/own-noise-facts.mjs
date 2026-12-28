// What it costs and what it is worth if a desk in a region with noise speaks for itself, with figures of its own that
// are blurred. Measured on our own data. Our desks give theirs without noise, because the records behind them are public.
// These numbers are for the kit's texts.

import { FEW, FEWEST_PEOPLE } from "../kit/lib/answer.js";
import { leavesOut } from "../kit/lib/catalogue.js";
import { layoutOf, levelsOf } from "../kit/lib/layout.js";
import { ownNoise } from "../kit/lib/noise.js";
import { blurredFigures, ownFigures } from "../kit/lib/own.js";
import { MOST_OFF } from "../kit/lib/own-check.js";
import {
  chanceToGuess,
  distance,
  EDITION,
  epsilonAt,
  fixedSecrets,
  LEFT_OVER,
  placeIn,
  regionTotals,
  tablesOfOne,
} from "./noise-facts.mjs";

/** Noise of 7 is here because it protects with own figures as noise of 5 does without. */
const AMOUNTS = [5, 7, 10, 20];
/** Desks by how many people answered a question there. */
const SIZES = [
  [100, 299],
  [300, 999],
];

export async function ownNoiseFacts(catalogue, desks, counts) {
  const secrets = await fixedSecrets(desks),
    facts = AMOUNTS.flatMap((amount) => price(amount, tablesOfOne(catalogue)));
  for (const amount of AMOUNTS) {
    const given = peopleBehind(
      catalogue,
      desks,
      counts,
      await figuresOf(catalogue, desks, counts, amount, secrets),
    ).filter(({ figure }) => figure);
    const speaking = new Set(given.map(({ code }) => code)).size;
    facts.push({
      id: `noise-${amount}-own-desks`,
      value: speaking,
      text: String(speaking),
      how: `So many of our ${desks.length} desks could give at least one figure of their own with noise of ${amount}. It has to be about at least ${FEWEST_PEOPLE} people, and the noise must not be able to move it by more than ${MOST_OFF} of 100`,
    });
    for (const [least, most] of SIZES) {
      const off = given
        .filter(({ people }) => people >= least && people <= most)
        .map(({ figure, can, people }) => Math.abs(figure.of100 - (100 * can) / people));
      const how = `How far noise of ${amount} moves "of 100" in a desk's own figures, over all our desks and questions with ${least} to ${most} answers`;
      const add = (id, part, which) => {
        const value = placeIn(off, part);
        facts.push({
          id: `noise-${amount}-own-off-${id}${least}-to-${most}`,
          value,
          text: String(value),
          how: `${how}: ${which}`,
        });
      };
      add("", 0.5, "the middle case");
      add("most-", 0.95, "95 of 100 are at most this far off");
    }
  }
  for (const amount of [0, 5]) {
    const { taken, simple } = aboutTheSilent(
      catalogue,
      desks,
      counts,
      await figuresOf(catalogue, desks, counts, amount, secrets),
      await regionTotals(catalogue, desks, counts, amount, secrets),
    );
    facts.push({
      id: `noise-${amount}-silent-off`,
      value: taken,
      text: `${taken} of 100`,
      how: `How far "of 100" is off if somebody works it out for a desk that gives no figures, ${amount ? `with noise of ${amount}` : "without noise"}. They take the figures of all other desks away from the region's total, and know how many people answered at this one. The middle case over all our desks and questions with at least ${FEWEST_PEOPLE} answers`,
    });
    facts.push({
      id: `noise-${amount}-silent-off-like-region`,
      value: simple,
      text: `${simple} of 100`,
      how: "The same if they simply take the result of the whole region for it",
    });
  }
  return facts;
}

/** What own figures cost the people behind them. Each is in as many of them as in tables, so twice as many numbers give them away. */
function price(amount, tables) {
  const guess = (id, people, how) => {
    const value = Math.round(chanceToGuess(distance(amount, 2 * tables, people)) * 100);
    return { id: `noise-${amount}-${id}`, value, text: `${value} of 100`, how };
  };
  const epsilon = Number(epsilonAt(LEFT_OVER, distance(amount, 2 * tables)).toFixed(1));
  return [
    guess(
      "own-guess",
      1,
      `How often someone who knows the answers of everyone else is right about whether one person took part, if this person's desk gives blurred figures of its own. The person is in ${tables} tables and in ${tables} of these figures. A coin gets 50 of 100`,
    ),
    guess("own-guess-two-alike", 2, "The same for a person with two operations and the same answers both times"),
    {
      id: `noise-${amount}-own-epsilon`,
      value: epsilon,
      text: String(epsilon),
      how: `The epsilon of differential privacy at a delta of ${LEFT_OVER.toFixed(5)}, for a person with one operation in one edition, whose desk gives blurred figures of its own`,
    },
  ];
}

/** What every desk says about itself: code > question id > figure, or what it holds back. */
async function figuresOf(catalogue, desks, counts, amount, secrets) {
  return new Map(
    await Promise.all(
      desks.map(async ({ code }) => {
        const countsOf = (id) => counts.get(id).get(code);
        if (amount > 0)
          return [
            code,
            await blurredFigures(catalogue, countsOf, code, amount, (id) =>
              ownNoise(amount, secrets.get(code), EDITION, id),
            ),
          ];
        const { figures, heldBack } = ownFigures(catalogue, countsOf, code);
        return [code, { ...figures, ...heldBack }];
      }),
    ),
  );
}

/** Every desk and question: what the desk says, and the exact numbers behind it. */
const peopleBehind = (catalogue, desks, counts, says) =>
  catalogue.questions.flatMap((question) => {
    const layout = layoutOf(catalogue, question);
    return desks
      .filter(({ code }) => !leavesOut(question, code))
      .map(({ code, region }) => ({
        question: question.id,
        region,
        code,
        figure: says.get(code)[question.id],
        ...everybody(layout, counts.get(question.id).get(code)),
      }));
  });

function everybody(layout, cells) {
  const levels = levelsOf(layout, cells);
  return { people: sum(levels), can: sum(layout.counted.map((level) => levels[level])) };
}

/** The best that can be made of a total and of the other desks' figures, next to the simplest guess of all. */
function aboutTheSilent(catalogue, desks, counts, says, totals) {
  const layouts = new Map(catalogue.questions.map((question) => [question.id, layoutOf(catalogue, question)]));
  const taken = [],
    simple = [];
  for (const here of Map.groupBy(
    peopleBehind(catalogue, desks, counts, says),
    ({ question, region }) => `${region} ${question}`,
  ).values()) {
    const [{ question, region }] = here,
      all = everybody(layouts.get(question), totals.get(question).get(region)),
      usual = all.can / all.people;
    /** How many more of these people had a good result than usual in the region. A few who are held back are taken for half of the most that they can be. */
    const more = ({ figure }) =>
      figure
        ? (figure.few === "counted"
            ? FEW / 2
            : figure.few
              ? figure.people - FEW / 2
              : (figure.people * figure.of100) / 100) -
          usual * figure.people
        : 0;
    const others = sum(here.map(more)); // in all of them together there are none, by the meaning of usual
    for (const desk of here.filter(({ people }) => people >= FEWEST_PEOPLE)) {
      const share = Math.min(1, Math.max(0, usual - (others - more(desk)) / desk.people)),
        really = desk.can / desk.people;
      taken.push(100 * Math.abs(share - really));
      simple.push(100 * Math.abs(usual - really));
    }
  }
  return { taken: placeIn(taken, 0.5), simple: placeIn(simple, 0.5) };
}

const sum = (numbers) => numbers.reduce((all, number) => all + number, 0);
