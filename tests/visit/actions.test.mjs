// What the page's agents can do, and what their tools answer. A report is a whole sentence for
// the visitor. Anything a model should do next stands in "next", never in the report.

import assert from "node:assert/strict";
import { test } from "node:test";
import { read } from "../agents/helpers/source.mjs";
import { load, openVisit, tapAll } from "./helpers/world.mjs";

const { visitActions } = await load("sites/main/js/actions.js");
const { pageState } = await load("sites/main/js/agents.js");
const { learn, sentencesIn } = await load("sites/main/js/sentences.js");
const { referencesIn } = await load("shared/guard/references.js");
const { findStatistics } = await load("shared/guard/statistics.js");
const { callsForHelp } = await load("shared/agents/help.js");
// The first and the last month of the data.
const [FROM, TO] = ["years-from", "years-to"].map((id) => JSON.parse(read("shared/catalogue/facts.json"))[id].text);

const LANGUAGES = ["en", "es", "fr", "de", "it", "pt", "pl", "ro", "tr", "zh"];
for (const code of LANGUAGES) await learn(code);

const KNEE = "I'm 71 and live alone. I want to kneel in my garden again and sleep through the night. Is a new knee worth it?";
const NOTHING = { emergency: "no", joint: "not said", goals: [], unasked: [] };

async function openTools(words, options) {
  const { visit } = await openVisit({ words: [words] });
  return { visit, tools: Object.fromEntries(visitActions(visit, options).map((action) => [action.name, action.execute])) };
}

// --- The goals ------------------------------------------------------------------------------------

test("the goal finder's proposal becomes cards, and the report quotes the visitor", async () => {
  const { visit, tools } = await openTools(KNEE);
  const result = tools.propose_goals({ emergency: "no", joint: "knee", goals: [{ quote: "kneel in my garden", question: "knee-kneel" }, { quote: "sleep through the night", question: "knee-night" }], unasked: [] });
  assert.equal(result.ok, true);
  assert.equal(result.report, 'I heard "kneel in my garden" and "sleep through the night". Whether to have it is for you and your surgeon to decide.');
  assert.deepEqual(visit.goals.map(({ question, state }) => [question, state]), [["knee-kneel", "heard"], ["knee-night", "heard"]]);
});

test("what nobody was asked about is said, with the closest question", async () => {
  const { tools } = await openTools("I'd love to dance at my granddaughter's wedding in June. They say I need a new hip.");
  const { report } = tools.propose_goals({ emergency: "no", joint: "hip", goals: [], unasked: [{ quote: "dance at my granddaughter's wedding", closest: ["hip-walk", "hip-stand"] }] });
  assert.match(report, /^Nobody was asked about "[^"]*dance at my granddaughter's wedding[^"]*"\. The closest question is "[^"]+"\.$/);
});

test("how somebody lives, or when the operation is, is no goal, but help with the socks is one", async () => {
  const { visit, tools } = await openTools("I live on my own. My hip is done in March. My daughter helps me in the bath, and I want to do my own shopping.");
  tools.propose_goals({
    emergency: "no", joint: "hip",
    goals: [{ quote: "My hip is done in March", question: "hip-result" }, { quote: "My daughter helps me in the bath", question: "hip-wash" }, { quote: "do my own shopping", question: "hip-shop" }],
    unasked: [{ quote: "I live on my own", closest: ["hip-shop"] }],
  });
  assert.deepEqual(visit.goals.map(({ question, quote }) => [question, quote]), [["hip-wash", "My daughter helps me in the bath"], ["hip-shop", "do my own shopping"]]);
});

test("without a joint the page asks which one", async () => {
  const { tools } = await openTools("I want to walk the dog again.");
  assert.match(tools.propose_goals({ emergency: "no", joint: "not said", goals: [{ quote: "walk the dog", question: "knee-walk" }], unasked: [] }).report, /Is it about your knee or your hip\?$/);
});

test("without a joint, what only the other joint was asked about is no wish that nobody was asked about", async () => {
  for (const [words, joint] of [["Mum can't get her socks on", "knee"], ["I want to kneel in my garden again", "hip"]]) {
    const { visit, tools } = await openTools(words);
    assert.match(tools.propose_goals(NOTHING).report, /^I heard "[^"]+"\. Is it about your knee or your hip\?$/);
    visit.setJoint(joint);
    assert.equal(visit.goals[0].question, null, "for the other one nobody was");
  }
  const { tools } = await openTools("I want to dance at my granddaughter's wedding");
  assert.match(tools.propose_goals(NOTHING).report, /^Nobody was asked about /);
});

test("a proposal without anything falls back to key words, or says so once and for all", async () => {
  const known = await openTools(KNEE);
  const { by_key_words: byKeyWords, report } = known.tools.propose_goals(NOTHING);
  assert.equal(byKeyWords, true);
  assert.match(report, /^I heard "kneel in my garden again"/);

  const unknown = await openTools("It has been raining all week.");
  const result = unknown.tools.propose_goals(NOTHING);
  assert.equal(result.report, sentencesIn("en").nothingHeard);
  assert.equal(result.more, true, "the guide may still answer in another way");
});

test("a wrong quote is sent back once, with what to do", async () => {
  const { tools } = await openTools("It has been raining all week.");
  const made = { ...NOTHING, goals: [{ quote: "fly to the moon", question: "knee-kneel" }] };
  const first = tools.propose_goals(made);
  assert.equal(first.ok, false);
  assert.equal(first.report, undefined);
  assert.match(first.next, /exact words/);
  assert.equal(tools.propose_goals(made).report, sentencesIn("en").nothingHeard, "not a third time");
});

test("the same goals again change nothing and say so", async () => {
  const { visit, tools } = await openTools(KNEE);
  const proposal = { emergency: "no", joint: "knee", goals: [{ quote: "kneel in my garden", question: "knee-kneel" }], unasked: [] };
  tools.propose_goals(proposal);
  const before = visit.goals.map(({ id }) => id);
  assert.equal(tools.propose_goals(proposal).report, sentencesIn("en").thereAlready);
  assert.deepEqual(visit.goals.map(({ id }) => id), before);
});

test("if the goal finder sees an emergency, the page says whom to call, in ten languages", async () => {
  const PLAIN = {
    en: "gran has gone all grey and floppy and she wont answer us",
    es: "la abuela está gris y floja y no nos contesta nada",
    fr: "mamie est toute grise et molle et elle ne nous répond plus",
    de: "oma ist ganz grau und schlaff und sie antwortet uns nicht mehr",
    it: "la nonna è tutta grigia e molle e non ci risponde più",
    pt: "a avó está toda cinzenta e mole e não nos responde",
    pl: "babcia jest cała szara i wiotka i nam nie odpowiada",
    ro: "bunica este toată cenușie și moale și nu ne mai răspunde",
    tr: "büyükannem gri ve gevşek oldu ve bize cevap vermiyor",
    zh: "奶奶脸色发灰，全身发软，叫她也不回答我们",
  };
  for (const [code, words] of Object.entries(PLAIN)) {
    const { visit, tools } = await openTools(words);
    const { report } = tools.propose_goals({ ...NOTHING, emergency: "yes" });
    assert.equal(report, sentencesIn(code).helpNow, `${code}: ${visit.finder.language}`);
    assert.equal(callsForHelp(report), true);
  }
});

test("a plain goal goes before a careless yes, and so does 'it is not happening now'", async () => {
  const plain = await openTools(KNEE);
  assert.match(plain.tools.propose_goals({ ...NOTHING, emergency: "yes" }).report, /^I heard/);
  const vague = await openTools("It hurts like I can't tell you, something is very wrong with her");
  assert.equal(vague.tools.propose_goals({ ...NOTHING, emergency: "yes" }).report, sentencesIn("en").helpNow, "a word like hurts is no clear goal");
  // It says "tonight" and "wake up", as people do who want to sleep through the night. But it isn't about a joint.
  for (const words of ["Tonight I'm going to take all the tablets so I don't wake up any more", "Hoy me tomo todas las pastillas y mañana no me despierto"]) {
    const alarming = await openTools(words);
    assert.equal(alarming.tools.propose_goals({ ...NOTHING, emergency: "yes" }).report, sentencesIn(alarming.visit.finder.language).helpNow, words);
  }
  const calm = await openTools("gran has gone all grey and floppy", { isCalm: () => true });
  assert.equal(calm.tools.propose_goals({ ...NOTHING, emergency: "yes" }).report, sentencesIn("en").nothingHeard);
});

// --- The figure -----------------------------------------------------------------------------------

test("a figure is shown with its reference, and asked for only once the questions are answered", async () => {
  const { visit, tools } = await openTools(KNEE);
  visit.matchWords();
  const early = await tools.show_answer({ question: "g1" });
  assert.deepEqual([early.shown, early.report], [false, sentencesIn("en").tapFirst]);
  assert.equal(visit.scene, "about");
  tapAll(visit);
  const late = await tools.show_answer({ question: "g1" });
  assert.equal(late.report, "[count:knee-kneel] of 100 people like you could kneel down and get up again with little or no difficulty, about six months after a new knee.");
  assert.deepEqual([visit.scene, visit.question], ["answer", "knee-kneel"]);
  assert.match((await tools.show_answer({ question: "g1", group: "everyone" })).report, /^\[everyone:knee-kneel\] of 100 people could/);
});

test("when the visitor names something else than the model picked, their words count", async () => {
  const { visit, tools } = await openTools("Mum can't get her socks on or do her own shopping any more. Will a new hip change that?");
  visit.matchWords();
  for (const { id } of visit.goals) visit.keep(id);
  tapAll(visit);
  const [socks, shop] = ["hip-socks", "hip-shop"].map((question) => visit.goals.find((goal) => goal.question === question).id);
  const shown = async (words, question) => {
    visit.say(words);
    return (await tools.show_answer({ question })).question;
  };
  assert.equal(await shown("How did it go for others with the socks?", shop), "hip-socks");
  assert.equal(await shown("How did it go for others with the socks?", socks), "hip-socks");
  assert.equal(await shown("And the stairs?", socks), "hip-stairs");
  assert.equal(await shown("Socks and shopping, how did that go?", shop), "hip-shop", "both are named");
  assert.equal(await shown("How did it go for others?", shop), "hip-shop", "none is named");
});

test("the question is read out of whatever a model puts there", async () => {
  const { visit, tools } = await openTools(KNEE);
  visit.matchWords();
  visit.keep("g1");
  tapAll(visit);
  for (const written of ["knee-kneel", "[count:knee-kneel]", "g1", "G1", "kneeling", "Kneel down and get up again", "knee-kneel = Kneel down and get up again", ""]) {
    assert.match((await tools.show_answer({ question: written })).report, /^\[count:knee-kneel\]/, written);
  }
  const { shown, report } = await tools.show_answer({ question: "dancing" });
  assert.equal(shown, false);
  assert.match(report, /^Nobody was asked about that\. The closest question is/);
});

// --- Cards and the page itself ----------------------------------------------------------------------

test("a card is read out with its limits, and its numbers stay out of the answer", async () => {
  const { visit, tools } = await openTools(KNEE);
  await visit.showCards(["E07", "E11"]);
  for (const written of ["E07", "[E07]", "e7"]) {
    const card = tools.look({ card: written });
    assert.equal(card.card, "[E07]", written);
    assert.ok(card.says && card.keep_in_mind && card.tried_on);
    assert.match(card.next, /Leave its numbers out/);
  }
});

test("without a card the page says what it is, in line with the data", async () => {
  const { tools } = await openTools("What is this?");
  for (const card of [{}, { card: "" }, { card: "E07" }, { card: "the page" }]) {
    const { about, on_the_page: page, next } = tools.look(card);
    const all = about.join(" ");
    assert.match(all, /not run by the NHS/);
    assert.match(all, /no forecast and no advice/);
    assert.match(next, /tell them you don't know/);
    assert.deepEqual(page.goals, []);
    assert.ok(all.includes(`from ${FROM} to ${TO}`), `${FROM} to ${TO}: ${all}`);
  }
});

// --- The sheet ------------------------------------------------------------------------------------

test("the sheet takes questions for what is on the page and refuses the rest", async () => {
  const { visit, tools } = await openTools(KNEE);
  visit.matchWords();
  for (const { id } of visit.goals) visit.keep(id);
  const wrong = await tools.write_sheet({ language: "en", questions: [{ source: "E99", ask: "What about swimming?" }] });
  assert.equal(wrong.ok, false);
  assert.match(wrong.next, /g1, g2/);
  const right = await tools.write_sheet({ language: "en", questions: [{ source: "g1", ask: "What makes kneeling more likely for me?" }] });
  assert.deepEqual([right.ok, right.report, visit.scene], [true, sentencesIn("en").sheetReady, "sheet"]);
});

// --- For every tool --------------------------------------------------------------------------------

test("reports hold no instruction and no count, and schemas are small and flat", async () => {
  const { visit, tools } = await openTools(KNEE);
  const reports = [tools.propose_goals(NOTHING).report];
  tapAll(visit);
  for (const { id } of visit.goals) visit.keep(id);
  tapAll(visit);
  reports.push((await tools.show_answer({ question: "g1" })).report, (await tools.show_answer({ question: "g1", group: "everyone" })).report);
  reports.push((await tools.write_sheet({ language: "en", questions: [{ source: "g1", ask: "What makes kneeling more likely for me?" }] })).report);
  for (const report of reports) {
    assert.doesNotMatch(report, /\b(?:call|tool|website_|answer (?:them|from)|tell (?:them|the visitor)|next)\b/i, report);
    assert.deepEqual(findStatistics(report.replace(/\[[^\]]+\] of 100 people/g, "")), [], report);
    for (const { ref } of referencesIn(report)) assert.ok(ref in visit.numbers(), ref);
  }
  for (const { name, description, inputSchema, effect } of visitActions(visit)) {
    assert.ok(description.length <= 160, name);
    assert.ok(["read", "write"].includes(effect), name);
    assert.equal(inputSchema.additionalProperties, false);
    assert.ok(Object.keys(inputSchema.properties).length <= 5, name);
  }
});

test("the page's state is short, says it need not be retold, and leaves out what was tapped", async () => {
  const { visit } = await openTools(KNEE);
  assert.match(pageState(visit), /do not describe it/);
  visit.matchWords();
  for (const { id } of visit.goals) visit.keep(id);
  tapAll(visit);
  await visit.answer("knee-kneel");
  visit.go("answer", "knee-kneel");
  await visit.showCards(["E07", "E11", "E14", "E19", "H02", "H03", "H05", "H14"]);
  const state = pageState(visit);
  assert.ok(state.length < 1400, `${state.length} characters`);
  assert.match(state, /\[count:knee-kneel\] of 100 people like you/);
  assert.doesNotMatch(state, /woman|disab|71 to|like me/i);
});
