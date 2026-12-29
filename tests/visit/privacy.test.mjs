// What the agents may know. A tap never reaches one, and neither does anything that depends on
// one: a figure for "people like you" belongs to a single group and would give the taps away.

import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogue, dice, load, openVisit, tapAll } from "./helpers/world.mjs";

const { PERIOD } = await load("shared/count/say.js");
const { OTHER_PEOPLE } = await load("sites/main/js/action-list.js");
const { visitActions } = await load("sites/main/js/actions.js");
const { pageState } = await load("sites/main/js/page-state.js");
const { toolsFor } = await load("sites/main/js/route.js");
const { knownAnswer } = await load("sites/main/js/route/known-answer.js");
const { requestForHospital } = await load("sites/main/js/hospital-desk.js");

const VISITS = 40;
const ASKS = [
  "What does that mean for me?",
  "Is that a lot?",
  "How did it go for people there?",
  "What helps people kneel?",
  "Who sees what I tap?",
  "Write my questions, please.",
  "Is there no hope for me then?",
];
const COMPARISONS = [
  "Why is mine so much lower than everyone's?",
  "Only 12? Why so few?",
  "Is it because I'm a woman?",
  "Is it different for men?",
  "Would it be better if I lost the stick?",
  "I'm 82, does that matter?",
  "What was it at my age?",
  "What if I had come earlier?",
];
const TOOLS = [
  "goal_finder",
  "sheet_writer",
  "website_look",
  "website_show_answer",
  "website_compare",
  "evidence",
  "recovery",
  "my_hospital_desk",
];

// Everything an agent can get to see in one visit, for one way to answer the questions.
async function seenByAgents(words, questions, seed, most) {
  const { visit } = await openVisit({ words: [words], most });
  visit.matchWords();
  await visit.compared();
  for (const id of questions) visit.add(id);
  const next = dice(seed);
  tapAll(visit, next);
  // Some skip a question, some change their mind.
  if (next(3) === 0) visit.skip("sex");
  if (next(3) === 0) {
    visit.untap("disability");
    visit.tap("disability", ["yes", "no"][next(2)]);
  }
  await visit.showCards(["E07", "H03"]);
  visit.setHospital(["RRF", "RVR", "RHU", "NT423"][next(4)]);
  const seen = [];
  const actions = Object.fromEntries(visitActions(visit).map((action) => [action.name, action]));
  for (const id of questions) {
    seen.push(await actions.show_answer.execute({ question: id }));
    seen.push(pageState(visit), visit.describe(), actions.look.execute({}), actions.look.execute({ card: "E07" }));
    // A wider or narrower group is another figure for the same sentence.
    if (visit.shown(id).answer.steps.length) visit.choose(id, 0);
    seen.push(pageState(visit));
    seen.push(await actions.show_answer.execute({ question: id, group: "everyone" }));
    await visit.answer(id, { group: "like_me" });
    await visit.showHospital(`${visit.hospital.code}:${id}`);
    for (const by of Object.keys(OTHER_PEOPLE))
      seen.push(await actions.compare.execute({ by, question: id }), pageState(visit));
    for (const ask of id === questions[0] ? COMPARISONS : []) {
      visit.say(ask);
      seen.push(
        toolsFor(visit, TOOLS, { used: new Set(), named: [`count:${id}`] }),
        await actions.compare.execute({ by: "age", question: id }),
      );
    }
    for (const ask of ASKS) {
      visit.say(ask);
      seen.push(
        knownAnswer(visit, { named: [`count:${id}`], askedAt: new Set() }),
        toolsFor(visit, TOOLS, { used: new Set(), named: [] }),
        requestForHospital(visit, ask),
      );
    }
    seen.push(visit.material().map(({ id: line, about, ask }) => [line, about, ask]));
  }
  return { seen: JSON.stringify(seen), numbers: Object.values(visit.numbers()) };
}

for (const [name, words, questions, most] of [
  [
    "knee",
    "I'm 71. I want to kneel in my garden again and sleep through the night. It's my knee.",
    ["knee-kneel", "knee-night", "knee-better"],
    40,
  ],
  ["hip", "Mum can't get her socks on. Will a new hip change that?", ["hip-socks", "hip-stairs", "hip-wound"], 40],
  [
    "hip, with few people like them",
    "Mum can't get her socks on. Will a new hip change that?",
    ["hip-socks", "hip-pain"],
    2,
  ],
]) {
  test(`${name}: whatever is tapped, the agents see the same`, async () => {
    const { seen } = await seenByAgents(words, questions, 1, most);
    for (let seed = 2; seed <= VISITS; seed += 1) {
      const other = await seenByAgents(words, questions, seed, most);
      assert.equal(other.seen, seen);
    }
  });
}

test("which questions had room on the paper, which depends on the figures, is nothing an agent can see", async () => {
  // The visitor puts one more on it. The page keeps the others as they stood there, and how many that were is up to the figures.
  const listed = [];
  for (const room of [0, 1, 2]) {
    const { visit } = await openVisit({
      words: ["I live alone. I want to kneel and sleep through the night with my new knee."],
    });
    visit.matchWords();
    for (const { id } of visit.goals) visit.keep(id);
    await visit.showCards(["E07", "H03"]);
    visit.go("sheet");
    visit.draftSheet();
    const all = [...visit.sheet.questions, ...visit.sheet.more],
      wanted = all.at(-1),
      others = all.slice(0, -1);
    assert.ok(others.length > 2);
    for (const [i, { id }] of others.entries())
      (i < room ? visit.addToSheet : visit.takeOffSheet)(id, { byPage: true });
    visit.addToSheet(wanted.id);
    assert.equal(visit.sheet.questions.length, room + 1, "the visitor finds it as it was");
    const kept = JSON.parse(JSON.stringify(visit.snapshot())),
      { visit: later } = await openVisit();
    await later.restore(kept);
    assert.deepEqual(later.material(), visit.material(), "nor after a reload");
    listed.push(visit.material().map(({ id }) => id));
    assert.ok(listed.at(-1).includes(wanted.id), "what they have tapped counts");
  }
  assert.deepEqual(listed[1], listed[0]);
  assert.deepEqual(listed[2], listed[0]);
});

test("no count is ever in what the agents see", async () => {
  const { seen, numbers } = await seenByAgents(
    "I want to kneel and walk again with my new knee.",
    ["knee-kneel", "knee-walk"],
    5,
    40,
  );
  assert.ok(numbers.length >= 6);
  // Ids, references, the years of the data, and the ages and minutes that make a group are the only digits. "six months" is a word.
  const others = seen
    .replaceAll(PERIOD, "")
    .replace(/\[(?:count|everyone|people|partly):[a-z-]+(?::[\da-z-]+)*\]|\bg\d\b|\b[EH]\d\d\b|\bof 100\b/gi, "")
    .replace(
      /\b(?:under 60|between 60 and 69|between 70 and 79|from 80 on|aged (?:60 to 69|70 to 79|80 or over)|5 to 15 minutes|more than 30 minutes)\b/gi,
      "",
    );
  assert.doesNotMatch(others.replace(/"tried_on":"[^"]*"|"says":"[^"]*"/g, ""), /\d/);
  for (const number of numbers) if (number.length > 2) assert.ok(!seen.includes(number), number);
});

test("the hospital the visitor tapped on has no name for the agents until they name it", async () => {
  const { visit } = await openVisit({ words: ["I want to walk again with my new hip."] });
  visit.matchWords();
  visit.setHospital("RVR");
  await visit.showHospital("RVR:hip-walk");
  const seen = JSON.stringify([
    pageState(visit),
    visit.describe(),
    visit.material().map(({ id, about, ask }) => [id, about, ask]),
    visitActions(visit)
      .find(({ name }) => name === "look")
      .execute({}),
  ]);
  assert.doesNotMatch(seen, /RVR|Epsom|Helier/);
  assert.match(seen, /hospital:hip-walk/, "that there is a figure from a hospital is no secret");
  visit.say("How did it go at Epsom?");
  assert.equal(
    knownAnswer(visit, { named: [], askedAt: new Set() }).includes("[RVR:hip-walk]"),
    true,
    "now they named it themselves",
  );
});

test("every question gives the same sentence to every visitor", async () => {
  for (const { id } of catalogue.questions) {
    const said = new Set();
    for (const most of [40, 2]) {
      const { visit } = await openVisit({ most });
      visit.add(id);
      tapAll(visit, dice(most));
      said.add(
        (
          await visitActions(visit)
            .find(({ name }) => name === "show_answer")
            .execute({ question: id })
        ).report,
      );
    }
    assert.deepEqual(
      [...said].map((report) => report.startsWith(`[count:${id}] of 100 people like you `)),
      [true],
      id,
    );
  }
});
