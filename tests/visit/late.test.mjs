// Somebody asks a desk, a region or an AI for something, and goes on before it answers. What comes then
// must fit the visit as it is by now, or stay away.

import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogue, load, openVisit, tapAll } from "./helpers/world.mjs";

const { visitActions } = await load("sites/main/js/actions.js");
const { knownAnswer } = await load("sites/main/js/route/known-answer.js");
const { sentencesIn, worriesOf } = await load("sites/main/js/sentences.js");
const { Visit } = await load("sites/main/js/visit.js");

/** Holds back what a method of `site` answers. Returns a function that lets it go. */
function late(site, method) {
  const real = site[method].bind(site);
  let release;
  const wait = new Promise((resolve) => {
    release = resolve;
  });
  site[method] = async (...request) => {
    await wait;
    return real(...request);
  };
  return release;
}

async function withKneeling() {
  const world = await openVisit();
  world.visit.add("knee-kneel");
  return world;
}

test("a hospital that they turn down while its desk still answers leaves nothing behind", async () => {
  for (const next of [null, "RVR"]) {
    const { visit, partners } = await withKneeling(),
      answer = late(partners, "figure");
    visit.setHospital("RRF");
    const asked = visit.showHospital("RRF:knee-kneel");
    visit.setHospital(next); // "Not this one"
    answer();
    assert.equal(await asked, null);
    visit.draftSheet();
    assert.deepEqual(
      [visit.figures, visit.references(), visit.sheet.questions.map(({ kind }) => kind)],
      [[], [], ["goal"]],
    );
  }
});

test("a card that is asked for twice before its desk answers is there once", async () => {
  const { visit, partners } = await withKneeling(),
    answer = late(partners, "card");
  const asked = [visit.showCards(["E07"]), visit.showCards(["E07", "H03"])];
  answer();
  assert.deepEqual(
    (await Promise.all(asked)).map(({ shown }) => shown),
    [["E07"], ["E07", "H03"]],
  );
  assert.deepEqual(
    visit.cards.map(({ ref }) => ref),
    ["E07", "H03"],
  );
});

test("cards of two desks don't wait for each other", async () => {
  const { visit, partners } = await withKneeling(),
    { card } = partners;
  partners.card = (ref) => (ref === "E07" ? new Promise(() => {}) : card.call(partners, ref)); // this desk never answers
  visit.showCards(["E07", "H03"]);
  for (let turns = 0; turns < 200 && !visit.cards.length; turns += 1)
    await new Promise((resolve) => setTimeout(resolve, 5));
  assert.deepEqual(
    visit.cards.map(({ ref }) => ref),
    ["H03"],
  );
});

/** A visit on a page in Spanish. `translated(desk)` stands for what a desk sends when it is asked what its cards say in that language. */
async function inSpanish(translated) {
  const world = await withKneeling(),
    language = { code: "es", sentences: {} },
    asked = [],
    heardOf = [];
  world.partners.translated = async (desk, code) => {
    asked.push(`${desk} ${code}`);
    return translated(desk);
  };
  world.visit.finder.language = "es";
  await world.visit.speak(language);
  world.visit.on("change", ({ what }) => heardOf.push(what));
  return { ...world, language, asked, heardOf };
}
async function timeOf(work) {
  const from = performance.now();
  await work();
  return performance.now() - from;
}

test("a card waits a moment for its translation, is there without it, and is drawn again when that comes", async () => {
  let send;
  const comes = new Promise((resolve) => {
    send = resolve;
  });
  const { visit, asked, heardOf, language } = await inSpanish(() => comes);
  assert.deepEqual(asked, [], "nobody has asked a desk for a card yet");
  const time = await timeOf(() => visit.showCards(["E07"]));
  assert.ok(time > 1000 && time < 3000, `${time} ms`);
  const [{ title }] = visit.cards;
  assert.deepEqual([asked, heardOf, visit.translationOf(title)], [["evidence es"], ["cards"], undefined]);
  send({ [title]: "Una clase para arrodillarse" });
  await new Promise(setImmediate);
  assert.deepEqual(
    [heardOf, visit.translationOf(title), language.sentences[title]],
    [["cards", "translation"], "Una clase para arrodillarse", "Una clase para arrodillarse"],
  );
  assert.ok((await timeOf(() => visit.showCards(["E11"]))) < 500, "the next one doesn't have to wait");
  assert.deepEqual(heardOf, ["cards", "translation", "cards"]);
});

test("a translation that can't be had is asked for once for an answer, and again for the next one", async () => {
  const { visit, asked, heardOf } = await inSpanish(async () => {
    throw new Error("404");
  });
  assert.ok((await timeOf(() => visit.showCards(["E07", "E11"]))) < 500);
  assert.deepEqual([visit.cards.length, asked, heardOf], [2, ["evidence es"], ["cards"]]);
  await visit.showCards(["E07"]);
  assert.deepEqual(asked, ["evidence es", "evidence es"]);
});

test("neither the signs that need a call nor another language of the page wait for a translation", async () => {
  const { visit, partners, asked } = await inSpanish(() => new Promise(() => {})),
    { card } = partners;
  partners.card = async (ref) =>
    ref === "H01"
      ? { ref, desk: "recovery", title: "Signs that need a call", when: "urgent", joints: ["knee"], goals: [] }
      : card.call(partners, ref);
  assert.ok((await timeOf(() => visit.showCards(["H01", "H03"]))) < 500, "nor what comes with these signs");
  assert.deepEqual(
    visit.cards.map(({ ref }) => ref),
    ["H01", "H03"],
  );
  assert.ok((await timeOf(() => visit.speak({ code: "zh", sentences: {} }))) < 500);
  assert.deepEqual(asked, ["recovery es", "recovery zh"]);
});

/** What the page keeps of a visit with a card, a hospital and a sheet, and the visit itself. */
async function beforeAReload() {
  const world = await withKneeling(),
    { visit } = world;
  await visit.showCards(["E07", "H03"]);
  visit.setHospital("RRF");
  await visit.showHospital("RRF:knee-kneel");
  visit.draftSheet();
  visit.go("answer", "knee-kneel");
  return { ...world, kept: JSON.stringify(visit.snapshot()) };
}
const refsOf = (visit) => [visit.cards, visit.figures].map((all) => all.map(({ ref }) => ref));

test("after a reload the visit is there at once, and what its desks send comes when they answer", async () => {
  const { visit, count, partners, kept } = await beforeAReload();
  const later = new Visit({ catalogue, count }); // no desk has answered yet, and nobody knows their addresses
  later.restore(JSON.parse(kept));
  assert.deepEqual([later.scene, later.question, later.goals], ["answer", "knee-kneel", visit.goals]);
  assert.deepEqual(
    [later.hospital, ...refsOf(later), later.sheet.questions.map(({ kind }) => kind)],
    [null, [], [], ["goal"]],
  );
  assert.equal(JSON.stringify(later.snapshot()), kept, "another reload before that loses nothing");
  const heardOf = [];
  later.on("change", ({ what }) => heardOf.push(what));
  later.partners = partners;
  await later.restored;
  assert.deepEqual([later.hospital, ...refsOf(later), later.sheet], [visit.hospital, ...refsOf(visit), visit.sheet]);
  assert.deepEqual([...new Set(heardOf)].sort(), ["cards", "figures", "hospital", "partners", "sheet"]);
});

test("one reload while a desk can't be reached forgets nothing", async () => {
  const { visit, count, partners, kept } = await beforeAReload(),
    { card, figure } = partners;
  partners.card = async () => {
    throw new Error("no network");
  };
  partners.figure = async () => ({ ok: false, reason: "late" });
  const later = new Visit({ catalogue, count, partners });
  await later.restore(JSON.parse(kept));
  assert.deepEqual([later.hospital?.code, ...refsOf(later)], ["RRF", [], []]);
  assert.equal(JSON.stringify(later.snapshot()), kept);
  Object.assign(partners, { card, figure });
  const last = new Visit({ catalogue, count, partners });
  await last.restore(JSON.parse(JSON.stringify(later.snapshot())));
  assert.deepEqual(refsOf(last), refsOf(visit));
});

/** Somebody has asked the guide how it went with the stairs, and the desks still count. */
async function whileCounting() {
  const { visit, count } = await openVisit({ words: ["I want to climb the stairs with my new knee."] });
  visit.matchWords();
  visit.keep("g1");
  tapAll(visit);
  const answer = late(count, "table"),
    tools = Object.fromEntries(visitActions(visit).map(({ name, execute }) => [name, execute]));
  return { visit, tools, answer, asked: tools.show_answer({ question: "g1" }) };
}

test("whoever changes the joint while the desks count sees the answer for that one", async () => {
  const { visit, answer, asked } = await whileCounting();
  visit.setJoint("hip");
  tapAll(visit);
  answer();
  assert.equal((await asked).question, "hip-stairs");
  assert.deepEqual(
    [visit.scene, visit.question, visit.goals.map(({ question }) => question)],
    ["answer", "hip-stairs", ["hip-stairs"]],
  );
});

test("whoever leaves the goal out while the desks count is not taken to its answer", async () => {
  const { visit, answer, asked } = await whileCounting(),
    { scene } = visit;
  visit.drop("g1");
  answer();
  assert.equal((await asked).shown, false);
  assert.deepEqual([visit.scene, visit.goals.map(({ state }) => state)], [scene, ["dropped"]]);
});

test("a sheet that an AI wrote for the other joint is not taken", async () => {
  const { visit, tools } = await whileCounting(),
    written = {
      language: "en",
      questions: [{ source: "g1", ask: "Which kind of new knee makes stairs easier for me?" }],
    };
  visit.material(); // what it writes from
  visit.setJoint("hip");
  const { ok, refused, next } = await tools.write_sheet(written);
  assert.deepEqual([ok, visit.sheet], [false, null]);
  assert.match(refused[0].why, /it is their hip/);
  assert.match(next, /Try once more\. Sources you can use: g1/);
  assert.equal(
    (
      await tools.write_sheet({
        ...written,
        questions: [{ source: "g1", ask: "Which kind of new hip makes stairs easier for me?" }],
      })
    ).ok,
    true,
  );
});

test('what they tap doesn\'t wait for a region that hangs, and only "Ask them again" does', async () => {
  const { visit, count } = await openVisit(),
    asked = [];
  visit.add("knee-stairs");
  tapAll(visit);
  const { table } = count;
  count.table = async (id, options = {}) => {
    asked.push([id, options.again ?? true]);
    return table.call(count, id, options);
  };
  await visit.answer("knee-stairs");
  await visit.answer("knee-stairs", { again: true });
  visit.setHospital("RRF");
  await visit.showHospital("RRF:knee-stairs");
  await visit.countEveryone(["knee-better"]);
  assert.deepEqual(asked, [
    ["knee-stairs", false],
    ["knee-stairs", true],
    ["knee-stairs", false],
    ["knee-better", true],
  ]);
});

test("a region that is late when the guide tells a figure is named, and asked again the next time", async () => {
  const { visit, count } = await openVisit({ words: ["I want to climb the stairs with my new knee."] }),
    { answer, own } = count,
    english = sentencesIn("en");
  visit.matchWords();
  let late = ["London", "North East"];
  count.answer = (...request) => ({
    ...answer.apply(count, request),
    regions: { answered: 9 - late.length, asked: 9, leftOut: late.map((name) => ({ name, reason: "late" })) },
  });
  count.own = async (...request) => ({ ...(await own.apply(count, request)), figure: null });
  const said = async (words) => {
    visit.say(words);
    await visit.countEveryone([...worriesOf("knee"), "knee-better"]); // as the guide does, see prepare() in agents.js
    return knownAnswer(visit, { named: [], askedAt: new Set() });
  };
  const missing = english.missing("London and the North East");
  assert.match(missing, /without London and the North East: /);
  assert.equal(
    await said("What can go wrong?"),
    `${english.risks("knee").replace(english.notCounted, "")}${missing} ${english.notCounted}`,
  );
  assert.ok((await said("Does it work?")).includes(missing));
  visit.setHospital("RRF");
  const question = visit.questions.get("knee-stairs");
  assert.ok(
    english.atHospital(question, await visit.showHospital("RRF:knee-stairs")).endsWith(` ${missing}`),
    "nor does a part of England pass for England",
  );

  late = [];
  assert.equal(await said("What can go wrong?"), english.risks("knee"), "they have answered by now");
});
