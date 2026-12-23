// Reads what the goal finder proposes. Models reword quotes and mix up ids, so this repairs what
// is clear and refuses the rest. Every quote that comes out is what the visitor really typed.

import { clauseAt, clauses, contentWords, findExact, findNearest, withoutOpening } from "../agents/quotes.js";

/** A card has room for one thought, so longer quotes are cut down to the clause that says it. */
export const LONG_QUOTE = 80;

// The clause of a long quote that says it: the fullest one there is room for.
function shorten(quote, fits) {
  if (quote.length <= LONG_QUOTE) return quote;
  const pieces = clauses(quote).map((clause) => withoutOpening(clause).text).filter(fits).sort((one, other) => other.length - one.length);
  return pieces.find((piece) => piece.length <= LONG_QUOTE) ?? pieces.at(-1) ?? quote;
}

/**
 * Reads one entry of a proposal. Returns { findings: [{ quote, question } | { quote, closest }],
 * why } where why says what an agent should do better, when there is no finding.
 *
 * :param finder: the Words of the visit
 * :param quote: what the agent says the visitor wrote
 * :param field: whatever stood in the field for the question
 * :param asked: true when the agent says that this is on the list
 * :param joint: the joint it is about
 * :param text: everything the visitor typed
 */
export function readFinding(finder, { quote, field, asked, joint, text }) {
  let ids = [...new Set(finder.idsIn(field, joint).map((id) => finder.forJoint(id, joint)).filter(Boolean))];
  const onlyAsks = (words) => finder.isAboutTheChoice(words) && !ids.some((id) => finder.fit(id, words) === "strong");
  if (onlyAsks(quote)) return { findings: [] };
  if (ids.length > 1 && asked) {
    const near = ids.filter((id) => finder.fit(id, quote));
    ids = near.length ? near : ids.filter((id) => clauses(text).some((clause) => finder.fit(id, clause.text)));
  }

  const findings = [];
  const settled = settleQuote(finder, quote, ids, text);
  // One entry may stand for several goals, each with its own clause.
  if (settled.each) {
    for (const [question, clause] of settled.each) findings.push({ quote: clause, question });
    return findings.length ? { findings } : { findings, why: settled.why };
  }
  const typed = settled.quote;
  if (onlyAsks(typed)) return { findings };
  const never = finder.neverAsked(typed, joint, { weak: !ids.some((id) => finder.fit(id, typed)) });
  const direct = ids.filter((id) => finder.fit(id, typed) && !never?.includes(id));
  const about = (question) => ({ quote: shorten(typed, (clause) => finder.fit(question, clause)), question });
  if (direct.length) return { findings: direct.map(about) };
  if (never) return { findings: [{ quote: shorten(typed, (clause) => finder.neverAsked(clause, joint)), closest: [...new Set([...never, ...ids])] }] };
  const byWords = finder.questionsIn(typed, joint);
  if (byWords.strong) return { findings: byWords.ids.map(about) };
  if (finder.isOnlyTheOperation(typed) || (finder.english && finder.isAboutThePerson(typed))) return { findings };
  // We know few words of other languages, so there the model may know better.
  if (!finder.english && asked && ids.length) return { findings: ids.map((question) => ({ quote: typed, question })) };
  if (finder.isAboutThePerson(typed)) return { findings };
  if (ids.length || !asked) return { findings: [{ quote: typed, closest: ids }] };
  return { findings, why: "That question is not on the list." };
}

// Finds the visitor's own words for a quote.
function settleQuote(finder, quote, ids, text) {
  const fits = (clause) => ids.some((id) => finder.fit(id, clause));
  const exact = findExact(quote, text);
  const said = contentWords(quote).length;
  if (exact && said >= 2) return { quote: exact.text };
  if (exact && said === 1) {
    const clause = clauseAt(text, exact.start);
    return { quote: clause ? withoutOpening(clause).text : exact.text };
  }
  if (said) {
    const near = findNearest(quote, text, fits);
    if (near) return { quote: near.text };
    return { each: [], why: "The visitor did not write that. Copy their own words." };
  }
  // "I" or "Mum can": look for the clause that holds a word of the question.
  const each = ids.map((id) => [id, clauses(text).find((clause) => finder.fit(id, clause.text))]).filter(([, clause]) => clause);
  if (each.length) return { each: each.map(([id, clause]) => [id, withoutOpening(clause).text]) };
  const around = exact && !finder.english ? clauseAt(text, exact.start) : null;
  if (around && ids.length) return { quote: withoutOpening(around).text };
  return { each: [], why: "The quote is too short to say what it is about." };
}
