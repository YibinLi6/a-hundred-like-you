// Says a counted result in plain English: the sentences of sentences.js as text, for agents, for other
// websites and for pages that speak English only. What each of them is given and gives stands there.

import { inEnglish, piecesInEnglish } from "../ui/translate.js";
import * as sentences from "./sentences.js";

export { describeGroup } from "./groups.js";

export const PERIOD = inEnglish(sentences.PERIOD);
export const sayFigure = (step) => inEnglish(sentences.sayFigure(step));
export const sayPeople = (step) => inEnglish(sentences.sayPeople(step));
export const sayChange = (question, change) => inEnglish(sentences.sayChange(question, change)).join(" ");
export const saySame = (question, trait, value, spread) => inEnglish(sentences.saySame(question, trait, value, spread));
export const sayRegion = (region) => inEnglish(sentences.sayRegion(region));
export const sayOwn = (question, own) => inEnglish(sentences.sayOwn(question, own));

/**
 * `of` is what comes behind the number: "of 100 people like you". `fromParts` is `from` in pieces: strings,
 * and { trait: "sex", text: "women" } for each thing that somebody said about themselves.
 */
export function sayAnswer(question, answer) {
  const { among, ...said } = sentences.sayAnswer(question, answer);
  if (!among) return inEnglish(said);
  return { ...inEnglish(said), of: piecesInEnglish(among).at(-1).trim(), fromParts: piecesInEnglish(said.from) };
}
