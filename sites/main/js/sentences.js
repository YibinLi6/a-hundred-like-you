// What the page can tell a visitor by itself: whole sentences with a reference where a figure
// stands, in the visitor's language when it is one of those in languages/. For other languages
// an AI has to translate the English ones.
//
// They are the same for every visitor. A figure for "people like you" belongs to one group, so
// the figure alone would tell an AI what somebody tapped.

import { joined } from "../agents/caption.js";
import { shortName } from "./hospital-names.js";
import english from "./languages/en.js";

const OTHERS = new Set(["es", "fr", "de", "it", "pt", "pl", "ro", "tr", "zh"]);
const LONGEST_QUOTE = 60; // characters. What is longer gets lost on the way through a model

const learnt = new Map([["en", english]]);

/** Loads the sentences for a language, if there are any: "es" or null, from Words.language. */
export async function learn(code) {
  if (!OTHERS.has(code) || learnt.has(code)) return;
  // Without them the guide translates the English ones, so there is nothing to report.
  const file = await import(`./languages/${code}.js`).catch(() => null);
  if (file) learnt.set(code, file.default);
}

// The start of a long quote, up to the last whole word.
function inQuotes(quote) {
  const start = quote.length > LONGEST_QUOTE ? `${quote.slice(0, LONGEST_QUOTE).replace(/\s+\S*$/u, "")}…` : quote;
  return `"${start}"`;
}

/** The sentences for somebody who writes in a language: "es", or null while it is not known. */
export function sentencesIn(code) {
  const own = learnt.get(code) ?? english;
  const listed = (quotes, last) => {
    const all = [...new Set(quotes.map(inQuotes))];
    if (all.length < 2) return all.join("");
    return own.join?.(all, last) ?? `${all.slice(0, -1).join(", ")} ${last} ${all.at(-1)}`;
  };
  // A question that is new in the catalogue has no words in the other languages yet.
  const about = (question, compose) => {
    const say = own.could(question) ? own : english;
    return compose(say, say.could(question), say.when(question));
  };

  return {
    ...own,

    /** "[count:knee-kneel] of 100 people like you could kneel down and get up again, about ..." */
    figureOf: (question, group = "like_me") => about(question, (say, could, when) => (group === "everyone"
      ? say.everyone(`[everyone:${question.id}]`, could, when)
      : say.likeYou(`[count:${question.id}]`, could, when))),

    /** How the figure of people like the visitor compares with everyone's. */
    comparisonOf: (question) => about(question, (say, could) => say.compared(`[count:${question.id}]`, could, `[everyone:${question.id}]`)),

    /**
     * What a hospital's own desk gave: its figure with all of England next to it, or why there
     * is none, and all of England instead.
     *
     * :param figure: what Visit.showHospital returned
     * :param alone: whether it is the only figure, so that there is room for England's
     */
    atHospital: (question, { ref, name, ok, figure, leftOut, england }, alone = true) => about(question, (say, could, when) => {
      const place = shortName(name);
      if (!ok) return say.unreadable;
      const all = alone && england ? `[everyone:${question.id}]` : null;
      const why = leftOut ? say.notUsed(place) : !figure && say.tooFewThere(place);
      if (why) return joined([why, ...(all ? [say.inEngland(all, could)] : [])]);
      return joined([say.there(`[${ref}]`, place, could, when), ...(all ? [say.england(all)] : [])]);
    }),

    /** The nearest question to something nobody was asked about. */
    closestTo: (question) => about(question, (say, could) => say.closest(question, could)),

    /**
     * What was heard, in one sentence. Both are lists of the visitor's own words.
     *
     * :param asked: what people were asked about
     * :param never: what nobody was asked about
     */
    whatWasHeard: (asked, never) => {
      const others = listed(never, own.or);
      if (!asked.length) return never.length ? own.nobodyAsked(others) : own.thereAlready;
      return never.length ? own.heardBut(listed(asked, own.and), others) : own.heard(listed(asked, own.and));
    },
  };
}
