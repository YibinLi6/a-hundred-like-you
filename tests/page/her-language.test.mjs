// Somebody writes in one of thirteen languages that the page itself is not in. Below the few English sentences that matter
// the same ones stand in theirs: every one of them is there, with the same numbers. parts/her-language.mjs looks at the page.

import assert from "node:assert/strict";
import { readdir } from "node:fs/promises";
import test, { after } from "node:test";
import { Count } from "../../shared/count/count.js";
import * as sentences from "../../shared/count/sentences.js";
import { inEnglish, t, together } from "../../shared/ui/translate.js";
import { inRoot, readJson } from "../../tools/files.mjs";
import { load } from "../agents/helpers/source.mjs";
import { close } from "../agents/helpers/web.mjs";
import { World } from "../count/world.mjs";
import { NEEDS_DATA } from "../needs.mjs";
import { FIRST_WORDS, IN_ENGLISH, IN_OTHERS } from "./fixtures/her-language.mjs";

after(close);

const { herLanguage, inBoth, saidIn } = await load("sites/main/js/page/her-language.js");
const { askedOthers, forWhom, fromMe, inTwo, onlyClosest } = await load("sites/main/js/page/wording.js");
const { aboutTrying, NEVER_TRIED, noteBelow } = await load("sites/main/js/page/notes.js");
const { THEM } = await load("sites/main/js/page/whose.js");
const { ENGLISH, linesIn } = await load("shared/agents/listener.js");
const catalogue = await readJson(inRoot("shared", "catalogue", "catalogue.json"));

const WITH_GUIDE = ["de", "fr", "it", "pl", "pt", "ro", "tr"];
const CODES = [...WITH_GUIDE, "ar", "bn", "gu", "pa", "ta", "ur"];
const languages = await Promise.all(
  CODES.map(async (code) => {
    const { default: file } = await load(`sites/main/js/page/hers/${code}.js`);
    const guide = WITH_GUIDE.includes(code) ? (await load(`sites/main/js/languages/${code}.js`)).default : null;
    return { file, ...inBoth(code, file, guide, catalogue.questions, await linesIn(code)) };
  }),
);

const FORECAST = t`It is what happened to other people, not a forecast for you.`;
/** Urdu spells these two, because a number of people stands right before them. */
const SPELLED = /پانچ سے پندرہ/;
/** The numbers in a text, smallest first. Some languages say the hundred before the twelve. */
const numbersIn = (text) =>
  (text.replace(SPELLED, "5 15").match(/\d+/g) ?? []).map(Number).sort((one, other) => one - other);
/** What may stand in letters of ours in a language that has its own: short names that people see here. */
const KNOWN_WORDS = /\b(?:AI|COPD|NHS|GP|Samaritans)\b/g;
/** These are written like the English word. Then the page doesn't say it twice. */
const SAME_WORD = /^(?:it No|de Depression|pt Diabetes)$/;

const NUMBERS = [0, 1, 2, 3, 5, 11, 12, 21, 22, 99, 100];
const ROUGHLY = ["fewer than 1", "more than 99"].map((words) => t(words));
/** The sentences about the others, and about those who lost something. */
const WITH_OTHERS = [
  ...new Set(catalogue.questions.flatMap(({ others = [] }) => others.map(({ text }) => text.replace("{n}", "{1}")))),
  "Afterwards, {1} of 100 people like you could not, or not that well.",
  "Afterwards, {1} of 100 people like you had more.",
];
/** A number that no letter touches. */
const standsAlone = (number) => new RegExp(`(?<![\\p{L}\\p{M}\\d])${number}(?![\\p{L}\\p{M}\\d])`, "u");
/** In Bengali "fewer than 1" has the word for people in it. */
const SPELT_TWICE = /জনের\S* \S+ জন/;
const KNEEL = "could kneel down and get up again with little or no difficulty",
  MORE = "{1} more could, but with more difficulty.";
/** Written by hand: "could" after 1, 2, 5, 22 and "fewer than 1", or for all, and the word for "more" after 1 and the others. */
const AFTER = {
  pa: [["ਸਕਦਾ ਸੀ", "ਸਕਦੇ ਸਨ", "ਸਕਦੇ ਸਨ", "ਸਕਦੇ ਸਨ", "ਸਕਦੇ ਸਨ"]],
  ur: [["سکتا تھا", "سکتے تھے", "سکتے تھے", "سکتے تھے", "سکتے تھے"]],
  bn: [["জন", "জন", "জন", "জন", "মানুষ"]],
  gu: [["શકતા હતા"]],
  ta: [["நபரால்", "பேரால்", "பேரால்", "பேரால்", "பேரால்"]],
  ar: [["استطاعوا"]],
  pl: [
    ["mogła", "mogły", "mogło", "mogły", "mogło"],
    ["jeszcze", "kolejne"],
  ],
  ro: [
    ["putea", "puteau", "puteau", "puteau", "puteau"],
    ["încă", "alți"],
  ],
  pt: [
    ["conseguia", "conseguiam", "conseguiam", "conseguiam", "conseguia"],
    ["mais 1", "outras"],
  ],
  it: [
    ["riusciva", "riuscivano", "riuscivano", "riuscivano", "riusciva"],
    ["altra", "altre"],
  ],
  fr: [
    ["pouvait", "pouvaient", "pouvaient", "pouvaient", "pouvait"],
    ["autre", "autres"],
    ["arrivait", "arrivaient", "arrivaient", "arrivaient", "arrivait"],
  ],
  de: [
    ["konnte", "konnten", "konnten", "konnten", "konnte"],
    ["weitere person", "weitere konnten"],
  ],
  tr: [["kişi"]],
};
/** The numbers after which a verb changes in these languages. */
const CHANGES = { pl: [1, 2, 22], ro: [1], pt: [1], it: [1], fr: [1], de: [1], ta: [1] };
/** Here the number stands behind a word that lets the verb stay as it is, such as "for". */
const SAME_FOR_ALL = /^(?:w przypadku|u|la|a|com|pour|para|bei|ce n'était pas le cas pour) /i;

/** Every sentence that gets a second line, apart from the answer itself: { where, said }. */
function* shortSentences() {
  for (const question of catalogue.questions) {
    const { when, what } = askedOthers(question);
    yield { where: question.id, said: together(when, what) };
    for (const nobody of [t`Nobody was asked about this.`, t`Nobody was asked about these.`])
      for (const closest of [t`The closest question was asked only afterwards:`, t`The closest question:`])
        yield { where: question.id, said: together(nobody, closest, what) };
    if (!question.nowQuestion) continue; // nobody is asked that on the page, so its answers stand on no button
    yield* asked(question.id, question.nowQuestion);
    for (const answer of question.answers ?? []) yield { where: question.id, said: t(answer) };
  }
  for (const [name, { ask, note, list = [], answers = {} }] of Object.entries(catalogue.traits)) {
    if (ask) yield* asked(name, ask);
    for (const words of [...list, ...Object.values(answers)]) yield { where: name, said: t(words) };
    for (const whose of [null, THEM]) {
      const below = noteBelow(name, note, whose);
      if (below) yield { where: name, said: below };
    }
  }
  yield { where: "the joint", said: t`Is it a knee or a hip?` };
  for (const joint of [t`My knee`, t`My hip`]) yield { where: "the joint", said: fromMe(joint, null) };
  yield { where: "about", said: t`Already had the operation? Please answer as it was just before it.` };
  for (const words of ["An AI translated this. No person has checked it.", "The English is the original."])
    yield { where: "who translated it", said: t(words) };
  for (const number of ["999", "111"]) yield { where: "the notice", said: t`Call ${number} now` };
  for (const words of ["talk", "goOn", "stay", "now"]) yield { where: "the notice", said: t(ENGLISH[words]) };
}
function* asked(where, question) {
  const { ask, rest } = inTwo(question);
  yield { where, said: ask };
  if (rest) yield { where, said: rest };
}

/** Every answer that somebody can get, about themselves and about somebody else. */
function* answers(count) {
  for (const question of catalogue.questions) {
    const every = question.traits.reduce(
      (all, trait) =>
        all.flatMap((about) => catalogue.traits[trait].bins.map((value) => ({ ...about, [trait]: value }))),
      [{}],
    );
    for (const about of every) {
      const answer = count.answer(question.id, about);
      for (const chosen of ["everyone", ...answer.steps.keys()])
        for (const whose of [null, THEM, "mum", "husband"]) {
          const said = forWhom(sentences.sayAnswer(question, { ...answer, chosen }), whose);
          yield { where: question.id, said: said.sentence };
          yield {
            where: question.id,
            said: together(
              ...said.others.map(({ text }) => text),
              aboutTrying(question) && NEVER_TRIED,
              said.still,
              forWhom(FORECAST, whose),
            ),
          };
        }
    }
  }
}

let known = null;
/** The same ones, each once. It takes a while to count them, and every language needs them. */
const everyAnswer = () =>
  (known ??= (async () => {
    const world = await World.open(),
      count = await Count.open({ base: "http://main.test/", fetch: world.fetch });
    await Promise.all(catalogue.questions.map(({ id }) => count.table(id)));
    return [...new Map([...answers(count)].map((one) => [`${one.where} ${inEnglish(one.said)}`, one])).values()];
  })());

/** What is wrong with a sentence in this language, or null. */
function faultIn(language, { where, said }) {
  const english = inEnglish(said),
    text = saidIn(language, said);
  const at = `${where}: ${english}\n  ${text}`;
  if (!text) return `${at} is not translated`;
  if (/[{}]|undefined|null|\[object/.test(text)) return `${at} has a hole`;
  if (/ {2}|^ | $/.test(text)) return `${at} has a space too many`;
  if (text === english && !SAME_WORD.test(`${language.code} ${english}`)) return `${at} is still English`;
  if (/[۰-۹٠-٩০-৯੦-੯૦-૯௦-௯]/u.test(text)) return `${at} has digits that not everybody here can read`;
  if (String(numbersIn(text)) !== String(numbersIn(english))) return `${at} has other numbers`;
  if (!WITH_GUIDE.includes(language.code) && /\p{Script=Latin}/u.test(text.replace(KNOWN_WORDS, "")))
    return `${at} has a word in our letters`;
  return null;
}
const faultsIn = (language, all) => [...new Set([...all].map((one) => faultIn(language, one)).filter(Boolean))];

test("there is a file for each of these languages, and no other", async () => {
  const files = await readdir(inRoot("sites", "main", "js", "page", "hers"));
  assert.deepEqual(files.sort(), CODES.map((code) => `${code}.js`).sort());
});

for (const language of languages) {
  const { code, file } = language;

  test(`${code}: every question, every answer on a button and every note is there, with the same numbers`, () => {
    assert.deepEqual(faultsIn(language, shortSentences()).slice(0, 12), []);
  });

  test(
    `${code}: every answer is there, for the visitor and for somebody else, with the same numbers`,
    { skip: NEEDS_DATA },
    async () => {
      const all = await everyAnswer();
      assert.ok(all.length > 2000, String(all.length));
      assert.deepEqual(faultsIn(language, all).slice(0, 12), []);
    },
  );

  test(`${code}: a wish that nobody was asked about is named in the visitor's own words`, () => {
    for (const wishes of [["Qa"], ["Qa", "Qb"], ["Qa", "Qb", "Qc"], ["Qa", "Qb", "Qc", "Qd", "Qe"]]) {
      const { whole } = onlyClosest(wishes),
        text = saidIn(language, whole);
      assert.ok(text, `${inEnglish(whole)} is not translated`);
      assert.deepEqual(text.match(/Q[a-e]/g), inEnglish(whole).match(/Q[a-e]/g), text);
      assert.deepEqual(numbersIn(text), numbersIn(inEnglish(whole)));
    }
  });

  test(`${code}: every whole sentence is well put together, whatever the number`, () => {
    const say = (english, ...gaps) => saidIn(language, t(english, ...gaps));
    for (const number of [...NUMBERS, ...ROUGHLY]) {
      const inHers = typeof number === "number" ? String(number) : saidIn(language, number);
      const wrong = (text) =>
        /[{}]|undefined| {2}|^ | $| [.,।۔]/.test(text) || !standsAlone(inHers).test(text) || SPELT_TWICE.test(text);
      for (const english of WITH_OTHERS) assert.ok(!wrong(say(english, number)), say(english, number));
      for (const question of catalogue.questions)
        for (const english of ["people like you", "people"].map(
          (who) => `About six months after {1}, {2} of 100 ${who} {3}.`,
        )) {
          const text = say(english, t(`a new ${question.joint}`), number, t(question.can, number));
          assert.ok(!wrong(text), text);
          const { sentences } = language;
          assert.match(
            sentences[english][`a new ${question.joint}`],
            /(?:\s|^)\{3\}(?![\p{L}\p{M}])/u,
            "a word has grown",
          );
        }
    }
    for (const english of WITH_OTHERS)
      for (const number of CHANGES[code] ?? [])
        if (!SAME_FOR_ALL.test(say(english, 5)))
          assert.notEqual(
            say(english, number).replace(String(number), ""),
            say(english, 5).replace("5", ""),
            `${english} with ${number}`,
          );
  });

  test(`${code}: the words after a number have the form that it asks for`, () => {
    const all = [1, 2, 5, 22, t("fewer than 1")],
      kneel = (number) =>
        t("About six months after {1}, {2} of 100 people {3}.", t("a new knee"), number, t(KNEEL, number)),
      more = (number) => t(MORE, typeof number === "number" ? number : t("{1} of {2}", number, 100));
    const [words, others = [], ofMore = words] = AFTER[code];
    all.forEach((number, i) => {
      const said = saidIn(language, kneel(number)),
        saidOfMore = saidIn(language, more(number)).toLowerCase();
      for (const [text, forms] of [
        [said, words],
        [saidOfMore, ofMore],
      ])
        for (const form of forms) assert.equal(standsAlone(form).test(text), form === (forms[i] ?? forms[0]), text);
      // "Fewer than 1 of 100 more could" is no good sentence in these languages.
      for (const other of others)
        assert.equal(standsAlone(other).test(saidOfMore), i < 4 && other === others[i && 1], saidOfMore);
    });
  });

  test(`${code}: the words for somebody else fit their sentence`, () => {
    const all = Object.values(language.sentences).flatMap((one) =>
      typeof one === "string" ? one : Object.values(one),
    );
    for (const words of Object.keys(language.forWhom))
      assert.ok(
        all.some((one) => one.includes(words)),
        `no sentence has "${words}"`,
      );
  });

  test(`${code}: a line has the gaps of its sentence, and nothing between two brackets`, () => {
    const gapsIn = (text) => [...new Set(text.match(/\{\d+\}/g))].sort();
    for (const [english, words] of Object.entries(file.sentences)) {
      for (const [form, text] of typeof words === "string" ? [["other", words]] : Object.entries(words)) {
        const own = form.startsWith("a new ") ? ["{1}"] : []; // it has a line for each joint, so the joint needs no gap
        assert.deepEqual([...new Set([...own, ...gapsIn(text)])].sort(), gapsIn(english), `${english}\n${text}`);
        assert.doesNotMatch(text, /[[\]]|—|!$/, text);
      }
    }
  });
}

test("the page knows the language of somebody's first words", () => {
  for (const [code, messages] of Object.entries(FIRST_WORDS)) {
    assert.ok(messages.length >= 6, code);
    for (const words of messages) assert.equal(herLanguage(words), code, words);
  }
  assert.deepEqual(Object.keys(FIRST_WORDS).sort(), [...CODES].sort());
});

test("English with a name, a place or one word of another language stays English", () => {
  for (const words of IN_ENGLISH) assert.equal(herLanguage(words), null, words);
});

test("a language that has no file gets no second line, and never that of its neighbour", () => {
  for (const words of IN_OTHERS) assert.equal(herLanguage(words), null, words);
});
