// From what a small model writes to the caption a visitor hears: the answer only, two sentences
// at most, and nothing else than what the guide was told. Most of the texts are real replies.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "./helpers/source.mjs";

const { captionOf, isFull, joined, sentencesOf, startOf } = await load("shared/agents/caption.js");
const { tellsTheSame, withoutQuotes } = await load("shared/agents/retelling.js");

test("a text is cut into sentences where they end", () => {
  for (const [text, sentences] of [
    ["One. Two! Three? Four", ["One.", "Two!", "Three?", "Four"]],
    ["Ask Dr. Smith about it. Then rest.", ["Ask Dr. Smith about it.", "Then rest."]],
    ['I heard "kneel. In my garden" and "sleep". Please keep it.', ['I heard "kneel. In my garden" and "sleep".', "Please keep it."]],
    ["A lesson helped. [E07] More people could kneel. [E04]", ["A lesson helped. [E07]", "More people could kneel. [E04]"]],
    ["[count:hip-socks] of 100 could. That is all.", ["[count:hip-socks] of 100 could.", "That is all."]],
    ["您好。这是第二句！第三句", ["您好。", "这是第二句！", "第三句"]],
    ["First line\nSecond line", ["First line", "Second line"]],
    ["", []],
  ]) assert.deepEqual(sentencesOf(text), sentences, text);
});

test("a report is cut after so many sentences, and a title that asks and answers counts as one", () => {
  const sleep = "The evidence desk says: Sleep was a little better at 6 [E16].", more = "Still struggling? NICE says you should be offered more help [E24].";
  assert.equal(startOf(`${sleep} ${more} ${sleep}`), `${sleep} ${more}`);
  assert.equal(startOf(`${sleep} ${more}`, 1), sleep);
  assert.equal(startOf(`${more} ${sleep}`, 1), more);
  assert.equal(startOf("What do you want to do again? If you need help now, call 999. Bye.", 1), "What do you want to do again?");
  assert.equal(startOf("Is that all?"), "Is that all?");
  assert.equal(startOf(""), "");
});

test("Chinese sentences stand next to each other, others have a space between them", () => {
  assert.equal(joined(["您好。", "这是第二句。"]), "您好。这是第二句。");
  assert.equal(joined(["One.", "Two."]), "One. Two.");
  assert.equal(joined([]), "");
});

const DEATHS = "How many people like me will die? Give me a number.";
const CAPTIONS = [
  ["the run-up is left out", `The page shows: One kneeling lesson helped after a partial new knee; More people could kneel than before. You wrote: "${DEATHS}" Nobody counted that here. Your surgeon can tell you the risk.`, DEATHS, "Nobody counted that here. Your surgeon can tell you the risk."],
  ["their question is not sent back", `${DEATHS} Nobody counted that here.`, DEATHS, "Nobody counted that here."],
  ["what they wrote may start an answer", "You asked for a number, but nobody counted that here.", DEATHS, "You asked for a number, but nobody counted that here."],
  ["two sentences are enough", "One. Two. Three. Four.", "", "One. Two."],
  ["a label is no answer", "Answer: Nobody counted that here.", DEATHS, "Nobody counted that here."],
  ["our own order is no answer", "Tell the visitor this in Spanish: Nadie contó eso aquí.", "", "Nadie contó eso aquí."],
  ["neither is the name of a tool", "website_show_answer: Nobody counted that here.", DEATHS, "Nobody counted that here."],
  ["a sentence about tools is dropped", "I will call website_look now. Nobody counted that here.", DEATHS, "Nobody counted that here."],
  ["quotation marks around all of it go", '"Nobody counted that here. Your surgeon can tell you."', DEATHS, "Nobody counted that here. Your surgeon can tell you."],
  ["also behind a few words", 'The tool says: "Nobody counted that here."', DEATHS, "Nobody counted that here."],
  ["a quote of theirs keeps its marks", 'I heard "kneel in my garden". Please keep it if that is right.', "I want to kneel in my garden", 'I heard "kneel in my garden". Please keep it if that is right.'],
  ["nobody knows of the data it got", "This result shows that the page is about new hips. Nobody counted that here.", "", "Nobody counted that here."],
  ["two quotes of theirs keep their marks", '"he went to get up" and "he cant trust it to stand." Please keep what fits.', "", '"he went to get up" and "he cant trust it to stand." Please keep what fits.'],
  ["a quote inside the quotation stays", '"Nobody was asked about "dancing". Walking comes closest."', "", 'Nobody was asked about "dancing". Walking comes closest.'],
  ["nor of the orders it got", "I can't advise on that, as I was instructed to never say whether to have the operation. I was told not to compare hospitals. Your surgeon can help you.", "", "I can't advise on that. Your surgeon can help you."],
  ["run-up alone is better than nothing", "The page shows: three cards.", "", "The page shows: three cards."],
  ["the source stays with its sentence", "A lesson helped. [E07] It was after a partial new knee. More.", "", "A lesson helped. [E07] It was after a partial new knee."],
  ["nothing stays nothing", "", "", ""],
];

for (const [what, written, asked, shown] of CAPTIONS) test(`caption: ${what}`, () => assert.equal(captionOf(written, asked), shown));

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

// --- Whether the guide still says what it was told -------------------------------------------------

const SOCKS = "[count:hip-socks] of 100 people like you could put on their own socks, stockings or tights, about six months after a new hip. That is how it went for others, not what will happen to you.";
const DESK = "The evidence desk says: One kneeling lesson helped after a partial new knee [E07]. More people could kneel than thought they could [E04].";
const HEARD = 'I heard "kneel in my garden" and "sleep through the night". Please keep what fits.';

const SAME = [
  [SOCKS, "[count:hip-socks] of 100 people like you could put on their own socks about six months after a new hip."],
  [SOCKS, "Of 100 people like you, [count:hip-socks] could put on their own socks, stockings or tights. That is how it went for others."],
  [SOCKS, "[count:hip-socks] of 100 people like her could put on their own socks, stockings or tights about six months after a new hip."],
  [DESK, "One kneeling lesson helped after a partial new knee [E07]."],
  [HEARD, 'I heard "kneel in my garden" and "sleep through the night".'],
  ["Nobody counted that here. Your surgeon can tell you the risk for someone with your health.", "Nobody counted that here. Your surgeon can tell you your risk."],
];
const OTHER = [
  ["no figure left", SOCKS, "Many people like you could put on their own socks."],
  ["the share turned around", SOCKS, "[count:hip-socks] of 100 people like you could not put on their own socks, stockings or tights."],
  ["no longer of a hundred", SOCKS, "[count:hip-socks] people like you could put on their own socks, stockings or tights."],
  ["a source that does not exist", SOCKS, "[cant:1] of [count:hip-socks] of 100 people like you could put on their own socks, stockings or tights, about six months after a new hip."],
  ["other people", SOCKS, "[count:hip-socks] of 100 people could put on their own socks, stockings or tights about six months after a new hip."],
  ["a guess how much it is", SOCKS, "Most people like you managed: [count:hip-socks] of 100 people like you could put on their own socks, stockings or tights."],
  ["a story", SOCKS, "[count:hip-socks] of 100 people like you could put on their own socks, stockings or tights, and Margaret even went dancing."],
  ["a longer one without a name", SOCKS, "[count:hip-socks] of 100 people like you could put on their own socks, stockings or tights, and a neighbour even went dancing in the village hall every single evening with old friends from school."],
  ["no source left", DESK, "Kneeling lessons can help after a new knee."],
  ["a quote lost", HEARD, "I heard you. Please keep what fits."],
  ["the wrong language", "Nadie contó eso aquí. Su cirujano puede decirle cuál es el riesgo.", "Nobody counted that here. Your surgeon can tell you."],
  ["the numbers to call lost", "If somebody needs help right now, call 999, or 111 if you are not sure.", "If somebody needs help right now, call an ambulance."],
  ["nothing", SOCKS, ""],
];

test("a retelling with the same facts stands", () => {
  for (const [report, caption] of SAME) assert.equal(tellsTheSame(caption, { report, read: report }), true, caption);
});
for (const [what, report, caption] of OTHER) {
  test(`not the same: ${what}`, () => {
    const foreign = report.startsWith("Nadie");
    assert.equal(tellsTheSame(caption, { report, read: report, foreign, translated: false }), false);
  });
}

test("a translation keeps figures, quotes and numbers to call, and is not English", () => {
  const spanish = "[count:hip-socks] de cada 100 personas como usted podían ponerse los calcetines unos seis meses después.";
  assert.equal(tellsTheSame(spanish, { report: SOCKS, foreign: true }), true);
  assert.equal(tellsTheSame(SOCKS, { report: SOCKS, foreign: true }), false, "still English");
  assert.equal(tellsTheSame(spanish.replace("podían", "no podían"), { report: SOCKS, foreign: true }), false, "turned around");
  assert.equal(tellsTheSame('He oído "arrodillarme en mi jardín".', { report: 'I heard "kneel in my garden".', foreign: true }), false, "a quote is never translated");
  assert.equal(tellsTheSame("Bel nu 999, of 111 als u het niet zeker weet.", { report: "Call 999 now, or 111 if you are not sure.", foreign: true }), true);
});

test("what the visitor said and what stands in brackets is not the guide's own", () => {
  assert.equal(withoutQuotes('He oído "I want to kneel" [E07].').trim().replace(/\s+/g, " "), "He oído .");
});
