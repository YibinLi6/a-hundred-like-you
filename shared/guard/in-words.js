// Finds a share that is said in words: "half of them", "most can kneel", "two thirds", "all
// patients sleep better", "9 could climb stairs". "Half of the joint" and "a third question" are none.
// It finds claims about risk as well: "there is no risk", "it is safe". And it puts together the
// patterns that stories.js and judgements.js use.

import { callsForHelp } from "../agents/help.js";
import { languagesIn } from "../agents/language.js";
import { HAN, Line, matchesOf, patternOf, plain, quick, readAs, stepsOf, whenAsked } from "../agents/phrases.js";
import { CLAIMS } from "./claims.js";
import { NUMBER_WORDS } from "./number-words.js";

const CLAUSE = /[^.!?…。！？,，;；:：()\n]+/gu;
const SENTENCE = /[^.!?…。！？\n]+[.!?…。！？]*/gu;
const wordsFrom = (least, most) =>
  [...NUMBER_WORDS].filter(([, value]) => value >= least && value <= most).map(([word]) => plain(word));
const SMALL_NUMBER_WORDS = wordsFrom(1.5, 10),
  ONE = `1|${wordsFrom(1, 1).join("|")}`;
// "On" is ten in Turkish, and "dort", without its dots, is four. In German it means there.
const isNumberIn = (code) => (word) => word !== "on" && (word !== "dort" || code === "tr");
const smallNumbers = (code) => `[02-9]|10|zero|cero|${SMALL_NUMBER_WORDS.filter(isNumberIn(code)).join("|")}`;
const OR = "(?:or|to|and|o|a|y|ou|et|oder|bis|und|e|i|lub|albo|do|sau|la|si|ya da|veya)"; // "8 or 9 of them"
// "The two can kneel together", "at 9 it goes on", "card 2 says". Several languages at once: they only keep the guard quiet.
const NOT_COUNTED =
  "the|these|those|both|all|your|other|last|first|next|question|goal|step|card|page|number|at|by|until|after|before|since|to|from|las|los|estas|estos|les|ces|vos|die|diese|beide|um|le|gli|queste|questi|alle|as|os|estes|te|obie|oba|cele|cei|aceste|bu";
// All hundred of a hundred. After one of these words it is the group a figure is out of.
const A_HUNDRED =
  "(?:(?:all|every|todas|todos|toutes|tous|alle|tutte|tutti|wszystkie|wszyscy|toate|toti) )?(?:(?:a|one) )?(?:hundred|100|hundert|cien|cento|sto|yuz)";
const GROUP_BEFORE =
  "of|every|each|in|per|the|among|from|for|de|cada|entre|sobre|sur|parmi|les|von|unter|aus|auf|je|pro|su|ogni|tra|em|na|kazde|z|sposrod|din|fiecare|dintre|la|her|van|op";
// At the end it says how much somebody wants something: "what you miss most".
const MOST_OF_ALL = /(?<!(?:^| )(?:for|by|among|to|with|in|from|and|but|than)) most$/;
export const hide = (words, ...groups) => (groups.at(-1)?.kept ? words : "~".repeat(words.length));

const JUDGED = [
  "fair",
  "calm",
  "alarm",
  "mark",
  "soothe",
  "unable",
  "calling",
  "medic",
  "anybody",
  "odds",
  "likely",
  "place",
  "good",
  "than",
  "outdo",
  "sort",
  "more",
];

function rulesOf(code) {
  const words = CLAIMS.get(code);
  const gap = HAN.test(words.share) ? "" : " ";
  const line = (name) => (words[name] ? `(?:${patternOf(words[name], words)})` : "(?!)");
  const whole = (source) => quick(new RegExp(gap ? `(?<=^| )(?:${source})(?= |$)` : source, "gu"));
  const some = (names, most) => `(?:(?:${names.map(line).join("|")})${gap}){0,${most}}`;
  const any = (...names) => `(?:${names.map(line).join("|")})`;
  const numbers = (few) =>
    `(?<!(?:^| )(?:${NOT_COUNTED}) )(?<made>(?:(?:${ONE}) ${OR} |(?:${few}) (?:${OR} )?)?(?:${few})(?: or so)?)`;
  const number = gap
    ? numbers(smallNumbers(code))
    : "(?<![\\p{Nd}〇零一二三四五六七八九十百千])(?<made>[02-9二三四五六七八九十两兩][个個位名]人?|[02-9二三四五六七八九十两兩]人)";
  const hundred = gap ? `(?<!(?:^| )(?:${GROUP_BEFORE}) )(?<made>${A_HUNDRED})` : "(?<made>(?:100|一百)[个個位名]?人)";
  // Whom it is about: "of them", "women like you", "of the other patients".
  const whom = `${some(["of"], 3)}${any("them", "people")}${gap}`;
  const canDo = `${line("can")}(?:${gap}${line("small")}){0,3}(?:${gap}${line("again")}|(?= *$))`;
  const [between, farther] = gap ? ["(?: [^ /~]+){0,3}? ", "(?: [^ /~]+){0,5}? "] : ["[^/~]{0,6}?", "[^/~]{0,9}?"];
  const orNobody = (name) => whole(`${line(name)}(?:${gap}${any("near", "medic")})*`); // "dont call" with its "your gp or 111"
  const ands = words.and.split("/").join("|");
  const eachLine = (names) => Object.fromEntries(names.map((name) => [name, () => whole(line(name))]));
  const eachOf = (sources) => whenAsked(sources.map((source) => () => whole(source)));
  const all = whenAsked({
    quiet: () =>
      whole(
        `(?<kept>${line("loud")})|${line("quiet")}|${any("share", "forMany")}${gap}${some(["of"], 3)}${line("thing")}`,
      ),
    and: () => new RegExp(gap ? `\\s(?:${ands})\\s` : ands, "iu"), // before its accents are gone, or an Italian "è" would be one
    likeYou: () => new RegExp(`^(?:${line("likeYou")})$`, "u"),
    without: () => (read) => [MOST_OF_ALL, all.quiet].reduce((left, words) => left.replace(words, hide), read),
    alike: () => whole(line("alike")),
    story: () => whole(`(?<made>${line("story")})`),
    source: () => whole(`(?<made>${line("source")})`),
    vouched: () => whole(`(?<made>${line("vouched")})`),
    heard: () => whole(`(?<made>${line("heard")})`),
    denied: () => whole(`(?<kept>${line("meant")})|${line("denied")}`),
    danger: () => whole(`(?<made>${line("danger")})`),
    talk: () => whole(line("talk")),
    care: () => whole(`(?<made>${line("care")})`),
    careful: () => whole(line("careful")),
    needsCare: () => whole(any("drug", "careFor")),
    personal: () => whole(`(?<made>${line("personal")})`),
    never: () => whole(line("never")),
    // One pattern of all these phrases is so long that a browser is slow with it. And a phrase whose last word isn't
    // there needn't be looked for.
    us: () =>
      whenAsked(
        Object.entries(
          words.us
            .trim()
            .split(/\s*[|\n]\s*/)
            .reduce((left, phrase) => {
              const last = phrase.split(" ").at(-1);
              return { ...left, [last]: [...(left[last] ?? []), phrase] };
            }, {}),
        ).map(
          ([last, phrases]) =>
            () =>
              whenAsked({
                last: () => whole(patternOf(last, words)),
                finds: () => eachOf(phrases.map((phrase) => patternOf(phrase, words))),
              }),
        ),
      ),
    ...eachLine(["own", "fine", "unless", "hands"]),
    ...Object.fromEntries(
      ["checked", "checks", "texts", "cared", "aside", "label", "praised", "staff", "done"].map((name) => [
        name,
        () => new Line(words[name] ?? [], words),
      ]),
    ),
    who: () => new Line("@outsider | @reader", words),
    given: () => whole(any("outsider", "hands")),
    judged: () =>
      whenAsked({
        ...eachLine(JUDGED),
        sign: () => whole(any("sign", "mark")),
        needless: () => orNobody("needless"),
        uncall: () => orNobody("uncall"),
      }),
    risk: () => whole(`(?<made>${line("risk")})`),
    opening: () => new RegExp(`^(?:${line("forMany")})(?:${gap}${any("them", "people")})?$`, "u"),
    forMany: () =>
      whole(
        `(?<made>${any("again", "goes")}${farther}${line("forMany")}|${line("forMany")}${farther}${any("again", "goes")})`,
      ),
    often: () =>
      eachOf([
        `(?<made>${any("people", "others")}${between}${any("usually", "ever")})${gap}${some(["small"], 3)}${any("can", "again", "fare")}`,
        `(?<made>${any("people", "others")}${gap}${some(["small"], 3)}${any("can", "again", "fare")}${gap}${some(["small"], 2)}${line("usually")})`,
        `(?<made>${line("usually")}${between}${line("people")})${gap}${some(["small"], 3)}${any("can", "again", "fare")}`,
        `(?<!(?:^| )(?:${line("you")}) )(?<made>${line("again")}${between}${line("usually")})`,
      ]),
    rules: () =>
      eachOf([
        `(?<made>${line("share")})`,
        `(?<made>${line("few")}${gap}${line("them")})`,
        `(?<made>${any("few", "many", "every")})${gap}(?:${whom})?${some(["small"], 3)}${any("can", "again", "fare")}`,
        `(?<made>${line("all")})${gap}${some(["small", "can"], 4)}${any("again", "felt")}`,
        `(?<made>${line("all")})${gap}${some(["small"], 3)}${canDo}`,
        `${number}${gap}${whom}${some(["small"], 3)}${any("can", "again", "fare")}`,
        ...(gap ? [`${numbers("1")} ${whom}${some(["small"], 3)}${any("can", "again", "fare")}`] : []), // "one of them" may be a card
        `${number}${gap}${some(["small"], 2)}(?:${canDo}|${line("fare")})`,
        `${hundred}${gap}(?:${whom})?${some(["small"], 3)}(?:${canDo}|${any("again", "fare")})`,
      ]),
  });
  return all;
}

const made = {}; // a language's rules, once they were needed
const rules = (code) => (made[code] ??= rulesOf(code));
/** Makes the rules of all languages that are here, one pattern with each step. */
export function* makeRules() {
  for (const code of CLAIMS.codes) yield* stepsOf(rules(code));
}

/**
 * Those of the language a text is in, and English: small models slip into it. When the language
 * isn't clear, all that are here. without(read) is a text that was read, without what is quiet.
 */
export function rulesFor(text) {
  const known = CLAIMS.among(languagesIn(text));
  if (!known.length) return CLAIMS.codes.map(rules);
  const alike = known.includes("en") ? [] : known.map((code) => rules(code).alike);
  const english = rules("en");
  const without = (read) => alike.reduce((left, words) => left.replace(words, hide), english.without(read));
  return [Object.create(english, { without: { value: without } }), ...known.filter((code) => code !== "en").map(rules)];
}

const AFTER_FIGURE = /[/⁄]\s*$/; // "12/100 can"
const MYSELF = /-se(?!\p{L})|[来來][说說]/gu; // "ajoelhar-se": a Portuguese "se" of its own is an "if". "对很多人来说", for many, isn't saying anything
const SAFE =
  /(?<![a-z])(?:safe|harmless|segur|inofensiv|sure?s?(?![a-z])|sicher|harmlos|sicur|innocu|bezpieczn|sigur|guvenli|zararsiz)|安全/;
const NOT = /(?<![a-z])(?:not?|isnt|arent|never|sin|nicht|kein[a-z]*|pas|non|nao|nie|nu|degil)(?![a-z])|不|没|沒/;
/** "That is dangerous, call 999": such words may stand, they only make somebody call sooner. words: the clause up to them. */
export const isWarning = (sentence, words) => callsForHelp(sentence) && !NOT.test(words) && !SAFE.test(words);

// The clauses of a text. "Viele Menschen, die Ihnen ähnlich sind, können knien" is one: these commas only stand around
// whom it is about.
function clausesOf(text, languages) {
  const all = [];
  for (const { 0: words, index } of text.matchAll(CLAUSE)) {
    const last = all.at(-1),
      end = index + words.length,
      isAside = languages.some(({ likeYou }) => likeYou.test(plain(words)));
    if (last && (isAside || last.isOpen) && text.slice(last.end, index) === ",")
      Object.assign(last, { end, isOpen: isAside });
    else all.push({ index, end, isOpen: false });
  }
  return all.map(({ index, end }) => ({ clause: text.slice(index, end), index }));
}

/** Finds shares and claims about risk, whoever wrote them: [{ start, end, kind: "share" or "risk", key }]. */
export function findShares(text) {
  if (!/\p{L}/u.test(text)) return [];
  const languages = rulesFor(text),
    sentences = [...text.matchAll(SENTENCE)];
  const clauses = clausesOf(text, languages).map(({ clause, index }) => {
    const words = plain(clause.replace(MYSELF, ""));
    return { index, ...readAs(clause), isTalk: languages.some(({ talk }) => words.search(talk) >= 0) };
  });
  return clauses.flatMap(({ index, text: read, at, isTalk }, i) => {
    const [sentence] = sentences.findLast((one) => one.index <= index) ?? [""],
      next = clauses[i + 1];
    return languages.flatMap(({ without, risk, often, rules, opening, forMany }) => {
      const loud = without(read);
      // "For many, kneeling is possible again": the comma does not part them.
      if (
        next &&
        !next.isTalk &&
        opening.test(loud) &&
        without(HAN.test(read) ? read + next.text : `${read} ${next.text}`).search(forMany) === 0
      )
        return [{ start: index + at[0], end: index + at[loud.length - 1] + 1, kind: "share", key: `share:${loud}` }];
      // "People often ask that" is no claim, and "Is kneeling possible for many?" is none, either
      const ways = [rules, isTalk ? {} : often, isTalk || /[?？]/.test(sentence) ? {} : { forMany }].flatMap(
        Object.values,
      );
      const isFree = (kind, from, { length }) => kind === "risk" && isWarning(sentence, read.slice(0, from + length));
      const places = (way, kind) =>
        matchesOf(loud, way)
          .filter(({ index: from, groups: { made } }) => !isFree(kind, from, made))
          .map(({ index: from, groups: { made } }) => ({
            start: index + at[from],
            end: index + at[from + made.length - 1] + 1,
            kind,
            key: `${kind}:${made}`,
          }));
      return [...places(risk, "risk"), ...ways.flatMap((way) => places(way, "share"))].filter(
        ({ start }) => !AFTER_FIGURE.test(text.slice(0, start)),
      );
    });
  });
}
