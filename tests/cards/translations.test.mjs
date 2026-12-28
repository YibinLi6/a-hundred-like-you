// The cards in other languages: cards.es.json and cards.zh.json, beside cards.json at both desks. An AI wrote them,
// and no person has read them yet. So each sentence is held against its English one in everything that can be told
// without knowing the language well: how many, how long, whom to call, who says it, and whether a "not" is lost.
//
// A card that somebody changes has no line any more for what it says now, so it stands in English again. That is no
// fault. The first test names it, for whoever translates it next.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { sentencesOf } from "../../shared/agents/caption.js";
import { textsOn } from "../../shared/agents/card-texts.js";
import { toTranslate } from "../../shared/agents/translation.js";
import { findTimes, hasTheSameNumbers, lengthOf, valuesIn } from "../../shared/guard/numerals.js";
import { shelves } from "./shelf.mjs";

/** The words of a language that a test has to know. */
const KNOWN = {
  es: {
    not: /(?<!\p{L})(?:no|ni|nunca|nadie|nada|ning[uú]n\p{L}*|tampoco|sin|dudas?)(?!\p{L})/iu,
    only: /(?<!\p{L})(?:sol[oa]s?|únic\p{L}*|solamente|apenas)(?!\p{L})/iu,
    unless: /(?<!\p{L})(?:a menos que|salvo|excepto|si no|hasta que)(?!\p{L})/iu,
    familiar:
      /(?<!\p{L})(?:tú|ti|tu|tus|te|contigo|tuy[oa]s?|puedes|tienes|debes|quieres|vosotros|vuestr[oa]s?)(?!\p{L})/iu,
    heavy:
      /artroplast|post-?operatori|pre-?operatori|analgésic|tromb[oó]|edema|cicatrizaci|deambul|miembro inferior|extremidad|paciente|intervenci[oó]n|cirug[ií]a mayor|aleatori/i,
    // "After one of the knee": the guide leaves out what a card says about the other joint, and then nobody knows one what.
    halved: /^(?:(?!prótesis).)*(?<!\p{L})una (?:parcial )?de (?:rodilla|cadera)/iu,
    quotes: "«»",
    longest: (sentence) => [sentence.split(/\s+/).length, 34, "words"],
  },
  zh: {
    not: /[不没無无未别勿非]/u,
    only: /只|仅|才|唯一/u,
    unless: /除非|否则|之前|才/u,
    familiar: /你/u,
    heavy: /置换术|(?<!手)术[前后]|镇痛|患者|患肢|下肢|水肿|随机|干预|疗效/u,
    quotes: "“”",
    longest: (sentence) => [sentence.replace(/[\s\p{P}]/gu, "").length, 62, "characters"],
  },
};

/** What an English sentence says with one of these words, its translation has to say as well. "No more than two nights" and "if you can't" are such, too. */
const NEGATIVE = /\b(?:not|never|no|none|nobody|nothing|neither|nor|cannot|without)\b|n['’]t\b/i;
const ONLY = /\bonly\b/i;
const UNLESS = /\bunless\b/i;

/** These stay as they are, so that people find them on a letter, a sign or a website. */
const NAMES = ["NHS", "NICE", "DVLA", "PubMed", "Arthritis UK", "GP", "A&E", "HRT"];
/** Where somebody was asked or treated is a part of what a card says. */
const PLACES = {
  England: [/Inglaterra|ingles/, /英格兰/],
  Scotland: [/Escocia|escoc/, /苏格兰/],
  Britain: [/Gran Bretaña|británic/, /英国/],
  British: [/Gran Bretaña|británic/, /英国/],
  Denmark: [/Dinamarca|dan[eé]s/, /丹麦/],
  Danish: [/Dinamarca|dan[eé]s/, /丹麦/],
  Dutch: [/Países Bajos|neerland/, /荷兰/],
  Netherlands: [/Países Bajos|neerland/, /荷兰/],
  Finland: [/Finlandia|finland/, /芬兰/],
  Norway: [/Noruega|norueg/, /挪威/],
  Sweden: [/Suecia|suec/, /瑞典/],
  Spain: [/España|español/, /西班牙/],
  French: [/Francia|franc[eé]s/, /法国/],
  Canada: [/Canadá|canadiense/, /加拿大/],
  Canadian: [/Canadá|canadiense/, /加拿大/],
  Korean: [/Corea|corean/, /韩国/],
  Iran: [/Irán|iran/, /伊朗/],
  American: [/Estados Unidos|estadounidense/, /美国/],
  "United States": [/Estados Unidos|estadounidense/, /美国/],
  Chicago: [/Chicago/, /芝加哥/],
  Denver: [/Denver/, /丹佛/],
  Edinburgh: [/Edimburgo/, /爱丁堡/],
};
const TO_CALL = /(?<!\d)(?:999|111|116 123)(?!\d)/g;

/** Two words of ours only look like a time or a number: the hours of a job, and "doze", which is twelve in Portuguese. "The early 50s" are a number. */
const read = (english) => english.replace("other hours", "").replace("or doze", "").replace("50s", "50");
/** How somebody counts in Chinese, where nothing else tells that it is a number. */
const IN_HAN = { 2: "两", 3: "三", 4: "四", 5: "五", 6: "六", 7: "七", 8: "八", 9: "九", 10: "十" };
/** "Several weeks" has no number, and is no month in any language. */
const UNITS = {
  minute: [/minuto/, /分钟/],
  hour: [/hora/, /小时/],
  night: [/noche/, /晚|夜/],
  day: [/d[ií]a/, /天/],
  week: [/semana/, /周|星期/],
  month: [/mes/, /月/],
  year: [/año/, /年|岁/],
};
/** All that takes so many of something: "6 weeks". A single one is left out, because "one" is often an article. */
const timesIn = (text) =>
  findTimes(text).flatMap(({ unit, values }) =>
    values.filter((value) => value > 1).map((value) => ({ value, long: lengthOf(value, unit) })),
  );
function hasTheSameTimes(other, text) {
  const ours = timesIn(text),
    theirs = timesIn(other),
    has = (list, long) => list.some((one) => one.long === long);
  // English can leave a unit out where others need it: "after 1 to 3 days with a new hip, and after 1 to 4 with a new knee", "over 60".
  const isBare = (value) => valuesIn(text).has(value) && !ours.some((one) => one.value === value);
  return (
    ours.every(({ long }) => has(theirs, long)) && theirs.every(({ value, long }) => has(ours, long) || isBare(value))
  );
}

const fileOf = (path) => JSON.parse(readFileSync(new URL(`../../${path}`, import.meta.url), "utf8"));
const page = Object.fromEntries(
  await Promise.all(
    Object.keys(KNOWN).map(async (code) => [
      code,
      (await import(`../../sites/main/js/page/languages/${code}.js`)).default.sentences,
    ]),
  ),
);

for (const { desk, cards } of shelves)
  for (const [index, [code, known]] of Object.entries(KNOWN).entries()) {
    const lines = fileOf(`sites/${desk}/cards.${code}.json`),
      name = `${desk}, ${code}`;
    /** Every text of every card that has a line here: [where it stands, the English text, the other one]. */
    const all = cards.flatMap((card) =>
      textsOn(card)
        .filter((text) => Object.hasOwn(lines, text))
        .map((text) => [card.ref, text, lines[text]]),
    );
    /** The same sentence by sentence. */
    const pairs = all.flatMap(([ref, text, other]) => {
      const said = sentencesOf(other);
      return sentencesOf(text).map((one, at) => [ref, one, said[at] ?? ""]);
    });
    const each = (list, check) => {
      const wrong = list.filter((one) => !check(...one));
      assert.deepEqual(
        wrong.map(([ref, english, other]) => `${ref}\n${english}\n${other}`),
        [],
      );
    };

    test(`${name}: a list of texts, each once and in the order of the cards`, (t) => {
      const texts = [...new Set(cards.flatMap(textsOn))],
        there = texts.filter((text) => Object.hasOwn(lines, text));
      assert.ok(
        Object.values(lines).every(
          (line) => typeof line === "string" && line && line === line.trim() && !/ {2}|\n/.test(line),
        ),
      );
      const gone = Object.keys(lines).filter((text) => !texts.includes(text));
      assert.deepEqual(
        Object.keys(lines).filter((text) => !gone.includes(text)),
        there,
      );
      for (const { ref } of cards.filter((card) => textsOn(card).some((text) => !Object.hasOwn(lines, text))))
        t.diagnostic(`${ref} has no complete translation, so it stands in English`);
      for (const text of gone) t.diagnostic(`no card says this any more: ${text}`);
    });

    test(`${name}: as many sentences as in English, and each has its numbers and its times`, () => {
      each(all, (ref, text, other) => sentencesOf(other).length === sentencesOf(text).length);
      each(pairs, (ref, text, other) =>
        hasTheSameNumbers(other, code === "zh" ? read(text).replace("December", "12 December") : read(text)),
      );
      each(pairs, (ref, text, other) => {
        const theirs = valuesIn(other);
        return [...valuesIn(read(text))].every(
          (value) => value < 2 || theirs.has(value) || other.includes(IN_HAN[value]),
        );
      }); // those in words, too
      each(pairs, (ref, text, other) => hasTheSameTimes(other, read(text)));
      for (const [unit, says] of Object.entries(UNITS))
        each(
          pairs.filter(([, text]) => new RegExp(`\\b${unit}s?\\b`).test(read(text))),
          (ref, text, other) => says[index].test(other),
        );
    });

    test(`${name}: whom to call, who says it and where it was tried stay the same`, () => {
      const callsIn = (text) => (text.match(TO_CALL) ?? []).sort().join(" ");
      each(pairs, (ref, text, other) => callsIn(other) === callsIn(text));
      const has = (text, word) => new RegExp(`(?<![\\p{L}&])${word}s?(?![\\p{L}&])`, "u").test(text);
      for (const word of NAMES)
        each(
          pairs.filter(([, text]) => has(text, word)),
          (ref, text, other) => other.includes(word),
        );
      for (const [place, says] of Object.entries(PLACES))
        each(
          pairs.filter(([, text]) => has(text, place)),
          (ref, text, other) => says[index].test(other),
        );
    });

    test(`${name}: no "not", "without", "only" or "unless" is lost`, () => {
      each(
        pairs.filter(([, text]) => NEGATIVE.test(text)),
        (ref, text, other) => known.not.test(other),
      );
      each(
        pairs.filter(([, text]) => ONLY.test(text)),
        (ref, text, other) => known.only.test(other),
      );
      each(
        pairs.filter(([, text]) => UNLESS.test(text)),
        (ref, text, other) => known.unless.test(other),
      );
    });

    test(`${name}: short sentences in plain words, and polite ones`, () => {
      for (const [ref, english, other] of pairs) {
        const at = `${ref}: ${other}`,
          [length, most, what] = known.longest(other);
        assert.ok(length <= most, `${length} ${what} in ${at}`);
        assert.doesNotMatch(other, /[–—!¡！…*_#<>[\]{}%]/, at);
        assert.doesNotMatch(other, known.familiar, at);
        assert.doesNotMatch(other, known.heavy, at);
        if (known.halved) assert.doesNotMatch(other, known.halved, at);
        for (const mark of '“”„"«»「」') if (!known.quotes.includes(mark)) assert.ok(!other.includes(mark), at);
        if (/[“"]/.test(english)) for (const mark of known.quotes) assert.ok(other.includes(mark), at);
      }
    });

    test(`${name}: the guide takes none of it for English`, () => {
      // It finds out by itself what is still in English, and either translates that or says that it can't.
      each(pairs, (ref, text, other) => toTranslate(other) === null);
    });

    // They stand on the page before anybody is asked, so they are in its own file as well.
    test(`${name}: the signs that need a call say the same here and on the page`, () => {
      for (const { title, limits, signs = [] } of cards.filter((card) => card.signs)) {
        for (const text of [title, limits, ...signs.flatMap((group) => [...group.if, group.why])]) {
          if (Object.hasOwn(lines, text)) assert.equal(lines[text], page[code][text], text);
        }
      }
    });
  }
