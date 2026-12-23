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
 * `fromParts` is `from` in pieces: strings, and { trait: "sex", text: "women" } for each thing that
 * somebody said about themselves.
 */
export function sayAnswer(question, answer) {
  const said = sentences.sayAnswer(question, answer);
  return { ...inEnglish(said), ...(said.from && { fromParts: piecesInEnglish(said.from) }) };
}
