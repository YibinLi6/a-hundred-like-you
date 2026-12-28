// What everybody will read about one desk alone, if it gives figures of its own, and what the desk hears about
// them before anything is written.

import { FEW, FEWEST_PEOPLE, ofHundred } from "../lib/answer.js";
import { fromBase64Url } from "../lib/bytes.js";
import { guessesRight, ownNoise } from "../lib/noise.js";
import { blurredFigures, ownFigures } from "../lib/own.js";
import { MOST_OFF } from "../lib/own-check.js";
import { howMany } from "../lib/text.js";
import { mostAnswers } from "./totals.mjs";

/**
 * What own.json says about the desk: { figures }, which is null if it gives none. There is `noise` next to them if
 * they are blurred, and `heldBack` if some of them are.
 *
 * The draws come from the desk's own secret, as those for its tables do. So publishing an edition again gives the same
 * figures, and nobody can average the noise away.
 */
export async function openFigures(
  { secret, roster: { noise }, edition, catalogue, countsOf },
  { givesOwn, arePublic },
) {
  if (!givesOwn) return { figures: null };
  if (noise > 0)
    return {
      noise,
      figures: await blurredFigures(catalogue, countsOf, secret.code, noise, (id) =>
        ownNoise(noise, fromBase64Url(secret.noise), edition, id),
      ),
    };
  const { figures, heldBack } = ownFigures(catalogue, countsOf, secret.code, { arePublic });
  return { figures, ...(Object.keys(heldBack).length > 0 && { heldBack }) };
}

/**
 * What the desk hears about them: a note for a question's line, and a text below all lines. Both can be empty.
 *
 * :param shares: all of the desk's own figures, exact. `open` is what openFigures returned
 */
export function aboutOpen(shares, open, { questions }) {
  if (open.figures === null) return { note: () => "", text: "" };
  return open.noise ? aboutBlurred(shares, open, questions) : aboutHeldBack(shares, open);
}

function aboutHeldBack(shares, { figures, heldBack = {} }) {
  const whole = Object.keys(heldBack),
    before = Object.keys(figures).filter((id) => figures[id].before !== shares[id].before);
  const all = `of ${Object.keys(shares).length} figures`;
  const what = [
    whole.length > 0 && `${whole.length} ${all}`,
    before.length > 0 && `the share before treatment of ${before.length} ${whole.length > 0 ? "more" : all}`,
  ]
    .filter(Boolean)
    .join(" and ");
  return {
    note: (id) => (whole.includes(id) ? "  held back" : before.includes(id) ? '  "before" held back' : ""),
    text:
      what &&
      `

Held back: ${what}, because only ${FEW} people or fewer
gave an answer that counts, or only ${FEW} or fewer gave another one.`,
  };
}

function aboutBlurred(shares, { noise, figures }, questions) {
  const asked = Object.keys(shares),
    missing = asked.filter((id) => !figures[id]).length,
    most = mostAnswers(questions);
  const guess = (tables) => `${ofHundred(guessesRight(noise, tables))} of 100 times`;
  const like = noise * Math.SQRT2; // twice as many tables, and the same guess
  return {
    note: (id) =>
      figures[id]
        ? `  everybody reads ${figures[id].of100}, give or take ${figures[id].giveOrTake}`
        : asked.includes(id)
          ? "  no figure"
          : "",
    text: `

What everybody reads is blurred with noise of ${noise}, like the total. 95 of 100 such figures are no further
off than their "give or take".${
      missing === 0
        ? ""
        : `
There is no figure for ${missing} of ${howMany(asked.length, "question")}, because fewer than ${FEWEST_PEOPLE} people would be behind it, or
the noise could move it by more than ${MOST_OFF} of 100.`
    }

${
  Object.keys(figures).length === 0
    ? "So there is nothing to show. Leave --own-figures out."
    : `Your own figures cost your patients something. Somebody who knows everybody else's answers guesses
right ${guess(2 * most)} whether one of them took part, if that person answered ${most === 1 ? "the question" : `all ${most} questions`}.
Without these figures it is ${guess(most)}. Noise of ${like < 7 ? like.toFixed(1) : Math.round(like)} with them protects like noise of ${noise}
without. You can decide this alone, because it costs the patients of the other desks nothing.
README.md says what everybody can still tell about your desk if it stays silent and the others don't.`
}`,
  };
}
