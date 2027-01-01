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
/** The numbers in a text, smallest first. Some languages say the hundred before the twelve. */
const numbersIn = (text) => (text.match(/\d+/g) ?? []).map(Number).sort((one, other) => one - other);
/** What may stand in letters of ours in a language that has its own: short names that people see here. */
const KNOWN_WORDS = /\b(?:AI|COPD|NHS|GP|Samaritans)\b/g;
/** These are written like the English word. Then the page doesn't say it twice. */
const SAME_WORD = /^(?:it No|de Depression|pt Diabetes)$/;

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
