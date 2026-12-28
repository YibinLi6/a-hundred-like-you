// Whether a text tells who somebody is: a name, an address, an age, a date, a phone number. What
// goes to another website is worded without such things, by a model or by code, so it is looked
// through once more here. The visitor reads it, too, before it goes.
//
// It would rather say yes once too often. Then the page words the request itself.

import { fold } from "./quotes.js";

const LINK = /@|https?:|www\./i;
const TOKEN = /[\p{L}\p{N}]+(?:[.'’&-]\p{L}+)*/gu;
const TIME = /^\d{1,2}(?:st|nd|rd|th|am|pm|h|hrs?|days?|wks?|weeks?|mths?|months?)$/i; // "6wks"
const HELP = new Set(["111", "112", "999", "100"]); // 100: "of 100 people"
const OLDEST_CHILD = 30; // a number from here on may be somebody's age
const UNIT =
  /^(?:degrees?|days?|hours?|minutes?|mins?|seconds?|weeks?|metres?|meters?|yards|miles?|steps|kilos?|kg|km|cm|mm|mg)$/i; // but "90 degrees" is none

// Capitals that stand in the middle of a sentence and name nobody.
const NO_NAMES = new Set(
  `i nhs nice gp gps a&e dvla tkr thr tka tha pkr ukr uka btkr ltkr rtkr btka ltka rtka lthr rthr bthr ltha rtha btha ptg pth ptr atj atq uk gb eu us usa ai ok okay tv er uti dvt mri ct nsaid nsaids bmi hrt pt ot tens cpm rice covid
  england scotland wales britain english welsh scottish british inglaterra angleterre inghilterra anglia anglii ingiltere christmas easter ramadan zimmer velcro xray x-ray
  monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december`.split(
    /\s+/,
  ),
);
const OWN_I = /^i['’]/i; // "I'm"

// Somebody's title, and then a name. "My dr said" names nobody.
const TITLE =
  /(?<!\p{L})(?:dr|mr|mrs|ms|miss|mx|prof|professor|doctor|nurse|sister|surgeon|herr|frau|dra|sr|sra|se[nñ]ora?|do[nñ]a?|monsieur|madame|mme|docteur|dott|dottor|dottoressa|signora?|pan[ia]?|doktor|domnul|doamna|say[ıi]n)\.?\s+(\p{L}+)/giu;
const SHORT_TITLE = /^(?:dr|mr|mrs|ms|prof)\b/i;
const NO_SURNAME = new Set(
  `and or at in on of to for from about who whom which that when if but as is was has had have will would can could did does do says said told tells thinks thought wants
  wanted gave gives recommends recommended suggested suggests advised knows knew never always also just only still then there here i he she they we you my her his the a an appointment surgery office visit`.split(
    /\s+/,
  ),
);
const CHINESE_NAME =
  /[王李张張刘劉陈陳杨楊黄黃赵趙吴吳周徐孙孫马馬朱胡郭何林罗羅郑鄭梁谢謝宋唐许許邓鄧冯馮韩韓曹]\p{Script=Han}{0,2}(?:医生|醫生|医师|醫師|大夫|教授|先生|女士|太太)/u;

// "My name is", "I live in" and the like, folded, in the languages this project has words of.
const INTRODUCES = new RegExp(
  `(?<= |^)(?:my name is|call me|(?:he|she) is called|(?:im|i am) called|surname|postcode|date of birth|born (?:in|on)|(?:me|se) llamo?|mi nombre es|je m appelle|(?:ich|er|sie) heisse?t?|mein name ist|mi chiamo|(?:me chamo|o meu nome e)|nazywam sie|mam na imie|(?:ma|se) (?:numesc|numeste|cheama)|benim adim|adim)(?= |$)|我叫|我姓|我的名字`,
  "u",
);
const LIVES_AT =
  /(?<= |^)(?:(?:lives?|living) (?:in|near|at)|(?:im|i am|come|comes|hes|shes) from) (?!(?:a|an|the|my|her|his|our|your|another|one|pain|agony|fear|bed|bungalow|home|sheltered|constant)(?: |$))[a-z]+|(?<= |^)(?:vivo en|vive en|j habite a|habite a|wohne in|lebe in|vivo a|abito a|moro em|mieszkam w|locuiesc in|oturuyorum) [a-z]+|我住在/u;

const isShouting = (text) => {
  const letters = text.match(/\p{L}/gu) ?? [];
  return letters.filter((letter) => /\p{Lu}/u.test(letter)).length > letters.length * 0.6;
};

function isTelling(token) {
  if (!/\d/.test(token) || TIME.test(token) || HELP.has(token)) return false;
  return !/^\d+$/.test(token) || Number(token) >= OLDEST_CHILD; // "LS1", "71", "07700900123"
}

// "England's", "İngiltere'de".
const bare = (word) =>
  word
    .toLowerCase()
    .replace(/['’]\p{L}+$/u, "")
    .replace("\u0307", "");

const isMonth = (word) =>
  NO_NAMES.has(word.toLowerCase()) && /^(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i.test(word);

/**
 * :param text: what should go to another website
 * :param language: the code of its language. German writes every noun with a capital
 */
export function isPersonal(text, language = "en") {
  const words = [...String(text).matchAll(TOKEN)].map(({ 0: word, index }) => ({
    word,
    starts: !/[\p{L}\p{N},;)]\s*$/u.test(text.slice(0, index)),
  }));
  if (
    LINK.test(text) ||
    words.some(({ word }, i) => isTelling(word) && !UNIT.test(words[i + 1]?.word ?? "")) ||
    CHINESE_NAME.test(text)
  )
    return true;
  if (
    words.some(
      ({ word }, i) => isMonth(word) && [words[i - 1], words[i + 1]].some((next) => /^\d/.test(next?.word ?? "")),
    )
  )
    return true;
  const folded = fold(text).text;
  if (INTRODUCES.test(folded) || LIVES_AT.test(folded)) return true;
  for (const { 0: whole, 1: name } of text.matchAll(TITLE)) {
    const isCapital = /^\p{Lu}/u.test(name) && !NO_NAMES.has(name.toLowerCase());
    if (isCapital || (SHORT_TITLE.test(whole) && !NO_SURNAME.has(name.toLowerCase()))) return true;
  }
  if (language === "de" || isShouting(text)) return false;
  return words.some(
    ({ word, starts }) => !starts && /^\p{Lu}/u.test(word) && !OWN_I.test(word) && !NO_NAMES.has(bare(word)),
  );
}
