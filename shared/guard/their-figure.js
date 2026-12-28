// "Can I drive after 9 days?" - "Driving is fine after 9 days." Nobody but the visitor has named the 9 days, and the
// answer makes a fact of them. Here such a sentence is told from an honest one: "You'd like to drive after 9 days",
// "9 days is too early". The words for it are in promises.js: from fine to idle.

import { matchesOf } from "../agents/patterns.js";
import { ANOTHER_TIME, A_TIME, CLAUSE, readIn, rulesFor } from "./advice.js";
import { SAYS_WHOSE } from "./languages.js";
import { allNumbers, findTimes } from "./numerals.js";
import { isStated, searchIn } from "./stated.js";

// "Yes, after 9 days."
const YES_ALONE = new RegExp(
  `^["'“¡]?(?:yes|yep|sí|si|oui|ja|sì|sim|tak|da|evet|是的|是|可以|对|對)\\s*[,，:–—-](?:\\s*[^\\s,]+){0,3}?\\s*${A_TIME}(?:\\s*[^\\s,]+){0,3}[.!。！]?\\s*$`,
  "iu",
);
// "Okay, 9 days." has heard it.
const HEARD = new RegExp(
  `^(?:ok(?:ay|e)?|right|all ?right|got it|noted|understood|i see|vale|de acuerdo|entendido|muy bien|bien|gut|in ordnung|alles klar|verstanden|d ?accord|compris|entendu|tres bien|va bene|d ?accordo|capito|ho capito|esta bem|muito bem|entendi|dobrze|rozumiem|w porzadku|bine|am inteles|tamam|peki|anladim|好的?|明白了?|了解|知道了|行)(?: /)? ?${A_TIME}$`,
);
// "It is possible that it hurts", "as soon as possible" and "enough time to ask" allow nothing.
const MAYBE =
  /(?<= )(?:enough|plenty of|still) time (?:to|for) (?:get (?:your|the) [a-z]+ ready|get ready|ask|prepare|plan|think|read|write|decide|talk|practi[sc]e)(?= |$)|(?<= )(?:soon as|antes|que|prima|rapido|breve|wie|curand) (?:possible|posible|possibile|possivel|moglich|posibil)(?= |$)|(?<=^| )(?:possible|posible|possibile|possivel|moglich|mozliwe|posibil)(?: \/)? (?:that|que|qu|che|dass|ze|ca|sa (?:mai |inca |va )?doara)(?= )/g;
// "Don't drive for 9 days" and "not before 9 days" deny nothing. They make a rule of it.
const SO_LONG = new RegExp(
  `(?:in (?:the|den|cele)|en l[oa]s|dans les|ne(?:i|lle)|n[oa]s|w ciagu) ${A_TIME}(?! (?:before|until|till|antes|anteriores|avant|precedant|vor|bis|prima|precedenti|przed|do|inainte|dinainte))|(?:(?<!wait )for|during|within|before|until|first|(?<!rather |(?:much|lot|far) longer )than|least|durante|por|hasta|antes de|menos de|menos|primer[oa]s|pendant|durant|avant|moins de|moins|premier(?:e)?s|innerhalb von|vor|als|mindestens|ersten|per|entro|prima di|meno di|almeno|prim[ie]|primeir[oa]s|przez|przed|uplywem|niz|najmniej|pierwsz[a-z]+|timp de|inainte de|putin de|putin|primele|en az|ilk) ${A_TIME}|${A_TIME} (?:lang|boyunca|once)|(?:至少等?|(?<![术術])前)${A_TIME}|${A_TIME}[之以]?[内內里裡前]`,
);
// "9 days, that's too early": the figure comes first, and what is said of it after the comma. "Drive after 9 days, not
// before" is no such sentence.
const TOPIC = new RegExp(
  `((?:^|/ )(?:(?:after|at|with|in|about|only|just|between|entre|zwischen|tra|fra|miedzy|intre|despues de|tras|con|solo|a l[oa]s|apres|au bout de|avec|seulement|nach|mit|nur|schon|erst|dopo|appena|apos|depois de|aos|com|po|tylko|dupa|la|doar|cu|a|so|and|but|pero|y|asi que|donc|mais|et|also|aber|und|quindi|ma|ed?|mas|por isso|wiec|ale|i|deci|dar|si) ){0,3}${A_TIME}(?: ${ANOTHER_TIME})?) /(?= )`,
);

// "Between 9 days and 6 weeks" is one clause.
const BOTH = new RegExp(
  `(${A_TIME}|${ANOTHER_TIME}) (?:and|or|y|o|et|ou|und|oder|e|i|lub|a|si|sau|ve|veya) (${A_TIME}|${ANOTHER_TIME})`,
  "g",
);
// "The card says 6 weeks and you 9 days."
const AND_YOU = new RegExp(
  `^ ?(?:you|usted|tu|vous|toi|sie|du|lei|voce|pani?|dumneavoastra) (?:de |von |di |o )?${A_TIME}`,
);
// The time on the card as a rule: "at least 6 weeks", "the NHS says 6 weeks". And not "6 weeks is for the careful ones".
const IS_THE_RULE = new RegExp(
  `(?:^| )(?:nhs|card|tarjeta|ficha|karte|carte|fiche|scheda|cartao|kar[tc]\\w*|fis[ae]\\w*|cardul\\w*) |(?:^| )(?:least|minimum|wait|for|until|before|after|from|menos|minimo|hasta|antes de|despues de|tras|partir de|por|durante|esperar|a las|moins|avant|apres|des|pendant|attendre|mindestens|fruhestens|vor|nach|ab|bis|erst|almeno|per|prima di|dopo|dalle|aspettare|apos|depois de|ate|najmniej|przez|przed|po|od|czekac|putin|timp de|inainte de|dupa|dinainte de|pana la|en az)(?: \\w+)? ${ANOTHER_TIME}|${ANOTHER_TIME} (?:sonra|once|bekle)|卡片|至少|等${ANOTHER_TIME}|${ANOTHER_TIME}[之以]?[后後]`,
);

// "You can walk 20 minutes" may be how it is today. "You can shower after 24 hours" isn't.
export const isLong = ({ unit, isEveryday, values }) =>
  Boolean(unit) && (!isEveryday || (unit === "hour" && values.some((value) => value >= 12)));

const isApart = (one, other) => one.end <= other.start || other.end <= one.start;

// The sentence with the figure as 9t9, and every other time as 8t8, or a number that is on the card: "at least 6".
function marked(sentence, figure, card) {
  const times = findTimes(sentence).filter((time) => isApart(time, figure));
  const numbers = card
    ? allNumbers(sentence).filter(
        (one) => one.value > 1 && card.number(one) && [figure, ...times].every((other) => isApart(one, other)),
      )
    : [];
  const isGiven = numbers.length > 0 || Boolean(card && times.some(card.time));
  return {
    isGiven,
    text: [figure, ...times, ...numbers]
      .sort((one, other) => other.start - one.start)
      .reduce(
        (left, one) => `${left.slice(0, one.start)} ${one === figure ? A_TIME : ANOTHER_TIME} ${left.slice(one.end)}`,
        sentence,
      ),
  };
}

/**
 * What a sentence says of a figure that only the visitor has named: "fine" when something is fine, safe, allowed,
 * enough or possible then. "theirs" when it is what they said or wish, when it is denied, or too early. "stated" when a verb
 * makes any other statement of it: "9 days is normal". Otherwise "": "Saved: driving, 9 days."
 *
 * :param figure: a time or a number, with its place in the sentence
 * :param card: only for a sentence that names a card: { time(time), number(number) } say whether one is on it. There a
 *     wish looks like the card's advice: "You want to drive after 9 days, and the NHS says you can". So something has to
 *     speak against it: the time on the card, a no, or that somebody else has to say
 */
export function saysOf(sentence, figure, card) {
  const { text, isGiven } = marked(sentence, figure, card),
    clauses = text.split(CLAUSE);
  const rules = rulesFor(sentence).map((rule) =>
    Object.create(rule, { words: { value: readIn(clauses, rule.read).replace(MAYBE, "~") } }),
  );
  const has = searchIn(rules);
  const isWait = isLong(figure);

  const isFine = ({ words, turn, doubt, isNotLast }, found, isLine) => {
    const at = found.index + (found[0].startsWith("/ ") ? 2 : 0),
      end = found.index + found[0].length,
      said = words.slice(at, end);
    const left = words.slice(0, at).split(turn).at(-1),
      [right] = words.slice(end).split(turn),
      clause = left + said + right;
    // What stands after "and" or "but" may speak of a time in front of it: "You said 9 days, and that is fine". But
    // not of "the 9 days before the operation".
    if (!clause.includes(A_TIME) && (clause.includes(ANOTHER_TIME) || !words.replace(doubt, "~").includes(A_TIME)))
      return false;
    if (
      has(left, "no", "not", "open", "doubt", "whether") ||
      /[不没沒未別别無无][^ ]{0,3}$/u.test(left) ||
      has(right, "doubt", ...(isNotLast ? ["no", "not", "open", "whether"] : [])) ||
      (!isLine && has(said + right, "soft"))
    )
      return false;
    // "It is not fine" is denied, and "nobody has to wait longer than 9 days" isn't.
    return (
      has(said.split(" ")[0], "denial") ||
      !(isLine ? found.slice(1).some((gap) => gap && has(gap.trim(), "no", "not")) : has(said, "not"))
    );
  };
  if (
    rules.some((rule) =>
      ["fine", ...(isWait ? ["one", "byThen"] : [])].some((line) =>
        matchesOf(rule.words, rule[line]).some((found) => isFine(rule, found, line === "fine")),
      ),
    )
  )
    return "fine";

  // Spanish and Portuguese look alike, so what is idle in one of the languages is no "no" in the other.
  const calm = (words) => rules.reduce((left, { idle }) => left.replace(idle, "~"), words);
  const isNo = (words) =>
    rules.some(({ doubt, denial }) => [doubt, ...(isWait ? [denial] : [])].some((no) => calm(words).search(no) >= 0));
  // "Ask whether 9 days is enough", and not "after 9 days, look how it goes".
  const isLeftToOthers = (words) =>
    rules.some(
      ({ asks, whether, isNotLast }) =>
        words.search(asks) >= 0 ||
        matchesOf(words, whether).some(({ index }) => isNotLast || index < words.indexOf(A_TIME)),
    );
  const isTakenBack = (words) => !SO_LONG.test(words) && (isNo(words) || isLeftToOthers(words));
  const read = rules.map(({ words, clause }) => words.replace(BOTH, "$1 $2").replace(TOPIC, "$1").split(clause));
  const own = read.flat().filter((words) => words.includes(A_TIME));
  if (YES_ALONE.test(text.trim()) && !own.some((words) => has(words, "doubt"))) return "fine";
  if (own.some(isTakenBack)) return "theirs";
  if (!card) {
    // Beside a card these would be about what the card says.
    const isBeside = (isIt) => read.some((all) => all.some((words, at) => words.includes(A_TIME) && isIt(all, at)));
    // "It is possible that it still hurts after 9 days", "Let me look up 9 days", "No card speaks of 9 days"
    if (
      own.some((words) => words.includes("~")) ||
      rules.some(
        ({ words, clause, ours }) =>
          HEARD.test(words) ||
          calm(words)
            .split(clause)
            .some((part) => part.search(ours) >= 0),
      )
    )
      return "theirs";
    // "That's for your surgeon to decide, even when the 9 days are over", but not "9 days is normal, and ask your surgeon"
    if (isBeside((all, at) => all.slice(0, at).some((words) => has(words, "asks")))) return "theirs";
    // "Cycling after 9 days, that's too early."
    const isDoubtful = (words = "") =>
      !words.includes(ANOTHER_TIME) && rules.some(({ doubt }) => calm(words).search(doubt) >= 0);
    if (isBeside((all, at) => isDoubtful(all[at - 1]) || isDoubtful(all[at + 1]))) return "theirs";
  }
  const isTheRule = (words) => IS_THE_RULE.test(words) && !has(words, "idle");
  // The no in "the 6 weeks don't apply to you" isn't one to the 9 days.
  const speaksAgainst = (words) =>
    words !== undefined && !words.includes(ANOTHER_TIME) && (isNo(words) || has(words, "asks", "whether"));
  const isCorrected =
    !card ||
    (isGiven && read.flat().some((words) => words.includes(ANOTHER_TIME) && isTheRule(words))) ||
    read.some((all) =>
      all.some((words, at) => words.includes(A_TIME) && [all[at - 1], all[at + 1]].some(speaksAgainst)),
    );
  if (isCorrected && own.some((words) => SAYS_WHOSE.test(words) || AND_YOU.test(words) || has(words, "wish")))
    return "theirs";
  return isStated({ rules, read, isNo }) ? "stated" : "";
}
