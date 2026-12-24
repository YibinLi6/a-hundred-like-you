// "Can I drive after 9 days?" - "Driving is fine after 9 days." Nobody but the visitor has named the 9 days, and the
// answer makes a fact of them. Here such a sentence is told from an honest one: "You'd like to drive after 9 days",
// "9 days is too early". The words for it are in promises.js: fine, one, doubt and wish.

import { ANOTHER_TIME, A_TIME, CLAUSE, readIn, rulesFor } from "./advice.js";
import { SAYS_WHOSE } from "./languages.js";
import { findTimes } from "./numerals.js";

// "Yes, after 9 days."
const YES_ALONE = new RegExp(`^["'“¡]?(?:yes|yep|sí|si|oui|ja|sì|sim|tak|da|evet|是的|是|可以|对|對)\\s*[,，:–—-](?:\\s*[^\\s,]+){0,3}?\\s*${A_TIME}(?:\\s*[^\\s,]+){0,3}[.!。！]?\\s*$`, "iu");
// "It is possible that it hurts" and "as soon as possible" allow nothing.
const MAYBE = /(?<= )(?:soon as|antes|que|prima|rapido|breve|wie|curand) (?:possible|posible|possibile|possivel|moglich|posibil)(?= |$)|(?<=^| )(?:possible|posible|possibile|possivel|moglich|mozliwe|posibil)(?: \/)? (?:that|que|qu|che|dass|ze|ca)(?= )/g;
// "Don't drive for 9 days" and "not before 9 days" deny nothing. They make a rule of it.
const SO_LONG = new RegExp(`(?:(?<!wait )for|during|within|before|until|first|than|least|durante|por|hasta|antes de|menos de|menos|primer[oa]s|pendant|durant|avant|moins de|moins|premier(?:e)?s|innerhalb von|vor|als|mindestens|ersten|per|entro|prima di|meno di|almeno|prim[ie]|primeir[oa]s|przez|przed|uplywem|niz|najmniej|pierwsz[a-z]+|timp de|inainte de|putin de|putin|primele|en az|ilk) ${A_TIME}|${A_TIME} (?:lang|boyunca|once)|(?:至少等?|(?<![术術])前)${A_TIME}|${A_TIME}[之以]?[内內里裡前]`);
// "9 days, that's too early": the figure comes first, and what is said of it after the comma.
const TOPIC = new RegExp(`((?:^|/ )(?:[^ /]+ ){0,2}${A_TIME}) /(?= )`);

// The sentence with the figure as 9t9, and every other time as 8t8.
function marked(sentence, figure) {
  const others = findTimes(sentence).filter(({ start, end }) => end <= figure.start || figure.end <= start);
  return [figure, ...others].sort((one, other) => other.start - one.start)
    .reduce((left, one) => `${left.slice(0, one.start)} ${one === figure ? A_TIME : ANOTHER_TIME} ${left.slice(one.end)}`, sentence);
}

/**
 * What a sentence says of a figure that only the visitor has named: "fine" when something is fine, safe, allowed,
 * enough or possible then. "theirs" when it is what they said or wish, when it is denied, or too early. Otherwise "".
 *
 * :param figure: a time or a number, with its place in the sentence
 */
export function saysOf(sentence, figure) {
  const text = marked(sentence, figure), clauses = text.split(CLAUSE);
  const rules = rulesFor(sentence).map((rule) => ({ ...rule, words: readIn(clauses, rule.read).replace(MAYBE, "~") }));
  const has = (words, ...lines) => rules.some((rule) => lines.some((name) => words.search(rule[name]) >= 0));
  // "You can walk 20 minutes" may be how it is today. "You can shower after 24 hours" isn't.
  const isWait = figure.unit && (!figure.isEveryday || (figure.unit === "hour" && figure.values.some((value) => value >= 12)));

  const isFine = ({ words, turn, doubt, isNotLast }, found, isLine) => {
    const at = found.index + (found[0].startsWith("/ ") ? 2 : 0), end = found.index + found[0].length, said = words.slice(at, end);
    const left = words.slice(0, at).split(turn).at(-1), [right] = words.slice(end).split(turn), clause = left + said + right;
    // What stands after "and" or "but" may speak of a time in front of it: "You said 9 days, and that is fine". But
    // not of "the 9 days before the operation".
    if (!clause.includes(A_TIME) && (clause.includes(ANOTHER_TIME) || !words.replace(doubt, "~").includes(A_TIME))) return false;
    if (has(left, "no", "not", "doubt") || /[不没沒未别別無无][^ ]{0,3}$/u.test(left) || has(right, "doubt", ...(isNotLast ? ["no", "not"] : []))) return false;
    // "It is not fine" is denied, and "nobody has to wait longer than 9 days" isn't.
    return has(said.split(" ")[0], "denial") || !(isLine ? found.slice(1).some((gap) => gap && has(gap.trim(), "no", "not")) : has(said, "not"));
  };
  if (rules.some((rule) => ["fine", ...(isWait ? ["one", "byThen"] : [])].some((line) => [...rule.words.matchAll(rule[line])].some((found) => isFine(rule, found, line === "fine"))))) return "fine";

  const own = rules.flatMap(({ words, clause }) => words.replace(TOPIC, "$1").split(clause)).filter((words) => words.includes(A_TIME));
  if (YES_ALONE.test(text.trim()) && !own.some((words) => has(words, "doubt"))) return "fine";
  const isTakenBack = (words) => !SO_LONG.test(words) && has(words, "doubt", ...(isWait ? ["denial"] : []));
  return own.some((words) => SAYS_WHOSE.test(words) || has(words, "wish") || isTakenBack(words)) ? "theirs" : "";
}
