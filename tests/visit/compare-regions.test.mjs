// A figure counted again for other people comes from the same regions as the one beside it. If a region is left out of the
// answer, because its desk lies or because it does not answer, it is left out of every row, too. And the ages can't leave
// one out, so then there are none.

import assert from "node:assert/strict";
import { beforeEach, before, test } from "node:test";
import { answerFrom, ENOUGH_PEOPLE, ofHundred } from "../../kit/lib/answer.js";
import { Count, widened } from "../../shared/count/count.js";
import { inRoot, readJson } from "../../tools/files.mjs";
import { NEEDS_DATA, World } from "../count/world.mjs";
import { catalogue, load } from "./helpers/world.mjs";

const { bigLie } = await load("sites/main/check/js/liar.js");
const { visitActions } = await load("sites/main/js/actions.js");
const { GROUPS } = await load("sites/main/js/compare/groups.js");
const { Visit } = await load("sites/main/js/visit.js");
const { the_lie_of_the_review: LIE } = await readJson(inRoot("research", "results", "one_liar.json"));

const skip = NEEDS_DATA,
  KNEEL = "knee-kneel",
  HERS = { now: "0", disability: "yes", sex: "woman" },
  WAYS = ["why", "now", "disability", "sex"];
let world, honest;
before(async () => {
  if (skip) return;
  world = await World.open();
  honest = await (await Count.open({ base: "http://main.test/", fetch: world.fetch })).table(KNEEL);
});
beforeEach(() => world?.repair());

/** A visit with the figure for kneeling on the page, counted from the tables as they are served now. */
async function visitNow() {
  const count = await Count.open({ base: "http://main.test/", fetch: world.fetch, patience: 1500 });
  const visit = new Visit({ catalogue, count, partners: null }),
    question = visit.questions.get(KNEEL);
  visit.add(KNEEL);
  for (const { name } of visit.toAsk()) visit.tap(name, HERS[name.split(":")[0]]);
  await visit.answer(KNEEL);
  await visit.compared();
  const compare = visitActions(visit).find(({ name }) => name === "compare").execute;
  return {
    visit,
    question,
    says: async (words, by = "age") => {
      visit.say(words);
      return visit.comparison.withTheTaps((await compare({ by, question: KNEEL })).report);
    },
  };
}

/** What a group's figure is without these regions, added up here and not by the page. */
function byHand(match, without = []) {
  const { layout, regions } = honest,
    counts = new Array(layout.size).fill(0);
  for (const { id, counts: some } of regions)
    if (!without.includes(id))
      some.forEach((people, cell) => {
        counts[cell] += people;
      });
  const { everyone, steps } = answerFrom(layout, counts, match),
    facts = Object.keys(match).length;
  const step = facts ? (steps.find(({ traits }) => traits.length === facts) ?? { people: 0 }) : everyone; // hardly anybody could kneel easily before
  return widened(step, KNEEL);
}

/** Holds every row of every comparison, and every reference to a group, against a count without these regions. */
function holds({ visit, question }, without) {
  const numbers = visit.numbers();
  let rows = 0;
  for (const by of WAYS)
    for (const ofAll of [false, true])
      for (const { match, step } of visit.comparison.rows(question, { by, ofAll })) {
        const right = byHand(match, without),
          where = `${by} ${JSON.stringify(match)}`;
        if (right.people < ENOUGH_PEOPLE) assert.equal(step, null, where);
        else assert.deepEqual([step.people, step.can, step.share], [right.people, right.can, right.share], where);
        rows += 1;
      }
  assert.ok(rows > 20, String(rows));
  for (const [fact, groups] of Object.entries(GROUPS))
    if (question.traits.includes(fact))
      for (const [value, name] of Object.entries(groups)) {
        const right = byHand({ [fact]: value }, without);
        assert.equal(
          numbers[`everyone:${KNEEL}:${name}`],
          right.people < ENOUGH_PEOPLE ? undefined : String(ofHundred(right.share)),
          name,
        );
      }
}

test("while every region is in, each row is what all nine together say", { skip }, async () => {
  const now = await visitNow();
  assert.deepEqual(now.visit.shown(KNEEL).answer.regions.leftOut, []);
  holds(now, []);
  assert.match(
    await now.says("And at 82?"),
    /^Of 100 people like you aged 80 or over, \[count:knee-kneel:80-or-over\] could kneel /,
  );
});

test(
  "for all forty questions each group has the figure that a second program counted in NHS England's files",
  { skip },
  async () => {
    const recount = await readJson(inRoot("research", "recount", "results", "groups.json")),
      { visit } = await visitNow();
    let figures = 0;
    for (const { id, traits } of catalogue.questions) {
      await visit.countEveryone([id]);
      const numbers = visit.numbers();
      for (const fact of traits)
        for (const [value, name] of Object.entries(GROUPS[fact])) {
          const [people, can] = recount[id][traits.map((one) => (one === fact ? value : "any")).join(" ")] ?? [0, 0]; // it left out what is too small
          assert.equal(
            numbers[`everyone:${id}:${name}`],
            people < ENOUGH_PEOPLE ? undefined : String(ofHundred(can / people)),
            `${id} ${name}`,
          );
          figures += people >= ENOUGH_PEOPLE ? 1 : 0;
        }
    }
    assert.ok(figures > 200, `${figures} figures`);
  },
);

test(
  "the four ages of everyone are called hardly different where a second program has them no more than two apart",
  { skip },
  async () => {
    const { "every group at each age": recount } = await readJson(inRoot("research", "recount", "results", "age.json")),
      { visit } = await visitNow(),
      found = [];
    const compare = visitActions(visit).find(({ name }) => name === "compare").execute;
    for (const { id, joint, traits } of catalogue.questions) {
      if (joint !== visit.joint) visit.setJoint(joint);
      const ages = recount[id][traits.map(() => "any").join(" ") || "any"].map(([people, can]) =>
          ofHundred(can / people),
        ),
        isClose = Math.max(...ages) - Math.min(...ages) <= 2;
      visit.say("And by age?");
      const { report } = await compare({ by: "age", question: id });
      assert.equal(report.endsWith("That is hardly a difference."), isClose, `${id}, ${ages}: ${report}`);
      if (isClose) found.push(id);
    }
    assert.ok(found.length > 8 && found.length < 20, found.join(", "));
  },
);

test(
  "of each fact the guide names the first group and the one farthest from it, and says that they hardly differ only when that holds for all groups",
  { skip },
  async () => {
    const recount = await readJson(inRoot("research", "recount", "results", "groups.json")),
      { visit } = await visitNow(),
      others = [];
    const compare = visitActions(visit).find(({ name }) => name === "compare").execute,
      named = { now: "how it was before", conditions: "other illnesses" };
    for (const { id, joint, traits } of catalogue.questions) {
      if (joint !== visit.joint) visit.setJoint(joint);
      for (const fact of traits.filter((one) => one in named)) {
        const groups = Object.entries(GROUPS[fact]).map(([value, name]) => [
          name,
          ...(recount[id][traits.map((one) => (one === fact ? value : "any")).join(" ")] ?? [0, 0]),
        ]);
        const all = groups
            .filter(([, people]) => people >= ENOUGH_PEOPLE)
            .map(([name, people, can]) => ({ name, of100: ofHundred(can / people) })),
          [first] = all;
        const farthest = Math.max(...all.map(({ of100 }) => Math.abs(of100 - first.of100))),
          isNone = all.every((one) => all.every((other) => Math.abs(one.of100 - other.of100) <= 2));
        visit.say("Does it depend on that?");
        const { report } = await compare({ by: named[fact], question: id }),
          [one, other] = [...report.matchAll(/\[everyone:[\w-]+:([\w-]+)\]/g)].map(([, name]) =>
            all.find((group) => group.name === name),
          );
        assert.deepEqual([one, Math.abs(other.of100 - first.of100)], [first, farthest], `${id} ${fact}: ${report}`);
        assert.equal(/hardly a difference|Chance alone/.test(report), isNone, `${id} ${fact}: ${report}`);
        if (other !== all.at(-1)) others.push([id, first.of100, other.of100, all.at(-1).of100]);
      }
    }
    // Of those with severe pain in the hip 71 had hardly any afterwards, and of those with very mild pain 86. The 119 who had
    // had none come last in the list. Next to them, chance could make the difference, and pain before would seem not to matter.
    assert.deepEqual(others, [["hip-pain", 71, 86, 76]]);
  },
);

test(
  "a region with a lying desk is left out of every row, as it is out of the answer beside them",
  { skip },
  async () => {
    const { layout, regions } = honest,
      liar = regions.find(({ id }) => id === LIE.its_lie.region);
    await world.lie(liar, KNEEL, bigLie(layout, regions, liar, LIE.group).find(({ id }) => id === liar.id).counts);
    const now = await visitNow(),
      { visit, question } = now;
    assert.deepEqual(
      visit.shown(KNEEL).answer.regions.leftOut.map(({ id, reason }) => [id, reason]),
      [[liar.id, "apart"]],
    );
    holds(now, [liar.id]);
    assert.notEqual(byHand({}, [liar.id]).people, byHand({}).people);
    // The file with the ages has the people of all regions in it.
    assert.equal(visit.comparison.canCount(question, "age"), false);
    assert.match(
      await now.says("And at 82?"),
      /^I can't compare ages right now\. A region is missing from the figure on the page, [^\[]+$/,
    );
    assert.equal(visit.comparison.open.by, "why");
    assert.match(
      await now.says("What about women over 80?"),
      /^I can't compare ages right now\. .+ Among people otherwise like you, \[count:knee-kneel:woman\] of 100 women could /,
    );
    assert.deepEqual(visit.comparison.open, { question: KNEEL, by: "sex", value: "woman", ofAll: false });
    assert.deepEqual(
      Object.keys(visit.numbers()).filter((ref) => /60|70|80/.test(ref)),
      [],
    );
  },
);

test("when a region comes in later, the answer and the rows change together", { skip }, async () => {
  const late = honest.regions.find(({ id }) => id !== LIE.its_lie.region),
    address = `http://${late.id}.test/bundles/${KNEEL}.bin`;
  world.break(address, "missing");
  const now = await visitNow(),
    { visit, question } = now,
    people = () => visit.shown(KNEEL).answer.everyone.people;
  assert.deepEqual(
    visit.shown(KNEEL).answer.regions.leftOut.map(({ id }) => id),
    [late.id],
  );
  holds(now, [late.id]);
  assert.equal(people(), byHand({}, [late.id]).people);
  world.repair();
  await visit.countEveryone([KNEEL]); // "How did everyone get on?" asks for the missing one again
  assert.deepEqual(visit.shown(KNEEL).answer.regions.leftOut, []);
  assert.equal(people(), byHand({}).people);
  assert.equal(visit.comparison.canCount(question, "age"), true);
  holds(now, []);
});

test(
  "a group that somebody chose isn't kept when a region is missing and fewer than 100 people are left in it",
  { skip },
  async () => {
    const id = "hip-pain",
      open = () => Count.open({ base: "http://main.test/", fetch: world.fetch, patience: 1500 });
    const visit = new Visit({ catalogue, count: await open(), partners: null });
    visit.setJoint("hip");
    visit.add(id);
    for (const { name } of visit.toAsk()) name.startsWith("now:") ? visit.tap(name, "4") : visit.skip(name);
    await visit.answer(id);
    const { step, answer } = visit.shown(id);
    visit.choose(id, "everyone"); // there and back on the switch
    visit.choose(id, step);
    // They come back after a reload, and one region doesn't answer
    world.break(`http://south-east.test/bundles/${id}.bin`, "missing");
    const later = new Visit({ catalogue, count: await open(), partners: null });
    await later.restore(visit.snapshot());
    await later.answer(id);
    const now = later.shown(id),
      were = answer.steps[step].people,
      are = now.answer.steps[step].people;
    assert.ok(were >= ENOUGH_PEOPLE && are < ENOUGH_PEOPLE, `${were} people, then ${are}`);
    assert.deepEqual([now.step, now.group], ["everyone", "everyone"]);
  },
);
