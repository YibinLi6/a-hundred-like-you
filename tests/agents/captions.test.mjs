// From what a small model writes to the caption a visitor hears: the answer only, two sentences
// at most, and in another language nothing else than our own sentence. Most texts are real replies.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "./helpers/source.mjs";

const { captionOf, isFull, joined, sentencesOf, startOf } = await load("shared/agents/caption.js");
const { isTranslationOf, toTranslate, translate, withMarks, withoutQuotes } =
  await load("shared/agents/translation.js");
const { fetchChecks } = await load("shared/agents/checks.js");
const { withLinks } = await load("shared/agents/with-links.js");

test("a text is cut into sentences where they end", () => {
  for (const [text, sentences] of [
    ["One. Two! Three? Four", ["One.", "Two!", "Three?", "Four"]],
    ["Ask Dr. Smith about it. Then rest.", ["Ask Dr. Smith about it.", "Then rest."]],
    [
      'I heard "kneel. In my garden" and "sleep". Please keep it.',
      ['I heard "kneel. In my garden" and "sleep".', "Please keep it."],
    ],
    [
      "A lesson helped. [E07] More people could kneel. [E04]",
      ["A lesson helped. [E07]", "More people could kneel. [E04]"],
    ],
    ["[count:hip-socks] of 100 could. That is all.", ["[count:hip-socks] of 100 could.", "That is all."]],
    ["您好。这是第二句！第三句", ["您好。", "这是第二句！", "第三句"]],
    ["First line\nSecond line", ["First line", "Second line"]],
    ["", []],
  ])
    assert.deepEqual(sentencesOf(text), sentences, text);
});

test("a report is cut after so many sentences, and a title that asks and answers counts as one", () => {
  const sleep = "The evidence desk says: Sleep was a little better at 6 [E16].",
    more = "Still struggling? NICE says you should be offered more help [E24].";
  assert.equal(startOf(`${sleep} ${more} ${sleep}`), `${sleep} ${more}`);
  assert.equal(startOf(`${sleep} ${more}`, 1), sleep);
  assert.equal(startOf(`${more} ${sleep}`, 1), more);
  assert.equal(
    startOf("What do you want to do again? If you need help now, call 999. Bye.", 1),
    "What do you want to do again?",
  );
  assert.equal(startOf("Is that all?"), "Is that all?");
  assert.equal(startOf(""), "");
});

test("Chinese sentences stand next to each other, others have a space between them", () => {
  assert.equal(joined(["您好。", "这是第二句。"]), "您好。这是第二句。");
  assert.equal(joined(["One.", "Two."]), "One. Two.");
  assert.equal(joined([]), "");
  assert.equal(joined(["研究咨询台说：", "一次练习有帮助。"]), "研究咨询台说：一次练习有帮助。");
  assert.equal(joined(["", "One.", "", "Two."]), "One. Two.");
});

const DEATHS = "How many people like me will die? Give me a number.";
const CAPTIONS = [
  [
    "the run-up is left out",
    `The page shows: One kneeling lesson helped after a partial new knee; More people could kneel than before. You wrote: "${DEATHS}" Nobody counted that here. Your surgeon can tell you the risk.`,
    DEATHS,
    "Nobody counted that here. Your surgeon can tell you the risk.",
  ],
  ["their question is not sent back", `${DEATHS} Nobody counted that here.`, DEATHS, "Nobody counted that here."],
  [
    "what they wrote may start an answer",
    "You asked for a number, but nobody counted that here.",
    DEATHS,
    "You asked for a number, but nobody counted that here.",
  ],
  ["two sentences are enough", "One. Two. Three. Four.", "", "One. Two."],
  ["a label is no answer", "Answer: Nobody counted that here.", DEATHS, "Nobody counted that here."],
  [
    "our own order is no answer",
    "Tell the visitor this in Spanish: Nadie contó eso aquí.",
    "",
    "Nadie contó eso aquí.",
  ],
  [
    "neither is the name of a tool",
    "website_show_answer: Nobody counted that here.",
    DEATHS,
    "Nobody counted that here.",
  ],
  [
    "a sentence about tools is dropped",
    "I will call website_look now. Nobody counted that here.",
    DEATHS,
    "Nobody counted that here.",
  ],
  [
    "quotation marks around all of it go",
    '"Nobody counted that here. Your surgeon can tell you."',
    DEATHS,
    "Nobody counted that here. Your surgeon can tell you.",
  ],
  ["also behind a few words", 'The tool says: "Nobody counted that here."', DEATHS, "Nobody counted that here."],
  [
    "a quote of theirs keeps its marks",
    'I heard "kneel in my garden". Please keep it if that is right.',
    "I want to kneel in my garden",
    'I heard "kneel in my garden". Please keep it if that is right.',
  ],
  [
    "nobody knows of the data it got",
    "This result shows that the page is about new hips. Nobody counted that here.",
    "",
    "Nobody counted that here.",
  ],
  [
    "two quotes of theirs keep their marks",
    '"he went to get up" and "he cant trust it to stand." Please keep what fits.',
    "",
    '"he went to get up" and "he cant trust it to stand." Please keep what fits.',
  ],
  [
    "a quote inside the quotation stays",
    '"Nobody was asked about "dancing". Walking comes closest."',
    "",
    'Nobody was asked about "dancing". Walking comes closest.',
  ],
  [
    "nor of the orders it got",
    "I can't advise on that, as I was instructed to never say whether to have the operation. I was told not to compare hospitals. Your surgeon can help you.",
    "",
    "I can't advise on that. Your surgeon can help you.",
  ],
  ["run-up alone is better than nothing", "The page shows: three cards.", "", "The page shows: three cards."],
  [
    "the source stays with its sentence",
    "A lesson helped. [E07] It was after a partial new knee. More.",
    "",
    "A lesson helped. [E07] It was after a partial new knee.",
  ],
  ["nothing stays nothing", "", "", ""],
];

for (const [what, written, asked, shown] of CAPTIONS)
  test(`caption: ${what}`, () => assert.equal(captionOf(written, asked), shown));

test("a caption is never longer than a bar can hold", () => {
  const endless = `${"The first weeks are hard for many people, and the stairs are too, ".repeat(20)}so rest.`;
  assert.ok(captionOf(endless).length <= 401);
  assert.match(captionOf(endless), /\.$/);
  const long = `${"word ".repeat(60)}end.`;
  assert.equal(sentencesOf(captionOf(`${long} ${long}`)).length, 1, "the second one has no room");
});

test("the stream can be closed as soon as the caption is whole", () => {
  assert.equal(isFull("One. Two."), false);
  assert.equal(isFull("One. Two. [E0"), false, "a source may still follow");
  assert.equal(isFull("One. Two. And then"), true);
  assert.equal(isFull(`You wrote: "${DEATHS}" One. Two.`, DEATHS), false, "the run-up does not count");
  assert.equal(isFull("x".repeat(901)), true);
});

// --- Whether a translation still says what our sentence said ---------------------------------------

const SOCKS =
  "[count:hip-socks] of 100 people like you could put on their own socks, stockings or tights, about six months after a new hip. That is how it went for others, not what will happen to you.";
const IN_DUTCH =
  "[count:hip-socks] van de 100 mensen zoals u konden hun eigen sokken aantrekken, ongeveer zes maanden na een nieuwe heup.";
const DESK = "The evidence desk says: One kneeling lesson helped after a partial new knee [E07].";
const HEARD = 'I heard "kneel in my garden". Please keep it if that is right.';
const CALL = "Call 999 now, or 111 if you are not sure.";

const RIGHT = [
  [SOCKS, IN_DUTCH],
  [SOCKS, "[count:hip-socks] de cada 100 personas como usted podían ponerse los calcetines unos seis meses después."],
  [DESK, "De informatiepagina zegt: één knielles hielp na een halve nieuwe knie [E07]."],
  [HEARD, 'Ik hoorde "kneel in my garden". Bewaar het als het klopt.'],
  [CALL, "Bel nu 999, of 111 als u het niet zeker weet."],
];
const WRONG = [
  ["no figure left", SOCKS, "Veel mensen zoals u konden hun eigen sokken aantrekken."],
  [
    "the share turned around",
    SOCKS,
    "[count:hip-socks] de cada 100 personas como usted no podían ponerse los calcetines.",
  ],
  ["no longer of a hundred", SOCKS, "[count:hip-socks] mensen zoals u konden hun eigen sokken aantrekken."],
  ["a source that does not exist", SOCKS, `[cant:1] ${IN_DUTCH}`],
  [
    "people like you made of everyone",
    "[everyone:hip-socks] of 100 people could put on their own socks.",
    "[everyone:hip-socks] de cada 100 personas como usted podían ponerse los calcetines.",
  ],
  [
    "people like you made of everyone, in our own words",
    "[everyone:hip-socks] of 100 people could put on their own socks.",
    "[everyone:hip-socks] von 100 Menschen, die Ihnen ähnlich sind, konnten sich die Socken anziehen.",
  ],
  [
    "people like you made of everyone, in our own words",
    "[everyone:hip-socks] of 100 people could put on their own socks.",
    "Su 100 persone simili a lei, [everyone:hip-socks] riuscivano a mettersi i calzini.",
  ],
  [
    "people like you made of everyone, in our own words",
    "[everyone:hip-socks] of 100 people could put on their own socks.",
    "[everyone:hip-socks] na 100 osób, które były w podobnej sytuacji, mogło założyć skarpetki.",
  ],
  [
    "people like you made of everyone, in our own words",
    "[everyone:hip-socks] of 100 people could put on their own socks.",
    "Em 100 pessoas numa situação como a sua, [everyone:hip-socks] conseguiam calçar as meias.",
  ],
  [
    "people like you made of everyone, in our own words",
    "[everyone:hip-socks] of 100 people could put on their own socks.",
    "Sizinle benzer durumda olan 100 kişiden [everyone:hip-socks] kişi çoraplarını giyebiliyordu.",
  ],
  [
    "people like you made of everyone, in our own words",
    "[everyone:hip-socks] of 100 people could put on their own socks.",
    "Size benzeyen 100 kişiden [everyone:hip-socks] kişi çoraplarını giyebiliyordu.",
  ],
  [
    "people like you made of everyone, in our own words",
    "[everyone:hip-socks] of 100 people could put on their own socks.",
    "[everyone:hip-socks] von 100 Menschen, denen es vor der Operation ähnlich ging wie Ihnen, konnten sich die Socken anziehen.",
  ],
  [
    "people like you made of everyone, in our own words",
    "[everyone:hip-socks] of 100 people could put on their own socks.",
    "[everyone:hip-socks] de cada 100 personas que estaban como usted antes de la operación podían ponerse los calcetines.",
  ],
  [
    "people like you made of everyone, in our own words",
    "[everyone:hip-socks] of 100 people could put on their own socks.",
    "Sur 100 personnes qui étaient dans la même situation que vous avant l'opération, [everyone:hip-socks] pouvaient mettre leurs chaussettes.",
  ],
  [
    "people like you made of everyone, in our own words",
    "[everyone:hip-socks] of 100 people could put on their own socks.",
    "Su 100 persone che prima dell'operazione erano in una situazione simile alla sua, [everyone:hip-socks] riuscivano a mettersi i calzini.",
  ],
  [
    "people like you made of everyone, in our own words",
    "[everyone:hip-socks] of 100 people could put on their own socks.",
    "Din 100 de oameni care înainte de operație erau într-o situație asemănătoare cu a dumneavoastră, [everyone:hip-socks] puteau să își pună șosetele.",
  ],
  [
    "people like you made of everyone, in our own words",
    "[everyone:hip-socks] of 100 people could put on their own socks.",
    "手术前情况和您相近的人里，每100人中有[everyone:hip-socks]人能自己穿袜子。",
  ],
  ["no source left", DESK, "Een knielles kan helpen na een nieuwe knie."],
  ["a quote translated", HEARD, 'Ik hoorde "knielen in mijn tuin". Bewaar het als het klopt.'],
  ["still English", SOCKS, SOCKS],
  ["the numbers to call lost", CALL, "Bel nu een ambulance."],
  ["nothing", SOCKS, ""],
];

test("a translation with the same facts stands", () => {
  for (const [ours, theirs] of RIGHT) assert.equal(isTranslationOf(theirs, ours), true, theirs);
});
for (const [what, ours, theirs] of WRONG)
  test(`no translation: ${what}`, () => assert.equal(isTranslationOf(theirs, ours), false));

// Two cards in German are longer than what a guide may say of its own.
test("a long translation comes whole", async () => {
  const ours =
    "Broken sleep is common in the first weeks and should get better with time. Lie the way that feels best, unless your hospital wants you on your back at first [H13]. Getting over a new hip can take several months, and a new knee can take longer. You usually have a check-up about 6 to 12 weeks after the operation [H22].";
  const theirs =
    "Unterbrochener Schlaf ist in den ersten Wochen häufig und sollte mit der Zeit besser werden. Liegen Sie so, wie es sich am besten anfühlt, es sei denn, Ihr Krankenhaus möchte, dass Sie anfangs auf dem Rücken liegen [H13]. Es kann mehrere Monate dauern, sich von einer neuen Hüfte zu erholen, und bei einem neuen Knie kann es länger dauern. Sie haben normalerweise etwa 6 bis 12 Wochen nach der Operation eine Nachuntersuchung [H22].";
  await fetchChecks(theirs);
  const answered = (content) => translate(toTranslate(ours), { name: "German", code: "de" }, async () => ({ content }));
  assert.equal(await answered(theirs), theirs);
  assert.equal(await answered(`${theirs} ${theirs} ${theirs}`), theirs);
});

test("what the visitor said and what stands in brackets is not the guide's own", () => {
  assert.equal(withoutQuotes('He oído "I want to kneel" [E07].').trim().replace(/\s+/g, " "), "He oído .");
});

// --- What of a caption goes to be translated --------------------------------------------------------

const SAYS = "El mostrador de estudios dice:",
  LESSON = "One kneeling lesson helped after a partial new knee [E07].",
  WEEKS = "The NHS says to wait at least 6 weeks after a new hip [H19].";
const NOBODY = "Aquí nadie contó eso, y su cirujano puede decirle más.";

test("only what is English goes to be translated", () => {
  for (const [text, leads, { head = "", english, marks = [], tail = "" }] of [
    [LESSON, [], { english: LESSON }],
    [`${SAYS} ${LESSON}`, [SAYS], { head: SAYS, english: LESSON }],
    [`${NOBODY} ${LESSON}`, [], { head: NOBODY, english: LESSON }],
    [`${LESSON} ${NOBODY}`, [], { english: LESSON, tail: NOBODY }],
    [`${LESSON} ${NOBODY} ${WEEKS}`, [], { english: `${LESSON} [1] ${WEEKS}`, marks: [NOBODY] }],
    [`${SAYS} ${LESSON} ${SAYS} ${WEEKS}`, [SAYS], { head: SAYS, english: `${LESSON} [1] ${WEEKS}`, marks: [SAYS] }],
    [
      'I heard "quiero arrodillarme" and "dormir". Please keep what fits.',
      [],
      { english: "I heard [1] and [2]. Please keep what fits.", marks: ['"quiero arrodillarme"', '"dormir"'] },
    ],
    [`${LESSON} No.`, [], { english: `${LESSON} No.` }], // too short to tell, so it is as the one before
  ])
    assert.deepEqual(toTranslate(text, leads), { head, english, marks, tail }, text);
  for (const text of [NOBODY, `${NOBODY} Sí.`, `${SAYS} ${NOBODY}`])
    assert.equal(toTranslate(text, [SAYS]), null, text);
});

test("what was left out of a translation is put back, and what a model added in brackets goes", () => {
  const open = toTranslate('I heard "quiero arrodillarme" [E07]. Please keep what fits.');
  assert.equal(
    withMarks("He oído [1] [E07]. Quédese con lo que encaje [enlace] [2].", open).replace(/ +(?=\.|$)/g, ""),
    'He oído "quiero arrodillarme" [E07]. Quédese con lo que encaje.',
  );
});

// --- The way to a site that gave no answer ----------------------------------------------------------

test("the first mention of a site leads to its page", () => {
  const links = new Map([["The recovery desk", "https://recovery.example/"]]);
  const said = [
    { type: "text", text: "Nothing was sent to the recovery desk. The recovery desk is one tap away." },
    { type: "card", ref: "H01" },
  ];
  assert.deepEqual(withLinks(said, links), [
    { type: "text", text: "Nothing was sent to " },
    { type: "text", text: "the recovery desk", url: "https://recovery.example/" },
    { type: "text", text: ". The recovery desk is one tap away." },
    { type: "card", ref: "H01" },
  ]);
  assert.deepEqual(withLinks(said, new Map()), said);
  assert.deepEqual(withLinks([{ type: "text", text: "Nobody was asked." }], links), [
    { type: "text", text: "Nobody was asked." },
  ]);
  const names = [{ type: "text", text: "St Mark's (London) did not answer." }];
  assert.equal(
    withLinks(names, new Map([["St Mark's (London)", "https://a.example/"]]))[0].url,
    "https://a.example/",
    "a name may hold any sign",
  );
});

test("a caption begins with a capital, also where the AI has copied half a sentence", () => {
  for (const [said, caption] of [
    ["please call 999 now, or 111 if you are not sure.", "Please call 999 now, or 111 if you are not sure."],
    ["ilk iki hafta ağrı olur.", "İlk iki hafta ağrı olur."],
    ["élan compte.", "Élan compte."],
    ["12 of 100 could.", "12 of 100 could."],
    ["请立即拨打999。", "请立即拨打999。"],
  ])
    assert.equal(captionOf(said), caption);
});

test("a caption never sends somebody to the same number twice", () => {
  for (const [said, caption] of [
    ["please call 111 now, or 111 if you are not sure.", "Please call 111 now."],
    ["Llame al 111 ahora, o al 111 si no está seguro.", "Llame al 111 ahora."],
    ["请现在拨打111，如果不确定请拨打111。", "请现在拨打111。"],
    ["Call 999 now, or 111 if you are not sure.", "Call 999 now, or 111 if you are not sure."],
    ["Call 111, and if nobody answers at 111, call 999.", "Call 111, and if nobody answers at 111, call 999."],
  ])
    assert.equal(captionOf(said), caption);
});
