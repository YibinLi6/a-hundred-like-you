// Finds what a model gets wrong about this page and the people who made it. For anything else it makes up there might
// be a source that isn't at hand. What we are we know ourselves: a small independent team made this page and its desks.
// No hospital runs a desk yet, and nobody else has checked or paid for anything here. The hundred people don't come from
// the visitor's own hospital. We keep nothing that somebody types or taps, and we pass none of it on to a hospital.
// So a sentence that says otherwise goes, whatever card stands beside it.

import { matchesOf, readAs } from "../agents/phrases.js";
import { hide, rulesFor } from "./in-words.js";

const SENTENCE = /[^.!?…。！？\n]+[.!?…。！？]*/gu;
// "The desk, which your hospital runs, …", "Ihr Arzt sieht, was Sie antippen" and "Was Sie antippen, geht an …" are one clause each.
const GOES_ON = "which|who|that|was|dass|wer|wo|wie|den|dem|die|das|que|qui|qu'|che|co|że|kto|gdzie|jak|któr[ąeya]|którego|(?:pe |la )?care";
const CLAUSE = new RegExp(`(?<!^\\s*(?:was|alles, was|co|wszystko, co)\\s[^,]*),(?!\\s(?:${GOES_ON})(?!\\p{L}))|[;:()、，；：（）]+|\\s[-–—]+\\s|[–—]`, "iu");
// "都是 NHS England 审核过的": many put a blank around a foreign word, and no phrase of a Chinese line has one.
const read = (words) => readAs(words).text.replace(/ (?=\p{Script=Han})|(?<=\p{Script=Han}) /gu, "");

/**
 * Finds them whoever wrote them: [{ start, end, kind: "us", key, isOfHospital }]. A question claims nothing, and neither
 * does a clause with a no or an if. An if about them, or about showing it to them, frees the whole sentence: "If you
 * print it, your surgeon sees your answers." isOfHospital: it says that the figures are those of the visitor's own
 * hospital, which is true once its desk has answered.
 */
export function findAboutUs(text) {
  if (!/\p{L}/u.test(text)) return [];
  const languages = rulesFor(text), isDenied = (words) => languages.some(({ never }) => words.search(never) >= 0);
  return [...text.matchAll(SENTENCE)].filter(([sentence]) => !/[?？]/.test(sentence)).flatMap(({ 0: sentence, index }) => {
    const place = { start: index + sentence.search(/\S/), end: index + sentence.trimEnd().length, kind: "us" };
    return languages.flatMap(({ us, own, fine, and, unless, given, hands }) => {
      let isListed = false; // "No hospital, doctor or part of the NHS runs this page": the no of a list stands in front of it
      const clauses = sentence.split(CLAUSE).flatMap((part) => {
        const all = part.split(and).map(read), isFree = isListed || isDenied(all[0]);
        isListed = isFree && all.length === 1 && all[0].search(given) >= 0 && all[0].match(/\p{Script=Han}{1,2}|\S+/gu).length < 5;
        return all.map((clause, i) => ({ clause, isFree: i ? isDenied(clause) : isFree, isIf: clause.search(unless) >= 0 }));
      });
      if (clauses.some(({ clause, isIf }) => isIf && clause.search(given) >= 0)) return [];
      // "Show your surgeon what this page says"
      return clauses.filter(({ clause, isFree, isIf }) => !isFree && !isIf && clause.search(hands) !== 0).map(({ clause }) => clause.replace(fine, hide))
        .flatMap((clause) => [...Object.values(us).filter(({ last }) => clause.search(last) >= 0).flatMap(({ finds }) => Object.values(finds)), own].flatMap((find) => matchesOf(clause, find).map(([made]) => ({ ...place, key: `us:${made}`, isOfHospital: find === own }))));
    });
  });
}
