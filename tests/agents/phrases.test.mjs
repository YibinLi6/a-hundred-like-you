// How phrases of a language are written down: every sign of the notation, with what it finds and what not.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "./helpers/source.mjs";

const { inClauses, Line, long, makeNext, matchesOf, patternOf, plain, quick, shareIn, vocabularyOf } =
  await load("shared/agents/phrases.js");
const { Reading } = await load("shared/agents/urgent/reading.js");

const LINES = {
  medic: "a/the/your doctor/nurse | 999",
  near: "to/the/a/any/please",
  calling: "call/phone …near @medic",
  zhNear: "去/马上",
  zhMedic: "看医生/打999",
};
const finds = (line, text) =>
  new RegExp(
    /\p{Script=Han}/u.test(text) ? patternOf(line, LINES) : `(?<=^| )(?:${patternOf(line, LINES)})(?= |$)`,
    "u",
  ).test(inClauses(text));

for (const [name, line, yes, no] of [
  ["one phrase or the other", "swollen knee | hot", ["My swollen knee hurts.", "It is hot."], ["My knee is swollen."]],
  ["one word or the other", "hot/warm knee", ["a warm knee", "a hot knee"], ["a cold knee"]],
  [
    "any word that begins or ends like this",
    "swell* | *phone",
    ["The swelling went.", "my telephone"],
    ["It is well."],
  ],
  [
    "accents, capitals and apostrophes make no difference",
    "can't | l'opération",
    ["I CANT", "I can’t", "avant l'operation"],
    ["I can"],
  ],
  [
    "up to five words in between, also over a comma",
    "dont … call",
    ["Don't, whatever they say, call.", "Don't call."],
    ["Don't sit there for hours and hours and call."],
  ],
  [
    "one more word, whichever it is",
    "wait _ days",
    ["Wait two days.", "Wait some days."],
    ["Wait days.", "Wait a few days."],
  ],
  ["the phrases of another line", "see @medic", ["See your doctor.", "See a nurse."], ["See your sister."]],
  [
    "words in between that all have to be small ones",
    "dont …near @calling",
    ["Don't phone the doctor.", "Don't please call a doctor."],
    ["Don't drive, call 999.", "Don't wait and call 999."],
  ],
  [
    "the same in Chinese, which has no spaces",
    "不要 …zhNear @zhMedic",
    ["不要马上去看医生。"],
    ["不要开车，打999。", "不要开车打999。"],
  ],
]) {
  test(name, () => {
    for (const text of yes) assert.ok(finds(line, text), text);
    for (const text of no) assert.ok(!finds(line, text), text);
  });
}

test("no gap reaches over the end of a sentence, or over a quiet phrase that was taken out", () => {
  const pattern = new RegExp(patternOf("dont … call"));
  assert.ok(pattern.test("dont drive / call"));
  for (const read of ["dont . call", "dont ~ call"]) assert.ok(!pattern.test(read), read);
});

test("a phrase can be all somebody wrote, with some words before it and with fillers around", () => {
  const isAll = (text, words) => new Reading([text], words).isAll("lost");
  const english = { lost: "what to do | … know what to do", fillers: "ok/so/please" };
  for (const text of [
    "What to do?",
    "OK, so what to do please",
    "I just don't know what to do",
    "So I don't know what to do",
  ])
    assert.ok(isAll(text, english), text);
  for (const text of [
    "What to do about the stairs?",
    "Ask what to do",
    "I went to the shops with my sister and don't know what to do",
  ])
    assert.ok(!isAll(text, english), text);
  const chinese = { lost: "怎么办", fillers: "那/呢" };
  assert.ok(isAll("那怎么办呢？", chinese));
  assert.ok(!isAll("楼梯怎么办？", chinese));
});

test("some words may stand before such a phrase, and small talk only up to a comma", () => {
  const words = {
    lost: "what to do | thanks bye",
    fillers: "ok/please",
    openings: "by the way | one more thing",
    smallTalk: "great/thanks | can i ask something",
  };
  const isAll = (text) => new Reading([text], words).isAll("lost"),
    isSmallTalk = (text) => new Reading([text], words).isSmallTalk;
  for (const text of [
    "By the way what to do?",
    "OK, one more thing: what to do please?",
    "Great, thanks, what to do?",
    "OK great, by the way, what to do?",
    "Can I ask something, what to do?",
    "Thanks, bye",
    "Great, thanks, bye",
  ])
    assert.ok(isAll(text), text);
  for (const text of [
    "Great what to do",
    "What to do by the way",
    "What to do, great",
    "My knee, what to do?",
    "Great, my knee, what to do?",
    "Great, thanks",
  ])
    assert.ok(!isAll(text), text);
  for (const text of ["Great, thanks.", "OK", "OK, can I ask something, please?", "One more thing:"])
    assert.ok(isSmallTalk(text), text);
  for (const text of ["Great knee", "Thanks, my knee", "What to do?", "?"]) assert.ok(!isSmallTalk(text), text);
  const chinese = (text) => new Reading([text], { lost: "怎么办", openings: "那/那么 | 另外" }).isAll("lost");
  assert.ok(chinese("那么，另外怎么办？") && !chinese("膝盖怎么办？"));
});

test("however many small words stand in a row, they are read in no time", () => {
  const words = { lost: "what to do", fillers: "hi/all", openings: "hi all", smallTalk: "hi all | all hi" },
    row = "hi all ".repeat(300),
    start = performance.now();
  assert.ok(new Reading([`${row}what to do`], words).isAll("lost"));
  assert.ok(new Reading([row], words).isSmallTalk && !new Reading([`${row}knee`], words).isSmallTalk);
  assert.ok(performance.now() - start < 2000);
});

test("a comma is kept only where it is asked for", () => {
  assert.equal(plain("Don't drive, call 999."), "dont drive call 999");
  assert.equal(inClauses("Don't drive, call 999."), "dont drive / call 999");
});

// --- A line that makes its pattern for each text ----------------------------------------------------

const TYPED = {
  en: [
    "When can I drive again after a new knee?",
    "My leg is swollen and I can't sleep, is that normal",
    "No chest pain, but I'm out of breath when I climb the stairs.",
    "wobble board any use",
  ],
  es: [
    "¿Cuándo puedo volver a conducir?",
    "Tengo la pierna hinchada y no duermo",
    "Me falta el aire al subir la escalera",
  ],
  fr: ["Quand est-ce que je pourrai reconduire ?", "J'ai la jambe gonflée et je dors mal"],
  de: ["Wann darf ich wieder Auto fahren?", "Mein Bein ist geschwollen, was hilft?"],
  it: ["Quando posso tornare a guidare?", "Ho la gamba gonfia e non dormo"],
  pt: ["Quando posso voltar a conduzir?", "Tenho a perna inchada"],
  pl: ["Kiedy mogę znowu prowadzić samochód?", "Mam spuchniętą nogę i nie śpię"],
  ro: ["Când pot să conduc din nou?", "Am piciorul umflat"],
  tr: ["Ne zaman araba kullanabilirim?", "Bacağım şişti, uyuyamıyorum"],
  zh: ["换了膝盖以后多久可以开车？", "我的腿肿了，睡不着觉", "嗎啡止痛藥要吃多久？開刀後腿腫", "瘀青正常吗"],
};
/** Where a pattern finds something, also inside something it has found: [[from, words, gaps …]]. */
function placesOf(pattern, text) {
  const places = [];
  if (pattern)
    for (let match; (match = pattern.exec(text)); pattern.lastIndex = match.index + 1)
      places.push([match.index, ...match.filter(Boolean)]);
  return places;
}

test("a line finds in every text just what the pattern of all its phrases finds", async () => {
  for (const [code, own] of Object.entries(TYPED)) {
    const texts = [...own, ...TYPED.en].flatMap((text) => [plain(text), inClauses(text)]);
    for (const folder of ["topics", "asks", "urgent"]) {
      const { default: words } = await load(`shared/agents/${folder}/${code}.js`);
      for (const [name, phrases] of Object.entries(words)) {
        for (const line of [phrases].flat().filter((one) => typeof one === "string" && one)) {
          const source = patternOf(line, words),
            whole = new RegExp(/\p{Script=Han}/u.test(source) ? source : `(?<= |^)(?:${source})(?= |$)`, "gu"),
            quick = new Line(line, words);
          for (const text of texts) {
            whole.lastIndex = 0;
            assert.deepEqual(
              placesOf(quick.for(text), text),
              placesOf(whole, text),
              `${folder}/${code}.js, ${name}: ${text}`,
            );
          }
        }
      }
    }
  }
});

test("for that it only makes a pattern of the few phrases whose words are there", () => {
  const line = new Line("sick note | drive/driving … again | swim* | @medic | … behind the wheel", LINES);
  assert.equal(line.for("my dog is brown"), null);
  assert.equal(line.sourceFor("when can i drive a car again"), patternOf("drive/driving … again"));
  assert.equal(line.sourceFor("i was swimming in the sea"), patternOf("swim*"));
  assert.equal(line.sourceFor("ask the nurse"), patternOf("a/the/your doctor/nurse"));
});

test("a long pattern finds what it would find anywhere else, in every text from its start", () => {
  const texts = ["", "a knee, a new knee and 👩‍🦽 a hip", "膝盖和髋", "nothing"],
    sources = ["a (?<new>new )?(?:knee|hip)", "(?:)", "(?=k)|髋|\\p{Emoji_Presentation}", "~+"];
  for (const source of sources) {
    const pattern = quick(new RegExp(source, "gu"));
    for (const text of [...texts, ...texts]) {
      pattern.lastIndex = 3; // left there by whoever used it before
      const [found, all] = [matchesOf(text, pattern), [...text.matchAll(new RegExp(source, "gu"))]].map((some) =>
        some.map(({ 0: words, index, groups }) => ({ words, index, ...groups })),
      );
      assert.deepEqual(found, all, `${source} in "${text}"`);
    }
  }
});

test("a long pattern can be made before it is needed, one at a time and each of them once", () => {
  while (makeNext()); // those of the files that are here already
  const made = [],
    marked = ["knee", "hip"].map((word) =>
      long(Object.assign(new RegExp(word), { [Symbol.search]: () => made.push(word) })),
    );
  assert.deepEqual(
    marked.map(({ source }) => source),
    ["knee", "hip"],
    "it is the same pattern afterwards",
  );
  assert.deepEqual([made.length, makeNext(), made.length, makeNext(), makeNext()], [0, true, 1, true, false]);
  assert.deepEqual(made, ["knee", "hip"]);
});

test("a vocabulary tells how many words of a text it has", () => {
  const known = vocabularyOf(["bandage on/off | swim*", ["the wound"]]);
  assert.deepEqual(
    ["Bandage on or off", "swimming on the bandage", "Verband"].map((text) => shareIn(known, text)),
    [0.75, 1, 0],
  );
});
