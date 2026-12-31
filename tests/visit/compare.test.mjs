// The figure on the page, counted again for other people: who they are, what is said about them, and what somebody
// hears whose figure is lower than everyone's. How people ask for it stands in compare-asks.test.mjs.

import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogue, DESKS, dice, load, openVisit, tapAll } from "./helpers/world.mjs";

const { answerFrom, ofHundred } = await load("kit/lib/answer.js");
const { cellAt, layoutOf } = await load("kit/lib/layout.js");
const { sentencesOf } = await load("shared/agents/caption.js");
const { readReference, referencesIn } = await load("shared/guard/references.js");
const { OTHER_PEOPLE } = await load("sites/main/js/action-list.js");
const { visitActions } = await load("sites/main/js/actions.js");
const { apart, FACTS, GROUPS } = await load("sites/main/js/compare/groups.js");

const KNEEL = "knee-kneel",
  FACTS_OF = (id) =>
    FACTS.filter((fact) => fact === "age" || catalogue.questions.find((one) => one.id === id).traits.includes(fact));
const actionsOf = (visit) => Object.fromEntries(visitActions(visit).map((action) => [action.name, action.execute]));

/** A text with the page's figures in the place of its references. */
const filledIn = (visit, text) =>
  referencesIn(text).reduce(
    (all, { ref }) => all.replace(`[${ref}]`, visit.numbers()[ref] ?? `NOTHING FOR ${ref}`),
    text,
  );

/**
 * A visit in which a test says how it went: of({ now, disability, sex }) is how many of a hundred people with these facts
 * could. There are 1,000 of each kind, unless `people` says something else. With `isEarly` the page shows everyone, because it
 * hasn't asked yet: `taps` are answers from another goal.
 */
async function visitTo(id, of, { taps = {}, people = () => 1000, words = [], isEarly = false } = {}) {
  const { visit, count } = await openVisit({ words }),
    question = visit.questions.get(id),
    layout = layoutOf(catalogue, question);
  const cells = new Array(layout.size).fill(0);
  const fill = (bins, facts) => {
    const trait = layout.traits[bins.length];
    if (trait)
      return trait.bins.forEach((bin, i) => bin !== "?" && fill([...bins, i], { ...facts, [trait.name]: bin }));
    const all = people(facts),
      can = Math.round((all * of(facts)) / 100);
    cells[cellAt(layout, bins, layout.counted[0])] = can;
    cells[cellAt(layout, bins, layout.others[0][0])] = all - can;
  };
  fill([], {});
  const invented = count.answer.bind(count);
  count.answer = (other, about = {}) =>
    other === id
      ? {
          ...answerFrom(layout, cells, about),
          about,
          regions: { answered: 9, asked: 9, leftOut: [] },
          desks: DESKS.length,
        }
      : invented(other, about);
  visit.add(id);
  for (const { name } of visit.toAsk()) {
    const value = taps[name.split(":")[0]];
    if (value) visit.tap(name, value);
    else if (!isEarly) visit.skip(name);
  }
  if (isEarly) await visit.answer(id, { group: "everyone" });
  else await actionsOf(visit).show_answer({ question: id });
  if (isEarly) await visit.compared();
  return visit;
}

/** What the page shows when the guide counts the figure of a question again. */
async function shownFor(visit, by, question = "") {
  const { report } = await actionsOf(visit).compare({ by, question });
  return filledIn(visit, visit.comparison.withTheTaps(report));
}

// --- The groups and their references ------------------------------------------------------------------------

test("every fact that people were asked for makes groups, and each has a name of its own that the page can read back", () => {
  for (const [fact, { bins }] of Object.entries(catalogue.traits))
    assert.deepEqual(Object.keys(GROUPS[fact]).toSorted(), bins.filter((bin) => bin !== "?").toSorted(), fact);
  const names = Object.values(GROUPS).flatMap((groups) => Object.values(groups));
  assert.equal(new Set(names).size, names.length);
  for (const { id } of catalogue.questions) {
    for (const name of names)
      for (const kind of ["everyone", "count"])
        assert.deepEqual(readReference(`${kind}:${id}:${name}`), {
          kind: "number",
          ref: `${kind}:${id}:${name}`,
          question: id,
        });
  }
  for (const wrong of [
    `${KNEEL}:woman`,
    `people:${KNEEL}:woman`,
    `everyone:${KNEEL}:cats`,
    `everyone:${KNEEL}:woman:cats`,
    `count:${KNEEL}:woman:disability`,
    `everyone:${KNEEL}:before-5`,
  ])
    assert.notEqual(readReference(wrong)?.kind, "number", wrong);
});

test("a figure for a group is the one that its people have in the tables, and there is none for fewer than 100", async () => {
  for (const most of [40, 2]) {
    for (const { id, traits } of catalogue.questions) {
      const { visit } = await openVisit({ most });
      visit.add(id);
      tapAll(visit, dice(id.length));
      await actionsOf(visit).show_answer({ question: id });
      await visit.compared();
      const numbers = visit.numbers(),
        { answer, step } = visit.shown(id),
        mine = answer.steps[step]?.match;
      for (const fact of traits) {
        for (const [value, name] of Object.entries(GROUPS[fact])) {
          for (const [kind, match] of [
            ["everyone", { [fact]: value }],
            ["count", mine && { ...mine, [fact]: value }],
          ]) {
            const about = match && visit.count.answer(id, match),
              group = about?.steps.find((one) => one.traits.length === Object.keys(match).length);
            const figure = group?.people >= 100 ? group : null;
            assert.equal(numbers[`${kind}:${id}:${name}`] ?? null, figure && numberOf(figure), `${kind}:${id}:${name}`);
          }
        }
      }
    }
  }
});
const numberOf = ({ share }) =>
  share < 0.01 ? "fewer than 1" : share > 0.99 ? "more than 99" : String(Math.round(share * 100));

// --- Why theirs is another one ---------------------------------------------------------------------------------

const BEFORE = [-20, -10, 0, 10, 20];
const HERS = { now: "0", disability: "yes", sex: "woman" };
const byAll = ({ now, disability, sex }) =>
  50 + BEFORE[now] + (disability === "yes" ? -5 : 5) + (sex === "woman" ? -3 : 3);

test("why: the largest difference comes first, and nothing is called a cause", async () => {
  assert.equal(
    await shownFor(await visitTo(KNEEL, byAll, { taps: HERS }), "why theirs is different"),
    "Of 100 people who could not kneel down and get up again before the operation, 30 could afterwards, with little or no difficulty. Of everyone, it was 50. That is the largest difference here, and nobody can say what caused it.",
  );
});

test("why: it works the same way round when theirs is higher", async () => {
  assert.match(
    await shownFor(
      await visitTo(KNEEL, byAll, { taps: { now: "4", disability: "no", sex: "man" } }),
      "why theirs is different",
    ),
    /^Of 100 people who could easily kneel down and get up again before the operation, 70 could afterwards, with little or no difficulty\. Of everyone, it was 50\. That is the largest difference here,/,
  );
});

test("why: two that differ much the same are both named, and with more than two of 100 between them only one", async () => {
  const saidWith = async (points) =>
    shownFor(
      await visitTo(
        KNEEL,
        ({ now, disability, sex }) =>
          50 + BEFORE[now] + (disability === "yes" ? -points : points) + (sex === "woman" ? -3 : 3),
        { taps: HERS },
      ),
      "why theirs is different",
    );
  for (const points of [20, 18]) {
    assert.match(
      await saidWith(points),
      new RegExp(
        `^Of 100 people who could not .* before the operation, 30 could afterwards.*, and of 100 people with a disability, ${50 - points}\\. Of everyone, it was 50\\. No other difference here is larger, and nobody can say what caused them\\.$`,
      ),
    );
  }
  assert.match(
    await saidWith(17),
    /^Of 100 people who could not .* before the operation, 30 could afterwards[^.]*\. Of everyone, it was 50\. That is the largest difference here,/,
  );
});

test("why: a difference that chance alone could make has no reason", async () => {
  const isLikeHer = (facts) => Object.entries(HERS).every(([fact, value]) => facts[fact] === value);
  const visit = await visitTo(KNEEL, (facts) => (isLikeHer(facts) ? 56 : 50), {
    taps: HERS,
    people: (facts) => (isLikeHer(facts) ? 150 : 1000),
  });
  assert.equal(
    await shownFor(visit, "why theirs is different"),
    "56 of 100 people like you could kneel down and get up again with little or no difficulty. Of everyone, it was 50 of 100. Chance alone could make that difference.",
  );
});

test("why: one that differs even more, but the other way, is not kept back", async () => {
  const against = ({ now, disability, sex }) =>
    50 + BEFORE[now] + (disability === "yes" ? -15 : 15) + (sex === "woman" ? -15 : 15);
  assert.match(
    await shownFor(
      await visitTo(KNEEL, against, { taps: { now: "4", disability: "yes", sex: "woman" } }),
      "why theirs is different",
    ),
    /^Of 100 people with a disability, 35 could kneel .* Of everyone, it was 50\. But of 100 people who could easily .* before the operation, it was 70\.$/,
  );
});

test("why: when it is much the same as everyone's, it says so, and names what goes either way", async () => {
  const mixed = ({ now, disability }) => 50 + BEFORE[now] + (disability === "yes" ? 20 : -20);
  assert.match(
    await shownFor(await visitTo(KNEEL, mixed, { taps: HERS }), "why theirs is different"),
    /^For people like you it was much the same as for everyone\. But of 100 people who could not .* before the operation, it was 30, and of 100 people with a disability, 70\.$/,
  );
  assert.equal(
    await shownFor(await visitTo(KNEEL, () => 50, { taps: HERS }), "why theirs is different"),
    "For people like you it was much the same as for everyone. Counted by one thing at a time, it was much the same, too.",
  );
});

test("why: whoever told one thing hears about that one, and whoever told nothing hears that the figure is everyone's", async () => {
  assert.match(
    await shownFor(await visitTo(KNEEL, byAll, { taps: { now: "0" } }), "why theirs is different"),
    /^Of 100 people who could not .*, 30 could afterwards.* Of everyone, it was 50\. Nobody can say what caused that\.$/,
  );
  assert.equal(
    await shownFor(await visitTo(KNEEL, byAll), "why theirs is different"),
    "You have said nothing about yourself for this, so the figure on the page is everyone's.",
  );
});

test("why: with fewer than 100 people like them it says so, and still what differs most", async () => {
  const visit = await visitTo(KNEEL, byAll, {
    taps: HERS,
    people: ({ now, disability, sex }) => (now === "0" && disability === "yes" && sex === "woman" ? 5 : 90),
  });
  const said = await shownFor(visit, "why theirs is different");
  assert.ok(visit.shown(KNEEL).step !== "everyone" || visit.shown(KNEEL).tooFew);
  assert.doesNotMatch(said, /NOTHING FOR/);
});

test("why: a question that counts by nothing that people said has only their age, and while a region is missing not even that", async () => {
  const visit = await visitTo("knee-again", () => 4),
    hears = (by) => shownFor(visit, by, "knee-again");
  for (const by of ["why theirs is different", "women and men"])
    assert.equal(
      await hears(by),
      "For this question this page counts by nothing but age. Of everyone, it was 4 of 100.",
      by,
    );
  visit.leftOutOf = () => ["London"];
  for (const by of ["why theirs is different", "women and men"])
    assert.equal(await hears(by), "For this question there is only one figure, for everyone: 4 of 100.", by);
});

// --- Before the page has asked --------------------------------------------------------------------------------

test("while the page hasn't asked about a goal, nobody is like the visitor there, whatever they said at another one", async () => {
  // Three answers for kneeling, and then: "My mum is 82. Can she still climb stairs after it?" The page shows everyone.
  const visit = await visitTo(KNEEL, byAll, { taps: { disability: "yes", sex: "woman" }, isEarly: true }),
    comparison = await visit.compared(),
    question = visit.questions.get(KNEEL);
  const { answer, step, group, tooFew } = visit.shown(KNEEL),
    numbers = visit.numbers();
  assert.deepEqual([answer.steps, step, group, tooFew], [[], "everyone", "everyone", false]);
  assert.deepEqual(
    [numbers[`count:${KNEEL}`], numbers[`partly:${KNEEL}`]],
    ["50", "50"],
    "every figure is of the same people",
  );
  assert.deepEqual(
    comparison.rows(question, { by: "why" }).map(({ isEveryone }) => isEveryone),
    [true],
  );
  assert.deepEqual(
    comparison.rows(question, { by: "sex" }).map(({ match, isTheirs }) => [match.sex, isTheirs]),
    [
      ["woman", false],
      ["man", false],
    ],
  );
  assert.equal(
    await shownFor(visit, "why theirs is different"),
    "You have said nothing about yourself for this, so the figure on the page is everyone's.",
  );
  assert.match(
    filledIn(visit, comparison.withTheTaps(comparison.hopeFor(question))),
    /^50 of 100 people could kneel .* 50 more could, but with more difficulty\./,
  );
  for (const { name } of visit.toAsk()) visit.tap(name, HERS[name.split(":")[0]]);
  await visit.answer(KNEEL);
  assert.deepEqual(visit.shown(KNEEL).answer.steps.at(-1).match, HERS, "and once it has asked, there is");
});

// --- One fact, whoever asks -----------------------------------------------------------------------------------

const OF_ALL =
  "Among everyone counted here, 47 of 100 women could kneel down and get up again with little or no difficulty, and 53 of 100 men.";

test("women and men: those who are like them otherwise first, as in the rows on the page, and then everyone", async () => {
  const visit = await visitTo(KNEEL, byAll, { taps: HERS });
  assert.equal(
    await shownFor(visit, "women and men"),
    "Among people otherwise like you, 22 of 100 women could kneel down and get up again with little or no difficulty, and 28 of 100 men. Of everyone, it was 47 and 53.",
  );
  visit.say("Is it because I'm a woman?");
  assert.equal(
    await shownFor(visit, "women and men"),
    "Among people otherwise like you, 22 of 100 women could kneel down and get up again with little or no difficulty, and 28 of 100 men. Nobody can say what caused the difference.",
  );
});

test("what is put into a language without a file says that it is of everyone, while the list is of people like them", async () => {
  const visit = await visitTo(KNEEL, byAll, { taps: HERS });
  visit.say("А як це було у чоловіків?");
  const { report } = await actionsOf(visit).compare({ by: "women and men", question: "" });
  assert.match(report, /^Among everyone counted here, \S+ of 100 women could /);
  assert.ok(!visit.comparison.open.ofAll);
});

test("two groups of people like them that lie close together: it says so, and nobody asks for a cause", async () => {
  const PAIR = (women, men) =>
    `Among people otherwise like you, ${women} of 100 women could kneel down and get up again with little or no difficulty, and ${men} of 100 men.`;
  for (const [women, men, people, said] of [
    [49, 51, 1000, "That is hardly a difference."],
    [47, 53, 150, "Chance alone could make that difference."],
  ]) {
    const visit = await visitTo(KNEEL, ({ sex }) => (sex === "woman" ? women : men), {
      taps: HERS,
      people: () => people,
    });
    assert.equal(
      await shownFor(visit, "women and men"),
      `${PAIR(women, men)} ${said} Of everyone, it was ${women} and ${men}.`,
    );
    visit.say("Is it because I'm a woman?");
    assert.equal(await shownFor(visit, "women and men"), `${PAIR(women, men)} ${said}`);
  }
});

test("how far figures lie apart: every two of them count, and the more people there are, the less chance can do", () => {
  const step = (of100, people) => ({ share: of100 / 100, can: (of100 * people) / 100, people });
  assert.equal(apart([step(30, 9000), step(32, 9000), step(31, 9000)]), "hardly");
  assert.equal(apart([step(30, 200), step(36, 200)]), "chance");
  assert.equal(apart([step(30, 9000), step(36, 9000)]), null);
  assert.equal(
    apart([step(30, 9000), step(38, 9000), step(34, 100)]),
    null,
    "the third one can be anything, and the first two still differ",
  );
  // Half of a thousand people did better than all of them. So the other half did worse, and that is twice as far.
  assert.deepEqual(
    [apart([step(52, 500), step(48, 1000)]), apart([step(52, 500), step(48, 1000)], { isPart: true })],
    ["chance", null],
  );
  assert.deepEqual([apart([step(30, 200)]), apart([])], [null, null], "there is nothing beside it");
});

test("women and men: only everyone for somebody who told nothing else, who looks at everyone, or for whom there are too few", async () => {
  assert.equal(await shownFor(await visitTo(KNEEL, byAll), "women and men"), OF_ALL);
  assert.equal(await shownFor(await visitTo(KNEEL, byAll, { taps: { sex: "woman" } }), "women and men"), OF_ALL);
  const visit = await visitTo(KNEEL, byAll, { taps: HERS });
  visit.choose(KNEEL, "everyone");
  assert.equal(await shownFor(visit, "women and men"), OF_ALL);
  const few = await visitTo(KNEEL, byAll, {
    taps: HERS,
    people: ({ now, disability, sex }) => (now === "0" && disability === "yes" && sex === "man" ? 60 : 1000),
  });
  assert.match(await shownFor(few, "women and men"), /^Among everyone counted here, 47 of 100 women could /);
  assert.equal(few.comparison.open.ofAll, true);
});

test("the rows on the page are about the same people as the sentence", async () => {
  for (const taps of [HERS, { now: "0" }, { sex: "woman" }, {}]) {
    for (const [by, isOften] of [
      ["women and men", true],
      ["disability", true],
      ["how it was before", false],
    ]) {
      const visit = await visitTo(KNEEL, byAll, { taps }),
        { report } = await actionsOf(visit).compare({ by, question: KNEEL });
      const { question, ...what } = visit.comparison.open,
        rows = visit.comparison.rows(visit.questions.get(question), what);
      const [first] = sentencesOf(visit.comparison.withTheTaps(report)),
        named = referencesIn(first).map(({ ref }) => ref);
      const where = `${JSON.stringify(taps)}, ${by}: ${first}`,
        isTold = Object.keys(taps).some((fact) => fact !== OTHER_PEOPLE[by]);
      assert.equal(what.ofAll, !(isOften && isTold), where);
      for (const ref of named) {
        assert.ok(ref.startsWith(what.ofAll ? "everyone:" : "count:"), where);
        assert.ok(
          rows.some(({ step }) => step && String(ofHundred(step.share)) === String(visit.numbers()[ref])),
          `${where} ${ref}`,
        );
      }
    }
  }
});

test("the rows that lead to the visitor's figure stand in the order in which they were asked, whatever their size", async () => {
  for (const { id, joint } of catalogue.questions) {
    const { visit } = await openVisit();
    visit.setJoint(joint);
    visit.add(id);
    const order = visit.toAsk().map(({ name }) => name.split(":")[0]);
    tapAll(visit);
    await visit.answer(id);
    await visit.compared();
    const { answer, step } = visit.shown(id),
      rows = visit.comparison.rows(visit.questions.get(id), { by: "why" }),
      mine = Object.keys(answer.steps[step]?.match ?? {});
    const between = rows.slice(1, mine.length ? -1 : undefined).map(({ match }) => Object.keys(match));
    assert.deepEqual(
      between,
      mine.length > 1 ? order.filter((fact) => mine.includes(fact)).map((fact) => [fact]) : [],
      id,
    );
    assert.ok(rows[0].isEveryone && (!mine.length || rows.at(-1).isTheirs), id);
  }
});

test("a sentence that begins like one from before is not taken for it", async () => {
  const visit = await visitTo(KNEEL, byAll, { taps: HERS }),
    hears = async (words) => (visit.say(words), shownFor(visit, "women and men"));
  const short = await hears("Is it different for men?"),
    long = await hears("Is it because I'm a woman?");
  assert.match(short, /Of everyone, it was/);
  assert.match(long, /Nobody can say what caused the difference\.$/);
  assert.doesNotMatch(long, /Of everyone/);
  assert.equal(await hears("Is it different for men?"), short);
});

test("how it was before the operation: the two ends", async () => {
  assert.equal(
    await shownFor(await visitTo(KNEEL, byAll, { taps: HERS }), "how it was before"),
    "Of 100 people who could not kneel down and get up again before the operation, 30 could afterwards, with little or no difficulty. Of 100 people who could easily kneel down and get up again before the operation, it was 70.",
  );
});

test("each age, and one alone that somebody names", async () => {
  // Of everyone 48, 49, 50 and 30 of 100, of the people like the visitor half as many. `few` is an age with too few of those.
  const agesFor = (few) => async (id, match) => ({
    ages: [
      ["under 60", 48],
      ["60 to 69", 49],
      ["70 to 79", 50],
      ["80 or over", 30],
    ].map(([age, can]) =>
      Object.keys(match).length
        ? age === few
          ? { id: age }
          : { id: age, people: 200, can, share: can / 200 }
        : { id: age, people: 1000, can: can * 10, share: can / 100 },
    ),
    unknown: 12,
  });
  const at = async (words, few = null, taps = HERS) => {
    const visit = await visitTo(KNEEL, byAll, { taps });
    visit.count.ages = agesFor(few);
    visit.say(words);
    return shownFor(visit, "age");
  };
  assert.equal(
    await at("I'm 82, does that matter?"),
    "Of 100 people like you aged 80 or over, 15 could kneel down and get up again with little or no difficulty. Of all people like you, it was 22.",
  );
  assert.equal(
    await at("I'm 74, does that matter?", null, { ...HERS, sex: "man" }),
    "Of 100 people like you aged 70 to 79, 25 could kneel down and get up again with little or no difficulty. Of all people like you, it was 28. Chance alone could make that difference.",
  );
  assert.match(
    await at("I'm 68, does that matter?"),
    /^Of 100 people like you aged 60 to 69, 25 could .* Of all people like you, it was 22\. Chance alone could make that difference\.$/,
  );
  assert.equal(
    await at("I'm 82, does that matter?", "80 or over"),
    "Of all people aged 80 or over, 30 of 100 could kneel down and get up again with little or no difficulty. Of everyone, it was 50.",
    "too few like them at that age",
  );
  assert.match(
    await at("I'm 74, does that matter?", null, {}),
    /^Of all people aged 70 to 79, 50 of 100 could .* Of everyone, it was 50\. That is hardly a difference\.$/,
  );
  assert.match(
    await at("What was it at my age?"),
    /^Of 100 people like you under 60, 24 could .*\. Between 60 and 69 it was 2[45], between 70 and 79 it was 25, and from 80 on it was 15\.$/,
  );
  assert.match(
    await at("What was it at my age?", "under 60"),
    /^Of everyone under 60, 48 of 100 could .*\. Between 60 and 69 it was 49, between 70 and 79 it was 50, and from 80 on it was 30\.$/,
  );
});

test("an age that has no figure of its own is never named with one", async () => {
  const visit = await visitTo(KNEEL, byAll, { taps: HERS, words: ["I'm 52, does that matter?"] });
  assert.doesNotMatch(await shownFor(visit, "age"), /NOTHING FOR/);
});

test("what a question can't be counted by is said plainly, with all that it can", async () => {
  const visit = await visitTo(KNEEL, byAll, { taps: HERS });
  assert.equal(
    await shownFor(visit, "other illnesses"),
    "I can't compare this by other illnesses, only by how it was before the operation, having a disability or not, being a woman or a man and their age.",
  );
  visit.leftOutOf = () => ["London"]; // then there are no ages
  assert.equal(
    await shownFor(visit, "other illnesses"),
    "I can't compare this by other illnesses, only by how it was before the operation, having a disability or not and being a woman or a man.",
  );
});

test("what the records say nothing about is said so, and so is what they do tell but this page leaves out", async () => {
  const visit = await visitTo(KNEEL, byAll, { taps: HERS }),
    counts =
      "For this question this page counts by how it was before the operation, having a disability or not, being a woman or a man and their age.";
  const hears = async (words, question = "") => (
    visit.say(words),
    shownFor(visit, "why theirs is different", question)
  );
  assert.equal(
    await hears("Would it be better if I lost weight?"),
    `The records behind these figures say nothing about people's weight. Your surgeon or your GP is the one to ask. ${counts}`,
  );
  assert.equal(
    await hears("I live alone, does that matter?"),
    "People were asked whether they live alone, but this page doesn't count by that.",
  );
  // "job" names another goal, everyday work. An AI may take it for that, too.
  for (const question of ["", "knee-work"])
    assert.equal(
      await hears("Does my job matter?", question),
      `The records behind these figures say nothing about the work people do or the money they have. ${counts}`,
    );
  assert.deepEqual([visit.question, visit.comparison.open.question], [KNEEL, KNEEL]);
  assert.equal(
    await shownFor(await visitTo("knee-again", () => 4, { words: ["Does smoking matter?"] }), "age", "knee-again"),
    "The records behind these figures say nothing about smoking. Your surgeon or your GP is the one to ask.",
  );
});

test("of everyone, too, a difference that is hardly one is called that, also for an AI, and nobody asks what caused it", async () => {
  const visit = await visitTo(KNEEL, () => 40),
    HARDLY = "That is hardly a difference.";
  visit.count.ages = async () => ({
    ages: ["under 60", "60 to 69", "70 to 79", "80 or over"].map((id) => ({ id, people: 1000, can: 400, share: 0.4 })),
    unknown: 12,
  });
  for (const [words, by, figures] of [
    ["Does it depend on how it was before?", "how it was before", 2],
    ["Is it because I'm a woman?", "women and men", 2],
    ["Is it because of my age?", "age", 4],
    ["Is it because I'm 82?", "age", 2],
    ["Is it because I couldn't kneel at all before?", "how it was before", 2],
    ["What about women over 80?", "age", 2],
  ]) {
    visit.say(words);
    const { report } = await actionsOf(visit).compare({ by, question: "" }),
      said = filledIn(visit, visit.comparison.withTheTaps(report));
    assert.ok(report.endsWith(HARDLY) && said.endsWith(HARDLY), `${words} ${said}`);
    assert.equal(said.match(/\b40\b/g).length, figures, `${words} ${said}`);
    assert.doesNotMatch(said, /Nobody can say/, words);
  }
});

// --- For every question and every fact -------------------------------------------------------------------------

test("whatever is compared, for every question: up to three sentences, and every figure in them is on the page", async () => {
  for (const { id, joint } of catalogue.questions) {
    for (const seed of [1, 2, 3]) {
      const { visit } = await openVisit({ most: seed === 3 ? 2 : 40 }),
        actions = actionsOf(visit);
      visit.setJoint(joint);
      visit.add(id);
      if (seed > 1) tapAll(visit, dice(seed * id.length));
      await actions.show_answer({ question: id, ...(seed === 1 && { group: "everyone" }) });
      for (const by of Object.keys(OTHER_PEOPLE)) {
        const result = await actions.compare({ by, question: id }),
          where = `${id}, ${by}: ${result.report}`,
          fact = OTHER_PEOPLE[by];
        if (!result.shown) {
          // some invented tables are so small that no group of a fact has 100 people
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
  const { visit } = await openVisit({ words: ["Hello"] }),
    actions = actionsOf(visit);
  assert.deepEqual(Object.keys(await actions.compare({ by: "women and men" })), ["shown", "next"]);
  assert.equal(visit.comparison.open, null);
  const there = await visitTo(KNEEL, byAll, { taps: HERS });
  const { report } = await actionsOf(there).compare({ by: "the phases of the moon", question: "g99" });
  assert.match(
    report,
    /^I have counted it again for everyone who has just one thing in common with you, .*\[everyone:knee-kneel\] of 100\. Nobody can say what caused it\.$/,
  );
  assert.deepEqual(there.comparison.open, { question: KNEEL, by: "why" });
});

test("a figure that is not on the page yet is counted for everyone, and why theirs differs puts it on the page", async () => {
  const { visit } = await openVisit({ words: ["I want to kneel and walk again with my new knee."] }),
    actions = actionsOf(visit);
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
  assert.equal(
    filledIn(visit, comparison.withTheTaps(comparison.hopeFor(visit.questions.get(KNEEL)))),
    "22 of 100 people like you could kneel down and get up again with little or no difficulty, about six months after a new knee. 78 more could, but with more difficulty. That is how it went for others, not what will happen to you.",
  );
});
