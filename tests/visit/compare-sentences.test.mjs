// What is said when a figure has been counted again for other people, in the ten languages of the guide. Whatever is wrong
// in one of them reaches the visitor. A native speaker still has to read them.

import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogue, load } from "./helpers/world.mjs";

const { sentencesOf } = await load("shared/agents/caption.js");
const { languageOf } = await load("shared/agents/language.js");
const { referencesIn } = await load("shared/guard/references.js");
const main = await load("sites/main/js/sentences.js");
const asks = await load("sites/main/js/compare/asks.js");
const { AGE, GROUPS } = await load("sites/main/js/compare/groups.js");
const { LANGUAGES, learn, sentencesOn } = await load("sites/main/js/compare/sentences.js");

const ALL = ["en", "es", "fr", "de", "it", "pt", "pl", "ro", "tr", "zh"];
/** What is only said to somebody whose own words asked for it. Code reads those in English, Spanish and Chinese. */
const FOR_OWN_WORDS = [
  "whoAll",
  "tooFew",
  "countsBy",
  "notTold",
  "untoldOf",
  "askThem",
  "onTheirOwn",
  "noCause",
  "noPromise",
  "noStick",
  "howManyIllnesses",
];
const AS_THE_LANGUAGE_NEEDS = ["afterwards", "bySex", "ofAll"];

for (const code of ALL) await Promise.all([main.learn(code), learn(code)]);

/** Whatever can be said about a question: { "why largest": "Of 100 people who ...", … }. */
function everything(question, code) {
  const say = sentencesOn(question, code),
    withoutAges = sentencesOn(question, code, { hasAges: false }),
    other = Object.keys(GROUPS).find((fact) => fact !== AGE && !question.traits.includes(fact));
  const said = {
    counted: say.why(),
    "counted without ages": withoutAges.why(),
    noAges: say.noAges,
    notBy: say.notBy(other),
    "notBy without ages": withoutAges.notBy(other),
    hope: say.hope(),
    "hope of everyone": say.hope("everyone"),
  };
  const groupOf = (fact, end) => ({ fact, value: Object.keys(GROUPS[fact]).at(end), step: {} });
  const [first, second = first] = question.traits.map((fact, i) => groupOf(fact, i % 2 ? -1 : 0));
  if (first) {
    for (const kind of ["largest", "alone", "both", "against", "mixed", "same", "chance", "few", "untold"])
      said[`why ${kind}`] = say.why({ kind, first, second });
    said["why mixed with one"] = say.why({ kind: "mixed", first });
  }
  for (const fact of [...question.traits, AGE]) {
    const values = Object.keys(GROUPS[fact]),
      ends = [values[0], values.at(-1)];
    for (const away of [null, "hardly", "chance"]) said[`by ${fact}, ${away}`] = say.by(fact, { ends, away });
    said[`by ${fact}, only one is there`] = say.by(fact, { ends: [ends[0]], hasAll: false });
    for (const value of values)
      said[`by ${fact}, ${value}`] = say.by(fact, {
        ends: ["now", AGE].includes(fact) ? [value] : [value, ends.find((end) => end !== value)],
        isNamed: true,
        away: "hardly",
      });
    if (fact === "now" || !say.canBeLikeYou) continue;
    for (const away of [null, "hardly", "chance"])
      said[`by ${fact}, like you, ${away}`] = say.by(fact, { ends, likeYou: { away } });
    said[`by ${fact}, like you, one`] = say.by(fact, {
      ends: ends.toReversed(),
      isNamed: true,
      likeYou: { away: "chance" },
    });
  }
  if (!say.canName) return said;
  for (const match of [
    { sex: "woman", [AGE]: "80 or over" },
    { disability: "yes", sex: "man", [AGE]: "under 60" },
    { now: "0", sex: "man" },
  ]) {
    if (!Object.keys(match).every((fact) => fact === AGE || question.traits.includes(fact))) continue;
    for (const isFew of [false, true])
      said[`group ${Object.values(match)} ${isFew}`] = say.group(match, "woman", {
        ending: "noPromise",
        before: "noStick",
        away: isFew ? null : "chance",
        isFew,
      });
  }
  for (const what of ["weight", "smoking", "drinking", "onTheirOwn", "job", "skin"])
    said[`not told ${what}`] = say.notTold(what);
  return said;
}

test("every language has a file, and those that the page reads have all of it", async () => {
  assert.deepEqual(["en", ...LANGUAGES].toSorted(), ALL.toSorted());
  const { default: english } = await load("sites/main/js/compare/languages/en.js");
  for (const code of LANGUAGES) {
    const { default: own } = await load(`sites/main/js/compare/languages/${code}.js`);
    for (const [name, value] of Object.entries(english)) {
      if (AS_THE_LANGUAGE_NEEDS.includes(name) || (FOR_OWN_WORDS.includes(name) && !asks.LANGUAGES.includes(code)))
        continue;
      assert.equal(typeof own[name], typeof value, `${code}: ${name}`);
      if (typeof value === "object")
        assert.deepEqual(Object.keys(own[name]).toSorted(), Object.keys(value).toSorted(), `${code}: ${name}`);
    }
    for (const name of Object.keys(own))
      assert.ok(name in english || AS_THE_LANGUAGE_NEEDS.includes(name), `${code}: nobody uses ${name}`);
  }
});

const EVERYBODY = {
  en: /^(?:Among everyone counted here,|Of everyone under 60,|Of all people) /,
  es: /^Entre todas las personas\b/,
  fr: /l'ensemble des personnes\b/,
  de: /\b(?:Bei allen|für alle) zusammen:/,
  it: /\btutte le persone\b/i,
  pt: /\btodas as pessoas\b/i,
  pl: /\bwszystkich osób\b/i,
  ro: /\btoți oamenii\b/i,
  tr: /\bherkese bakıldığında/i,
  zh: /^从所有人来看/,
};

test("figures for groups say whose they are: everybody's, or those of the people like the visitor", () => {
  for (const code of ALL)
    for (const question of catalogue.questions) {
      const said = everything(question, code),
        facts = [...question.traits.filter((fact) => fact !== "now"), AGE];
      for (const fact of facts) {
        for (const away of ["null", "hardly"])
          assert.match(said[`by ${fact}, ${away}`], EVERYBODY[code], `${code} ${fact}`);
        if (said[`by ${fact}, like you, null`])
          assert.notEqual(EVERYBODY[code].exec(said[`by ${fact}, like you, null`])?.index, 0, `${code} ${fact}`);
      }
      if (code === "en") assert.match(said[`by ${AGE}, 80 or over`], EVERYBODY.en);
    }
});

test("where the page can't read which age somebody names, it says that all four come before it begins with the first", () => {
  const ofAll = ["null", "hardly", "chance", "like you, null"].map((away) => `by ${AGE}, ${away}`);
  for (const code of ALL.filter((one) => one !== "en" && !asks.LANGUAGES.includes(one)))
    for (const question of catalogue.questions) {
      const said = everything(question, code);
      for (const name of ofAll)
        assert.match(
          said[name],
          /^[^[\].:]*(?:vier|quatre|quattro|cztery|quatro|patru|Dört)[^[\].:]*: /,
          `${code}, ${name}`,
        );
    }
});

for (const code of ALL) {
  test(`${code}: whatever is said about other people has all its figures and is whole`, () => {
    for (const question of catalogue.questions) {
      const english = everything(question, "en"),
        figuresOf = (text) =>
          referencesIn(text)
            .map(({ ref }) => ref)
            .toSorted();
      for (const [name, text] of Object.entries(everything(question, code))) {
        const where = `${question.id}, ${name}: ${text}`,
          inFigures = text.replace(/\[[^\]]*\]/g, "81");
        // No figure is lost, and none stands there twice. That they are on the page is in compare.test.mjs.
        assert.deepEqual(figuresOf(text), figuresOf(english[name]), where);
        assert.doesNotMatch(inFigures, /undefined|\bnull\b|NaN|\bfalse\b|[{}[\]]|  | [.,;]|[!–—]/, where);
        assert.match(inFigures, /[.。]$/, where);
        assert.ok(sentencesOf(text).length <= (name.startsWith("group") ? 5 : 3), where); // a first word, two figures, how far they lie apart, and a last word
        if (code !== "en") assert.notEqual(languageOf(inFigures)?.code, "en", where);
      }
    }
  });
}
