// The signs that need help now: every sentence we know people might type, in ten languages, and
// as many that only sound like it. A visitor who describes their everyday knee must never get
// the notice, and somebody with chest pain always must.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load, read } from "./helpers/source.mjs";

const { urgentSign } = await load("shared/agents/urgent.js");
const { SIGNS } = await load("shared/agents/urgent/signs.js");

const LANGUAGES = ["en", "es", "fr", "de", "it", "pt", "pl", "ro", "tr", "zh"];
const fixtures = Object.fromEntries(LANGUAGES.map((lang) => [lang, JSON.parse(read(`tests/agents/fixtures/urgent/${lang}.json`))]));
const phrases = Object.fromEntries(await Promise.all(LANGUAGES.map(async (lang) => [lang, (await load(`shared/agents/urgent/${lang}.js`)).default])));
const inEnglish = (notice) => notice.lines.at(-1).text;

for (const lang of LANGUAGES) {
  const { signs, quiet } = fixtures[lang];

  test(`${lang}: all ${signs.length} sentences with a sign get the right notice, in that language and in English`, async () => {
    const wrong = [];
    for (const [id, text] of signs) {
      const notice = await urgentSign(text);
      const isRight = notice?.id === id && notice.lines[0].lang === lang && notice.lines.at(-1).lang === "en" && notice.lines.length === (lang === "en" ? 1 : 2);
      if (!isRight) wrong.push(`${id} ≠ ${notice?.id} (${notice?.lines.map((line) => line.lang)}): ${text}`);
    }
    assert.deepEqual(wrong, []);
  });

  test(`${lang}: all ${quiet.length} everyday sentences stay without a notice`, async () => {
    const alarms = [];
    for (const text of quiet) {
      const notice = await urgentSign(text);
      if (notice) alarms.push(`${notice.id}: ${text}`);
    }
    assert.deepEqual(alarms, []);
  });

  test(`${lang}: a sentence with a sign is found among others, and everyday ones stay quiet together`, async () => {
    const [, sign] = signs.find(([id]) => id === "chest");
    assert.equal((await urgentSign(`${quiet[0]}\n${sign}\n${quiet[1]}`))?.id, "chest");
    assert.equal(await urgentSign(quiet.slice(0, 6).join("\n")), null);
  });

  test(`${lang}: every sign it has phrases for has a name, and every notice says whom to call`, () => {
    const { words, names, say } = phrases[lang];
    const lines = (when) => when.flatMap((one) => one.split(" ")).filter((line) => !line.startsWith("-")).map((line) => line.replace("+", ""));
    const known = SIGNS.filter(({ when }) => when.some((one) => lines([one]).every((line) => words[line])));
    assert.deepEqual(known.filter(({ id }) => !names[id]).map(({ id }) => id), []);
    assert.deepEqual(Object.keys(names).filter((id) => !known.some((sign) => sign.id === id)), []);
    for (const { call, or, alone } of known) {
      const text = alone ? say.alone : say[or ? `${call} or ${or}` : call];
      assert.match(text ?? "", new RegExp(call), `${lang}: ${call} ${or ?? ""}`);
    }
    assert.match(say.start, /\{sign\}/);
    assert.match(say.alone, /\{sign\}.*999.*116 123.*111|999.*116 123.*111/);
    assert.ok(say.end.length > 20);
    // The least that every language has to know.
    for (const id of ["chest", "breath", "fall", "hipOut", "die", "harm", "wound", "fever", "leg", "cantPee"]) assert.ok(names[id], `${lang}: ${id}`);
  });
}

test("a language other than English is short enough for a speaker of it to check", () => {
  for (const lang of LANGUAGES.slice(1)) {
    const file = read(`shared/agents/urgent/${lang}.js`);
    assert.ok(file.length <= 16000, `${lang}.js has ${file.length} characters`);
    assert.ok(file.trimEnd().split("\n").length <= 145, `${lang}.js has ${file.trimEnd().split("\n").length} lines`);
  }
});

test("a message too short to tell its language gets the notice in the one that the visitor has used so far", async () => {
  const languageOf = async (text, before) => (await urgentSign(text, before)).lines[0].lang;
  assert.equal(await languageOf("suicidio", "it"), "it");
  assert.equal(await languageOf("suicidio", "es"), "es");
  assert.equal(await languageOf("suicide", "fr"), "fr");
  assert.equal(await languageOf("suicide"), "en");
  assert.equal(await languageOf("Pienso en el suicidio"), "es");
  assert.equal(await languageOf("Penso al suicidio"), "it");
  assert.equal(await languageOf("Penso em suicídio"), "pt");
  assert.equal(await languageOf("chest pain", "es"), "en");
});

test("long forms, slips of the keyboard and short sentences are read as they are meant", async () => {
  const idOf = async (text) => (await urgentSign(text))?.id ?? null;
  // The phrases have the short forms.
  assert.equal(await idOf("He is not breathing any more"), "noBreath");
  assert.equal(await idOf("She does not respond and I can not wake her"), "faint");
  assert.equal(await idOf("I do not want to live any more"), "die");
  // One letter for two, in either.
  assert.equal(await idOf("My husband has stoped breathing"), "noBreath");
  assert.equal(await idOf("Mio marito ha smeso di respirare"), "noBreath");
  assert.equal(await idOf("Can we still go on the holliday"), null);
  // Alone it says something else than next to a painful knee.
  assert.equal(await idOf("I can't go on"), "despair");
  assert.equal(await idOf("My knee is so bad on the stairs. I can't go on"), null);
  // An arm that has long been weak, and one that suddenly is.
  assert.equal(await idOf("I can't lift my left arm very high. I saw the surgeon yesterday."), null);
  assert.equal(await idOf("He was fine at breakfast. Now he can't lift his left arm."), "attack");
  assert.equal(await idOf("My husband had a stroke, and I saw the surgeon yesterday."), null);
  assert.equal(await idOf("My husband had a stroke this morning"), "attack");
});

test("English sentences without a sign stay quiet for every other language too", async () => {
  const { Reading, sentencesIn } = await load("shared/agents/urgent/reading.js");
  const alarms = [];
  for (const lang of LANGUAGES.slice(1)) {
    const { words } = phrases[lang];
    const known = SIGNS.filter(({ when }) => when.some((one) => one.split(" ").every((line) => words[line.replace(/^[+-]/, "")])));
    for (const text of fixtures.en.quiet) {
      for (const sentence of sentencesIn(text)) {
        const reading = new Reading([sentence], words);
        const sign = known.find(({ when }) => when.some((one) => !one.includes(" ") && reading.says(one)));
        if (sign) alarms.push(`${lang} ${sign.id}: ${text}`);
      }
    }
  }
  assert.deepEqual(alarms, []);
});

// --- The cards say the same ---------------------------------------------------------------

const cards = JSON.parse(read("sites/recovery/cards.json"));
const card = (ref) => cards.find((one) => one.ref === ref);
const inFirstPerson = (sign) => {
  const mine = sign.replace(/\byou are\b/g, "I am").replace(/\byou have\b/g, "I have").replace(/\byou\b/g, "I").replace(/\byour\b/g, "my");
  return `${mine[0].toUpperCase()}${mine.slice(1)}.`;
};

for (const [ref, operation] of [["H01", "I had a new knee last week."], ["H02", "I had a new hip last week."]]) {
  test(`every sign on card ${ref} gets a notice with the same advice`, async () => {
    const wrong = [];
    let signs = 0;
    for (const { call, if: listed } of card(ref).signs) {
      for (const sign of listed) {
        signs += 1;
        const text = `${operation} ${inFirstPerson(sign)}`;
        const notice = await urgentSign(text);
        const says = notice && inEnglish(notice).toLowerCase().includes(call.toLowerCase());
        if (!says) wrong.push(`"${call}" ≠ ${notice ? inEnglish(notice) : "nothing"}: ${text}`);
      }
    }
    assert.ok(signs > 15, `${ref} lists only ${signs} signs`);
    assert.deepEqual(wrong, []);
  });
}

test("the cards on pain relief, bleeding and passing water name the same numbers", async () => {
  const cases = [
    ["H09", /call 999 if your lips, mouth or throat suddenly swell/i, "My lips and throat have suddenly swollen up after the painkiller.", "999"],
    ["H09", /call 999.*struggle to breathe/i, "I'm struggling to breathe.", "999"],
    ["H11", /can't stop a bleed/i, "I'm on apixaban and I can't stop the bleeding.", "111"],
    ["H11", /black poo/i, "I take blood thinners and my poo is black.", "111"],
    ["H11", /hit your head/i, "I bumped my head and I'm on apixaban.", "111"],
    ["H15", /can't pass water at all, call 111/i, "I can't pass water since the operation.", "111"],
  ];
  for (const [ref, onCard, text, call] of cases) {
    const { says, limits } = card(ref);
    assert.match(`${says} ${limits}`, onCard, `${ref} no longer says this, so look at the notice too`);
    assert.equal((await urgentSign(text))?.call, call, text);
  }
});

// --- What the notice holds ------------------------------------------------------------------

test("the most serious sign wins, whatever comes first", async () => {
  assert.equal((await urgentSign("The wound is leaking and now I have chest pain.")).id, "chest");
  assert.equal((await urgentSign("My calf is swollen and hot. I can't breathe properly all of a sudden.")).call, "999");
});

test("every notice says what to do outside the UK, and that the page can wait", async () => {
  const notice = await urgentSign("I have chest pain right now.");
  assert.equal(notice.say, "You mentioned chest pain. If that is happening now, call 999 or go to A&E. Don't drive yourself. This page can wait. Outside the UK, call your own emergency number.");
  const spanish = await urgentSign("Tengo un dolor muy fuerte en el pecho desde esta mañana.");
  assert.equal(spanish.say, spanish.lines.map((line) => line.text).join("\n"));
  assert.match(spanish.lines[0].text, /^Ha mencionado/);
  assert.match(spanish.lines[1].text, /^You mentioned chest pain/);
});

test("somebody who wants to die gets other words, people to call, and no AI gets their sentence", async () => {
  const notice = await urgentSign("I want to walk to the shops again. But honestly I just want to die.");
  assert.equal(notice.alone, true);
  assert.deepEqual(notice.also.map(({ call }) => call), ["116 123", "111"]);
  assert.match(notice.say, /Please don't stay alone with this/);
  assert.match(notice.say, /Samaritans on 116 123/);
  assert.doesNotMatch(notice.say, /^You mentioned/);
  assert.equal(notice.rest, "I want to walk to the shops again.");

  assert.equal((await urgentSign("I want to kill myself")).rest, "");
  const body = await urgentSign("I have chest pain. I want to kneel again.");
  assert.deepEqual([body.alone, body.also, body.rest], [false, [], "I have chest pain. I want to kneel again."]);
});

for (const lang of LANGUAGES) {
  test(`${lang}: what is left for an AI holds nothing about dying or self-harm`, async () => {
    const everyday = fixtures[lang].quiet[0];
    for (const [id, text] of fixtures[lang].signs.filter(([sign]) => sign === "die" || sign === "harm")) {
      const { rest } = await urgentSign(`${everyday}\n${text}`);
      assert.equal(rest.includes(text), false, `${id}: ${rest}`);
      assert.equal(rest.startsWith(everyday), true, `${id}: ${rest}`);
    }
  });
}

test("a very long text is read in no time", async () => {
  const text = Array.from({ length: 40 }, () => fixtures.en.quiet.slice(0, 20).join(" ")).join("\n");
  const started = performance.now();
  await urgentSign(text);
  const took = performance.now() - started;
  assert.ok(text.length > 30_000);
  assert.ok(took < 2000, `${Math.round(took)} ms for ${text.length} characters`);
});

test("odd input is no sign and no error", async () => {
  for (const text of ["", " ", "…", "!!!", "👍", "999", "(((((", "\n\n\n", "a".repeat(5000), "/ . ~ * @ |"]) assert.equal(await urgentSign(text), null, JSON.stringify(text.slice(0, 20)));
});
