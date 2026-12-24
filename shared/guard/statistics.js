// Finds statistics in a text: percentages, shares such as "2 in 10", counts of people, odds.
// It finds them whoever wrote them. guard.js decides which ones to strike. Shares in words, such
// as "half of them", are in in-words.js.

import { matchesOf } from "../agents/patterns.js";
import {
  ALL_BUT, AS_OR_MORE, BEFORE_GROUP, CASES, CHANCES, DOUBLES, GROUP_FIRST, LIKELY, ORDINARY_AFTER, ORDINARY_BEFORE, PEOPLE, PERCENT_AFTER,
  PERCENT_BEFORE, PERCENT_SIGNS, SHARE_WORDS, TIMES_OVER, TWICE, WEAK_SHARE_WORDS,
} from "./languages.js";
import { ARTICLE, DIGITS, END, HAN, HAN_NUMBER, inDigits, NUMBER, oneOf, RANGE, START, TO, valueOf, valuesOf, whenNeeded as make } from "./numbers.js";

const PERSON = oneOf(PEOPLE);
const COUNTED = `(?:\\s+(?:${PERSON}|${oneOf(CASES)}))?`;
const SPACE = "(?:\\s+|-)"; // "a 1-in-10 chance"
// The number after its group, with a few words between: "Of 100 who couldn't kneel, about 95".
const OF_THEM = `(?:[,:]?\\s+[\\p{L}'’-]+){0,6}?[,:]?\\s+(?<a>${DIGITS}|(?<=,\\s+)${ARTICLE})${END}`;
const GROUP = `${oneOf(BEFORE_GROUP)}\\s+(?:\\p{L}+\\s+){0,2}?(?<b>${NUMBER})\\s+(?:\\p{L}+\\s+){0,2}?${PERSON}`;
const PEOPLE_IN_HAN = "(?:人|患者|病人|女性|男性|女士|案例|者)";
const ABOUT_IN_HAN = "(?:近|将近|將近|接近|约|約|大约|大約|大概|差不多|超过|超過|超|高达|高達|达|達|不到|只有|仅有|至少|多达)"; // "近九成", nearly nine of ten
const UNIT = `\\s*(?:(?:of\\s+)?(?:an?|the|your)\\s+)?${oneOf(ORDINARY_AFTER)}${END}`;
const WORDS_BETWEEN = "\\s+(?:\\p{L}+\\s+){0,3}?";

// For a text in digits, which is in lower case.
const RULES = [
  { kind: "percent", find: make(`${START}(?<a>${RANGE})\\s*-?(?:${oneOf(PERCENT_SIGNS)}|${oneOf(PERCENT_AFTER)}(?!\\p{L}))`) },
  { kind: "percent", find: make(`(?<a>${HAN_NUMBER})\\s*${oneOf(PERCENT_SIGNS)}`) }, // "八十七%"
  { kind: "percent", find: make(`(?:(?<=^|[\\s(])%|${START}${oneOf(PERCENT_BEFORE.filter((word) => word !== "%"))})\\s?(?<a>${RANGE}|(?:${HAN})+)`) },
  { kind: "share", find: make(`${START}(?<a>${NUMBER})${COUNTED}${SPACE}${oneOf(SHARE_WORDS)}${SPACE}(?<b>${NUMBER})${END}`), ordinary: true },
  { kind: "share", find: make(`${START}(?<a>${NUMBER})${COUNTED}\\s+${oneOf(WEAK_SHARE_WORDS)}\\s+(?<b>${NUMBER})${END}`), ordinary: true, weak: true },
  { kind: "share", find: make(`${START}(?<b>${NUMBER})\\s*${oneOf(GROUP_FIRST)}\\s*(?<a>${NUMBER})${END}`) },
  { kind: "share", find: make(`${START}${GROUP}${OF_THEM}`), ordinary: true },
  // "Imagine 100 people like you: 95 could kneel", "Out of 100, 95 can".
  { kind: "share", find: make(`${START}(?<b>${NUMBER})\\s+${PERSON}(?:\\s+[\\p{L}'’-]+){0,6}?\\s*[,:]\\s+(?:\\p{L}+\\s+){0,2}?(?<a>${DIGITS})${END}`), ordinary: true, round: true },
  { kind: "share", find: make(`${START}(?<!\\p{N}\\s+)${oneOf(BEFORE_GROUP)}\\s+(?<b>${NUMBER})\\s*,\\s+(?:\\p{L}+\\s+){0,2}?(?<a>${DIGITS})${END}`), ordinary: true, round: true },
  { kind: "share", find: make(`${START}(?:(?:out )?of every|de cada|von je|su ogni|em cada|na każde|din fiecare)\\s+(?<b>${NUMBER})${OF_THEM}`), ordinary: true },
  { kind: "share", find: make(`(?<![\\p{Nd}/])(?<a>\\p{Nd}{1,3})\\s?/\\s?(?<b>10|100|1000|\\p{Nd}+(?=\\s+${PERSON}${END}))(?![\\p{Nd}/])`) },
  { kind: "share", find: make(`每?(?<b>${HAN_NUMBER})\\s*[个個名位]?(?![月周週天年日时時分岁歲])[^，。！？；\\p{Nd}]{0,12}?${PEOPLE_IN_HAN}?\\s*(?:中|里|裡|当中|之中|のうち|の中で|に|명 중(?:에)?)[，,]?\\s*(?:平均)?(?:就?有|约有|大约有|约|大约)?\\s*(?<a>(?:${HAN})+)\\s*[个個位名人명]`) },
  { kind: "share", find: make(`${HAN_NUMBER}\\s*分[之の]\\s*(?:${HAN})+|(?:${ABOUT_IN_HAN}|(?<!\\p{Script=Han}))(?:${HAN})(?:成|割)(?!\\p{Script=Han}*[功为為り])`) },
  // "手术后九成的人": behind other signs only with what a share is a share of, because "统一成" and "做了一成人" hold the signs, too.
  { kind: "share", find: make(`(?<![统統唯])(?:${HAN}){1,2}成(?=(?:以上|左右|多|五|半)?的?(?:人|患者|病人|手术|手術|老人|女性|男性|都)|以上|左右|[，。！？、；]|$)`) },
  { kind: "share", find: make(`每(?<b>${HAN_NUMBER})\\s*[个個名位]?${PEOPLE_IN_HAN}\\s*(?:中|里|裡)?就?有(?<a>(?:${HAN})+)\\s*[个個位名人]`) },
  { kind: "share", find: make(`${START}(?:every|jede[rsnm]?|co|każd[ay]|her|fiecare a|каждый|каждая)\\s+(?:second|third|fourth|fifth|tenth|zweite|dritte|vierte|fünfte|zehnte|drug[ia]|trzeci|czwart[ya]|piąt[ya]|dziesiąt[ya]|ikinci|üçüncü|dördüncü|beşinci|onuncu|doua|treia|patra|cincea|zecea|второй|третий|пятый|десятый)[nrs]?\\s+${PERSON}${END}`) },
  // "Jeder Zehnte hat Schmerzen": German leaves out the people.
  { kind: "share", find: make(`${START}jeder?\\s+(?:zwei|drit|vier|fünf|sechs|sieb|ach|neun|zehn|zwanzigs|hunderts)te(?=\\s*(?:[.,;!?]|$)|\\s+(?:hat|hatte|kann|konnte|ist|war|wird|würde|muss|braucht|bereut|klagt|leidet|spürt|fühlt|von)${END})`) },
  { kind: "count", find: make(`${START}(?<a>${NUMBER})\\s+(?:(?:other|more|similar|such|different|older|elderly|real|adult|english|nhs|knee|hip|de|di|von)\\s+){0,2}${PERSON}${END}`), large: true },
  { kind: "count", find: make(`${START}(?:hundreds|thousands|tens of thousands|millions|cientos|miles|centaines|milliers|hunderte|tausende|centinaia|migliaia|centenas|milhares|setki|tysiące)\\s+(?:of|de|di|von|d['’])?\\s*(?:\\p{L}+\\s+)?${PERSON}${END}`) },
  { kind: "share", find: make(`${START}${oneOf(ALL_BUT)}\\s+(?<a>${NUMBER})${END}(?!${UNIT})`) },
  { kind: "share", find: make(`(?<![\\p{L}\\p{N}])\\p{Nd}*\\s?[½⅓⅔¼¾⅕-⅞⅐⅑⅒](?!${UNIT})`) },
  { kind: "count", find: make(`(?<a>${HAN_NUMBER})\\s*[多余餘]?\\s*[个個位名]?\\s*${PEOPLE_IN_HAN}`), large: true, isHan: true },
  { kind: "count", find: make(`(?:[几幾数數上成][十百千万萬]+|成千上[万萬])[多余餘]?\\s*[个個位名的]?\\s*${PEOPLE_IN_HAN}`) },
  { kind: "odds", find: make(`${START}(?:${NUMBER}(?:\\s+|-?)${oneOf(TIMES_OVER)}|${oneOf(TWICE)})\\s+(?:${oneOf(AS_OR_MORE)}\\s+)*${oneOf(LIKELY)}${END}`) },
  { kind: "odds", find: make(`${START}(?:${oneOf(CHANCES)}${WORDS_BETWEEN}${oneOf(DOUBLES)}|${oneOf(DOUBLES)}${WORDS_BETWEEN}${oneOf(CHANCES)})${END}`) },
  { kind: "odds", find: make(`${HAN_NUMBER}\\s*倍|翻倍|加倍|翻一番|[减減]半|[减減]少一半`) },
  { kind: "odds", find: make(`${START}(?:50(?:\\s?[/-]\\s?|\\s)50|odds\\s+(?:of|are)\\s+${NUMBER}(?:\\s+(?:to|in|against)\\s+|\\s*[:-]\\s*)${NUMBER})${END}`) },
];

// "Of 100 people, 3 to 4 weeks later" gives no share.
const ORDINARY_NEXT = new RegExp(`^(?:${TO}${NUMBER})?\\s*(?:${oneOf(ORDINARY_AFTER)})${END}`, "u");
const ORDINARY_LAST = new RegExp(`${START}(?:${oneOf(ORDINARY_BEFORE)})\\s*$`, "u");
const PERSON_NEXT = new RegExp(`^\\s*(?:\\p{L}+\\s+)?${PERSON}${END}`, "u");
const IN_A_YEAR = /(?:^|[\s,(])(?:in|since|from|by|until|of|and|en|desde|de|depuis|im|seit|jahr|nel|dal|em|w|od|din|în)\s+$/u; // "In 2024 people were asked"

// With a mark between its digits it is no year: "In 1,939 people it worked".
function isYear(text) {
  const value = valueOf(text);
  return Number.isInteger(value) && value >= 1900 && value <= 2099 && value !== 2000 && !/\p{Nd}\P{Nd}+\p{Nd}/u.test(text);
}

// "2 of 3 cards", "step 2 of 3" and "one in 2019" have the form of a share and are none.
function isOrdinary(rule, match, text) {
  const { a, b } = match.groups || {};
  const after = text.slice(match.index + match[0].length);
  if (rule.ordinary) {
    const [part, whole] = [valueOf(a), valueOf(b)];
    if (part === null || whole === null || whole < 2 || part > whole || isYear(b)) return true;
    if (ORDINARY_NEXT.test(after) || ORDINARY_LAST.test(text.slice(0, match.index))) return true;
    const isRound = [10, 20, 50, 100, 1000].includes(whole);
    if (!isRound && (rule.round || (rule.weak && !PERSON_NEXT.test(after)))) return true;
  }
  if (rule.large) {
    const value = valueOf(a);
    // "A hundred people like you" is what the page is called. Small numbers are everyday talk.
    if (value === null || value <= 10 || value === 100) return true;
    if (isYear(a) && !rule.isHan && IN_A_YEAR.test(text.slice(0, match.index)) && !/^\S+\s+(?:other|more|similar)/.test(match[0])) return true;
  }
  return false;
}

const keyOf = (rule, match) => {
  const { a, b } = match.groups || {};
  if (a === undefined) return `${rule.kind}:${match[0].toLowerCase().replace(/\s+/g, " ")}`;
  const values = valuesOf(a).join("-");
  return `${rule.kind}:${values}${b === undefined ? "" : `/${valueOf(b)}`}`;
};

/** Finds statistics. Returns [{ start, end, kind, key }], in order and without overlaps. */
export function findStatistics(text) {
  const { text: read, place } = inDigits(text);
  const found = RULES.flatMap((rule) => matchesOf(read, rule.find(read)).filter((match) => !isOrdinary(rule, match, read)).map((match) => ({
    ...place(match.index, match.index + match[0].length), kind: rule.kind, key: keyOf(rule, match),
  })));
  return merged(found);
}

/** What makes its patterns, one for each. */
export const STATISTICS_IN_PIECES = RULES.map(({ find }) => (text) => text.search(find(text)));

/** Places in a text, in order. Those that overlap become one, of the kind that starts first. */
export function merged(places) {
  const apart = [];
  for (const place of [...places].sort((one, other) => one.start - other.start || other.end - one.end)) {
    const last = apart.at(-1);
    if (last && place.start < last.end) last.end = Math.max(last.end, place.end);
    else apart.push({ ...place });
  }
  return apart;
}
