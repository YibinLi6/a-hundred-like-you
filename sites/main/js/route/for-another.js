// "Now for my husband: his knee hurts at night." Everything that somebody has kept and tapped is about one person, and so is
// every figure for "people like you". The first screen asks whether it is still the same one (page/again.js). Here, in the
// middle of a talk with the guide, only their own words can tell.

import { joined } from "../../agents/caption.js";
import { sentencesIn } from "../sentences.js";
import { latestWords } from "./last-message.js";

/**
 * What the guide says to whoever goes on about somebody else, or null. It has to be certain, by the rules of
 * ../openly/whose.js, which are for English. And they have to have said themselves whom the visit is about so far: whoever
 * has only tapped can have done all of it for their mum.
 */
export function forAnother(visit) {
  const { finder, goals, words } = visit,
    { openly } = finder;
  if (!finder.english || !openly || !goals.some(({ quote, state }) => quote && state === "kept")) return null;
  const latest = latestWords(visit),
    person = latest !== visit.saidOfTheSame && openly.askedFor(latest);
  // "She wants to climb the stairs, too" goes on about the same one, for all that the page can tell.
  if (!person || person === "them" || openly.asksForTheSame(latest, words.slice(0, -1).join("\n"))) return null;
  const say = sentencesIn(finder.language);
  return joined([say.onePerson, say.forAnother]);
}
