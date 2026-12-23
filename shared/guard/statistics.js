// Finds statistics in a text: percentages, shares such as "2 in 10", counts of people, odds.
// It finds them whoever wrote them. guard.js decides which ones to strike.

import {
  ALSO_ARTICLES, EVERYONE_WORDS, GROUP_AFTER, GROUP_FIRST, NEVER_COUNTED, NUMBER_WORDS, ORDINARY_AFTER, ORDINARY_BEFORE,
  PEOPLE, PERCENT_AFTER, PERCENT_BEFORE, PERCENT_SIGNS, SHARE_FILLERS, SHARE_WORDS, SHARES_IN_WORDS, WEAK_SHARE_WORDS,
} from "./languages.js";

// Longest first, so that "out of every" wins over "out of".
const oneOf = (list) => `(?:${[...list].sort((a, b) => b.length - a.length).map((word) => word.replace(/ /g, "\\s+")).join("|")})`;

// Chinese, Japanese, Korean and Thai put no space before a number.
const START = String.raw`(?<!\p{N}|(?![\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Thai}])[\p{L}\p{M}])`;
const END = String.raw`(?![\p{L}\p{M}\p{N}])`;
const DIGITS = String.raw`(?:\p{Nd}{1,3}(?:[,.'’٬ \u00a0\u202f]\p{Nd}{3})+(?!\p{Nd})|\p{Nd}+)(?:[.,٫]\p{Nd}+)?`;
const WORD = oneOf(Object.keys(NUMBER_WORDS));
const NUMBER = `(?:${DIGITS}|(?:an?\\s+)?${WORD}(?:[\\s-]+(?:and\\s+)?${WORD})*)`;
const RANGE = `${NUMBER}(?:\\s*(?:-|–|—|to|a|à|bis|and|or|y|o|do)\\s*${NUMBER})?`;
const PERSON = oneOf(PEOPLE);
// The number after its group, with up to two words between: "Out of 10 people, about 2".
const SURE_WORD = oneOf(Object.keys(NUMBER_WORDS).filter((word) => !ALSO_ARTICLES.includes(word) && !NEVER_COUNTED.includes(word)));
const OF_THEM = `\\s*,?\\s+(?:\\p{L}+\\s+){0,2}?(?<a>${DIGITS}|${SURE_WORD}|(?<=,\\s+)${oneOf(ALSO_ARTICLES)})${END}`;
const HAN = "[〇零一二三四五六七八九十百千两]|\\p{Nd}";

const make = (source) => new RegExp(source, "giu");

const RULES = [
  { kind: "percent", find: make(`${START}(?<a>${RANGE})\\s*-?(?:${oneOf(PERCENT_SIGNS)}|${oneOf(PERCENT_AFTER)}(?!\\p{L}))`) },
  { kind: "percent", find: make(`(?:(?<=^|[\\s(])%|${START}${oneOf(PERCENT_BEFORE.filter((word) => word !== "%"))})\\s?(?<a>${RANGE}|(?:${HAN})+)`) },
  { kind: "share", find: make(`${START}(?<a>${NUMBER})(?:\\s+(?:${PERSON}|times))?\\s+${oneOf(SHARE_WORDS)}\\s+(?<b>${NUMBER})${END}`), ordinary: true },
  { kind: "share", find: make(`${START}(?<a>${NUMBER})(?:\\s+(?:${PERSON}|times))?\\s+${oneOf(WEAK_SHARE_WORDS)}\\s+(?<b>${NUMBER})${END}`), ordinary: true, weak: true },
  { kind: "share", find: make(`${START}(?<b>${NUMBER})\\s*${oneOf(GROUP_FIRST)}\\s*(?<a>${NUMBER})${END}`) },
  { kind: "share", find: make(`${START}${oneOf(GROUP_AFTER)}\\s+(?<b>${NUMBER})\\s+${PERSON}${OF_THEM}`), ordinary: true },
  { kind: "share", find: make(`${START}(?:(?:out )?of every|de cada|von je|su ogni|em cada|na każde|din fiecare)\\s+(?<b>${NUMBER})${OF_THEM}`), ordinary: true },
  { kind: "share", find: make(`(?<![\\p{Nd}/])(?<a>\\p{Nd}{1,3})\\s?/\\s?(?<b>10|100|1000|\\p{Nd}+(?=\\s+${PERSON}${END}))(?![\\p{Nd}/])`) },
  { kind: "share", find: make(`(?:每)?(?<b>(?:${HAN})+)\\s*[个個名位]?\\s*(?:人|患者|病人)?\\s*(?:中|里|裡|当中|之中|のうち|の中で|に|명 중(?:에)?)\\s*(?:就?有|约有|大约有)?\\s*(?<a>(?:${HAN})+)\\s*[个個位名人명]`) },
  { kind: "share", find: make(`(?:${HAN})+\\s*分[之の]\\s*(?:${HAN})+|(?<!\\p{Script=Han})(?:${HAN})(?:成|割)(?!\\p{Script=Han}*[功为為り])`) },
  { kind: "share", find: make(`${START}${oneOf(SHARES_IN_WORDS)}(?:\\s+${oneOf(SHARE_FILLERS)}){0,2}\\s+${PERSON}${END}`) },
  { kind: "share", find: make(`${START}${oneOf(EVERYONE_WORDS)}${END}|(?:大多数|大部分|多数|绝大多数|一半)的?(?:人|患者|病人)`) },
  { kind: "share", find: make(`${START}(?:every|jede[rsnm]?|co|каждый|каждая)\\s+(?:second|third|fourth|fifth|tenth|zweite|dritte|vierte|fünfte|zehnte|drugi|trzeci|czwarty|piąty|dziesiąty|второй|третий|пятый|десятый)[nrs]?\\s+${PERSON}${END}`) },
  { kind: "count", find: make(`${START}(?<a>${NUMBER})\\s+(?:(?:other|more|similar|such|different|older|elderly|real|adult|english|nhs|knee|hip|de|di|von)\\s+){0,2}${PERSON}${END}`), large: true },
  { kind: "count", find: make(`${START}(?:hundreds|thousands|tens of thousands|millions|cientos|miles|centaines|milliers|hunderte|tausende|centinaia|migliaia|centenas|milhares|setki|tysiące)\\s+(?:of|de|di|von|d['’])?\\s*(?:\\p{L}+\\s+)?${PERSON}${END}`) },
  { kind: "odds", find: make(`${START}(?:${NUMBER}\\s+times|twice|half|doppelt so|dreimal so|dos veces|deux fois|due volte|duas vezes)\\s+(?:as\\s+|more\\s+|less\\s+|más\\s+|plus\\s+|più\\s+|mais\\s+)*(?:likely|probable|probablement|wahrscheinlich|probabile|prov[aá]vel)${END}`) },
  { kind: "odds", find: make(`${START}(?:50\\s?[/-]\\s?50|fifty[\\s-]fifty|odds\\s+(?:of|are)\\s+${NUMBER}\\s+(?:to|in|against)\\s+${NUMBER})${END}`) },
];

const ORDINARY_NEXT = new RegExp(`^\\s*(?:${oneOf(ORDINARY_AFTER)})${END}`, "iu");
const ORDINARY_LAST = new RegExp(`${START}(?:${oneOf(ORDINARY_BEFORE)})\\s*$`, "iu");
const PERSON_NEXT = new RegExp(`^\\s*(?:\\p{L}+\\s+)?${PERSON}${END}`, "iu");

const plainDigit = (char) => {
  const code = char.codePointAt(0);
  if (code >= 48 && code <= 57) return char;
  // Every script's ten digits stand in a row that starts at a multiple of 16, or 6 after one.
  for (let zero = code; zero >= code - 9; zero -= 1) if (!/\p{Nd}/u.test(String.fromCodePoint(zero - 1))) return String(code - zero);
  return char;
};

/** The value of a number written in digits or words, or null when it cannot be told. */
export function valueOf(text) {
  const plain = String(text ?? "").trim().toLowerCase().replace(/\p{Nd}/gu, plainDigit);
  if (/^\d/.test(plain)) {
    const joined = plain.replace(/(?<=\d)[,.'’٬\s\u00a0\u202f](?=\d{3}(?!\d))/g, "").replace(/[,٫]/, ".");
    return Number.isFinite(Number(joined)) ? Number(joined) : null;
  }
  let sum = 0;
  let known = false;
  for (const word of plain.split(/[\s-]+/)) {
    const value = NUMBER_WORDS[word];
    if (value === undefined) continue;
    known = true;
    sum = value >= 100 ? Math.max(sum, 1) * value : sum + value;
  }
  return known ? sum : null;
}

const isYear = (value) => Number.isInteger(value) && value >= 1900 && value <= 2099 && value !== 2000;

// "2 of 3 cards", "step 2 of 3" and "one in 2019" have the form of a share and are none.
function isOrdinary(rule, match, text) {
  const { a, b } = match.groups || {};
  const after = text.slice(match.index + match[0].length);
  if (rule.ordinary) {
    const [part, whole] = [valueOf(a), valueOf(b)];
    if (part === null || whole === null || whole < 2 || part > whole || isYear(whole)) return true;
    if (ORDINARY_NEXT.test(after) || ORDINARY_LAST.test(text.slice(0, match.index))) return true;
    if (rule.weak && ![10, 20, 50, 100, 1000].includes(whole) && !PERSON_NEXT.test(after)) return true;
  }
  if (rule.large) {
    const value = valueOf(a);
    // "A hundred people like you" is what the page is called. Small numbers are everyday talk.
    if (value === null || value <= 10 || value === 100) return true;
    if (isYear(value) && !/^\S+\s+(?:other|more|similar)/i.test(match[0])) return true;
  }
  return false;
}

const keyOf = (rule, match) => {
  const { a, b } = match.groups || {};
  if (a === undefined) return `${rule.kind}:${match[0].toLowerCase().replace(/\s+/g, " ")}`;
  const values = a.split(/\s*(?:-|–|—|\bto\b|\bbis\b)\s*/).map(valueOf).join("-");
  return `${rule.kind}:${values}${b === undefined ? "" : `/${valueOf(b)}`}`;
};

/** Finds statistics. Returns [{ start, end, kind, key }], in order and without overlaps. */
export function findStatistics(text) {
  const found = [];
  for (const rule of RULES) {
    for (const match of text.matchAll(rule.find)) {
      if (isOrdinary(rule, match, text)) continue;
      found.push({ start: match.index, end: match.index + match[0].length, kind: rule.kind, key: keyOf(rule, match) });
    }
  }
  found.sort((one, other) => one.start - other.start || other.end - one.end);
  const apart = [];
  for (const item of found) {
    const last = apart.at(-1);
    if (last && item.start < last.end) last.end = Math.max(last.end, item.end);
    else apart.push(item);
  }
  return apart;
}
