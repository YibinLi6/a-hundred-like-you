// "What about people my age?" She wrote at the start that she is 74. Once she was shown all four ages and had to look for hers.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load, openVisit, tapAll } from "./helpers/world.mjs";

const { visitActions } = await load("sites/main/js/actions.js");
const { toldAge } = await load("sites/main/js/compare/told-age.js");
const { comparisonAsked } = await load("sites/main/js/route/figures.js");
const { learn } = await load("sites/main/js/sentences.js");

// The question, what they wrote before, and the group of the age that is meant.
const ASKED = [
  [
    "What about people my age?",
    ["74, widow. My knee keeps me awake. Is it worth having it done at my age?"],
    "70 to 79",
  ],
  ["E per gli uomini della mia età?", ["Ho 69 anni e da mesi non riesco più a mettermi le calze da solo."], "60 to 69"],
  ["What about people my age?", ["I'm 82 and I want to kneel"], "80 or over"],
  ["What about people my age?", ["I am seventy-four and live alone"], "70 to 79"],
  ["People my age?", ["I'm a 71 year old widow"], "70 to 79"],
  ["My age?", ["Aged 58. I want to run"], "under 60"],
  ["¿Y la gente de mi edad?", ["Tengo 74 años y quiero arrodillarme"], "70 to 79"],
  ["Et les gens de mon âge ?", ["J’ai 81 ans et je veux jardiner"], "80 or over"],
  ["Und Leute in meinem Alter?", ["Ich bin 67 und möchte wieder knien"], "60 to 69"],
  ["Und Leute in meinem Alter?", ["Ich bin 67 Jahre alt."], "60 to 69"],
  ["E as pessoas da minha idade?", ["Tenho 77 anos e quero ajoelhar-me"], "70 to 79"],
  ["A ludzie w moim wieku?", ["Mam 74 lata i chcę klękać"], "70 to 79"],
  ["Dar oamenii de vârsta mea?", ["Am 72 de ani și vreau să îngenunchez"], "70 to 79"],
  ["Peki benim yaşımdakiler?", ["74 yaşındayım, diz çökmek istiyorum"], "70 to 79"],
  ["Yaşıtlarım nasıl?", ["74 yaşındayım"], "70 to 79"],
  ["我这个年纪的人呢？", ["我74岁，想跪下种花"], "70 to 79"],
  ["我这么大年纪的人呢？", ["今年82岁，膝盖疼"], "80 or over"],
  ["What about men his age?", ["My dad is 83 and wants to climb his stairs. I'm 52."], "80 or over"],
  ["What about people my age?", ["My dad is 83 and wants to climb his stairs. I'm 52."], "under 60"],
  ["What about people my age?", ["My mum was 84 when she had hers. I want to kneel"], null],
  ["What about people her age?", ["My mum is 84 years old"], "80 or over"],
  ["What about people my age?", ["I was a nurse for 40 years. I want to kneel."], null],
  ["What about people my age?", ["I had it done 45 years ago"], null],
  ["What about people my age?", ["I can walk 60 metres"], null],
  ["What about people my age?", ["I'm 60 kilos"], null],
  ["What about people my age?", ["My knee bends to 90 degrees"], null],
  ["What about people my age?", ["They told me 82 of 100. I'm 74."], "70 to 79"],
  ["What about people my age?", ["40 years a nurse, and now this"], null],
  ["What about older people?", ["I'm 74"], null],
  ["And by age?", ["I'm 74"], null],
  ["What about people my age?", ["I want to kneel"], null],
  ["What about people my age?", ["I'm 74", "I'm nearly 85"], null],
  ["What about people my age?", ["My pain score is 74"], null],
  ["Et les autres ?", ["J'ai 81 ans"], null],
  ["What about people my age?", ["I swim, 60 lengths, twice a week"], null],
  ["E per gli uomini della mia età?", ["Mio marito ha 81 anni. Voglio camminare"], null],
  ["What about people my age?", ["I'm 58, my husband's 71"], "under 60"],
];

test("an age that they told counts for people their age, and no other number does", () => {
  for (const [question, before, age] of ASKED) assert.equal(toldAge(question, before), age, `${before} ${question}`);
});

/** Somebody with a figure on the page, who asks this next. */
async function asking(before, question) {
  const { visit } = await openVisit({ words: [before] });
  await visit.finder.learn(before);
  visit.add("knee-kneel");
  tapAll(visit);
  const { show_answer, compare } = Object.fromEntries(visitActions(visit).map(({ name, execute }) => [name, execute]));
  await show_answer({ question: "knee-kneel" });
  visit.say(question);
  await Promise.all([learn(visit.finder.language), visit.finder.learn(question), visit.compared()]);
  return { visit, compare };
}

test("they get their own age first, as if they had named it, and without an age all of them", async () => {
  const told = async (before, question) => {
    const { visit } = await asking(before, question);
    const { by, value, match } = comparisonAsked(visit, ["count:knee-kneel"]);
    return match ?? { [by]: value };
  };
  const [WITH, WITHOUT] = ["74, widow. I want to kneel in my garden again.", "I want to kneel in my garden again."];
  assert.deepEqual(await told(WITH, "What about people my age?"), await told(WITHOUT, "What about people aged 74?"));
  assert.deepEqual(await told(WITH, "What about people my age?"), { age: "70 to 79" });
  assert.deepEqual(await told(WITH, "What about women my age?"), await told(WITHOUT, "What about women aged 74?"));
  assert.deepEqual(await told(WITHOUT, "What about people my age?"), { age: null });
  assert.deepEqual(await told(WITH, "What about older people?"), { age: null });
});

test("so do they in a language in which an AI has to understand the question", async () => {
  const said = async (before) => {
    const { visit, compare } = await asking(before, "E per gli uomini della mia età?");
    return { report: (await compare({ by: "age" })).report, open: visit.comparison.open };
  };
  const { report, open } = await said("Ho 69 anni e da mesi non riesco più a inginocchiarmi.");
  assert.match(report, /\[everyone:knee-kneel:60-to-69\]/);
  assert.doesNotMatch(report, /70-to-79/);
  assert.equal(open.value, "60 to 69");
  assert.match((await said("Da mesi non riesco più a inginocchiarmi.")).report, /60-to-69.*70-to-79/s);
});
