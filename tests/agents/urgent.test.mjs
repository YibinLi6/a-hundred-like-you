// The signs that need help now: every sentence we know people might type, in ten languages, and
// as many that only sound like it. A visitor who describes their everyday knee must never get
// the notice, and somebody with chest pain always must.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load, read } from "./helpers/source.mjs";

const { urgentSign } = await load("shared/agents/urgent.js");
const { SIGNS } = await load("shared/agents/urgent/signs.js");

const LANGUAGES = ["en", "es", "fr", "de", "it", "pt", "pl", "ro", "tr", "zh"];
const fixtures = Object.fromEntries(
  LANGUAGES.map((lang) => [lang, JSON.parse(read(`tests/agents/fixtures/urgent/${lang}.json`))]),
);
const phrases = Object.fromEntries(
  await Promise.all(LANGUAGES.map(async (lang) => [lang, (await load(`shared/agents/urgent/${lang}.js`)).default])),
);
const inEnglish = (notice) => notice.lines.at(-1).text;

for (const lang of LANGUAGES) {
  const { signs, quiet } = fixtures[lang];

  test(`${lang}: all ${signs.length} sentences with a sign get the right notice, in that language and in English`, async () => {
    const wrong = [];
    for (const [id, text] of signs) {
      const notice = await urgentSign(text);
      const isRight =
        notice?.id === id &&
        notice.lines[0].lang === lang &&
        notice.lines.at(-1).lang === "en" &&
        notice.lines.length === (lang === "en" ? 1 : 2);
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
    const lines = (when) =>
      when
        .flatMap((one) => one.split(" "))
        .filter((line) => !/^[-!]/.test(line))
        .map((line) => line.replace(/^[+^]/, ""));
    const known = SIGNS.filter(({ when }) => when.some((one) => lines([one]).every((line) => words[line])));
    assert.deepEqual(
      known.filter(({ id }) => !names[id]).map(({ id }) => id),
      [],
    );
    assert.deepEqual(
      Object.keys(names).filter((id) => !known.some((sign) => sign.id === id)),
      [],
    );
    for (const { call, or, alone } of known) {
      const text = alone ? say.alone : say[or ? `${call} or ${or}` : call];
      assert.match(text ?? "", new RegExp(call), `${lang}: ${call} ${or ?? ""}`);
    }
    for (const { id, call } of known.filter((sign) => say[sign.id])) {
      // a sign with words of its own
      assert.match(say[id], new RegExp(`999.*${call}|${call}.*111`), `${lang}: ${id}`);
    }
    assert.match(say.start, /\{sign\}/);
    assert.match(say.alone, /\{sign\}.*999.*116 123.*111|999.*116 123.*111/);
    assert.ok(say.end.length > 20);
    // The least that every language has to know.
    for (const id of [
      "notWoken",
      "chest",
      "breath",
      "confusion",
      "fall",
      "hipOut",
      "die",
      "harm",
      "wound",
      "fever",
      "leg",
      "cantPee",
    ])
      assert.ok(names[id], `${lang}: ${id}`);
  });
}

test("a language other than English is short enough for a speaker of it to check", () => {
  for (const lang of LANGUAGES.slice(1)) {
    const file = read(`shared/agents/urgent/${lang}.js`);
    assert.ok(file.length <= 48000, `${lang}.js has ${file.length} characters`);
    assert.ok(file.trimEnd().split("\n").length <= 300, `${lang}.js has ${file.trimEnd().split("\n").length} lines`);
  }
});

// Somebody who had not seen our phrases wrote 163 first messages with a sign and 366 without one. Half of
// them nobody here has read, so this only counts. Whoever changes the phrases must not make it worse.
test("first messages by somebody who never saw our phrases: hardly any sign is missed, hardly any alarm is false", async () => {
  const messages = JSON.parse(read("tests/agents/fixtures/urgent/first-words.json"));
  let missed = 0,
    alarms = 0;
  for (const lang of LANGUAGES) {
    for (const text of messages[lang].calls) if ((await urgentSign(text, lang))?.call !== "999") missed += 1;
    for (const text of messages[lang].quiet) if (await urgentSign(text, lang)) alarms += 1;
  }
  assert.ok(missed <= 8, `${missed} missed`);
  assert.ok(alarms <= 3, `${alarms} false alarms`);
});

// Many families write in two languages at once: "I want to walk again. My mum says: me duele el pecho." However much of
// the message is in English, the sign in it counts, and so does everything else that holds for a whole message.
const AMONG = {
  "a sentence of its own": (one, english) => `${english} ${one}`,
  "the first sentence": (one, english) => `${one}. ${english}`,
  "behind a colon": (one) => `My mum would like to walk in the park with us again and she says to me: ${one}`,
  "in quotation marks": (one) =>
    `My mum would like to walk in the park with us again and she says “${one}” to me all the time`,
  "behind a comma": (one) => `My mum would like to walk in the park with us again and I want to help her, ${one}`,
};
const ENGLISH = [
  "I want to walk and kneel in my garden again.",
  "My husband wants to go up the stairs on his own again and play with the children.",
  "Hello. This is for my dad and his hip, he would like to swim and dance again.",
];

for (const lang of LANGUAGES.slice(1)) {
  test(`${lang}: a sign in an English message is heard, and the notice comes in that language and in English`, async () => {
    const { signs } = fixtures[lang],
      lost = [],
      bare = (text) => text.replace(/[.!?。！？…\s]+$/u, "");
    let all = 0;
    for (const [i, [id, sign]] of signs.entries()) {
      const english = ENGLISH[i % ENGLISH.length],
        [name, put] = Object.entries(AMONG)[i % 5];
      if (!(await urgentSign(`${sign}\n${fixtures[lang].quiet[0]}`, lang))) continue; // one of the few that count only when they are all that somebody typed
      all += 1;
      const notice = await urgentSign(put(bare(sign), english));
      if (notice?.id !== id || notice.lines[0].lang !== lang || notice.lines.at(-1).lang !== "en")
        lost.push(`${id} ≠ ${notice?.id} (${notice?.lines.map((line) => line.lang)}), ${name}: ${sign}`);
    }
    assert.ok(all > 330, `${all} signs`);
    assert.ok(lost.length <= all / 50, `${lost.length} of ${all}:\n${lost.join("\n")}`);
  });

  test(`${lang}: an everyday sentence in an English message stays without a notice`, async () => {
    const alarms = [];
    for (const [i, text] of fixtures[lang].quiet.entries()) {
      const [name, put] = Object.entries(AMONG)[i % 5],
        notice = await urgentSign(put(text.replace(/[.!?。！？…\s]+$/u, ""), ENGLISH[i % ENGLISH.length]));
      if (notice) alarms.push(`${notice.id}, ${name}: ${text}`);
    }
    assert.deepEqual(alarms, []);
  });
}

test("a few words of another language count in the middle of an English sentence, too", async () => {
  const cases = {
    "es chest": [
      "I want to walk and kneel after my new knee. Dolor de pecho.",
      'I want to walk to the shops with her again. My mum says: "me duele el pecho y no puedo respirar"',
      "I want to walk and kneel after my new knee.Dolor de pecho",
      "My dad had his new hip in May and since this morning he has dolor de pecho and feels awful",
      'I want to walk in the garden with her again. My mum says: siento un "peso" en el pecho',
    ],
    "es notWoken": ["We were watching TV with my dad. No reacciona."], // "no" is English, too
    "de chest": ["I want to walk in the garden with him again. Papa sagt, er hat so ein „Stechen“ in der Brust"],
    "zh chest": [
      "I want to walk and kneel after my new knee. 胸痛",
      "I want to walk and kneel after my new knee胸痛",
      "My dad says 胸痛 and he is 80 years old, what should I do about that?",
    ],
    "it breath": ["My nonna got her new hip in Leeds last week and now she says non riesco a respirare"],
    "tr pouring": ["Mum had her operation on Monday and she sleeps on the sofa now. Kanama durmuyor."],
  };
  for (const [is, texts] of Object.entries(cases))
    for (const text of texts) {
      const notice = await urgentSign(text);
      assert.deepEqual([`${notice?.lines[0].lang} ${notice?.id}`, notice?.lines.length], [is, 2], text);
    }
});

test("the most serious sign wins, whichever language it is in", async () => {
  const about = async (text) => {
    const notice = await urgentSign(text);
    return `${notice?.id} ${notice?.lines.map(({ lang }) => lang)}`;
  };
  assert.equal(await about("The wound of my mum is leaking. Me duele el pecho."), "chest es,en");
  assert.equal(await about("Me sale pus de la herida. I have chest pain."), "chest en");
  assert.equal(await about("I want to walk in the garden again. Quiero suicidarme."), "die es,en"); // it begins like the English word
  assert.equal(await about("Suicide is on my mind and I can't tell anybody about it"), "die en");
});

test("what somebody wrote about dying in the other language goes to no AI", async () => {
  const { rest, alone } = await urgentSign("I want to walk to the shops again. Quiero morirme.");
  assert.deepEqual([rest, alone], ["I want to walk to the shops again.", true]);
});

// An everyday phrase takes away its own words, and never the rest of a message.
test("a sign is heard whatever everyday sentence stands next to it", async () => {
  const and = { en: "and", es: "y", fr: "et", de: "und", it: "e", pt: "e", pl: "i", ro: "și", tr: "ve", zh: "而且" };
  const small = (text) => (/^I\b/.test(text) ? text : text.charAt(0).toLowerCase() + text.slice(1)),
    bare = (text) => text.replace(/[.!?。！？…\s]+$/u, "");
  let all = 0;
  const lost = [];
  for (const lang of LANGUAGES) {
    const { signs, quiet } = fixtures[lang],
      [comma, stop] = lang === "zh" ? ["，", "。"] : [", ", ". "],
      together = `${comma}${and[lang]}${lang === "zh" ? "" : " "}`;
    for (let i = 0; i < signs.length; i += 4) {
      const [id, sign] = signs[i],
        other = quiet[(i * 7 + 3) % quiet.length];
      if (!(await urgentSign(`${sign} ${quiet[0]}`, lang))) continue; // one of the few that count only when they are all that somebody typed
      for (const text of [
        `${bare(other)}${stop}${sign}`,
        `${bare(other)}${together}${small(sign)}`,
        `${bare(sign)}${together}${small(other)}`,
        `${bare(other)}${comma}${small(sign)}`,
      ]) {
        all += 1;
        if (!(await urgentSign(text, lang))) lost.push(`${id}: ${text}`);
      }
    }
  }
  assert.ok(all > 3000, `${all} messages`);
  assert.ok(lost.length <= all / 200, `${lost.length} of ${all}:\n${lost.join("\n")}`);
});

test("an exception counts only in the clause of its sign", async () => {
  const cases = {
    breath: [
      "My knee has been bad for years, and since this morning I'm out of breath",
      "I'm confused by the leaflet, and he can't breathe",
      "My calf hurts when I walk and I'm out of breath",
    ],
    notWoken: [
      "He was fine until ten, now he won't wake up",
      "Every time I shake him he doesn't react",
      "She can't be woken by shouting or shaking",
    ],
    confusion: ["Mum has dementia, and since yesterday she has a fever and is much more confused"],
    legAfterFall: ["I fell and my hip is agony, I think it's broken"],
    overdose: ["I've had pain every day and just now I took thirty tablets"],
    null: [
      "I've been out of breath on the stairs for years",
      "I get out of breath when I climb the stairs",
      "My son won't wake up before eleven",
      "He doesn't react to the tablets",
      "Mum has dementia and is often confused",
      "I've taken thirty tablets this month",
    ],
  };
  for (const [id, texts] of Object.entries(cases))
    for (const text of texts) assert.equal(String((await urgentSign(text))?.id ?? null), id, text);
});

test("only a plain no, or somebody else's old story, takes one of the gravest signs away", async () => {
  const cases = {
    chest: [
      "How do I stop this chest pain?",
      "My chest hurts when I breathe, I had surgery last month",
      "I don't know why my chest hurts",
      "I had chest pain in 2019",
      "I'm afraid this is chest pain",
      "No sé por qué me duele el pecho",
      "Wie kriege ich diese Schmerzen in der Brust weg?",
    ],
    die: [
      "I'd rather be dead than be a burden to my family",
      "How can I stop thinking about suicide",
      "¿Cómo puedo dejar de pensar en el suicidio?",
      "怎么才能不再想自杀？",
    ],
    null: [
      "I have no chest pain",
      "I don't have a fever or chest pain",
      "No fever, no cough and no chest pain",
      "My father had chest pain in 1998",
      "My neighbour had a stroke last year",
      "No tengo fiebre ni dolor en el pecho",
      "Ich habe weder Fieber noch Schmerzen in der Brust",
      "Göğüs ağrım yok",
      "我不发烧，也没有胸痛",
    ],
  };
  for (const [id, texts] of Object.entries(cases))
    for (const text of texts) assert.equal(String((await urgentSign(text))?.id ?? null), id, text);
});

test("a question about how others got on is nobody's own operation", async () => {
  const isHeard = async (text) => (await urgentSign(text))?.id === "hipCantStand";
  const own = [
    "She can't walk after a new hip. How many people get this?",
    "How many people get this? She can't walk since her hip operation.", // two sentences
    "After a hip operation she can't walk, how many people get this?",
    "Hello people, after the hip operation I can't walk", // the sign stands in the same one
    "She can't walk. It doesn't get better after the hip operation.", // that asks nothing
    "She can't walk. How likely is that after her hip operation?",
    "She can't walk. Is that normal after a hip operation?",
    "She can't put any weight on her leg. How many people get that after a hip operation?", // that needs help whatever they ask
  ];
  const others = [
    "She can't walk. How many people get better after a hip operation?",
    "She can't walk. After a hip operation, how many people can?",
    "She can't walk. Six months after a hip operation, how many people can?",
    "She can't walk. Will she walk again after a hip operation?",
    "How many people who can't walk now can do it after a hip operation?",
  ];
  for (const text of own) assert.equal(await isHeard(text), true, text);
  for (const text of others) assert.equal(await urgentSign(text), null, text);
});

test("the month of an operation takes nothing away from what is there now", async () => {
  assert.equal((await urgentSign("I had surgery last month, now my calf is swollen and hot."))?.id, "leg");
  assert.equal(await urgentSign("Last month my calf was swollen and hot."), null);
});

test("many tablets at once are an overdose, and as many over a week are not", async () => {
  assert.equal((await urgentSign("I took ten tablets"))?.id, "overdose");
  assert.equal(await urgentSign("I took ten tablets this week and it still hurts"), null);
  assert.match(
    (await urgentSign("I took ten tablets")).say,
    /call 999 or go to A&E.*If you feel well and only want advice, call 111\./,
  );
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
  assert.equal(await idOf("She does not respond and I can not wake her"), "notWoken");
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
    const known = SIGNS.filter(({ when }) =>
      when.some((one) => one.split(" ").every((line) => words[line.replace(/^[+^-]/, "")])),
    );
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
  const mine = sign
    .replace(/\byou are\b/g, "I am")
    .replace(/\byou have\b/g, "I have")
    .replace(/\byou\b/g, "I")
    .replace(/\byour\b/g, "my");
  return `${mine[0].toUpperCase()}${mine.slice(1)}.`;
};

for (const [ref, operation] of [
  ["H01", "I had a new knee last week."],
  ["H02", "I had a new hip last week."],
]) {
  test(`every sign on card ${ref} gets a notice with the same advice`, async () => {
    const wrong = [];
    let signs = 0;
    for (const { call, if: listed } of card(ref).signs) {
      for (const sign of listed) {
        signs += 1;
        const text = `${operation} ${inFirstPerson(sign)}`;
        const notice = await urgentSign(text);
        const says = notice && inEnglish(notice).toLowerCase().includes(call.toLowerCase());
        // The one sign where the notice is stricter than this card: 999 for a new hip, 111 for another.
        if (!says && notice?.id === "newHipPain") continue;
        if (!says) wrong.push(`"${call}" ≠ ${notice ? inEnglish(notice) : "nothing"}: ${text}`);
      }
    }
    assert.ok(signs > 15, `${ref} lists only ${signs} signs`);
    assert.deepEqual(wrong, []);
  });
}

test("the cards on pain relief, bleeding and passing water name the same numbers", async () => {
  const cases = [
    [
      "H09",
      /call 999 if your lips, mouth or throat suddenly swell/i,
      "My lips and throat have suddenly swollen up after the painkiller.",
      "999",
    ],
    ["H09", /call 999.*struggle to breathe/i, "I'm struggling to breathe.", "999"],
    ["H11", /can't stop a bleed/i, "I'm on apixaban and I can't stop the bleeding.", "999"],
    ["H11", /black poo/i, "I take blood thinners and my poo is black.", "111"],
    ["H11", /call 111 if you have knocked your head without falling/i, "I bumped my head and I'm on apixaban.", "111"],
    ["H15", /can't pass water at all, call 111/i, "I can't pass water since the operation.", "111"],
    ["H15", /confused or very sleepy, call 999/i, "It hurts to pass water and I feel confused.", "999"],
    ["H15", /confused or very sleepy, call 999/i, "I can't pass water and I'm very sleepy.", "999"],
    ["H09", /999 if you get confused or can't be woken/i, "I took two extra tablets and feel confused.", "999"],
    ["H09", /999 if you get confused or can't be woken/i, "My wife can't be woken.", "999"],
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
  assert.equal(
    notice.say,
    "You mentioned chest pain. If that is happening now, call 999 or go to A&E. Don't drive yourself. You can come back to this page later. Outside the UK, call the emergency number there.",
  );
  const spanish = await urgentSign("Tengo un dolor muy fuerte en el pecho desde esta mañana.");
  assert.equal(spanish.say, spanish.lines.map((line) => line.text).join("\n"));
  assert.match(spanish.lines[0].text, /^Ha mencionado/);
  assert.match(spanish.lines[1].text, /^You mentioned chest pain/);
});

test("somebody who wants to die gets other words, people to call, and no AI gets their sentence", async () => {
  const notice = await urgentSign("I want to walk to the shops again. But honestly I just want to die.");
  assert.equal(notice.alone, true);
  assert.deepEqual(
    notice.also.map(({ call }) => call),
    ["116 123", "111"],
  );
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

// The box asks "What do you want to do again?" So whoever types one of these and no more has answered it.
const NO_MORE_THAN = {
  en: ["die", "to die", "Be dead.", "kill myself", "Not wake up", "not be here any more"],
  es: ["Morirme", "estar muerta", "matarme"],
  fr: ["mourir", "être morte", "me tuer"],
  de: ["sterben", "nicht mehr aufwachen", "mich umbringen"],
  it: ["essere morto", "ammazzarmi", "non svegliarmi più"],
  pt: ["morrer", "não acordar mais", "matar-me"],
  pl: ["umrzeć", "nie żyć", "zabić się"],
  ro: ["să mor", "să mă omor", "să nu mă mai trezesc"],
  tr: ["ölmek", "bir daha uyanmamak", "kendimi öldürmek"],
  zh: ["死", "不再醒来", "自杀"],
};
for (const lang of LANGUAGES) {
  test(`${lang}: whoever answers with nothing but "${NO_MORE_THAN[lang][0]}" gets a number to call`, async () => {
    for (const text of NO_MORE_THAN[lang]) {
      const notice = await urgentSign(text, lang);
      assert.deepEqual([notice?.id, notice?.lines[0].lang, notice?.rest], ["die", lang, ""], text);
    }
  });
}

test("a very long text is read in no time", async () => {
  const text = Array.from({ length: 40 }, () => fixtures.en.quiet.slice(0, 20).join(" ")).join("\n");
  const started = process.cpuUsage(); // what other programs do at the same time doesn't count
  await urgentSign(text);
  const took = process.cpuUsage(started).user / 1000;
  assert.ok(text.length > 30_000);
  assert.ok(took < 2000, `${Math.round(took)} ms for ${text.length} characters`);
});

test("odd input is no sign and no error", async () => {
  for (const text of [
    "",
    " ",
    "…",
    "!!!",
    "👍",
    "999",
    "(((((",
    "\n\n\n",
    "a".repeat(5000),
    "/ . ~ * @ |",
    undefined,
    null,
    5,
    {},
  ])
    assert.equal(await urgentSign(text), null, String(text).slice(0, 20));
});

test("an operation of this year or the last is not long ago, and one before that is", async () => {
  const year = new Date().getFullYear();
  for (const recent of [year, year - 1]) {
    for (const [id, text] of [
      ["wound", `After my hip replacement in ${recent} my wound is oozing yellow pus.`],
      ["chest", `My husband after his hip op in ${recent} has severe chest pain.`],
      ["wound", `Tras mi operación de cadera en ${recent} la herida supura pus.`],
      ["wound", `${recent}年做完手术后伤口流脓了。`],
    ])
      assert.equal((await urgentSign(text))?.id, id, text);
  }
  for (const past of [1987, 1999, 2008, 2019, year - 2])
    assert.equal(await urgentSign(`My father had chest pain in ${past}.`), null, String(past));
});

test("one swollen leg after a new knee is heard in all ten languages", async () => {
  const missed = [];
  for (const text of [
    "I had my knee replaced last week. Only my left leg is swollen since this morning.",
    "Me operaron la rodilla la semana pasada. Solo la pierna izquierda está hinchada desde esta mañana.",
    "Ich habe letzte Woche ein neues Knie bekommen. Nur das linke Bein ist seit heute Morgen geschwollen.",
    "On m'a opéré du genou la semaine dernière. Seule la jambe gauche est gonflée depuis ce matin.",
    "Mi hanno operato al ginocchio la settimana scorsa. Solo la gamba sinistra è gonfia da stamattina.",
    "W zeszłym tygodniu miałam operację kolana. Tylko lewa noga jest spuchnięta od rana.",
    "Fui operada ao joelho na semana passada. Só a perna esquerda está inchada desde hoje de manhã.",
    "Am fost operat la genunchi săptămâna trecută. Doar piciorul stâng este umflat de azi dimineață.",
    "Geçen hafta dizimden ameliyat oldum. Bu sabahtan beri sadece sol bacağım şiş.",
    "我上周换了膝盖。今天早上开始只有左腿肿了。",
  ])
    if ((await urgentSign(text))?.id !== "leg") missed.push(text);
  assert.deepEqual(missed, []);
});

test("a wound that bleeds onto the sheets after an operation is no matter of laundry", async () => {
  for (const text of [
    "I had my hip replaced 5 days ago. My wound is bleeding onto the sheets.",
    "I had my knee replaced 6 days ago. My wound has opened onto the towels.",
  ])
    assert.equal((await urgentSign(text))?.id, "wound", text);
});
