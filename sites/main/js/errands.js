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
//     word         what it can be about. A second list has what people ask besides and the website doesn't know
//     months       the months it can be about, when it doesn't know them all
//     request      what goes out, with the {word} that stands in the question, or with a {month}
//     byCode       no sentence goes out and no AI answers: our code runs the entry's `action`, which gives the whole list,
//                  and finds what fits the month (sow-clock.js)
//     instead      what the guide says when it is about anything else. Then nothing goes out
//     isAboutTime  with the operation or the joint in it, it is a question for our recovery desk instead
//     afterKneeling  when no month is named, it is about the time after they may kneel again. The first of
//                  `months` from then on counts, and `later` says why it is another {month} than that
//
// An errand is { ask, rest } with one of these: { request } for the neighbour, { month } for our code, { first, planned }
// for the recovery desk and the month of the operation, or { say }, when nothing goes out: what has to be asked back,
// or why nobody is asked, with the `site` that is named in it. `ask` is the question it came from, and `rest`
// what else they wrote.

import { sentencesOf } from "../agents/caption.js";
import { readAs } from "../agents/phrases.js";
import { clauses } from "../agents/quotes.js";
import { Reading } from "../agents/urgent/reading.js";
import { askedIn } from "../agents/questions.js";
import { lifeLines, wordsHere } from "./life.js";
import { monthName, monthsIn } from "./months.js";
import { sentencesIn } from "./sentences.js";

const NOBODY = [];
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

  /** What a message asks one of these neighbours, or null. `onlyByCode` leaves out what their agents would have to answer. */
  in(words, neighbours, { onlyByCode = false } = {}) {
    const open = this.#open;
    this.#neighbours = neighbours;
    this.#open = null;
    return (
      this.#find(words, onlyByCode) ??
      (open && (open.ask.errand.byCode || !onlyByCode) ? this.#goOn(open, words) : null)
    );
  }

  /** The errand for a month. After it, "And in June?" is another one. */
  inMonth(ask, month) {
    const {
      errand: { months = [month], byCode = false },
      lines,
      code,
    } = ask;
    this.#open = { ask, wants: "anotherMonth" };
    if (!months.includes(month)) return this.#instead(ask);
    return byCode ? { ask, month } : { ask, request: fill(lines.request, { month: monthName(month, code) }) };
  }

  /** The same for the time from a month on. `later` says why it is about another month, if it is. */
  fromMonth(ask, month) {
    const {
        errand: { months = [month] },
        lines,
        code,
      } = ask,
      first = months.find((one) => one >= month) ?? months[0];
    return {
      ...this.inMonth(ask, first),
      ...(first !== month && { later: fill(lines.later, { month: monthName(first, code) }) }),
    };
  }

  // The website can't know it, so nobody is asked.
  #instead(ask) {
    return { ask, say: ask.lines.instead, site: ask.neighbour.site };
  }

  /** The errand that has to wait for something only the visitor knows. */
  askBack(ask, wants, sentence) {
    this.#open = { ask, wants };
    return { ask, say: sentencesIn(this.#visit.finder.language)[sentence] };
  }

  #find(words, onlyByCode) {
    const codes = wordsHere(this.#visit.finder);
    const asks = this.#neighbours.flatMap((neighbour) =>
      neighbour.errands
        .filter(({ byCode }) => byCode || !onlyByCode)
        .flatMap((errand) =>
          codes.filter((code) => errand.in[code]).map((code) => ({ neighbour, errand, code, lines: errand.in[code] })),
        ),
    );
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
    return clauses(words)
      .map(({ text }) => text)
      .filter((clause) => !new Reading([clause], this.#linesFor(ask).asks).mentions("asks"))
      .join(". ");
  }

  // The lines of a question together with those for months and the operation. To find a month, "may I" is
  // quiet. To find the question it is not: "What may I sow?"
  #linesFor({ errand, code, lines }) {
    if (!this.#lines.has(lines)) {
      const { quiet, notMonth, ...life } = lifeLines(code),
        all = { ...life, ...errand.in.en, ...lines };
      this.#lines.set(lines, {
        asks: { ...all, quiet: lines.quiet },
        month: { ...all, quiet: [notMonth, lines.quiet].filter(Boolean).join(" | ") },
      });
    }
    return this.#lines.get(lines);
  }

  // What a sentence with a phrase of `asks` in it comes to, or null when it is none for a neighbour after all.
  #errandFor(ask, sentence, reading) {
    const { errand, code, lines } = ask;
    const isAfter = ["operation", "joint"].some((line) => reading.mentions(line));
    if (errand.isAboutTime && isAfter) return null;
    if (lines.word) return this.#aboutWord(ask, sentence, reading);
    const month = this.#monthIn(new Reading([sentence], this.#linesFor(ask).month), code);
    if (month) return this.inMonth(ask, month);
    if (errand.afterKneeling && (isAfter || this.#operationMonth() !== null)) return this.#afterKneeling(ask);
    return this.askBack(ask, "month", "whichMonth");
  }

  #aboutWord(ask, sentence, reading) {
    const words = reading.places("word"),
      word = words.find(({ index }) => index === 0);
    if (!words.length) return null;
    this.#open = { ask, wants: "anotherWord" };
    return word
      ? { ask, request: fill(ask.lines.request, { word: asTyped(sentence, reading.text, word) }) }
      : this.#instead(ask);
  }

  // First the recovery desk has to say after how many months somebody may kneel again.
  #afterKneeling(ask) {
    const visit = this.#visit,
      joint = visit.joint ?? visit.finder.jointIn(visit.text) ?? this.#told.joint;
    if (!joint) return this.askBack(ask, "joint", "whichJoint");
    const planned = this.#operationMonth();
    if (!planned) return this.askBack(ask, "operation", "whenIsIt");
    return { ask, planned, first: sentencesIn(visit.finder.language).askAgain[joint] };
  }

  // The first month that is not the one of the operation.
  #monthIn(reading, code) {
    return monthsIn(reading, code, this.#today()).find(({ isOperation }) => !isOperation)?.month;
  }

  #operationMonth() {
    return (
      operationMonth(this.#visit, { neighbours: this.#neighbours, today: this.#today() }) ?? this.#told.month ?? null
    );
  }

  // What a message adds to the question before: "In March." Any other message forgets it.
  #goOn({ ask, wants }, words) {
    if (words.length > SHORT) return null;
    if (wants === "joint") {
      this.#told.joint = this.#visit.finder.jointIn(words);
      return this.#told.joint ? this.#afterKneeling(ask) : null;
    }
    const isShort = words.trim().split(/\s+/).length <= FEW;
    if (wants === "anotherWord")
      return isShort ? this.#aboutWord(ask, words, new Reading([words], this.#linesFor(ask).asks)) : null;
    const readings = wordsHere(this.#visit.finder).map((code) => [plainReading(words, code, this.#neighbours), code]);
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

/**
 * The month of the operation, 1 to 12, as far as the visitor has told it, or null. The last word counts. In other
 * languages than English learnLife() has to fetch the words first.
 *
 * :param neighbours: the list, whose questions have the words for what a month can belong to besides
 */
export function operationMonth(visit, { neighbours = NOBODY, today = new Date() } = {}) {
  const codes = wordsHere(visit.finder);
  for (const sentence of visit.words.flatMap(sentencesOf).reverse()) {
    for (const code of codes) {
      const reading = plainReading(sentence, code, neighbours);
      if (!reading.mentions("operation") && !reading.mentions("planned")) continue;
      const found = monthsIn(reading, code, today).find(({ isOperation }) => isOperation);
      if (found) return found.month;
    }
  }
  return null;
}

// Without a question for anybody: `asks` are then the words for what a month can belong to besides.
const plainLines = new WeakMap(); // a list of neighbours > the lines by language
function plainReading(sentence, code, neighbours) {
  if (!plainLines.has(neighbours)) plainLines.set(neighbours, new Map());
  const lines = plainLines.get(neighbours);
  if (!lines.has(code)) {
    const { quiet, notMonth, ...life } = lifeLines(code);
    const asks = neighbours.flatMap(({ errands }) =>
      errands.flatMap((errand) => (errand.afterKneeling && errand.in[code]?.asks) || []),
    );
    lines.set(code, { ...life, quiet: notMonth, ...(asks.length && { asks: asks.join(" | ") }) });
  }
  return new Reading([sentence], lines.get(code));
}

// A word from a text that was read, as they typed it: "What does Confidence Interval mean?"
function asTyped(sentence, read, place) {
  const { text, at } = readAs(sentence),
    word = read.slice(place.from, place.to),
    from = text.indexOf(word);
  return from < 0 ? word : sentence.slice(at[from], at[from + word.length - 1] + 1);
}
