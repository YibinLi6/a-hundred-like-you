// Stands between what an AI wrote and your page. Every figure that none of your tools has given is struck out.
//
//   check("The mug is £11.99.", { results: [{ price: 14.5 }] })
//   → [{ type: "text", text: "The mug is " }, { type: "struck", text: "£11.99", why: "a price without a source" }, …]
//
// Set each part as text, never as HTML.

import { factsIn, wordsOf } from "./facts.js";
import { figuresIn, UNITS, words } from "./figures.js";
import { fits, isSameMeasure, isSameTime, isWorkedOut } from "./sums.js";
import { whyIn } from "./words.js";

// "About £15" may be £14.50.
const ABOUT = new RegExp(
  `(?:^|[\\s(])(?:~|≈|${words(`about, around, roughly, nearly, almost, approximately, some, over, under,
  more than, less than, etwa, rund, ungefähr, fast, knapp, gut, über, unter, mehr als, weniger als, environ, presque, près de,
  plus de, moins de, unos, unas, casi, cerca de, más de, menos de, circa, quasi, più di, meno di`)}\\s)\\s?$`,
  "iu",
);
// "Is the mug £10?" is no reason to say that it is. But a sentence with one of these words may speak of the visitor's £10.
const OF_THEIRS = new RegExp(
  `(?<!\\p{L})${words(`you, your, budget, under, below, within, up to, not, no, sie, ihr, ihre[mnrs]?, dein,
  deine[mnrs]?, du, dir, unter, nicht, kein, vous, votre, vos, tu, ton, moins de, pas, su, sus, tus?, tuyo, te, os, vuestr[oa]s?,
  menos de, suo, sua, tuo, tua, tuoi, ti, vi, vostr[oaie], meno di, non`)}(?!\\p{L})`,
  "iu",
);
// The guard can follow short sums only. So what the answer itself calls a total, a saving or a rest stands, and what
// somebody would pay.
const SUM = new RegExp(
  `(?<!\\p{L})${words(`totals?, altogether, together, in all, comes? to, bring(?:s|ing), balance, leaves you,
  leaving, left over, short of, sav(?:e|es|ing), would, you'd,
  zusammen, insgesamt, gesamt\\p{L}*, macht, ergibt, spar\\p{L}*, bleib\\p{L}*, übrig, fehl\\p{L}*, wären, würden?, kämen,
  en tout, ensemble, soit, reste\\p{L}*, économis\\p{L}*, arrivez à, ajoute\\p{L}*, manqu\\p{L}*, \\p{L}*[ed]rait,
  junt[oa]s, suma\\p{L}*, hacen, queda\\p{L}*, ahorr\\p{L}*, sobra\\p{L}*, falta\\p{L}*, serían?, \\p{L}*[ad]rían?,
  in tutto, totale, insieme, fanno, manca\\p{L}*, rest\\p{L}*, risparmi\\p{L}*, avanz\\p{L}*, arriv\\p{L}* a, aggiung\\p{L}*,
  \\p{L}*rebbe\\p{L}*`)}(?!\\p{L})`,
  "iu",
);
const CAN_BE_A_SUM = ["money", "measure", "number"];
const END_OF_SENTENCE = /[.!?]\s|\n/;
const sentenceAt = (text, at) =>
  text.slice(0, at).split(END_OF_SENTENCE).at(-1) + text.slice(at).split(END_OF_SENTENCE)[0];

/** The times of day that a number may mean: 9.5, 9.3 and 930 are half past nine. */
function timesOf(number) {
  const hour = Math.floor(number),
    isSure = number > 12;
  const minutes =
    number < 25 ? [number * 60, hour * 60 + (number - hour) * 100] : [Math.floor(number / 100) * 60 + (number % 100)];
  return number < 25 || number >= 100 ? minutes.map((at) => ({ at: Math.round(at), isSure })) : [];
}

const isSameDay = (said, known) =>
  said.day === known.day && said.month === known.month && (!said.year || !known.year || said.year === known.year);

/** Whether one of these facts is the figure, as it is or in another form. */
function isGiven(figure, facts) {
  const { kind, text, value, unit, time, dates, isAbout } = figure,
    written = text.toLowerCase();
  const some = (kinds, isIt) => facts.some((fact) => kinds.includes(fact.kind) && isIt(fact));
  const is = (known) => fits(value, known, isAbout),
    digits = (one) => one.replace(/\D/g, "");
  const isNumber = () => facts.some((fact) => fact.value !== undefined && is(fact.value));
  const isIn = (known, one) => one.measures === unit.measures && is((known * one.size) / unit.size); // 350 may be ml or g
  const isMeasure = () =>
    some(["measure"], (fact) => isSameMeasure(figure, fact)) ||
    some(["any", "count"], (fact) => UNITS.some((one) => isIn(fact.value, one)));
  const isTime = () =>
    some(["clock"], (fact) => isSameTime(time, fact.time, isAbout)) ||
    some(["any"], (fact) => timesOf(fact.value).some((one) => isSameTime(time, one, isAbout)));
  switch (kind) {
    case "money":
      return some(["money", "any"], (fact) => is(fact.value) || (fact.value >= 100 && is(fact.value / 100))); // 1450 pence
    case "percent":
      return some(["percent", "any", "count", "money"], (fact) => is(fact.value) || is(100 * fact.value)); // 0.1 is 10%
    case "measure":
      return isMeasure();
    case "count":
      return some(["any", "count"], (fact) => is(fact.value));
    case "clock":
      return isTime() || (unit ? isMeasure() : isNumber());
    case "date":
      return some(["date"], (fact) => fact.dates.some((known) => dates.some((said) => isSameDay(said, known))));
    case "phone":
      return some(["text"], (fact) => digits(fact.text).includes(digits(text).slice(-7)));
    case "code":
      return some(["text"], (fact) => fact.text.includes(written));
    case "link":
      return some(["text"], (fact) => fact.text.includes(written.replace(/^(?:https?:\/\/)?(?:www\.)?|\/$/g, "")));
    default:
      return isNumber();
  }
}

/**
 * Checks what an AI wrote.
 *
 * :param text: the AI's words
 * :param results: a list of what your tools returned in this chat: objects, lists or texts, just as they are
 * :param visitor: what the visitor wrote. What they said may be said again
 * :param told: other things that are true, such as the text of your page or what you told the AI
 * :param language: of the reasons, such as "de". They are there in English, German, French, Spanish and Italian
 * :return: the text in parts: { type: "text", text } and { type: "struck", text, why }
 */
export function check(text, { results = [], visitor = "", told = "", language = "en" } = {}) {
  const facts = [results, told].flatMap((one) => factsIn(one)),
    theirs = factsIn(visitor),
    spoken = wordsOf(`${text} ${visitor}`);
  const figures = figuresIn(text).map((figure) => ({ ...figure, isAbout: ABOUT.test(text.slice(0, figure.start)) }));
  const isTheirs = (figure) =>
    isGiven(figure, theirs) &&
    (!["money", "percent"].includes(figure.kind) || OF_THEIRS.test(sentenceAt(text, figure.start)));
  const isCalledSum = ({ kind, start }) => CAN_BE_A_SUM.includes(kind) && SUM.test(sentenceAt(text, start));
  let struck = figures.filter(
    (figure) => !figure.isTalk && !isGiven(figure, facts) && !isTheirs(figure) && !isCalledSum(figure),
  );

  // What the AI has worked out needs no source of its own. One result may be part of the next one.
  for (let before = 0; before !== struck.length;) {
    before = struck.length;
    const said = figures.filter((figure) => !struck.includes(figure));
    struck = struck.filter((figure) => !isWorkedOut(figure, { facts, said, theirs, spoken, figures }));
  }

  const parts = [];
  let from = 0;
  for (const { start, end, kind } of struck) {
    if (start > from) parts.push({ type: "text", text: text.slice(from, start) });
    parts.push({ type: "struck", text: text.slice(start, end), why: whyIn(language, kind) });
    from = end;
  }
  if (from < text.length) parts.push({ type: "text", text: text.slice(from) });
  return parts;
}
