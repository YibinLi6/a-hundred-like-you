// One message while it is answered: what was typed, who was asked, and what the visitor has been told.
//
// It is plain data. Agents makes one for each message, and every part that has a hand in the answer reads it and
// writes down there what the others have to know.

import { referencesIn } from "../guard/references.js";
import { joined, sentencesOf, startOf } from "./caption.js";
import { PlainFailure } from "./errors.js";

const REPORT = 3; // sentences, when they are ours

/** A turn that has just begun. `given` holds words, onCaption, and what else is known of it: isWarned, isToBeHeard, agreed. */
export function newTurn(given) {
  const turn = {
    answered: new Set(), // the requests that a site has answered
    ...given,
    abort: new AbortController(), // ends the AI's part. Our free AI can give out, too, and end that
    byVisitor: new AbortController(), // ends all of it
    agent: "", // whoever answers the visitor
    steps: 0, // of that agent
    written: "", // what it has written in this step
    shown: "", // and what of that the visitor has seen
    isWaiting: null,
    settled: false, // it needs no other tool
    told: [], // what the visitor hears of each step: { text, brief, lead, minor, isSeen, isLast, request, isTheirs }
    links: new Map(), // the name of a site in it > its address
    besides: null, // a question that came with the first one, for the AI: see `besides` in site-options.js
    slot: null, // the partner that only the page can name, and that was asked for last
    again: null, // the same, when they meant another site for it
    asked: false, // it came to asking another site
    declined: false,
    ours: new Set(), // the requests that hold no word of an AI
    sent: [], // the log of what went to other sites
    tried: new Set(), // the requests that went over a bridge
    spent: new Map(), // somebody else's website > what its agents have taken of the AI
    broken: null, // the last failure of an AI
    failure: null, // why our free AI has given out
    isDown: false, // the AI has just failed a desk, and code has answered for it
    isOver: false, // code has taken over
  };
  // When our free AI gives out it ends the AI's part only. Then a desk that is just answering may still do so.
  turn.stop = () => {
    const why = new DOMException("Stopped by the visitor", "AbortError");
    turn.byVisitor.abort(why);
    turn.abort.abort(why);
  };
  turn.end = new Promise((go) => {
    turn.ended = go;
  });
  return turn;
}

/** Whether the visitor has stopped this turn, or the listener has heard TALK. It may still need a moment to end. That our free AI has given out is no such end: then code goes on. */
export const isStopped = (turn) => turn !== null && turn.byVisitor.signal.aborted;

/** Why nobody asks the AI for anything more in this turn. */
export const whyDown = ({ broken }) => broken ?? new PlainFailure("time");

/** After a yes to more than one request, the answers stand as the visitor read the questions, not as they came. */
export function inTheirOrder({ agreed, told }) {
  const place = ({ request }) => agreed?.findIndex((one) => one.request === request) ?? 0;
  told.sort((one, other) => place(one) - place(other));
}

/**
 * What a turn came to: { text, isSeen, leads }, made of one report, or of the last two in brief. That one step found
 * nothing is no news once another one has. How a report came about (isLast) stands behind it, as long as there is room.
 */
export function inBrief({ told }) {
  const all = told.filter(({ text, isLast }, i) => !isLast && told.findIndex((other) => other.text === text) === i);
  const news = all.filter(({ minor }) => !minor);
  const reports = (news.length ? news : all).slice(-2);
  const [{ text: only = "", isTheirs } = {}] = reports; // what a stranger said is short enough already
  const main =
    reports.length > 1
      ? joined(reports.map((report) => report.brief ?? startOf(report.text, 1)))
      : isTheirs
        ? only
        : startWithItsSource(only);
  const hasRoom = sentencesOf(main).length < REPORT && !reports.some((report) => report.isTheirs);
  const behind = hasRoom ? told.filter(({ isLast }) => isLast) : [];
  return {
    text: joined([main, ...behind.map(({ text }) => text)]),
    isSeen: [...reports, ...behind].every(({ isSeen }) => isSeen),
    leads: reports.flatMap(({ lead }) => lead ?? []),
  };
}

// The start of a report of ours, up to a sentence that names its source when there is one further on.
function startWithItsSource(report) {
  const sentences = sentencesOf(report),
    more = sentences.slice(REPORT).findIndex((sentence) => referencesIn(sentence).length > 0);
  const isNamed = more < 0 || referencesIn(sentences[REPORT - 1]).length > 0;
  return startOf(report, isNamed ? REPORT : REPORT + more + 1);
}
