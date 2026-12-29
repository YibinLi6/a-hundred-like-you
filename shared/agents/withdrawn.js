// Asks CiteGuard, a website of another team, whether studies have been withdrawn. It looks for each one in OpenAlex
// and in Crossref, two public registers of research. No AI has a part in it: code sends the numbers of the studies,
// their DOIs, and code answers.
//
// A stranger wrote what comes back. So we read a few of its fields and nothing else, each of them has to be of its
// kind, and no word of it is ever shown.

import { openBridge } from "./bridge.js";

const ACTION = "audit_doi";
/** So long an answer may take, and all of them together, in milliseconds. Most take half a second. */
const EACH = 6000,
  ALL = (n) => Math.max(12_000, 1500 * n);

const isDay = (text) => typeof text === "string" && /^\d{4}-\d\d-\d\dT/.test(text) && Date.parse(text) > 0;
const isCount = (number) => Number.isInteger(number) && number >= 0;

/**
 * What a reply says about the study with this DOI:
 *   isWithdrawn
 *   isHalf      whether only one of the two registers answered
 *   works, bad  how many works that it cites were looked at, too, and how many of those have been withdrawn
 *   at          when CiteGuard looked, in milliseconds
 * Null when it says nothing about that study.
 */
export function readReply(reply, doi, now = Date.now()) {
  const paper = reply?.ok === true ? reply.paper : null;
  if (typeof paper?.doi !== "string" || paper.doi.toLowerCase() !== doi.toLowerCase()) return null;
  const isWithdrawn = paper.isRetracted === true || paper.crossrefRetractionNotice === true;
  if (!isWithdrawn && paper.isRetracted !== false) return null;
  const { referencesScanned: works, retractedReferences: theirs } = paper;
  const bad = Array.isArray(theirs) ? theirs.length : 0,
    isPossible = isCount(works) && bad <= works;
  return {
    isWithdrawn,
    isHalf: !isWithdrawn && paper.crossrefChecked !== true,
    works: isPossible ? works : 0,
    bad: isPossible ? bad : 0,
    at: Math.min(isDay(paper.checkedAt) ? Date.parse(paper.checkedAt) : now, now), // nobody has looked tomorrow
  };
}

/** What came back, for the log, in one line of our own for each study: "10.2522/ptj.20070374: not withdrawn." */
export const linesOf = (found) =>
  [...found]
    .map(
      ([doi, { isWithdrawn, isHalf, bad, works }]) =>
        `${doi}: ${isWithdrawn ? "withdrawn" : "not withdrawn"}${bad > 0 ? `, but ${bad} of the ${works} works that it cites` : ""}${isHalf ? ", by one of two registers" : ""}.`,
    )
    .join(" ");

/**
 * Asks about these studies, one after the other, over one bridge. Returns a Map from the DOI to what readReply() has
 * read. Those without an answer are not in it, so it is empty when nobody can be reached.
 *
 * :param address, label: where CiteGuard is, and what it is called
 * :param signal: when it aborts, nothing more goes out
 * :param onSend: (doi) => hears each number that goes out
 * :param onAnswer: (doi, said) => hears what came back for each. `said` is null when it was of no use
 * :param each, all: how long one answer may take, and all of them together, in milliseconds
 */
export async function lookUp(
  dois,
  { address, label, signal: stopped, onSend = () => {}, onAnswer = () => {}, each = EACH, all = ALL(dois.length) },
) {
  const found = new Map(),
    late = new AbortController(),
    stop = () => late.abort();
  stopped?.addEventListener("abort", stop, { once: true });
  if (stopped?.aborted) stop();
  const end = setTimeout(stop, all);
  let next = setTimeout(stop, each),
    bridge = null;
  try {
    bridge = await openBridge({ address, label, signal: late.signal });
    for (const doi of dois) {
      if (late.signal.aborted) break; // the bridge can open after a stop
      onSend(doi);
      const said = readReply(await bridge.ask(ACTION, { query: doi }).catch(() => null), doi);
      if (late.signal.aborted) break;
      clearTimeout(next);
      next = setTimeout(stop, each);
      if (said) found.set(doi, said);
      onAnswer(doi, said);
    }
  } catch {
    // nobody can be reached, and that says nothing about the studies
  } finally {
    clearTimeout(end);
    stopped?.removeEventListener("abort", stop);
    clearTimeout(next);
    bridge?.close();
  }
  return found;
}
