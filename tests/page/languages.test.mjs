// The page in other languages, as far as it can be checked without a browser: nothing is missing, nothing
// is left over, and every figure is told as it is in English. A language is tested as soon as it has a file
// in sites/main/js/page/languages. parts/languages.mjs goes through a visit in it.

import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";
import { Count } from "../../shared/count/count.js";
import { chanceOf } from "../../shared/count/say-chance.js";
import * as sentences from "../../shared/count/sentences.js";
import { capital, inEnglish, moment, Sentence, speak, t, together, whole } from "../../shared/ui/translate.js";
import { inRoot, readJson } from "../../tools/files.mjs";
import { REGIONS } from "../../tools/regions.mjs";
import { load } from "../agents/helpers/source.mjs";
import { World } from "../count/world.mjs";
import { NEEDS_DATA } from "../needs.mjs";
import { openVisit } from "../visit/helpers/world.mjs";
import { cards, catalogue, everySentence } from "./helpers/spoken.mjs";

const { Errands } = await load("sites/main/js/errands.js");
const { learnLife } = await load("sites/main/js/life.js");
const { sowingQuestion } = await load("sites/main/js/page/sowing-words.js");
const { learn } = await load("sites/main/js/sentences.js");
const { combined } = await load("sites/main/js/page/translation.js");
const { sayAgain } = await load("sites/main/js/page/original.js");
const { asMe, forWhom, fromMe } = await load("sites/main/js/page/wording.js");

/**
 * What the tests have to know of a language: what it calls an AI, how it says "18 of 100", both ways round, the
 * words that speak to the visitor, and those with which somebody speaks of themselves. "What you said" may stay
 * when the page speaks of their mother: `saidByYou`.
 */
const KNOWN = {
  es: {
    ai: /\bIA\b/,
    ofHundred: /\{(\d)\} de cada 100/g,
    amongHundred: /^De cada 100 personas que recibieron \{1\}, \{2\} /,
    you: /\busted\b/i,
    saidByYou: "usted dijo",
    me: /(?<!\p{L})(?:yo|me|mí|mis?(?! madre)|conmigo|espero|puedo|debo|tengo|vivo)(?!\p{L})/iu,
  },
  zh: {
    ai: /人工智能|AI/,
    ofHundred: /每100(?:人|个\{\d\}|个像您这样的人)中，?有(?:\{\d\}到)?\{(\d)\}人/g,
    amongHundred: /^每100个做过\{1\}手术的人中，有\{2\}人/,
    you: /您/,
    saidByYou: "您说的",
    me: /我(?!母亲|们)/,
  },
};
/** Whom somebody can ask for. A language may leave out who is a man or a woman in it: then the page speaks to the visitor. */
const PERSONS = ["friend", "neighbour", "neighbor"];

/** What the cards of our two desks say in this language. A card without a line there stands in English (tests/cards/translations.test.mjs). */
const onCards = async (code) =>
  Object.assign(
    {},
    ...(await Promise.all(
      ["evidence", "recovery"].map((desk) => readJson(inRoot("sites", desk, `cards.${code}.json`)).catch(() => null)),
    )),
  );

const codes = (await readdir(inRoot("sites", "main", "js", "page", "languages"))).flatMap(
  (name) => /^([a-z]{2})\.js$/.exec(name)?.[1] ?? [],
);
const languages = await Promise.all(
  codes.map(async (code) => {
    const [page, guide] = await Promise.all(
      ["page/languages", "languages"].map(async (folder) => (await load(`sites/main/js/${folder}/${code}.js`)).default),
    );
    const language = combined(code, page, guide, catalogue.questions);
    return { page, guide, ...language, sentences: { ...language.sentences, ...(await onCards(code)) } };
  }),
);
const { HER } = await load("sites/main/js/page/whose.js"); // the woman in the example, whom nobody asks for
const said = await everySentence();
const { neighbours } = await readJson(inRoot("sites", "main", "neighbours.json"));

/** The ways in which a language says one sentence: [["one", "..."], ["other", "..."]]. */
const formsOf = (words) => (typeof words === "string" ? [["other", words]] : Object.entries(words));
/** Every line of a language, each form on its own: { english, form, text }. */
const linesOf = ({ sentences: lines }) =>
  Object.entries(lines).flatMap(([english, words]) => formsOf(words).map(([form, text]) => ({ english, form, text })));
const gapsIn = (text) => [...text.matchAll(/\{\d+\}/g)].map(([gap]) => gap).sort();
/** The numbers in a text, however the language writes them: "10,068" and "10.068" are both 10068. "4月" is April. */
const numbersIn = (text) =>
  [...text.replace(/\{\d+\}|\d+月/g, " ").matchAll(/\d(?:[\d.,\u00A0\u202F]*\d)?/g)]
    .map(([number]) => number.replace(/\D/g, ""))
    .sort();

test("each sentence stands once in the file of a language", async () => {
  for (const code of codes) {
    const file = await readFile(inRoot("sites", "main", "js", "page", "languages", `${code}.js`), "utf8"),
      names = [...file.matchAll(/^ {2}("(?:[^"\\]|\\.)*"):/gm)].map(([, name]) => name);
    assert.ok(names.length > 1000, code);
    assert.deepEqual(
      names.filter((name, at) => names.indexOf(name) < at),
      [],
      code,
    );
  }
});

test("those we ask together are called hospitals. A desk is always a single website", () => {
  assert.deepEqual(
    [...said].filter(([english]) => /\bdesks\b/i.test(english)).map(([english, where]) => `${where}: ${english}`),
    [],
  );
});

for (const language of languages) {
  const { code, page } = language;

  test(`${code}: every sentence of the page has a line, and every line belongs to a sentence`, () => {
    const missing = [...said].filter(
      ([english]) =>
        !Object.hasOwn(language.sentences, english) && /\p{L}/u.test(english) && !PERSONS.includes(english),
    );
    assert.deepEqual(
      missing.map(([english, where]) => `${where}: ${english}`),
      [],
      "these are not translated yet",
    );
    assert.deepEqual(
      Object.keys(page.sentences).filter((english) => !said.has(english) && english !== HER),
      [],
      "the page no longer says these",
    );
  });

  test(`${code}: the page says who made the translation, and that it was an AI`, () => {
    assert.match(page.madeBy, KNOWN[code].ai);
  });

  test(`${code}: a line has the gaps and the numbers of its sentence`, () => {
    for (const { english, form, text } of linesOf(language)) {
      const at = `${english} (${form})`;
      assert.ok(text.trim(), at);
      assert.deepEqual(numbersIn(text), numbersIn(english), at);
      // "Two files" can stand there as words, and then without its gap.
      if (form === "other") assert.deepEqual(gapsIn(text), gapsIn(english), at);
      else for (const gap of gapsIn(text)) assert.ok(english.includes(gap), at);
    }
  });

  test(`${code}: so many of a hundred is never the other way round`, () => {
    const { ofHundred, amongHundred } = KNOWN[code];
    let found = 0;
    for (const { english, text } of linesOf(language)) {
      const parts = [...english.matchAll(/\{(\d)\} of 100/g)].map(([, gap]) => gap);
      assert.deepEqual(
        [...text.matchAll(ofHundred)].map(([, gap]) => gap),
        parts,
        english,
      );
      if (/^Of 100 people who had \{1\}, \{2\} /.test(english)) assert.match(text, amongHundred);
      found += parts.length;
    }
    assert.ok(found >= 10);
  });

  test(`${code}: a line has the language's own quotation marks, no dash and no exclamation mark`, () => {
    const [before, after] = language.sentences["“{1}”"].split("{1}");
    for (const { english, text } of linesOf(language)) {
      assert.doesNotMatch(text, /[–—!¡！]/, english);
      if (/[“"]/.test(english)) assert.ok(text.includes(before) && text.includes(after), text);
      for (const mark of '“”„"«»「」')
        if (!`${before}${after}`.includes(mark)) assert.ok(!text.includes(mark), `${mark} in ${text}`);
    }
  });

  test(`${code}: what the guide says as well has only its translation`, () => {
    const guides = catalogue.questions.flatMap(({ can, others }) => [
      can,
      ...others.map(({ text }) => text.replace("{n}", "{1}")),
    ]);
    for (const english of [
      "The evidence desk",
      "the evidence desk",
      "The recovery desk",
      "the recovery desk",
      "the desk for {1}",
    ])
      assert.ok(!Object.hasOwn(page.sentences, english), english);
    // For one person the page may have words of its own, because the guide always speaks of several.
    for (const english of guides)
      assert.ok(!formsOf(page.sentences[english] ?? {}).some(([form]) => form === "other"), english);
  });

  test(`${code}: every figure is told with the same numbers as in English`, { skip: NEEDS_DATA }, async () => {
    for (const [english, { at, sentence }] of await everythingTold()) {
      const text = inThe(language, sentence, at);
      assert.ok(text, at);
      assert.deepEqual(numbersIn(text), numbersIn(english), `${at}\n${english}\n${text}`);
      if (/^[\p{Lu}\d].*\.$/su.test(english))
        assert.doesNotMatch(text, /(?:^|[.?] )\p{Ll}/u, `${at}: a sentence begins with a capital letter`);
    }
  });

  test(
    `${code}: a daughter reads about her mother, and on the sheet nobody speaks to anybody`,
    { skip: NEEDS_DATA },
    async () => {
      const { you, saidByYou } = KNOWN[code],
        mother = language.sentences.mother;
      for (const { at, sentence, isUsual } of (await everythingTold()).values()) {
        if (!isUsual) continue;
        const [own, hers, mine, myMothers] = [
          sentence,
          forWhom(sentence, "mother"),
          asMe(sentence),
          asMe(sentence, "mother"),
        ].map((one) => inThe(language, one, at));
        assert.doesNotMatch(hers.replace(saidByYou, "").replaceAll(`${you.exec(hers)?.[0]}${mother}`, mother), you, at);
        for (const text of [mine, myMothers]) assert.doesNotMatch(text, you, at);
        for (const text of [hers, myMothers])
          assert.equal(text.includes(mother), you.test(own.replace(saidByYou, "")), `${at}\n${text}`);
      }
    },
  );
}

for (const language of languages) {
  const { code, asked, sentences: lines } = language;

  test(
    `${code}: the words of a goal say whose it is, and in doubt it is the visitor's`,
    { skip: !asked && "it begins without that" },
    async () => {
      const { about, own } = await readJson(inRoot("tests", "page", "fixtures", `whose.${code}.json`));
      for (const [person, texts] of Object.entries(about)) {
        assert.ok(Object.hasOwn(lines, person), person);
        for (const text of texts) assert.equal(asked(text), person, text);
      }
      for (const text of own) assert.equal(asked(text), null, text);
      for (const text of Object.values(about).map(([first]) => first)) {
        const from = performance.now();
        asked(`${text} `.repeat(400));
        assert.ok(performance.now() - from < 300, `${Math.round(performance.now() - from)} ms for ${text}`);
      }
    },
  );

  test(`${code}: on a sheet for a mother her daughter asks for her`, () => {
    for (const { ref, ask } of cards)
      if (!/I will be helping/.test(ask) && Object.hasOwn(lines, ask))
        assert.doesNotMatch(inThe(language, fromMe(t(ask), "mother"), ref), KNOWN[code].me);
  });

  test(`${code}: what the guide has said of a card in English turns into it when the translation comes, without the line that said why`, () => {
    const [{ title, says }] = cards.filter(
        (card) => Object.hasOwn(lines, card.title) && Object.hasOwn(lines, card.says),
      ),
      why = language.guide.inEnglish;
    const text = (words, lang) => ({ type: "text", text: words, ...(lang && { lang }) }),
      card = { type: "card", ref: "E01" };
    const heard = (parts) => sayAgain([text("… "), ...parts, text(why)], why, (sentence) => lines[sentence]);
    assert.deepEqual(heard([text(`${title} `, "en"), card, text(". ", "en")]), [
      text("… "),
      text(`${lines[title]} `),
      card,
      text(". "),
    ]);
    assert.equal(
      heard([text("Nobody has translated this. ", "en"), card]),
      null,
      "then it stays as it was, with the reason",
    );
  });

  test(`${code}: a daughter who asks for her mother reads "at my mother's age"`, () => {
    const heading = fromMe(t("What was it at my age?"), "mother");
    assert.doesNotMatch(inThe(language, heading, "the four ages"), KNOWN[code].me);
  });

  test(`${code}: every exchange of words for somebody else has a sentence to stand in`, () => {
    const all = Object.values(lines)
      .flatMap(formsOf)
      .map(([, text]) => text);
    for (const words of ["forWhom", "asMe", "asTheirs", "fromMe"].flatMap((name) => Object.keys(language[name])))
      assert.ok(
        all.some((text) => text.includes(words)),
        words,
      );
  });
}

for (const language of languages) {
  test(`${language.code}: the guide understands what the page asks it in the visitor's name`, async () => {
    const march = moment(new Date(Date.UTC(2026, 2, 15)), { month: "long", timeZone: "UTC" });
    for (const whose of [null, "mother"]) {
      const { visit } = await openVisit(),
        words = inThe(language, together(...sowingQuestion(march, whose)), "sowing");
      visit.setJoint("knee");
      visit.say(words);
      await Promise.all([learn(language.code), learnLife(visit.finder, words)]);
      const { planned } = new Errands(visit, () => new Date("2026-12-23T12:00:00Z")).in(words, neighbours) ?? {};
      assert.equal(planned, 3, words);
    }
  });
}

test("where a card has no translation, what stands around its words is English as well", () => {
  const strong = capital(t("one small trial")),
    all = [strong, whole(t`${strong}, ${60} people`)];
  const inSpanish = (more) => {
    speak({ code: "es", region: "es-ES", sentences: { "{1}, {2} people": "{1}, {2} personas", ...more } });
    try {
      return all.map(String);
    } finally {
      speak();
    }
  };
  assert.deepEqual(inSpanish({}), ["One small trial", "One small trial, 60 people"]);
  assert.deepEqual(inSpanish({ "one small trial": "un ensayo pequeño" }), [
    "Un ensayo pequeño",
    "Un ensayo pequeño, 60 personas",
  ]);
});

/** What the page shows of a sentence in this language. Nothing in it may be English, for want of a line. */
function inThe(language, sentence, at) {
  speak(language);
  try {
    for (const { lang } of sentence.pieces) assert.notEqual(lang, "en", `${at}: ${sentence}`);
    return String(sentence);
  } finally {
    speak();
  }
}

// --- Everything that can be told of a figure -----------------------------------------------------------

const sentencesIn = (one) =>
  one instanceof Sentence ? [one] : one && typeof one === "object" ? Object.values(one).flatMap(sentencesIn) : [];

let telling;
/** Every sentence once: what it is in English > { at, sentence, isUsual }, where it was said, and whether a visitor can get it from our tables. */
const everythingTold = () =>
  (telling ??= (async () => {
    const world = await World.open(),
      count = await Count.open({ base: "http://main.test/", fetch: world.fetch }),
      all = new Map();
    await Promise.all(catalogue.questions.map(({ id }) => count.table(id)));
    for (const [at, one, isUsual = false] of everythingSaid(count))
      for (const sentence of sentencesIn(one))
        if (!all.has(inEnglish(sentence))) all.set(inEnglish(sentence), { at, sentence, isUsual });
    assert.ok(all.size > 6_000, `${all.size}`);
    return all;
  })());

/** Every way to answer these questions about oneself. */
const combinations = (traits) =>
  traits.reduce(
    (all, trait) => all.flatMap((about) => catalogue.traits[trait].bins.map((value) => ({ ...about, [trait]: value }))),
    [{}],
  );

const late = { name: "North East", ok: false, reason: "late" },
  changed = { name: "London", ok: false, reason: "changed", wrongDesks: [{ name: "One" }, { name: "Two" }] };
/** Two regions whose numbers don't fit: one in the figure of some people, one only in how many there are. */
const apart = {
    name: "North West",
    ok: false,
    reason: "apart",
    apart: [
      { match: { now: "0", disability: "yes", sex: "woman" }, there: 0.97, elsewhere: 0.38 },
      { match: {}, there: 0.4, elsewhere: 0.3 },
    ],
  },
  crowded = { ...apart, name: "South West", apart: [] };
const HOSPITAL = "The Royal Orthopaedic Hospital";

/** [where, the sentences, whether a visitor can get them from our tables] */
function* everythingSaid(count) {
  for (const question of catalogue.questions) {
    const { id, traits } = question;
    // Every question, for everybody who can ask it, and for every group they can choose.
    for (const about of combinations(traits)) {
      const answer = count.answer(id, about);
      for (const chosen of ["everyone", ...answer.steps.keys()])
        yield [`${id} ${JSON.stringify(about)} ${chosen}`, sentences.sayAnswer(question, { ...answer, chosen }), true];
    }
    // Figures that are rare or missing in our tables: one of 100, fewer than one, everybody.
    const answer = count.answer(id, {}),
      { everyone } = answer;
    for (const [share, low, high] of [
      [0, 0, 0.01],
      [0.01, 0.001, 0.03],
      [1, 0.99, 1],
    ])
      for (const of100 of [0, 1, 2, 100]) {
        const rare = {
          ...everyone,
          people: 1,
          share,
          low,
          high,
          others: everyone.others.map(() => ({ people: 1234, of100 })),
        };
        yield [`${id} ${share} ${of100}`, sentences.sayAnswer(question, { ...answer, everyone: rare })];
      }
    for (const regions of [
      { answered: 7, asked: 9, compared: true, leftOut: [late, changed] },
      { answered: 7, asked: 9, compared: true, leftOut: [apart, crowded] },
      { answered: 5, asked: 7, compared: false, leftOut: [late, apart] },
      { answered: 1, asked: 2, compared: false, leftOut: [late] },
      { answered: 1, asked: 1, compared: false, leftOut: [] },
      { answered: 0, asked: 9, compared: false, leftOut: [late, changed] },
      { answered: 0, asked: 1, compared: false, leftOut: [changed] },
    ]) {
      yield [`${id} without some regions`, sentences.sayAnswer(question, { ...answer, regions })];
    }
    if (traits.includes("now")) {
      for (const [better, same, worse] of [
        [0, 5, 0],
        [0, 5, 5],
        [5, 0, 0],
        [5, 5, 0],
        [5, 0, 5],
        [40, 30, 30],
        [0, 0, 5],
        [1000, 1, 0],
        [1, 1000, 1],
        [98, 1, 1],
      ]) {
        yield [
          `${id}, what changed: ${[better, same, worse]}`,
          sentences.sayChange(question, { people: better + same + worse, better, same, worse }),
        ];
      }
    }
    for (const trait of traits) {
      const spread = count.spread(id, trait);
      for (const { value } of spread.bins)
        if (value !== "?")
          yield [`${id}, others with the same ${trait}`, sentences.saySame(question, trait, value, spread)];
    }
    for (const own of [
      { ok: false, reason: "late" },
      { ok: false, reason: "missing" },
      { ok: false, reason: "changed" },
      { ok: true, leftOut: true },
      { ok: true },
      { ok: true, figure: { of100: 0, people: 1234 } },
      { ok: true, figure: { of100: 1, before: 0, people: 40 } },
      { ok: true, figure: { of100: 40, before: 1, people: 40 } },
      { ok: true, figure: { of100: 36, giveOrTake: 4, people: 200 } },
      { ok: true, fewerThan: 130 },
    ]) {
      yield [`${id} at one hospital`, sentences.sayOwn(question, { name: HOSPITAL, ...own })];
    }
    for (const of100 of [0, 3, 55, 100])
      for (const usual of [0, 44, 100])
        for (const where of ["inside", "outside", "far"])
          for (const maybeTheForm of [undefined, true]) {
            yield [
              `${id} at one hospital, and chance`,
              chanceOf(question, of100, { usual, low: 3, high: 60, where, maybeTheForm }, 256),
            ];
          }
  }
  for (const { name } of REGIONS)
    for (const more of [
      { ok: true },
      late,
      { reason: "missing" },
      { reason: "nonsense" },
      { reason: "changed" },
      changed,
      apart,
      crowded,
    ])
      yield [name, sentences.sayRegion({ ...more, name })];
}
