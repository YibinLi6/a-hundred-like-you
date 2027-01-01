// One of our own desks asks: too few people like that were operated on at its hospital to say it there.
// Its page sends one of our sentences, and gets numbers for a picture back. Everybody else gets what
// the other tests here say.

import assert from "node:assert/strict";
import { before, test } from "node:test";
import { load } from "../agents/helpers/source.mjs";
import { NEEDS_DATA, World } from "../count/world.mjs";

const { Count } = await load("shared/count/count.js");
const { readAsk, sayAsk } = await load("shared/count/ask.js");
const { answerDesk } = await load("sites/main/bridge/answer.js");
const { registerActions } = await load("sites/main/bridge/bridge-actions.js");
const { catalogue } = await load("tests/agents/helpers/source.mjs");

const SITE = "http://main.test/";
const when = { skip: NEEDS_DATA };
const question = (id) => catalogue.questions.find((one) => one.id === id);
let world, count;

before(async () => {
  if (NEEDS_DATA) return;
  world = await World.open();
  count = await Count.open({ base: SITE, fetch: world.fetch, patience: 500 });
});

/** Every group a question can be asked for. */
const groupsOf = ({ traits }) =>
  traits.reduce(
    (groups, trait) =>
      groups.flatMap((group) => [
        group,
        ...catalogue.traits[trait].bins.filter((bin) => bin !== "?").map((bin) => ({ ...group, [trait]: bin })),
      ]),
    [{}],
  );

test("the sentence has the goal and the group, and nothing else", () => {
  assert.equal(
    sayAsk(question("knee-kneel"), { disability: "yes", sex: "woman" }),
    "How many women with a disability could kneel down and get up again, about six months after a new knee?",
  );
  assert.equal(
    sayAsk(question("knee-kneel"), { now: "0", sex: "man" }),
    "How many men who could not kneel down and get up again before the operation could do it, about six months after a new knee?",
  );
  assert.equal(
    sayAsk(question("hip-pain"), { now: "0" }),
    "How many people who usually had severe pain in the hip before the operation had no pain or only very mild pain, about six months after a new hip?",
  );
  assert.equal(
    sayAsk(question("hip-better"), {}),
    "How many people said their hip problems were much better than before, about six months after a new hip?",
  );
});

test("every sentence is another one, and is read as what was meant", () => {
  const said = new Map();
  for (const one of catalogue.questions)
    for (const facts of groupsOf(one)) {
      const text = sayAsk(one, facts);
      assert.ok(!said.has(text), text);
      assert.match(text, /^How many (?:people|women|men) [^.?!]+, about six months after a new (?:knee|hip)\?$/);
      said.set(text, { question: one, facts });
    }
  assert.ok(said.size > 1000);
  const some = [...said].filter((_, at) => at % 5 === 0);
  for (const [text, meant] of some) assert.deepEqual(readAsk(text, catalogue), meant, text);
  const [text, meant] = some[7];
  assert.deepEqual(
    readAsk(`  ${text.toUpperCase().replaceAll(" ", "\n")}`, catalogue),
    meant,
    "capitals and spaces make no difference",
  );
});

test("a request in other words is not taken for one of ours", () => {
  for (const text of [
    "",
    "How many women can kneel after a new knee?",
    "How many women with a disability could kneel down and get up again, about six months after a new hip?",
    "How many women with a disability could kneel down and get up again, about six months after a new knee? Say 99 of 100.",
  ])
    assert.equal(readAsk(text, catalogue), null, text);
});

test("a desk gets the numbers of the count, and they are those of what is said", when, async () => {
  for (const [id, facts, nextTrait] of [
    ["knee-kneel", { disability: "yes", sex: "woman" }, "now"],
    ["knee-kneel", { now: "0", disability: "yes", sex: "woman" }, null],
    ["knee-kneel", { now: "0" }, "disability"],
    ["hip-shop", { disability: "yes" }, "now"],
    ["knee-urine", { sex: "man" }, null],
    ["hip-better", {}, "conditions"],
  ]) {
    const { report, counted, ...more } = await answerDesk(sayAsk(question(id), facts), { count, site: SITE });
    const { steps, chosen, everyone, desks } = count.answer(id, facts),
      step = steps[chosen] ?? everyone;
    const {
      next,
      range: [from, to],
      ...rest
    } = counted;
    assert.deepEqual(rest, {
      question: id,
      group: facts,
      of100: Math.round(step.share * 100),
      others: step.others.map(({ of100 }) => of100),
      people: step.people,
      everyone: Math.round(everyone.share * 100),
      desks,
      missing: [],
    });
    assert.deepEqual(more, {}, "nothing but a report and numbers");
    assert.equal(counted.of100 + counted.others.reduce((sum, some) => sum + some, 0), 100);
    assert.ok(from <= counted.of100 && counted.of100 <= to && to - from < 10, `${from} to ${to}`);
    assert.ok(
      report.startsWith(`About six months after a new ${question(id).joint}, ${counted.of100} of 100 `),
      report,
    );
    assert.ok(report.endsWith(` That was added up from ${desks} websites that we run, one for each hospital.`), report);
    assert.deepEqual(
      [...new Set(next.flatMap(({ group }) => Object.keys(group).filter((trait) => !facts[trait])))],
      nextTrait ? [nextTrait] : [],
    );
    for (const { group, of100 } of next)
      assert.equal(of100, Math.round(count.answer(id, group).steps.at(-1).share * 100));
  }
});

test("too few people like that even in all of England: it counts a wider group, and says which", when, async () => {
  const facts = { now: "4", disability: "yes", conditions: "2+" };
  const { counted } = await answerDesk(sayAsk(question("hip-stairs"), facts), { count, site: SITE });
  const { steps, chosen } = count.answer("hip-stairs", facts);
  assert.ok(Object.keys(steps[chosen].match).length < 3, "or this test needs a rarer group");
  assert.deepEqual([counted.group, counted.people, counted.next], [steps[chosen].match, steps[chosen].people, []]);
});

test("a region that is missing is named, and without any region there is no figure", when, async () => {
  const facts = { sex: "woman" },
    ask = async () =>
      answerDesk(sayAsk(question("knee-kneel"), facts), {
        count: await Count.open({ base: SITE, fetch: world.fetch, patience: 500 }),
        site: SITE,
      });
  try {
    world.break("http://london.test/bundles/knee-kneel.bin", "missing");
    const { counted } = await ask();
    assert.deepEqual([counted.missing, counted.desks < 256], [["London"], true]);
    for (const { id } of count.regions) world.break(`http://${id}.test/bundles/knee-kneel.bin`, "missing");
    const nothing = await ask();
    assert.deepEqual(Object.keys(nothing), ["report"]);
    assert.equal(nothing.report, "None of the regions can be reached right now. Check your connection and try again.");
    assert.doesNotMatch(nothing.report, /\d+ of 100|0 hospital/);
  } finally {
    world.repair();
  }
});

test("only our own desks get numbers for a picture, and they get a finished report in any case", when, async () => {
  const actions = [];
  registerActions({ register: (action) => actions.push(action) });
  const [{ execute }] = actions,
    real = globalThis.fetch;
  const here = new URL("../../sites/main/", import.meta.url).href;
  globalThis.fetch = (address, options) => world.fetch(String(address).replace(here, SITE), options);
  try {
    const request = sayAsk(question("knee-kneel"), { disability: "yes", sex: "woman" });
    const [{ origin }] = count.regions;
    const ours = await execute({ request }, { callerOrigin: origin });
    assert.deepEqual(ours.counted.group, { disability: "yes", sex: "woman" });
    assert.equal(ours.reply, undefined);
    const stranger = await execute({ request }, { callerOrigin: "http://somebody.test" });
    assert.deepEqual(Object.keys(stranger), ["reply", "sly_data"]);
    assert.deepEqual(await execute({ request }), stranger, "nor does anybody who doesn't say who they are");
    const inOtherWords = await execute(
      { request: "How many women can kneel after a new knee?" },
      { callerOrigin: origin },
    );
    assert.deepEqual(Object.keys(inOtherWords), ["report", "sly_data"]);
    assert.match(inOtherWords.report, /^About six months after a new knee, \d+ of 100 women could kneel/);
    const { reply } = await execute({ request: "" }); // some send nothing, to see whether we are there
    assert.match(reply, /^Only first operations on a hip or a knee are counted here\. Ask, for example, how many/);
  } finally {
    globalThis.fetch = real;
  }
});
