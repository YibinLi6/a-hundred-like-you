// "I'm asking for both my parents. Mum has been offered a new hip, and Dad needs a new knee." The page counts for one
// person at a time. So the guide says that first, and once more to whoever then asks "And what about Dad?".

import assert from "node:assert/strict";
import { test } from "node:test";
import { load, openVisit, tapAll } from "./helpers/world.mjs";

const { sentencesOf } = await load("shared/agents/caption.js");
const { visitActions } = await load("sites/main/js/actions.js");
const { learnLife } = await load("sites/main/js/life.js");
const { asksForTheSame, asksForTwo, hasToldOf } = await load("sites/main/js/openly/whose.js");
const { learn, sentencesIn } = await load("sites/main/js/sentences.js");

const PARENTS =
  "I'm asking for both my parents. Mum is 81, has been offered a new hip and can't get out of her chair without help. Dad needs a new knee and wants to go back to his bowls. Is it worth it for them?";
const ONE = "I can only look at one person at a time.",
  START_AGAIN = `${ONE} For somebody else, start again and write only about them.`;

test("two people are meant where each of them has a knee or a hip that somebody asks about", () => {
  for (const text of [
    PARENTS,
    "My parents both need new hips.",
    "Mum's hip and dad's knees, both on the list",
    "My mother needs a new knee and my husband is waiting for a new hip.",
    "This is for my parents. They want to walk to the shops.",
    "Mum needs a new hip and Dad a new knee.",
    "My mum and dad both need new knees.",
    "My parents can't manage the stairs.",
    "It's for my mum and dad, who can't climb the stairs.",
  ])
    assert.equal(asksForTwo(text), true, text);
  for (const text of [
    "My mum and I would love to walk again.",
    "My wife and I both need new knees.",
    "My husband helps me with my socks. I need a new hip.",
    "My mum needs a new hip. My dad drives her everywhere.",
    "My mum's hip is bad and my husband helps her since her operation.",
    "Mum had her hip done last year. Dad needs a new knee.",
    "My parents want me to have the operation.",
    "I look after my mum and dad and I need a new knee.",
    "I look after my mum and dad and can't kneel any more.",
    "I live with my mum and dad and can't climb the stairs.",
    "Can't keep up with my husband and sister on walks, need a new knee.",
    "My mum lives with my sister and brother and can't manage the stairs.",
    "My mum wants to kneel again. My brother and sister need to know if it works.",
    "Mum can't climb stairs. My husband and brother offered to carry her.",
    "Mis padres necesitan una prótesis de cadera.",
  ])
    assert.equal(asksForTwo(text), false, text);
  assert.equal(
    hasToldOf("And what about Dad?", "My mum wants to kneel again. My dad wants to climb the stairs."),
    true,
  );
  assert.equal(hasToldOf("And my husband?", "My mum needs a new hip."), false);
  assert.equal(hasToldOf("And for men?", PARENTS), false);
  assert.equal(hasToldOf("And what about Dad?", "Mum needs a new hip and Dad a new knee."), true);
});

test("whoever asks for their mother may name her again", async () => {
  const mother = "My mother needs a new hip. She wants to get out of her chair without help.";
  for (const [question, same] of [
    ["Is it worse for my mum?", true],
    ["Is it higher for my mother?", true],
    ["And my husband?", false],
    ["And for women?", false],
  ])
    assert.equal(asksForTheSame(question, mother), same, question);
  assert.equal(asksForTheSame("And my mum?", "I need a new hip. I want to get out of my chair again."), false);
  const { report } = await told(mother, "hip-stand", "Is it worse for my mum?");
  assert.match(report, /^I can't compare this by being a woman or a man/);
  assert.equal((await told(mother, "hip-stand", "And my husband?")).report, START_AGAIN);
});

/** A visit in which somebody wrote this, with its actions by name. */
async function visitWith(words) {
  const { visit } = await openVisit({ words: [words] });
  await learnLife(visit.finder, words);
  return { visit, tools: Object.fromEntries(visitActions(visit).map(({ name, execute }) => [name, execute])) };
}

test("what was heard begins with that, and stays within three sentences", async () => {
  const { tools } = await visitWith(PARENTS);
  const { report } = tools.propose_goals({
    joint: "hip",
    goals: [{ quote: "can't get out of her chair without help", question: "hip-stand" }],
    unasked: [{ quote: "wants to go back to his bowls", closest: ["hip-walk"] }],
  });
  const [first, second, third, ...more] = sentencesOf(report);
  assert.deepEqual(
    [first, second, more],
    [ONE, "Whether to have it is for you and your surgeon to decide.", []],
    report,
  );
  assert.match(third, /^I heard "[^"]*out of her chair[^"]*", but nobody was asked about "[^"]*bowls[^"]*"\.$/);

  const open = await visitWith("My mum and dad can't climb the stairs any more. Is it worth it for them?");
  const which = open.tools.propose_goals({ goals: [{ quote: "climb the stairs", question: "stairs" }] }).report;
  assert.match(which, /^I can only look at one person at a time\. I heard .+ Is it about your knee or your hip\?$/);
});

/** What somebody hears who has written `words`, has a figure for `id` on the page and then asks `next`. */
async function told(words, id, next) {
  const { visit, tools } = await visitWith(words);
  visit.add(id);
  tapAll(visit);
  await tools.show_answer({ question: id });
  visit.say?.(next);
  if (visit.words.at(-1) !== next) visit.words.push(next);
  const { report } = await tools.compare({ by: "women and men" });
  return { visit, report };
}

test("And what about Dad? Men, unless the figure can't tell them apart or Dad needs something else", async () => {
  const { report } = await told(PARENTS, "hip-stand", "And what about Dad?");
  assert.equal(report, START_AGAIN);
  // Kneeling is counted for women and men
  const both = await told("My mum wants to kneel again. My dad wants to climb the stairs.", "knee-kneel", "And Dad?");
  assert.equal(both.report, START_AGAIN);
  assert.equal(both.visit.comparison.open, null, "the page doesn't count again for him either");
  const men = await told("My mum wants to kneel in her garden again. It's her knee.", "knee-kneel", "And my husband?");
  assert.match(men.report, /\[everyone:knee-kneel:man\]/);
  const plain = await told(PARENTS, "hip-stand", "And for men?");
  assert.match(plain.report, /^I can't compare this by being a woman or a man/);
});

test("in Spanish and Chinese, too", async () => {
  for (const [code, words, next] of [
    ["es", "Quiero levantarme de la silla sin ayuda, es la cadera", "¿Y mi marido?"],
    ["zh", "我想重新从椅子上站起来，是髋关节", "那我丈夫呢？"],
  ]) {
    await learn(code);
    const { report } = await told(words, "hip-stand", next),
      say = sentencesIn(code);
    assert.equal(report.replace(/\s/g, ""), `${say.onePerson}${say.forAnother}`.replace(/\s/g, ""), code);
  }
});

const HER_OWN = "I want to kneel in my garden again after my new knee.";
const { knownAnswer } = await load("sites/main/js/route/known-answer.js");
const { prepareFigure } = await load("sites/main/js/route/figures.js");

/** A visit in which somebody has kept what they wrote, has answered the questions, and has their figure. Then they say `next`. */
async function goesOn(words, next) {
  const { visit, tools } = await visitWith(words);
  visit.matchWords();
  for (const { id } of visit.goals) visit.keep(id);
  tapAll(visit);
  const [{ question }] = visit.goals;
  await tools.show_answer({ question });
  await learnLife(visit.finder, next);
  visit.say(next);
  await visit.compared();
  const named = [`count:${question}`];
  await prepareFigure(visit, named);
  const goals = () => visit.goals.filter(({ state }) => state !== "dropped").map(({ quote }) => quote);
  return { visit, tools, goals, known: knownAnswer(visit, { named, askedAt: new Set(), whichAi: "" }) };
}

test("in the middle of a visit nobody else's goals are added to it, whoever finds them", async () => {
  for (const [next, quote, question] of [
    ["Now for my husband: his hip hurts at night and he can't tie his shoes.", "his hip hurts at night", "knee-night"],
    ["Now for my husband: his knee hurts at night", "his knee hurts at night", "knee-night"],
    ["My sister wants to climb the stairs again, she has a bad knee", "climb the stairs again", "knee-stairs"],
    ["What about my wife, she can't walk to the shops", "she can't walk to the shops", "knee-shop"],
  ]) {
    const { tools, goals } = await goesOn(HER_OWN, next),
      before = goals();
    const { report } = tools.propose_goals({ joint: "knee", goals: [{ quote, question }] });
    assert.equal(report, START_AGAIN, next);
    assert.deepEqual(goals(), before, next);
  }
  const { known } = await goesOn(
    HER_OWN,
    "Now for my husband: his hip hurts at night. He wants to dance at our daughter's wedding.",
  );
  assert.equal(known, START_AGAIN, "no AI has to look for goals first");
});

test("nobody else is told what became of people like the visitor", async () => {
  for (const next of ["Can my mum kneel after it?", "Will my mum be able to kneel?"])
    assert.equal((await goesOn(HER_OWN, next)).known, START_AGAIN, next);
  const { known } = await goesOn(HER_OWN, "My husband needs a new hip too. Will he be able to climb the stairs?");
  assert.match(known, /^\[everyone:hip-stairs\] of 100 people could/, "what became of everyone is for him, too");
});

test("the one whom the visit is about can be named again, and a question for a desk can be about anybody", async () => {
  for (const [words, next] of [
    ["My mum wants to kneel in church again after her new knee.", "Mum also wants to climb the stairs"],
    [HER_OWN, "I also want to climb the stairs, and my husband worries about me"],
    [HER_OWN, "My husband had his knee done last year. I want to climb the stairs, too."],
  ]) {
    const { tools, goals } = await goesOn(words, next);
    tools.propose_goals({ joint: "knee", goals: [{ quote: "climb the stairs", question: "knee-stairs" }] });
    assert.equal(goals().length, 2, next);
  }
  for (const next of ["How long will my dad be in hospital?", "When can my mum drive again?"])
    assert.equal((await goesOn(HER_OWN, next)).known, null, next);
});

test("whoever has only tapped may have done it for their mum, so she is no news", async () => {
  const { visit } = await openVisit();
  visit.setJoint("knee");
  visit.add("knee-kneel");
  tapAll(visit);
  const { propose_goals } = Object.fromEntries(visitActions(visit).map(({ name, execute }) => [name, execute]));
  const next = "My mum wants to climb the stairs again";
  await learnLife(visit.finder, next);
  visit.say(next);
  propose_goals({ joint: "knee", goals: [{ quote: "climb the stairs again", question: "knee-stairs" }] });
  assert.equal(visit.goals.length, 2);
});
