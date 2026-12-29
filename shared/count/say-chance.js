// Says how one hospital's figure lies next to what is usual, and what chance alone can do. The page of
// the hospital's desk and the main page both take their words from here, so that they say the same.

import { inEnglish, t, together } from "../ui/translate.js";

/** Goes once with the first range, where it is about people who started out alike. */
export const WHAT_IS_USUAL =
  "What is usual comes from everybody across England who gave the same answers before the operation.";
/** Goes where a page says how it compares. */
export const WHAT_THE_RANGE_IS = "The range is where chance alone puts 95 of 100 hospitals with this many answers.";

/** Goes with a figure below the range, for the questions and hospitals where research/way_of_asking.py found this. */
const THE_FORM = t`Many of this hospital's forms seem to have been collected in another way than at most hospitals. Where that is so, people report this less often. So the difference may come from the form.`;

/** A share under 1 or over 99 of 100 is said as such, never as 0 or 100. */
export const shareOf = (of100) => (of100 <= 0 ? t`Under 1` : of100 >= 100 ? t`Over 99` : t`${of100}`);
/** The same in the middle of a sentence. */
const inside = (of100) => (of100 <= 0 ? t`under 1` : of100 >= 100 ? t`over 99` : of100);

/** What is usual, in few words: { range, label }, such as "24 to 36" and "would be usual for people who were much the same before the
 * operation". */
export const rangeOf = ({ traits }, { low, high }) => ({
  range: t`${low} to ${high}`,
  // Some worries have nothing to do with how people started out. There England's figure is what is usual.
  label:
    traits.length > 0
      ? t`would be usual for people who were much the same before the operation`
      : t`is usual across England`,
});

/**
 * Whether chance alone can explain a figure. Being outside the range is not enough to say that it
 * can't: with so many hospitals and questions, chance puts some figures there.
 *
 * :param question: the question from the catalogue
 * :param of100: the hospital's own figure
 * :param beside: what usual.json in the desk's folder has for this question: { usual, low, high,
 *     where, maybeTheForm? }
 * :param desks: how many hospitals there are
 * :return: { range, label, sentence }, as in rangeOf, with a sentence such as "30 is nothing
 *     unusual. Chance alone makes hospitals with this many answers differ by that much."
 */
export function chanceOf(question, of100, { usual, low, high, where, maybeTheForm = false }, desks) {
  const here = shareOf(of100),
    middle =
      question.traits.length > 0 ? t`${inside(usual)} would be usual` : t`${inside(usual)} is usual across England`;
  return {
    ...rangeOf(question, { low, high }),
    sentence: {
      inside: t`${here} is nothing unusual. Chance alone makes hospitals with this many answers differ by that much.`,
      outside: together(
        t`${here} is outside what chance usually does: ${middle}, and chance alone puts most hospitals with this many answers between ${low} and ${high}. More of the ${desks} hospitals lie outside than chance explains.`,
        maybeTheForm ? THE_FORM : t`These figures can't say why.`,
      ),
      far: together(
        t`Chance alone hardly explains the difference: ${middle}, and chance puts most hospitals with this many answers between ${low} and ${high}.`,
        maybeTheForm ? THE_FORM : t`These figures can't say what does.`,
      ),
    }[where],
  };
}

/** Both as plain English text. */
export const sayShare = (of100) => inEnglish(shareOf(of100));
export const sayChance = (...given) => inEnglish(chanceOf(...given));
