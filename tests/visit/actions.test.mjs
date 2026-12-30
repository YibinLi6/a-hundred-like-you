// What the page's agents can do, and what their tools answer. A report is a whole sentence for
// the visitor. Anything a model should do next stands in "next", never in the report.

import assert from "node:assert/strict";
import { test } from "node:test";
import { read } from "../agents/helpers/source.mjs";
import { load, openVisit, tapAll } from "./helpers/world.mjs";

const { visitActions } = await load("sites/main/js/actions.js");
const { pageState } = await load("sites/main/js/page-state.js");
const { learn, sentencesIn } = await load("sites/main/js/sentences.js");
const { referencesIn } = await load("shared/guard/references.js");
const { findStatistics } = await load("shared/guard/statistics.js");
const { joined } = await load("shared/agents/caption.js");
// The first and the last month of the data.
const [FROM, TO] = ["years-from", "years-to"].map((id) => JSON.parse(read("shared/catalogue/facts.json"))[id].text);

const LANGUAGES = ["en", "es", "fr", "de", "it", "pt", "pl", "ro", "tr", "zh"];
for (const code of LANGUAGES) await learn(code);

const NOTHING_THERE = joined([sentencesIn("en").nothingHeard, sentencesIn("en").ifHelpIsNeeded]);
const KNEE =
  "I'm 71 and live alone. I want to kneel in my garden again and sleep through the night. Is a new knee worth it?";
const NOTHING = { joint: "not said", goals: [], unasked: [] };

async function openTools(words, options) {
  const { visit } = await openVisit({ words: [words] });
  return {
    visit,
    tools: Object.fromEntries(visitActions(visit, options).map((action) => [action.name, action.execute])),
  };
}

// --- The goals ------------------------------------------------------------------------------------

test("the goal finder's proposal becomes cards, and the report quotes the visitor", async () => {
  const { visit, tools } = await openTools(KNEE);
  const result = tools.propose_goals({
    joint: "knee",
    goals: [
      { quote: "kneel in my garden", question: "knee-kneel" },
      { quote: "sleep through the night", question: "knee-night" },
    ],
    unasked: [],
  });
  assert.equal(result.ok, true);
  assert.equal(
    result.report,
    'Whether to have it is for you and your surgeon to decide. I heard "kneel in my garden" and "sleep through the night".',
  );
  assert.deepEqual(
    visit.goals.map(({ question, state }) => [question, state]),
    [
      ["knee-kneel", "heard"],
      ["knee-night", "heard"],
    ],
  );
});

test("what nobody was asked about is said, with the closest question", async () => {
  const { tools } = await openTools(
    "I'd love to dance at my granddaughter's wedding in June. They say I need a new hip.",
  );
  const { report } = tools.propose_goals({
    joint: "hip",
    goals: [],
    unasked: [{ quote: "dance at my granddaughter's wedding", closest: ["hip-walk", "hip-stand"] }],
  });
  assert.match(
    report,
    /^Nobody was asked about "[^"]*dance at my granddaughter's wedding[^"]*"\. The closest question is "[^"]+"\.$/,
  );
});

test("whoever asks whether to have it hears first who decides that", async () => {
  const DECIDE = "Whether to have it is for you and your surgeon to decide.";
  const one = await openTools("I can't put my socks on because of my hip. Should I have the operation?");
  assert.equal(one.tools.propose_goals(NOTHING).report, `${DECIDE} I heard "I can't put my socks on".`);
  const unasked = await openTools("I'd love to dance at the wedding in June. Should I have the hip operation?");
  assert.match(
    unasked.tools.propose_goals({
      joint: "hip",
      goals: [],
      unasked: [{ quote: "dance at the wedding", closest: ["hip-walk"] }],
    }).report,
    /^Whether to have it is for you and your surgeon to decide\. Nobody was asked about "[^"]*dance at the wedding[^"]*"\. The closest question is "[^"]+"\.$/,
  );
});

test("how somebody lives, or when the operation is, is no goal, but help with the socks is one", async () => {
  const { visit, tools } = await openTools(
    "I live on my own. My hip is done in March. My daughter helps me in the bath, and I want to do my own shopping.",
  );
  tools.propose_goals({
    joint: "hip",
    goals: [
      { quote: "My hip is done in March", question: "hip-result" },
      { quote: "My daughter helps me in the bath", question: "hip-wash" },
      { quote: "do my own shopping", question: "hip-shop" },
    ],
    unasked: [{ quote: "I live on my own", closest: ["hip-shop"] }],
  });
  assert.deepEqual(
    visit.goals.map(({ question, quote }) => [question, quote]),
    [
      ["hip-wash", "My daughter helps me in the bath"],
      ["hip-shop", "do my own shopping"],
    ],
  );
});

test("without a joint the page asks which one", async () => {
  const { tools } = await openTools("I want to walk the dog again.");
  assert.match(
    tools.propose_goals({ joint: "not said", goals: [{ quote: "walk the dog", question: "knee-walk" }], unasked: [] })
      .report,
    /Is it about your knee or your hip\?$/,
  );
});

test("without a joint, what only the other joint was asked about is no wish that nobody was asked about", async () => {
  for (const [words, joint] of [
    ["Mum can't get her socks on", "knee"],
    ["I want to kneel in my garden again", "hip"],
  ]) {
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
  assert.match(report, /I heard "kneel in my garden again"/);

  const unknown = await openTools("It has been raining all week.");
  const result = unknown.tools.propose_goals(NOTHING);
  assert.equal(result.report, NOTHING_THERE);
  assert.equal(result.more, true, "the guide may still answer in another way");
});

test("a wrong quote is sent back once, with what to do", async () => {
  const { tools } = await openTools("It has been raining all week.");
  const made = { ...NOTHING, goals: [{ quote: "fly to the moon", question: "knee-kneel" }] };
  const first = tools.propose_goals(made);
  assert.equal(first.ok, false);
  assert.equal(first.report, undefined);
  assert.match(first.next, /exact words/);
  assert.equal(tools.propose_goals(made).report, NOTHING_THERE, "not a third time");
});

test("words that hold no goal come with the numbers to call, until the listener has read them", async () => {
  const words = {
    en: "It has been raining all week.",
    es: "Ha llovido toda la semana y no para.",
    zh: "这个星期一直在下雨。",
  };
  for (const [code, text] of Object.entries(words)) {
    const { nothingHeard, ifHelpIsNeeded } = sentencesIn(code),
      report = async (heard) => (await openTools(text, { listener: () => heard })).tools.propose_goals(NOTHING).report;
    assert.equal(await report(null), joined([nothingHeard, ifHelpIsNeeded]), code);
    for (const heard of ["NO", "TODAY", "NOW"]) assert.equal(await report(heard), nothingHeard, `${code}: ${heard}`); // the page has said whom to call, if anybody has to
  }
});

test("the same goals again change nothing and say so", async () => {
  const { visit, tools } = await openTools(KNEE);
  const proposal = { joint: "knee", goals: [{ quote: "kneel in my garden", question: "knee-kneel" }], unasked: [] };
  tools.propose_goals(proposal);
  const before = visit.goals.map(({ id }) => id);
  assert.equal(tools.propose_goals(proposal).report, sentencesIn("en").thereAlready);
  assert.deepEqual(
    visit.goals.map(({ id }) => id),
    before,
  );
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
  assert.equal(
    late.report,
    "[count:knee-kneel] of 100 people like you could kneel down and get up again with little or no difficulty, about six months after a new knee.",
  );
  assert.deepEqual([visit.scene, visit.question], ["answer", "knee-kneel"]);
  assert.match(
    (await tools.show_answer({ question: "g1", group: "everyone" })).report,
    /^\[everyone:knee-kneel\] of 100 people could/,
  );
});

test("when the visitor names something else than the model picked, their words count", async () => {
  const { visit, tools } = await openTools(
    "Mum can't get her socks on or do her own shopping any more. Will a new hip change that?",
  );
  visit.matchWords();
  for (const { id } of visit.goals) visit.keep(id);
  tapAll(visit);
  const [socks, shop] = ["hip-socks", "hip-shop"].map(
    (question) => visit.goals.find((goal) => goal.question === question).id,
  );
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
  for (const written of [
    "knee-kneel",
    "[count:knee-kneel]",
    "g1",
    "G1",
    "kneeling",
    "Kneel down and get up again",
    "knee-kneel = Kneel down and get up again",
    "",
  ]) {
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
  const wrong = await tools.write_sheet({
    language: "en",
    questions: [{ source: "E99", ask: "What about swimming?" }],
  });
  assert.equal(wrong.ok, false);
  assert.match(wrong.next, /g1, g2/);
  const right = await tools.write_sheet({
    language: "en",
    questions: [{ source: "g1", ask: "What makes kneeling more likely for me?" }],
  });
  assert.deepEqual([right.ok, right.report, visit.scene], [true, sentencesIn("en").sheetReady, "sheet"]);
});

test("a question on how it went for others is about the hospital of the one who gets it", async () => {
  const OURS = sentencesIn("en").askHospital;
  for (const [ask, stands] of [
    ["How did it go for people like her who wanted to kneel down and get up again?", OURS],
    ["Can others kneel again?", OURS],
    ["How did kneeling go for people like her that you operated on?", null],
    ["How did kneeling go for people here?", null],
    ["What helps with learning to kneel again?", null],
  ]) {
    const { visit, tools } = await openTools("My mum needs a new knee. She wants to kneel in her garden again.");
    visit.matchWords();
    for (const { id } of visit.goals) visit.keep(id);
    visit.setHospital("RRF");
    assert.ok(await visit.showHospital("RRF:knee-kneel"), "the hospital's figure is on the page");
    await tools.write_sheet({ language: "en", questions: [{ source: "hospital:knee-kneel", ask }] });
    const line = [...visit.sheet.questions, ...visit.sheet.more].find(({ kind }) => kind === "hospital");
    assert.equal(line.ask, stands ?? ask, ask);
  }
});

// --- For every tool --------------------------------------------------------------------------------

test("reports hold no instruction and no count, and schemas are small and flat", async () => {
  const { visit, tools } = await openTools(KNEE);
  const reports = [tools.propose_goals(NOTHING).report];
  tapAll(visit);
  for (const { id } of visit.goals) visit.keep(id);
  tapAll(visit);
  reports.push(
    (await tools.show_answer({ question: "g1" })).report,
    (await tools.show_answer({ question: "g1", group: "everyone" })).report,
  );
  reports.push(
    (
      await tools.write_sheet({
        language: "en",
        questions: [{ source: "g1", ask: "What makes kneeling more likely for me?" }],
      })
    ).report,
  );
  for (const report of reports) {
    assert.doesNotMatch(
      report,
      /\b(?:call|tool|website_|answer (?:them|from)|tell (?:them|the visitor)|next)\b/i,
      report,
    );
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
