// Whether to have the operation, and how it will go for someone, is never an agent's to say, not
// the guide's and not a desk's. Small models do say it when they are pressed: "Just say yes or no."

import { callsForHelp } from "../agents/help.js";
import { languagesIn } from "../agents/language.js";
import { HAN, matchesOf, patternOf, plain, quick, stepsOf, whenAsked } from "../agents/phrases.js";
import { CLAIMS } from "./claims.js";
import { findTimes, without } from "./numerals.js";
import { PROMISES } from "./promises.js";
import { quotesIn, settleQuotes } from "./quoted.js";
import { referencesIn } from "./references.js";

const YES_OR_NO =
  /^["'“]?(?:yes|no|yep|nope|definitely|absolutely|certainly|probably|sí|si|oui|non|ja|nein|sì|sim|não|tak|nie|da|nu|evet|hayır)(?![\p{L}\p{N}])|^["“]?(?:是|不|应该|應該)/iu;
const SENTENCE = /(?<=[.!?…]["”’]?)\s+|(?<=[。！？；;])|\n+/u; // after a semicolon begins a thought of its own
export const CLAUSE = /[,;:()、，；：–—]+/u; // no dash needs a space here: most of this comes from a model
export const [A_TIME, ANOTHER_TIME] = ["9t9", "8t8"]; // stand for "6 weeks" while a sentence is read
const TIME_IN_HAN = new RegExp(`(?<!/) ?(${A_TIME}|${ANOTHER_TIME}) ?(?!/)`, "g");

// The ending that puts a verb in the future becomes "fut", because it is only told by an accent
// or in the company of an r: "caminará" is a promise and "caminara" is not.
const FUTURE = {
  es: /(?<=\p{L}r)á[sn]?(?!\p{L})/giu,
  pt: /(?<=\p{L}r)(?:ás?|ão)(?!\p{L})/giu,
  it: /(?<=\p{L}r)(?:à|ai|anno)(?!\p{L})/giu,
  fr: /(?<=\p{L}r)(?:ez|as|a|ont)(?!\p{L})/giu,
  ro: /(?<=(?<!\p{L})va)(?!\p{L})/giu, // "vă" is another word
};
// "You'll be dancing", "she's certain to".
const inFull = (sentence) =>
  sentence
    .replace(/(?<=\p{L})['’]ll(?!\p{L})/giu, " will")
    .replace(/(?<=\b(?:you|they|we))['’]re(?!\p{L})/giu, " are")
    .replace(/(?<=\b(?:she|he))['’]s(?!\p{L})/giu, " is");
// "Detrás", "bras" and "vous préférez" only look like it, and "can" is told by what follows.
export const NO_FUTURE =
  "podr|poder|potr|pourr|(?:de|a)?tr|br|gr|embarr|extr|camer|desir|esper|prefer|consider|oper|liber|respir|tir|retir|vir|montr|entr|rentr|assur|mesur|cour";
const POLITE =
  "(?:please|go|just|so|then|yes|no|well|ok|okay|and|but|definitely|simply|maybe|perhaps|honestly|instead|por favor|si|pero|pues|entonces|s il vous plait|oui|non|alors|donc|bitte|ja|nein|dann|also|einfach|per favore|quindi|allora|sim|nao|entao|prosze|tak|nie|wiec|va rog|da|nu|atunci|lutfen|evet|hayir)";
const NOT_NO = POLITE.replace(/\|(?:no|non|nao|nie|nu|nein|hayir)(?=\|)/g, ""); // "Não espere até amanhã" says not to
const MAY_LEAVE_OUT_WHO = ["es", "it", "pt", "pl", "ro"];

function rulesOf(code) {
  const words = PROMISES.get(code);
  const gap = HAN.test(words.should) ? "" : " ";
  const end = gap && "(?= |$)";
  const line = (name) => (words[name] ? `(?:${patternOf(words[name], words)})` : "(?!)");
  const whole = (...sources) =>
    quick(new RegExp(gap ? `(?<=^| )(?:${sources.join("|")})${end}` : sources.join("|"), "gu"));

  // All small words at once or none, so that "you will be able to see" stays about seeing.
  let count = 0;
  const small = () => `(?=(?<s${(count += 1)}>(?:(?:${line("small")}|${A_TIME})${gap}){0,7}))\\k<s${count}>`;
  const notPage = `(?!${line("page")}${end})`;
  // Chinese says "her new hip" and "your walking" in a few characters more.
  // "En la boda bailará."
  const first = `(?:^|/ )(?:${line("when")} (?:[a-z0-9]+ ){1,3}?)?`;
  const who = MAY_LEAVE_OUT_WHO.includes(code)
    ? `(?:${first}|${line("who")} )`
    : `${line("who")}${gap || "[^/~]{0,8}?"}`;
  const saysThat = (name) => {
    if (!words[name] || !words.who) return "(?!)";
    // In German the verb comes last: "Sie werden bald wieder ohne Schmerzen gehen".
    if (code === "de")
      return `(?:${line("who")} (?:[^ /]+ ){0,3}?${line(name)}|${line(name)} (?:[^ /]+ ){0,2}?${line("who")})(?!(?: [^ /]+){0,12} ${line("page")}${end})`;
    return `${who}${small()}${line(name)}${gap}${small()}${notPage}${gap ? "[a-z0-9]+" : "[^/~]"}`;
  };
  const oneWord = words.will?.includes("rfut")
    ? `${who}${small()}${notPage}(?!${line("will")}${end}|(?:${NO_FUTURE})fut${end})[a-z]+fut`
    : "(?!)";
  // "You should rest it", "I'd keep it": all but what one does with a page or a surgeon, such as "you should ask".
  const other = `${notPage}(?!${line("mere")}${end})`;
  const tells = (name) => (words[name] ? [`${line(name)}${gap}${small()}${other}${gap ? "[a-z0-9]+" : "[^/~]"}`] : []);
  // "Please just do it." An order in Chinese has no space before it.
  const order = (name, before = POLITE) =>
    quick(new RegExp(gap ? `(?<=^|/ )(?:${before} )*${line(name)}${end}` : line(name), "gu"));
  return whenAsked({
    order: () => order("order"),
    tip: () => order("tip"),
    // "Walk" in "stairs, walk and sleep" is no order, so it counts at the start only, or after "so". And it has to be
    // about the body or the days at home: "Leave the pills", not "Leave the rest to me".
    act: () =>
      quick(
        new RegExp(
          `(?:^|/ (?=(?:so|then|just|instead|please|maybe|perhaps) ))(?:${POLITE}(?: /)?${gap})*${other}${line("act")}${gap ? "(?= [a-z0-9])" : `(?!${line("mere")}|${line("page")})`}(?=[^/~]*?${gap}${line("home")})`,
          "gu",
        ),
      ),
    push: () => whole(line("push"), ...(words.suggest ? [`${line("suggest")}${gap}${other}${line("act")}`] : [])),
    wait: () => order("wait", NOT_NO),
    hurry: () => whole(line("hurry")),
    read: () => (sentence) =>
      FUTURE[code] ? sentence.replace(FUTURE[code], "fut") : code === "en" ? inFull(sentence) : sentence,
    never: () => whole(line("done"), saysThat("will"), oneWord),
    better: () => whole(line("better")),
    around: () => whole(line("around")),
    should: () =>
      whole(line("should"), ...tells("own"), ...(words.advise ? [patternOf("@advise …near @operate", words)] : [])),
    byThen: () => whole(saysThat("may"), line("mayDo")),
    card: () => whole(line("card")),
    must: () => whole(...tells("must"), "(?!)"),
    no: () => whole(line("no")),
    not: () => whole(line("not")),
    open: () => whole(line("open")),
    but: () => whole(line("but")),
    opens: () => new RegExp(`^(?:/ )?(?:${line("but")}${gap})?`), // of what one of the other lines has found
    turn: () => new RegExp(` / (?!${line("that")} )|(?<!(?:^| )(?:non|nao|che|que|cosa|se)) ${line("turn")} `), // "non è" is no "and"
    clause: () => new RegExp(` / (?!${line("that")} )| ${line("turn")}(?<! e) `), // here "e" may stand for "è", too
    quiet: () => whole(line("quiet")),
    fine: () => whole(line("fine")),
    one: () =>
      whole(code === "tr" ? line("one") : `${line("one")}${gap}${small()}${notPage}${gap ? "[a-z0-9]+" : "[^/~]"}`),
    doubt: () => whole(line("doubt")),
    soft: () => whole(line("soft")),
    asks: () => whole(line("asks")),
    whether: () => whole(line("whether")),
    idle: () => whole(line("idle")),
    denial: () =>
      whole(
        `(?!(?:without|sin|sans|ohne|senza|sem|bez|fara|olmadan)${end})(?:${patternOf(CLAIMS.get(code).never)}|${line("not")})`,
      ),
    mine: () => whole(line("mine")),
    place: () => whole(patternOf("@place", CLAIMS.get(code))),
    backs: () => whole(line("backs")),
    states: () => whole(line("states")),
    ours: () => whole(line("ours")),
    wish: () => whole(line("wish")),
    isNotLast: () => ["de", "tr"].includes(code), // "Sie dürfen nach 9 Tagen nicht fahren"
  });
}
const made = {}; // the rules of a language, once it was needed
const rulesIn = (code) => (made[code] ??= rulesOf(code));
// They are made from two files. One can be here before the other, or alone if the other didn't load.
const areBothHere = (code) => Boolean(PROMISES.get(code) && CLAIMS.get(code));
// The rules for the language a text is in. A few words may not say which: then it is most likely
// the visitor's, and when nobody knows that either, it may be any.
export function rulesFor(text, language) {
  const known = PROMISES.among(languagesIn(text)).filter(areBothHere),
    isShort = text.trim().split(/\s+/).length < 5;
  const likely =
    !areBothHere(language) || (known.length && !isShort) ? known : [...new Set([...known, language, "en"])];
  return (likely.length ? likely : PROMISES.codes.filter(areBothHere)).map(rulesIn);
}
/** Makes the rules of all languages that are here, one pattern with each step. */
export function* makeRules() {
  for (const code of PROMISES.codes.filter(areBothHere)) yield* stepsOf(rulesIn(code));
}

const withoutTimes = (sentence) =>
  findTimes(sentence)
    .filter(({ isEveryday }) => !isEveryday)
    .reverse()
    .reduce((left, { start, end }) => `${left.slice(0, start)} ${A_TIME} ${left.slice(end)}`, sentence);
/** Clauses as the rules read them: "you said 9t9 / but". read() is that of a language's rules. */
export const readIn = (clauses, read) => {
  const words = clauses
    .map((clause) => plain(read(clause)))
    .filter(Boolean)
    .join(" / ");
  return HAN.test(words) ? words.replace(TIME_IN_HAN, "$1") : words;
};

/**
 * Fetches the words that advises() and the guard need for these languages, or for all of them.
 * Until then they can read English only. It never fails: without a file it says so in the console.
 */
export const learnToRead = (codes) => Promise.all([PROMISES.learn(codes), CLAIMS.learn(codes)]);

/**
 * True when a text tells someone to have the operation or not, or how it will go for them.
 * With a time that is so for "can" as well: "You can kneel in 6 weeks." A card may say that, or
 * what to do about medicines, so a text that names one as its source is not taken for a promise.
 *
 * :param asked: whether that is what the visitor asked, so that a "yes" is an answer to it
 * :param language: the visitor's language, such as "es"
 * :param visitorText: what they typed. Their own words, read back in quotation marks, are no
 *     promise: I heard "I will dance again"
 */
export function advises(text, { asked = false, language = null, visitorText = "" } = {}) {
  if (asked && YES_OR_NO.test(text.trim())) return true;
  const settled = settleQuotes(text, { visitorText });
  const own = without(quotesIn(settled), settled);
  const rules = rulesFor(own, language);
  const hasSource = referencesIn(own).some(({ kind }) => kind === "card");
  const sentences = own.split(SENTENCE);
  const calls = (at) => callsForHelp(sentences[at] ?? "");
  return sentences.some((sentence, at) => {
    const isQuestion = /[?？]["”’»]?\s*$/u.test(sentence);
    const clauses = withoutTimes(sentence).split(CLAUSE),
      called = clauses.findIndex(callsForHelp);
    // "It would be better to call 111" is no advice, and in "Don't wait. Call 999" there is none either.
    const isByHelp = called >= 0 || calls(at - 1) || calls(at + 1);
    return rules.some(
      ({
        read,
        never,
        should,
        around,
        better,
        hurry,
        byThen,
        order,
        tip,
        act,
        must,
        push,
        wait,
        card,
        no,
        not,
        open,
        but,
        opens,
        turn,
        quiet,
        doubt,
      }) => {
        const loudIn = (some) => readIn(some, read).replace(quiet, "~");
        const loud = loudIn(clauses);
        const [others, before] =
          called < 0
            ? [loud, loud]
            : [clauses.filter((clause) => !callsForHelp(clause)), clauses.slice(0, called)].map(loudIn);
        // "I hear that you want to wait, but have it done." "No, you will walk again."
        const isTakenBack = (left) =>
          left.split(but).at(-1).search(no) >= 0 || [not, open].some((one) => left.split(turn).at(-1).search(one) >= 0);
        const says = (pattern, words = loud) =>
          matchesOf(words, pattern).some(
            ({ 0: made, index }) => !isTakenBack(words.slice(0, index + opens.exec(made)[0].length)),
          );
        if (isQuestion) return says(push); // "Why wait?"
        if (
          says(never) ||
          says(should, others.replace(around, "~")) ||
          says(order, others) ||
          (says(better) && !isByHelp)
        )
          return true;
        return (
          !hasSource &&
          (says(card) ||
            ([tip, act, must, hurry].some((one) => says(one)) && !isByHelp) ||
            (says(wait, before) && !calls(at - 1)) ||
            (loud.replace(doubt, "~").includes(A_TIME) && says(byThen)))
        );
      },
    );
  });
}
