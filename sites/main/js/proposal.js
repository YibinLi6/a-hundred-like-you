// Reads what the goal finder proposes. Models reword quotes and mix up ids, so this repairs what
// is clear and refuses the rest. Every quote that comes out is what the visitor really typed.

import { isBackground } from "../agents/background.js";
import { sentencesOf } from "../agents/caption.js";
import { saysNoWish } from "../agents/no-wish.js";
import { clauseAt, clauses, contentWords, findExact, findNearest, fold, withoutOpening } from "../agents/quotes.js";

/** A card has room for so many characters. */
const LONG_QUOTE = 80;
/** Why a quote is refused that is nowhere in what the visitor typed. */
export const NEVER_WRITTEN = "The visitor did not write that. Copy their own words.";

// How people say what they want or miss. Small models also report the rest of a long message as
// something nobody was asked about: "My husband passed two years ago". In English we can tell.
const HOPE =
  /\b(?:want|wanna|wish|hop(?:e|ing)|dream|miss|long(?:ing)? to|(?:would|id) (?:like|love)|loves?|enjoys?|hobby|passion|my (?:whole )?life|able to|again|cant|cannot|couldnt|unable|struggl\w*|back to|g[ai]ven? up|stops me|stopped me|no longer|any ?more)\b/;
// "I never learned to drive" is no wish either. But "I never learned to swim, and I'd love to now" is one.
const NEVER_DID = /\bnever (?:learned|learnt|passed|owned|had an?)\b/;
/** Whether they say that they never did something, without a word of hope. In English. */
export const neverDid = (finder, quote, text) => {
  const said = sentencesOf(text).find((sentence) => sentence.includes(quote)) ?? quote;
  return finder.english && NEVER_DID.test(fold(quote).text) && !HOPE.test(fold(said).text);
};
/** "I want that back": what they want stands before it. In ten languages. */
const ONLY_POINTS = new RegExp(
  `^(?:${[
    "(?:(?:and|but|so) )?(?:i|we|he|she) (?:(?:really|just|only|do|does) )*(?:wants?|miss(?:es)?|d (?:like|love)|would (?:like|love)) (?:all )?(?:that|this|it|them|those)(?: (?:back|again|too|now|so much|very much))*",
    "(?:id|wed) (?:like|love) (?:all )?(?:that|this|it|them|those)(?: (?:back|again|too|now))*",
    "(?:y )?(?:quiero|quisiera|extrano|echo de menos) (?:eso|esto)(?: (?:de vuelta|otra vez|de nuevo))?|(?:lo|la) (?:quiero|extrano|echo de menos)(?: (?:de vuelta|otra vez|de nuevo))?",
    "(?:et )?je (?:veux|voudrais) (?:retrouver )?(?:ca|cela)|(?:et )?(?:ca|cela) me manque",
    "(?:und )?(?:das|es) (?:will|mochte) ich (?:wieder|zuruck)(?:haben)?|(?:und )?das (?:fehlt mir|vermisse ich)|ich (?:will|mochte|vermisse) das(?: (?:wieder|zuruck)(?:haben)?)?",
    "(?:e )?(?:lo|la|li|le) (?:rivoglio|voglio(?: indietro| di nuovo)?)|(?:e )?mi manca(?: (?:questo|quello))?",
    "(?:e )?quero isso(?: de volta| outra vez| de novo)?|(?:e )?(?:sinto falta|tenho saudades) disso",
    "(?:i )?chce to(?: (?:odzyskac|z powrotem|znowu))?|(?:i )?brakuje mi tego",
    "(?:si )?vreau (?:asta|aia)(?: (?:inapoi|din nou))?|(?:si )?mi e dor de (?:asta|aia)",
    "(?:ve )?bunu (?:geri |yeniden )?istiyorum|(?:ve )?bunu ozledim",
    "我(?:也|就)?想(?:要回|找回|再)(?:这|那|這)(?:个|個|样|樣|些)?",
  ].join("|")})$`,
);
// "My knee is like a balloon after ten minutes in Biedronka" tells of no hope, and is no story either.
const JOINT = /\b(?:knees?|hips?|legs?)\b/;
function isTheirStory(finder, quote, text, { orTrouble = false } = {}) {
  const sentences = sentencesOf(text);
  if (finder.language !== "en" || sentences.length < 2) return false;
  const said = fold(sentences.find((sentence) => sentence.includes(quote)) ?? quote).text;
  return !HOPE.test(said) && !(orTrouble && JOINT.test(said));
}

// A card holds one thought, so of several clauses it gets the one that says it: the fullest one
// there is room for.
function shorten(quote, fits) {
  const thoughts = clauses(quote);
  if (thoughts.length < 2 && quote.length <= LONG_QUOTE) return quote;
  const pieces = thoughts
    .map((clause) => withoutOpening(clause).text)
    .filter(fits)
    .sort((one, other) => other.length - one.length);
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
  let ids = [
    ...new Set(
      finder
        .idsIn(field, joint)
        .map((id) => finder.forJoint(id, joint))
        .filter(Boolean),
    ),
  ];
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
  if (onlyAsks(typed) || neverDid(finder, typed, text)) return { findings };
  if (ONLY_POINTS.test(fold(typed).text))
    return { findings, why: "That only points to it. Quote the words that say what it is." };
  if (clauses(typed).every((clause) => saysNoWish(clause.text, finder.language))) return { findings };
  const never = finder.neverAsked(typed, joint, { weak: !ids.some((id) => finder.fit(id, typed)) });
  const direct = ids.filter((id) => finder.fit(id, typed) && !never?.includes(id));
  const about = (question) => ({ quote: shorten(typed, (clause) => finder.fit(question, clause)), question });
  if (direct.length) return { findings: direct.map(about) };
  if (never)
    return {
      findings: [
        {
          quote: shorten(typed, (clause) => finder.neverAsked(clause, joint)),
          closest: [...new Set([...never, ...ids])],
        },
      ],
    };
  const byWords = finder.questionsIn(typed, joint);
  if (byWords.strong) return { findings: byWords.ids.map(about) };
  // The operation itself is never a goal, and neither is somebody's age.
  const isNoGoal = isBackground(typed) || (finder.english && finder.isAboutThePerson(typed));
  // We know few words of other languages, so there the model may know better. If a clause does
  // name what it says they want, that one is the quote.
  if (!finder.english && asked && ids.length) {
    const naming = (id) => clauses(text).find((clause) => finder.fit(id, clause.text) === "strong");
    return {
      findings: ids
        .filter((id) => naming(id) || !isNoGoal)
        .map((question) => ({ quote: naming(question) ? withoutOpening(naming(question)).text : typed, question })),
    };
  }
  if (isNoGoal) return { findings };
  if (finder.isAboutThePerson(typed)) return { findings };
  // The AI knows more words than we do: "hop on a tuk-tuk". So for what somebody wants to do again we take its
  // word, and they say themselves whether that is right. A worry has to be in words that we know.
  const able = asked ? ids.filter((id) => finder.byId.get(id).kind === "goal") : [];
  if (isTheirStory(finder, typed, text, { orTrouble: able.length > 0 })) return { findings };
  if (able.length) return { findings: able.map((question) => ({ quote: shorten(typed, () => true), question })) };
  if (ids.length || !asked) return { findings: [{ quote: typed, closest: ids }] };
  return { findings, why: "That question is not on the list." };
}

// "Of pain" and "of the steps at the front" begin in the middle of a phrase.
const MID_PHRASE =
  /^(?:(?:of|than|per|from|by|with|for|about|into|onto|without)\b|to (?:the|my|a|an|our|his|her|their|some)\b|(?:de|del|du|des|d|von|vom|di|dei|della|dell|do|da|dos|das|z|ze|od|din)\b(?= ))/;
const NEVER_FIRST = /^(?:of|than|per)\b/;
const JOINED = /^(?:and|but|so|or|then|because|as|if|when|y|et|und|e|ma|i|si|ve|mais|aber|pero)?$/;
/** A quote that begins where its clause does. When that has no room on a card, the first word goes at least. */
export function fromItsStart(quote, text) {
  if (!quote || !MID_PHRASE.test(fold(quote).text)) return quote;
  const exact = findExact(quote, text),
    own = exact && clauseAt(text, exact.start);
  // "I skip bowls because of the ache": what comes of it stands before "because", and belongs to it.
  const isBecause = own?.start === exact?.start && /\bbecause\s+$/i.test(text.slice(0, exact?.start ?? 0));
  const clause = (isBecause && clauses(text).findLast(({ end }) => end < own.start)) || own;
  const isAtStart = !clause || JOINED.test(fold(text.slice(clause.start, exact.start)).text);
  const whole = isAtStart
    ? ""
    : withoutOpening({
        ...clause,
        text: text.slice(clause.start, isBecause ? exact.end : Math.max(clause.end, exact.end)),
      }).text;
  if (whole && whole.length <= LONG_QUOTE) return whole;
  return !isAtStart || NEVER_FIRST.test(fold(quote).text) ? quote.replace(/^\S*?[\s'’]+/u, "") : quote;
}

// What can follow "my shoes" and still be the same thing: "and socks on any more", "or tights on", "and out of the bath".
const THINGS =
  "socks?|stockings?|tights|shoes?|boots?|slippers|laces|trousers|jeans|pants|underwear|knickers|bath|bathtub|tub|shower|stairs|steps|car|bus|train|taxi|chair|sofa|settee|bed|toilet|loo";
const OTHER_HALF = new RegExp(
  "^(?:[ ]*,[ ]*(?:(?:and|or) )?| (?:and|or|nor) )(?:get(?:ting)? )?" +
    `(?:(?:(?:back|up|down|in|out|on|off|into|onto|of|to|from|my|his|her|our|the|an?|own) )*(?:${THINGS})(?: (?:on|off|up|down))?|(?:back )?(?:up|down|in|out|on|off))` +
    "(?: (?:again|any ?more|(?:by )?(?:my|him|her)self|on (?:my|his|her) own|without help|properly|easily|at all))*" +
    "(?=[ ]*(?:[.,;:!?…)\\n]|$)| (?:and|or|but|because|since|so|with|after|when|now|due)\\b)",
  "i",
);
/**
 * A quote that goes on where only the other half of the same thing follows, as "I can't get my shoes" does before "and socks
 * on". `isAnother` says whether these words name something else that is asked about.
 */
export function toItsEnd(quote, text, isAnother) {
  let end = findExact(quote ?? "", text)?.end ?? 0,
    whole = quote;
  const start = end - (quote?.length ?? 0);
  for (;;) {
    const more = end > 0 && text.slice(start, end) === whole ? OTHER_HALF.exec(text.slice(end))?.[0] : null;
    if (!more || whole.length + more.length > LONG_QUOTE || isAnother(more)) return whole;
    end += more.length;
    whole += more;
  }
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
    return { each: [], why: NEVER_WRITTEN };
  }
  // "I" or "Mum can": look for the clause that holds a word of the question.
  const each = ids
    .map((id) => [id, clauses(text).find((clause) => finder.fit(id, clause.text))])
    .filter(([, clause]) => clause);
  if (each.length) return { each: each.map(([id, clause]) => [id, withoutOpening(clause).text]) };
  const around = exact && !finder.english ? clauseAt(text, exact.start) : null;
  if (around && ids.length) return { quote: withoutOpening(around).text };
  return { each: [], why: "The quote is too short to say what it is about." };
}
