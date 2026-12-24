// Finds a question for another team's website in what the visitor typed: what can be sown in June, or what
// "confidence interval" means. No model chooses whom to ask or what. Code words the request, and of the
// visitor's own words only one from our list can stand in it, a month, a plant or a term from research. So
// nothing goes out that tells of anybody. Such a question is an errand. Some take two steps: "What could I
// still sow this year, once I may kneel again?" is first a question for our recovery desk.
//
// The phrases are in ../neighbours.json, for each language, written as ../agents/phrases.js explains:
//   itsWords       words of its trade, such as "garden", which is a topic of our own desks as well
//   errands        what it is asked
//     asks         a sentence with one of these phrases in it is such a question
//     word         what it can be about
//     request      what goes out, with the {word} that stands in the question, or with a {month}
//     isAboutTime  with the operation or the joint in it, it is a question for our recovery desk instead
//     afterKneeling  when no month is named, it is the one in which they may kneel again after the operation
//
// An errand is { ask, rest } with one of these: { request } for the neighbour, { first, planned } for the
// recovery desk and the month of the operation, or { say }, what has to be asked back before anything goes out.
// `ask` is the question it came from, and `rest` what else they wrote.

import { sentencesOf } from "../agents/caption.js";
import { readAs } from "../agents/phrases.js";
import { clauses } from "../agents/quotes.js";
import { Reading } from "../agents/urgent/reading.js";
import { askedIn } from "../agents/words.js";
import { lifeLines, wordsHere } from "./life.js";
import { monthName, monthsIn } from "./months.js";
import { sentencesIn } from "./sentences.js";

const SHORT = 60; // characters of an answer to the guide's own question
const FEW = 4; // words of "And what about July?"

const fill = (template, values) => template.replace(/\{(\w+)\}/g, (_, name) => values[name]);

export class Errands {
  #visit;
  #today;
  #neighbours = [];
  #open = null; // the question before, for what the visitor adds to it: { ask, wants }
  #told = {}; // what they told when the guide asked back: { joint, month }
  #lines = new Map(); // the lines of a question > with those of life/

  /** :param today: a function for the date */
  constructor(visit, today) {
    this.#visit = visit;
    this.#today = today;
  }

  /** What a message asks one of these neighbours, or null. */
  in(words, neighbours) {
    const open = this.#open;
    this.#neighbours = neighbours;
    this.#open = null;
    return this.#find(words) ?? (open && this.#goOn(open, words));
  }

  /** The errand for a month. After it, "And in July?" is another one. */
  inMonth(ask, month) {
    this.#open = { ask, wants: "anotherMonth" };
    return { ask, request: fill(ask.lines.request, { month: monthName(month, ask.code) }) };
  }

  /** The errand that has to wait for something only the visitor knows. */
  askBack(ask, wants, sentence) {
    this.#open = { ask, wants };
    return { ask, say: sentencesIn(this.#visit.finder.language)[sentence] };
  }

  #find(words) {
    const codes = wordsHere(this.#visit.finder);
    const asks = this.#neighbours.flatMap((neighbour) => neighbour.errands.flatMap((errand) => codes.filter((code) => errand.in[code]).map((code) => ({ neighbour, errand, code, lines: errand.in[code] }))));
    for (const sentence of askedIn(words)) {
      for (const ask of asks) {
        const reading = new Reading([sentence], this.#linesFor(ask).asks);
        const found = reading.mentions("asks") ? this.#errandFor(ask, sentence, reading) : null;
        if (found) return { ...found, rest: this.#besides(ask, words) };
      }
    }
    return null;
  }

  // What they wrote besides the question itself: "once I may kneel again".
  #besides(ask, words) {
    return clauses(words).map(({ text }) => text).filter((clause) => !new Reading([clause], this.#linesFor(ask).asks).mentions("asks")).join(". ");
  }

  // The lines of a question together with those for months and the operation. To find a month, "may I" is
  // quiet. To find the question it is not: "What may I sow?"
  #linesFor({ errand, code, lines }) {
    if (!this.#lines.has(lines)) {
      const { quiet, notMonth, ...life } = lifeLines(code), all = { ...life, ...errand.in.en, ...lines };
      this.#lines.set(lines, { asks: { ...all, quiet: lines.quiet }, month: { ...all, quiet: [notMonth, lines.quiet].filter(Boolean).join(" | ") } });
    }
    return this.#lines.get(lines);
  }

  // What a sentence with a phrase of `asks` in it comes to, or null when it is none for a neighbour after all.
  #errandFor(ask, sentence, reading) {
    const { errand, code, lines } = ask;
    const isAfter = ["operation", "joint"].some((line) => reading.mentions(line));
    if (errand.isAboutTime && isAfter) return null;
    if (lines.word) return this.#aboutWord(ask, wordFrom(sentence, reading));
    const month = this.#monthIn(new Reading([sentence], this.#linesFor(ask).month), code);
    if (month) return this.inMonth(ask, month);
    if (errand.afterKneeling && (isAfter || this.#operationMonth() !== null)) return this.#afterKneeling(ask);
    return this.askBack(ask, "month", "whichMonth");
  }

  #aboutWord(ask, word) {
    if (!word) return null;
    this.#open = { ask, wants: "anotherWord" };
    return { ask, request: fill(ask.lines.request, { word }) };
  }

  // First the recovery desk has to say after how many months somebody may kneel again.
  #afterKneeling(ask) {
    const visit = this.#visit, joint = visit.joint ?? visit.finder.jointIn(visit.text) ?? this.#told.joint;
    if (!joint) return this.askBack(ask, "joint", "whichJoint");
    const planned = this.#operationMonth();
    if (!planned) return this.askBack(ask, "operation", "whenIsIt");
    return { ask, planned, first: sentencesIn(visit.finder.language).askAgain[joint] };
  }

  // The first month that is not the one of the operation.
  #monthIn(reading, code) {
    return monthsIn(reading, code, this.#today()).find(({ isOperation }) => !isOperation)?.month;
  }

  // The month of the operation, as far as they told it. The last word counts.
  #operationMonth() {
    const codes = wordsHere(this.#visit.finder);
    for (const sentence of this.#visit.words.flatMap(sentencesOf).toReversed()) {
      for (const code of codes) {
        const reading = this.#plainReading(sentence, code);
        if (!reading.mentions("operation") && !reading.mentions("planned")) continue;
        const found = monthsIn(reading, code, this.#today()).find(({ isOperation }) => isOperation);
        if (found) return found.month;
      }
    }
    return this.#told.month ?? null;
  }

  // Without a question for anybody: `asks` are then the words for what a month can belong to besides.
  #plainReading(sentence, code) {
    if (!this.#lines.has(code)) {
      const { quiet, notMonth, ...life } = lifeLines(code);
      const asks = this.#neighbours.flatMap(({ errands }) => errands.flatMap((errand) => errand.afterKneeling && errand.in[code]?.asks || []));
      this.#lines.set(code, { ...life, quiet: notMonth, ...(asks.length && { asks: asks.join(" | ") }) });
    }
    return new Reading([sentence], this.#lines.get(code));
  }

  // What a message adds to the question before: "In March." Any other message forgets it.
  #goOn({ ask, wants }, words) {
    if (words.length > SHORT) return null;
    if (wants === "joint") {
      this.#told.joint = this.#visit.finder.jointIn(words);
      return this.#told.joint ? this.#afterKneeling(ask) : null;
    }
    const isShort = words.trim().split(/\s+/).length <= FEW;
    if (wants === "anotherWord") return isShort ? this.#aboutWord(ask, wordFrom(words, new Reading([words], this.#linesFor(ask).asks))) : null;
    const readings = wordsHere(this.#visit.finder).map((code) => [this.#plainReading(words, code), code]);
    if (wants === "operation") {
      const [found] = readings.flatMap(([reading, code]) => monthsIn(reading, code, this.#today()));
      if (!found) return null;
      this.#told.month = found.month;
      return this.#afterKneeling(ask);
    }
    const month = readings.map(([reading, code]) => this.#monthIn(reading, code)).find(Boolean);
    return month && (wants === "month" || isShort) ? this.inMonth(ask, month) : null;
  }
}

// The word a question is about, as they typed it: "What does Confidence Interval mean?"
function wordFrom(sentence, reading) {
  const [place] = reading.places("word");
  if (!place) return "";
  const { text, at } = readAs(sentence), word = reading.text.slice(place.from, place.to), from = text.indexOf(word);
  return from < 0 ? word : sentence.slice(at[from], at[from + word.length - 1] + 1);
}
