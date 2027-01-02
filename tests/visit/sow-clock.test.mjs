// What our code makes of Sow Clock's list, and when the guide offers to ask for it.

import assert from "node:assert/strict";
import { test } from "node:test";
import { inEnglish } from "../../shared/ui/translate.js";
import { RECORDED } from "../agents/helpers/sow-clock.mjs";
import { read } from "../agents/helpers/source.mjs";
import { load, openVisit, PUBLISHED } from "./helpers/world.mjs";

const { learnLife } = await load("sites/main/js/life.js");
const { monthName } = await load("sites/main/js/months.js");
const { neighboursAt } = await load("sites/main/js/neighbour-list.js");
const { Neighbours } = await load("sites/main/js/neighbours.js");
const { learn, sentencesIn } = await load("sites/main/js/sentences.js");
const { isBeforeFrost, linesOf, listIn, MONTHS, monthsFor, PLANTS, readList, sownIn, untilSowing } =
  await load("sites/main/js/sow-clock.js");

PUBLISHED.set("http://localhost/neighbours.json", read("sites/main/neighbours.json"));
const LIST = await neighboursAt("http://localhost/");
const KNEELING = JSON.parse(read("sites/recovery/cards.json")).find(({ goals }) => goals.includes("knee-kneel"));
const TABLE = JSON.parse(read("tests/visit/fixtures/errands.json")); // { language: { kind: [sentence] } }
const PLANTED = readList(RECORDED),
  OFFER = sentencesIn("en").askSowClock;
const monthsOf = (month) => sownIn(PLANTED, month).map(({ id, days, ready }) => [id, days, ready]);

// --- The list -----------------------------------------------------------------------------------------

test("of its 19 plants the 13 that are sown outdoors are read, each with a drawing and a name of our own", () => {
  assert.equal(RECORDED.catalog.length, 19);
  assert.deepEqual(
    PLANTED.map(({ id }) => id).sort(),
    RECORDED.catalog
      .filter(({ directWeeksAfter }) => directWeeksAfter)
      .map(({ id }) => id)
      .sort(),
  );
  for (const id of Object.keys(PLANTS)) {
    const drawing = read(`sites/main/plants/${id}.svg`);
    assert.match(drawing, /^<svg [^>]*viewBox="0 0 120 160"/);
    assert.doesNotMatch(drawing, /<script|href|url\(/);
  }
});

test("in May the seven that wait for the last frost can be sown, the quickest first, with the months of the harvest", () => {
  assert.deepEqual(monthsOf(5), [
    ["zucchini", [45, 65], [6, 7]],
    ["bush-bean", [50, 65], [7, 7]],
    ["basil", [50, 70], [7, 7]],
    ["cucumber", [50, 70], [7, 7]],
    ["sunflower", [60, 90], [7, 8]],
    ["sweet-corn", [70, 100], [7, 8]],
    ["pumpkin", [90, 110], [8, 9]],
  ]);
  assert.deepEqual(monthsOf(6), [], "more than two weeks after the last frost, the list has nothing");
});

test("in April the six that go in before it", () => {
  assert.deepEqual(
    monthsOf(4)
      .map(([id]) => id)
      .sort(),
    ["carrot", "kale", "lettuce", "pea", "radish", "spinach"],
  );
  for (const { weeks } of sownIn(PLANTED, 4)) assert.ok(weeks[1] < 0);
});

test("for every other month there is nothing, and code knows how long it is until there is", () => {
  for (let month = 1; month <= 12; month += 1)
    assert.equal(monthsOf(month).length > 0, MONTHS.includes(month), `month ${month}`);
  assert.deepEqual([1, 4, 6, 7, 12].map(untilSowing), [3, 0, 10, 9, 4]);
  assert.deepEqual([4, 5].map(isBeforeFrost), [true, false]);
});

test("the log has a line of ours for each plant, and gives the list back", () => {
  assert.match(
    linesOf(PLANTED),
    /^beans: sow 1 to 2 weeks after the last frost, 50 to 65 days until the first harvest\. .* peas: sow \d to \d weeks before the last frost, .* \[…\]$/,
  );
  assert.equal(listIn([{ reply: { plants: PLANTED } }, { failed: "The site did not answer." }]), PLANTED);
  assert.equal(listIn([{ reply: { text: "x" } }, {}]), null);
});

// --- The guide ----------------------------------------------------------------------------------------

/** Somebody types these messages, one after the other. Returns what the guide says to each, and what it offers. */
async function typing(texts, { plants = null, onlyByCode = false, cards = async () => [KNEELING] } = {}) {
  const { visit } = await openVisit(),
    said = [];
  let known = null;
  const neighbours = new Neighbours(visit, {
    load: async () => LIST,
    cards,
    plants: () => known,
    today: () => new Date("2026-12-27T12:00:00Z"),
  });
  for (const text of texts) {
    visit.say(text);
    await Promise.all([learn(visit.finder.language), visit.finder.learn(text), learnLife(visit.finder, text)]);
    await neighbours.read(text, { onlyByCode });
    said.push({ text: neighbours.says?.text ?? null, offer: neighbours.offer, step: neighbours.next(new Set()) });
    neighbours.finish();
    known = plants;
  }
  return { visit, neighbours, said, ...said.at(-1) };
}

for (const [code, { chain, month, nobody, no }] of Object.entries(TABLE)) {
  test(`${code}: whoever asks what can be sown is offered the list, with an AI and without one`, async () => {
    const say = sentencesIn(code);
    for (const onlyByCode of [false, true]) {
      for (const sentence of [...chain, ...month]) {
        const { text, offer, step, visit } = await typing([sentence], { onlyByCode });
        assert.ok(text?.endsWith(sentencesIn(visit.finder.language).askSowClock), `${sentence} > ${text}`);
        assert.ok(MONTHS.includes(offer.month) && !offer.isAgreed, sentence);
        assert.equal(step, null, "no agent is asked");
      }
      for (const sentence of [...nobody, ...no])
        assert.equal((await typing([sentence], { onlyByCode })).offer, null, sentence);
    }
    assert.notEqual(say.sown(monthName(6, code), false, ["x"]), say.sown(monthName(4, code), true, ["x"]));
    assert.deepEqual(Object.keys(say.plants).sort(), Object.keys(PLANTS).sort(), "a name for each plant");
    assert.equal(new Set(Object.values(say.plants)).size, 13);
  });
}

test("it says first when they can kneel again, and then what is offered", async () => {
  const { text, offer } = await typing([
    "I want to kneel again. It is my knee.",
    "My operation is in March. What could I sow once I may kneel again?",
  ]);
  assert.equal(
    text,
    `After an operation in March, people can try kneeling in June at the earliest. Sow Clock's list is about spring, so I ask about April. ${OFFER}`,
  );
  assert.deepEqual(offer, { month: 4, isAgreed: false });
  const january = await typing(["My knee operation is in January. What could I sow once I may kneel again?"]);
  assert.deepEqual(
    [january.text, january.offer.month],
    [`After an operation in January, people can try kneeling in April at the earliest. ${OFFER}`, 4],
  );
  const july = await typing(["My knee operation is in July. What could I sow once I may kneel again?"]);
  assert.deepEqual(
    [july.text, july.offer.month],
    [
      `After an operation in July, people can try kneeling in October at the earliest. Sow Clock's list is about spring, so I ask about April. ${OFFER}`,
      4,
    ],
  );
});

test("without the card that says when, the guide asks for the month", async () => {
  for (const cards of [async () => [], () => Promise.reject(new Error("offline"))]) {
    const { said } = await typing(
      ["My knee operation is in March. What could I sow once I may kneel again?", "In May"],
      { cards },
    );
    assert.deepEqual(
      [said[0].text, said[0].offer, said[1].offer],
      ["Which month do you mean?", null, { month: 5, isAgreed: false }],
    );
  }
});

test("a typed yes asks, and any other message doesn't", async () => {
  const wish = "What can I sow in May?";
  for (const yes of ["Yes", "yes please", "OK, ask it"])
    assert.deepEqual((await typing([wish, yes])).offer, { month: 5, isAgreed: true }, yes);
  const { offer, text } = await typing([
    "My knee operation is in March. What could I sow once I may kneel again?",
    "Yes please",
  ]);
  assert.deepEqual(
    [offer, text],
    [{ month: 4, isAgreed: true }, "I'm asking Sow Clock."],
    "the month they may kneel in is not worked out twice",
  );
  for (const other of ["No thanks", "Yes, but what is that?", "I want to sleep at night"])
    assert.equal((await typing([wish, other])).offer, null, other);
  assert.equal((await typing([wish, "Thank you", "Yes"])).offer, null, "that was a while ago");
  assert.equal((await typing(["Yes"])).offer, null);
  assert.deepEqual((await typing([wish, "And in April?"])).offer, { month: 4, isAgreed: false });
});

test("once the list is here nobody is asked again, and the guide says what it has", async () => {
  const { said, neighbours } = await typing(["What can I sow in May?", "And in April?", "And in September?"], {
    plants: PLANTED,
  });
  assert.equal(said[1].offer, null);
  assert.match(
    said[1].text,
    /^For April, before the last frost, Sow Clock's list has these, with the days until the first harvest: radishes \(\d+ to \d+\), .+\.$/,
  );
  assert.equal(
    said[2].text,
    "I can ask Sow Clock only about April and May: its list is about what is sown around the last spring frost.",
  );
  assert.equal(
    neighbours.told({ month: 5 }),
    "For May, after the last frost, Sow Clock's list has these, with the days until the first harvest: courgettes (45 to 65), beans (50 to 65), basil (50 to 70), cucumbers (50 to 70), sunflowers (60 to 90), sweetcorn (70 to 100), pumpkins (90 to 110).",
  );
});

test("without an answer the guide says so", async () => {
  const { neighbours } = await typing(["What can I sow in May?"]);
  assert.match(neighbours.told({ month: 5 }), /^Sow Clock did not answer/);
});

test("without an AI a question for its agent stays where it was", async () => {
  for (const sentence of ["When can I sow carrots?", "What does p-value mean?"]) {
    assert.equal((await typing([sentence], { onlyByCode: true })).text, null, sentence);
    assert.ok((await typing([sentence])).step, sentence);
  }
});

test("each plant has the same name in the guide's English and on the page", () => {
  for (const [id, name] of Object.entries(PLANTS)) assert.equal(sentencesIn("en").plants[id], inEnglish(name));
});

test("the months in which the plants that somebody names go in are those of the real list", () => {
  const { catalog: crops } = JSON.parse(read("tests/agents/fixtures/sow-clock-catalogue.json"));
  for (const { id, directWeeksAfter: weeks } of crops.filter(({ id }) => PLANTS[id]))
    assert.deepEqual(monthsFor([id]), weeks[1] < 0 ? [4] : [5], id);
  assert.deepEqual(monthsFor(["sunflower", "carrot"]), [4, 5]);
  assert.deepEqual(monthsFor([]), []);
});
