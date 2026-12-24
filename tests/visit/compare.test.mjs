// The figure on the page, counted again for other people: who they are, what is said about them, and what somebody
// hears whose figure is lower than everyone's. How people ask for it stands in compare-asks.test.mjs.

import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogue, DESKS, dice, load, openVisit, tapAll } from "./helpers/world.mjs";

const { answerFrom } = await load("kit/lib/answer.js");
const { cellAt, layoutOf } = await load("kit/lib/layout.js");
const { sentencesOf } = await load("shared/agents/caption.js");
const { readReference, referencesIn } = await load("shared/guard/references.js");
const { OTHER_PEOPLE } = await load("sites/main/js/action-list.js");
const { visitActions } = await load("sites/main/js/actions.js");
const { FACTS, GROUPS } = await load("sites/main/js/compare/groups.js");

const KNEEL = "knee-kneel", FACTS_OF = (id) => FACTS.filter((fact) => fact === "age" || catalogue.questions.find((one) => one.id === id).traits.includes(fact));
const actionsOf = (visit) => Object.fromEntries(visitActions(visit).map((action) => [action.name, action.execute]));

/** A text with the page's figures in the place of its references. */
const filledIn = (visit, text) => referencesIn(text).reduce((all, { ref }) => all.replace(`[${ref}]`, visit.numbers()[ref] ?? `NOTHING FOR ${ref}`), text);

/**
 * A visit in which a test says how it went: of({ now, disability, sex }) is how many of a hundred people with these facts
 * could. There are 1,000 of each kind, unless `people` says something else.
 */
async function visitTo(id, of, { taps = {}, people = () => 1000, words = [] } = {}) {
  const { visit, count } = await openVisit({ words }), question = visit.questions.get(id), layout = layoutOf(catalogue, question);
  const cells = new Array(layout.size).fill(0);
  const fill = (bins, facts) => {
    const trait = layout.traits[bins.length];
    if (trait) return trait.bins.forEach((bin, i) => bin !== "?" && fill([...bins, i], { ...facts, [trait.name]: bin }));
    const all = people(facts), can = Math.round((all * of(facts)) / 100);
    cells[cellAt(layout, bins, layout.counted[0])] = can;
    cells[cellAt(layout, bins, layout.others[0][0])] = all - can;
  };
  fill([], {});
  const invented = count.answer.bind(count);
  count.answer = (other, about = {}) => (other === id ? { ...answerFrom(layout, cells, about), about, regions: { answered: 9, asked: 9, leftOut: [] }, desks: DESKS.length } : invented(other, about));
  visit.add(id);
  for (const { name } of visit.toAsk()) {
    const value = taps[name.split(":")[0]];
    if (value) visit.tap(name, value);
    else visit.skip(name);
  }
  await actionsOf(visit).show_answer({ question: id });
  return visit;
}

/** What the page shows when the guide counts the figure of a question again. */
async function shownFor(visit, by, question = "") {
  const { report } = await actionsOf(visit).compare({ by, question });
  return filledIn(visit, visit.comparison.withTheTaps(report));
}

// --- The groups and their references ------------------------------------------------------------------------

test("every fact that people were asked for makes groups, and each has a name of its own that the page can read back", () => {
  for (const [fact, { bins }] of Object.entries(catalogue.traits)) assert.deepEqual(Object.keys(GROUPS[fact]).toSorted(), bins.filter((bin) => bin !== "?").toSorted(), fact);
  const names = Object.values(GROUPS).flatMap((groups) => Object.values(groups));
  assert.equal(new Set(names).size, names.length);
  for (const { id } of catalogue.questions) {
    for (const name of names) for (const kind of ["everyone", "count"]) assert.deepEqual(readReference(`${kind}:${id}:${name}`), { kind: "number", ref: `${kind}:${id}:${name}`, question: id });
  }
  for (const wrong of [`${KNEEL}:woman`, `people:${KNEEL}:woman`, `everyone:${KNEEL}:cats`, `everyone:${KNEEL}:woman:cats`, `count:${KNEEL}:woman:disability`, `everyone:${KNEEL}:before-5`]) assert.notEqual(readReference(wrong)?.kind, "number", wrong);
});

test("a figure for a group is the one that its people have in the tables, and there is none for fewer than 100", async () => {
  for (const most of [40, 2]) {
    for (const { id, traits } of catalogue.questions) {
      const { visit } = await openVisit({ most });
      visit.add(id);
      tapAll(visit, dice(id.length));
      await actionsOf(visit).show_answer({ question: id });
      await visit.compared();
      const numbers = visit.numbers(), { answer, step } = visit.shown(id), mine = answer.steps[step]?.match;
      for (const fact of traits) {
        for (const [value, name] of Object.entries(GROUPS[fact])) {
          for (const [kind, match] of [["everyone", { [fact]: value }], ["count", mine && { ...mine, [fact]: value }]]) {
            const about = match && visit.count.answer(id, match), group = about?.steps.find((one) => one.traits.length === Object.keys(match).length);
            const figure = group?.people >= 100 ? group : null;
            assert.equal(numbers[`${kind}:${id}:${name}`] ?? null, figure && numberOf(figure), `${kind}:${id}:${name}`);
          }
        }
      }
    }
  }
});
const numberOf = ({ share }) => (share < 0.01 ? "fewer than 1" : share > 0.99 ? "more than 99" : String(Math.round(share * 100)));

// --- Why theirs is another one ---------------------------------------------------------------------------------

const BEFORE = [-20, -10, 0, 10, 20];
const HERS = { now: "0", disability: "yes", sex: "woman" };
const byAll = ({ now, disability, sex }) => 50 + BEFORE[now] + (disability === "yes" ? -5 : 5) + (sex === "woman" ? -3 : 3);

test("why: the largest difference comes first, and nothing is called a cause", async () => {
  assert.equal(await shownFor(await visitTo(KNEEL, byAll, { taps: HERS }), "why theirs is different"),
    "Of 100 people who could not kneel down and get up again before the operation, 30 could afterwards, with little or no difficulty. Of everyone, it was 50. That is the largest difference here, and nobody can say what caused it.");
});

test("why: it works the same way round when theirs is higher", async () => {
  assert.match(await shownFor(await visitTo(KNEEL, byAll, { taps: { now: "4", disability: "no", sex: "man" } }), "why theirs is different"),
    /^Of 100 people who could easily kneel down and get up again before the operation, 70 could afterwards, with little or no difficulty\. Of everyone, it was 50\. That is the largest difference here,/);
});

test("why: two that differ equally are both named", async () => {
  const equal = ({ now, disability, sex }) => 50 + BEFORE[now] + (disability === "yes" ? -20 : 20) + (sex === "woman" ? -3 : 3);
  assert.match(await shownFor(await visitTo(KNEEL, equal, { taps: HERS }), "why theirs is different"),
    /^Of 100 people who could not .* before the operation, 30 could afterwards.*, and of 100 people with a disability, 30\. Of everyone, it was 50\. No other difference here is larger, and nobody can say what caused them\.$/);
});

test("why: one that differs even more, but the other way, is not kept back", async () => {
  const against = ({ now, disability, sex }) => 50 + BEFORE[now] + (disability === "yes" ? -15 : 15) + (sex === "woman" ? -15 : 15);
  assert.match(await shownFor(await visitTo(KNEEL, against, { taps: { now: "4", disability: "yes", sex: "woman" } }), "why theirs is different"),
    /^Of 100 people with a disability, 35 could kneel .* Of everyone, it was 50\. But of 100 people who could easily .* before the operation, it was 70\.$/);
});

test("why: when it is much the same as everyone's, it says so, and names what goes either way", async () => {
  const mixed = ({ now, disability }) => 50 + BEFORE[now] + (disability === "yes" ? 20 : -20);
  assert.match(await shownFor(await visitTo(KNEEL, mixed, { taps: HERS }), "why theirs is different"),
    /^For people like you it was much the same as for everyone\. But of 100 people who could not .* before the operation, it was 30, and of 100 people with a disability, 70\.$/);
  assert.equal(await shownFor(await visitTo(KNEEL, () => 50, { taps: HERS }), "why theirs is different"),
    "For people like you it was much the same as for everyone. What you have in common with them made little difference here.");
});

test("why: whoever told one thing hears about that one, and whoever told nothing hears that the figure is everyone's", async () => {
  assert.match(await shownFor(await visitTo(KNEEL, byAll, { taps: { now: "0" } }), "why theirs is different"), /^Of 100 people who could not .*, 30 could afterwards.* Of everyone, it was 50\. Nobody can say what caused that\.$/);
  assert.equal(await shownFor(await visitTo(KNEEL, byAll), "why theirs is different"), "You have said nothing about yourself for this, so the figure on the page is everyone's.");
});

test("why: with fewer than 100 people like them it says so, and still what differs most", async () => {
  const visit = await visitTo(KNEEL, byAll, { taps: HERS, people: ({ now, disability, sex }) => (now === "0" && disability === "yes" && sex === "woman" ? 5 : 90) });
  const said = await shownFor(visit, "why theirs is different");
  assert.ok(visit.shown(KNEEL).step !== "everyone" || visit.shown(KNEEL).tooFew);
  assert.doesNotMatch(said, /NOTHING FOR/);
});

test("why: a question that tells nobody apart has one figure for everyone", async () => {
  assert.equal(await shownFor(await visitTo("knee-again", () => 4), "why theirs is different", "knee-again"), "For this question nobody is told apart by anything they said, so there is one figure for everyone: 4 of 100.");
});

// --- One fact, whoever asks -----------------------------------------------------------------------------------

test("women and men: everyone first, then those like them otherwise", async () => {
  assert.equal(await shownFor(await visitTo(KNEEL, byAll, { taps: HERS }), "women and men"),
    "Of 100 women, 47 could kneel down and get up again with little or no difficulty, and of 100 men, 53. Among people like you otherwise, it was 22 of 100 women and 28 of 100 men.");
  assert.equal(await shownFor(await visitTo(KNEEL, byAll), "women and men"), "Of 100 women, 47 could kneel down and get up again with little or no difficulty, and of 100 men, 53.", "they told nothing else");
});

test("how it was before the operation: the two ends", async () => {
  assert.equal(await shownFor(await visitTo(KNEEL, byAll, { taps: HERS }), "how it was before"),
    "Of 100 people who could not kneel down and get up again before the operation, 30 could afterwards, with little or no difficulty. Of 100 people who could easily kneel down and get up again before the operation, it was 70.");
});

test("each age, and one alone that somebody names", async () => {
  const visit = await visitTo(KNEEL, byAll, { taps: HERS });
  const share = (id) => ({ id, people: 1000, can: 480, share: 0.48 });
  visit.count.ages = async () => ({ ages: [{ id: "under 60" }, share("60 to 69"), share("70 to 79"), { id: "80 or over", people: 1000, can: 300, share: 0.3 }], unknown: 12 });
  visit.say("I'm 82, does that matter?");
  assert.equal(await shownFor(visit, "age"), "Of 100 people aged 80 or over, 30 could kneel down and get up again with little or no difficulty. Of everyone, it was 50.");
  visit.say("I'm 74, does that matter?");
  assert.match(await shownFor(visit, "age"), /^Of 100 people aged 70 to 79, 48 could .* Of everyone, it was 50\. That is hardly a difference\.$/);
});

test("an age that has no figure of its own is never named with one", async () => {
  const visit = await visitTo(KNEEL, byAll, { taps: HERS, words: ["I'm 52, does that matter?"] });
  assert.doesNotMatch(await shownFor(visit, "age"), /NOTHING FOR/);
});

test("what nobody was told apart by for a question is said plainly, with what they were", async () => {
  assert.equal(await shownFor(await visitTo(KNEEL, byAll, { taps: HERS }), "other illnesses"),
    "I can't compare this by other illnesses, only by how it was before the operation, having a disability or not and being a woman or a man.");
  assert.equal(await shownFor(await visitTo("knee-again", () => 4), "women and men", "knee-again"), "For this question nobody is told apart by anything they said, so there is one figure for everyone: 4 of 100.");
});

// --- For every question and every fact -------------------------------------------------------------------------

test("whatever is compared, for every question: up to three sentences, and every figure in them is on the page", async () => {
  for (const { id, joint } of catalogue.questions) {
    for (const seed of [1, 2, 3]) {
      const { visit } = await openVisit({ most: seed === 3 ? 2 : 40 }), actions = actionsOf(visit);
      visit.setJoint(joint);
      visit.add(id);
      if (seed > 1) tapAll(visit, dice(seed * id.length));
      await actions.show_answer({ question: id, ...(seed === 1 && { group: "everyone" }) });
      for (const by of Object.keys(OTHER_PEOPLE)) {
        const result = await actions.compare({ by, question: id }), where = `${id}, ${by}: ${result.report}`, fact = OTHER_PEOPLE[by];
        if (!result.shown) { // some invented tables are so small that no group of a fact has 100 people
          const names = Object.values(GROUPS[fact]);
          assert.ok(names.length > 1 && names.every((name) => !(`everyone:${id}:${name}` in visit.numbers())), where);
          continue;
        }
        const forPage = visit.comparison.withTheTaps(result.report);
        for (const text of [result.report, forPage]) {
          assert.ok(sentencesOf(text).length <= 3, where);
          assert.doesNotMatch(text, /undefined|null|NaN|false|  | [.,]/, where);
        }
        assert.doesNotMatch(filledIn(visit, forPage), /NOTHING FOR/, where);
        const { question, by: open } = visit.comparison.open;
        assert.deepEqual([question, open], [id, FACTS_OF(id).includes(fact) ? fact : "why"], where);
      }
    }
  }
});

// --- The tool --------------------------------------------------------------------------------------------------

test("with nothing on the page the tool has nothing to say, and an invented fact is taken for why", async () => {
  const { visit } = await openVisit({ words: ["Hello"] }), actions = actionsOf(visit);
  assert.deepEqual(Object.keys(await actions.compare({ by: "women and men" })), ["shown", "next"]);
  assert.equal(visit.comparison.open, null);
  const there = await visitTo(KNEEL, byAll, { taps: HERS });
  const { report } = await actionsOf(there).compare({ by: "the phases of the moon", question: "g99" });
  assert.match(report, /^I have counted it again for everyone who has just one thing in common with you, .*\[everyone:knee-kneel\] of 100\. Nobody can say what caused it\.$/);
  assert.deepEqual(there.comparison.open, { question: KNEEL, by: "why" });
});

test("a figure that is not on the page yet is counted for everyone, and why theirs differs puts it on the page", async () => {
  const { visit } = await openVisit({ words: ["I want to kneel and walk again with my new knee."] }), actions = actionsOf(visit);
  visit.matchWords();
  tapAll(visit);
  await actions.show_answer({ question: KNEEL });
  visit.say("And walking, is it different for people with a disability?");
  const { report } = await actions.compare({ by: "disability", question: "knee-walk" });
  assert.match(report, /\[everyone:knee-walk:disability\]/);
  assert.doesNotMatch(filledIn(visit, visit.comparison.withTheTaps(report)), /NOTHING FOR/);
});

test("what somebody reads who has lost hope: how many could, how many more with some trouble, and that it is no forecast", async () => {
  const visit = await visitTo(KNEEL, byAll, { taps: HERS });
  const comparison = await visit.compared();
  assert.equal(filledIn(visit, comparison.withTheTaps(comparison.hopeFor(visit.questions.get(KNEEL)))),
    "22 of 100 people like you could kneel down and get up again with little or no difficulty, about six months after a new knee. 78 more could, but with more difficulty. That is how it went for others, not what will happen to you.");
});
