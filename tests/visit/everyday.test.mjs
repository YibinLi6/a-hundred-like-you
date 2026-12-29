// Everyday questions and remarks in ten languages, and where each of them leads before any AI is asked. What only
// a surgeon or a doctor can tell never goes to a desk, and what somebody can't do is no question.
//
// fixtures/everyday.json has for each language, after a first message about a knee or a hip:
//   cards     which card has to come first for a question, or "none": then no card may come at all
//   surgeon   for the page's own sentences on what only a surgeon can tell
//   page      for its other sentences
//   wish      for the goals
//   remark    for the goals, or for nothing
//   urgent    for the numbers to call

import assert from "node:assert/strict";
import { test } from "node:test";
import { read } from "../agents/helpers/source.mjs";
import { catalogue, load, openVisit } from "./helpers/world.mjs";

const { prepareFigure } = await load("sites/main/js/route/figures.js");
const { findsGoals, isForADesk } = await load("sites/main/js/route/goals-first.js");
const { knownAnswer } = await load("sites/main/js/route/known-answer.js");
const { toolsWanted } = await load("sites/main/js/route/last-message.js");
const { requestForDesk } = await load("sites/main/js/requests.js");
const { learn, sentencesIn } = await load("sites/main/js/sentences.js");
const { learnAsks } = await load("shared/agents/asks.js");
const { sentencesOf } = await load("shared/agents/caption.js");
const { answersFrom, findCards } = await load("shared/agents/cards.js");
const { learnTopics } = await load("shared/agents/topics.js");
const { urgentSign } = await load("shared/agents/urgent.js");
const { Words } = await load("shared/agents/words.js");

const EVERYDAY = JSON.parse(read("tests/visit/fixtures/everyday.json"));
const CARDS = Object.fromEntries(
  ["evidence", "recovery"].map((desk) => [desk, JSON.parse(read(`sites/${desk}/cards.json`))]),
);
const ALL = Object.values(CARDS).flat();
await Promise.all([
  learnAsks(),
  learnTopics(),
  ...Object.keys(EVERYDAY)
    .filter((code) => code !== "en")
    .map(learn),
]);

// What a desk answers first, as the page tells it: { ref, text }.
function answerAt(desk, request) {
  const words = new Words(catalogue);
  words.hear(request);
  const found = findCards(CARDS[desk], words, { joint: words.jointIn(request) ?? undefined, about: request });
  return answersFrom(found, words, request, { isBrief: true })[0] ?? { ref: "none", text: "" };
}

// What becomes of a message: { kind, ref, text }. kind is one of the names in everyday.json, or "nothing".
async function leadOf(message, { code, first }) {
  if (await urgentSign(message, code)) return { kind: "urgent" };
  const { visit } = await openVisit({ words: [first] });
  visit.matchWords();
  for (const { id } of visit.goals) visit.keep(id);
  visit.say(message);
  await prepareFigure(visit);
  const known = knownAnswer(visit, { named: [], askedAt: new Set(), whichAi: "It costs you nothing." });
  const { nobodyCounted, notOurs } = sentencesIn(code);
  if (known) return { kind: [nobodyCounted, notOurs].includes(known) ? "surgeon" : "page" };
  if (!isForADesk(visit)) return { kind: findsGoals(visit) ? "wish" : "nothing" };
  const desk = toolsWanted(visit).find((tool) => tool in CARDS);
  return desk ? { kind: "cards", ...answerAt(desk, requestForDesk(visit, desk)) } : { kind: "hospital" };
}

const isRight = { wish: ({ kind }) => kind === "wish", remark: ({ kind }) => kind === "wish" || kind === "nothing" };

for (const [code, { first, cards, hip, ...kinds }] of Object.entries(EVERYDAY)) {
  test(`${code}: everyday questions lead to the card that answers them`, async () => {
    const wrong = [];
    for (const list of [{ first, cards }, hip ?? { cards: {} }]) {
      for (const [ref, texts] of Object.entries(list.cards)) {
        for (const text of texts) {
          const found = await leadOf(text, { code, first: list.first }),
            got = found.ref ?? found.kind;
          if (ref === "none" ? /^[HE]\d\d$/.test(got) : got !== ref)
            wrong.push(`"${text}" is for ${ref}, and leads to ${got}`);
        }
      }
    }
    assert.deepEqual(wrong, []);
  });

  test(`${code}: what is for no desk goes to none`, async () => {
    const wrong = [];
    for (const [kind, texts] of Object.entries(kinds)) {
      for (const text of texts) {
        const found = await leadOf(text, { code, first });
        if (!(isRight[kind] ?? ((one) => one.kind === kind))(found))
          wrong.push(`"${text}" is for ${kind}, and leads to ${found.ref ?? found.kind}`);
      }
    }
    assert.deepEqual(wrong, []);
  });
}

// "When may I?" and "How long will it take?" want a time, and it has to come first where the card has one.
const ASKS_WHEN = {
  en: /^(?:when|how (?:long|soon|many days))\b/i,
  es: /^¿(?:cuándo|cuánto (?:tiempo|dura|tard|hay|se tarda)|a los cuántos|desde cuándo)/i,
  fr: /^(?:quand|combien de temps|au bout de)/i,
  de: /^(?:wann|wie lange|ab wann)/i,
  it: /^(?:quando|quanto tempo|quanto dura|per quanto|dopo quanto)/i,
  pt: /^(?:quando|quanto tempo|por quanto|ao fim de)/i,
  pl: /^(?:kiedy|jak długo|po jakim|ile czasu)/i,
  ro: /^(?:când|cât timp|cât durează|după cât)/i,
  tr: /ne zaman|ne kadar|kaç (?:gün|hafta|ay)/i,
  zh: /什么时候|多久|几天|多长时间/,
};
const TIME =
  /\b(?:\d+|several|a few|for) (?:hours?|days?|weeks?|months?|years?)\b|\buntil\b|\bon the day of\b|\bfrom the first steps\b|\bas long as you are told\b/;
// The card has a time, but not for this.
const HAS_NO_TIME = {
  H17: /exerci|ejercicio|锻炼|Übung|eserciz|exercíci|ćwicz|exerciț|egzersiz/i,
  H10: /change|heal|cambia|cura|换药|能好|沾水/i,
  H15: /./,
  H16: /./,
  H04: /./,
  H05: /./,
  H03: /./,
};

test("who asks when hears a time first", async () => {
  const wrong = [];
  for (const [code, { first, cards, hip }] of Object.entries(EVERYDAY)) {
    for (const list of [{ first, cards }, hip ?? { cards: {} }]) {
      for (const [ref, texts] of Object.entries(list.cards)) {
        const card = ALL.find((one) => one.ref === ref);
        for (const text of texts.filter((one) => card && ASKS_WHEN[code].test(one) && !HAS_NO_TIME[ref]?.test(one))) {
          const found = await leadOf(text, { code, first: list.first }),
            [said] = sentencesOf(found.text ?? "");
          if (found.ref === ref && TIME.test(`${card.says} ${card.limits}`) && !TIME.test(said))
            wrong.push(`"${text}" hears first: ${said}`);
        }
      }
    }
  }
  assert.deepEqual(wrong, []);
});
