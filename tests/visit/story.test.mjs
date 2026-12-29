// Who did what in a visit, and in which order. "Who did what" begins with it, and nothing of it ever leaves the page.

import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogue, load, openVisit, tapAll } from "./helpers/world.mjs";

const { Emitter } = await load("shared/agents/emitter.js");
const { Story } = await load("sites/main/js/story.js");
const { storyOf } = await load("sites/main/js/steps.js");

const MAIN = "http://localhost/main",
  EVIDENCE = "http://evidence.example";
const text = (words) => [{ type: "text", text: words }];

/** The agents of a visit, as far as its story listens to them. What an AI does, the test decides. */
class InventedAgents extends Emitter {
  transcript = [];
  log = [];

  say(who, words, parts = text(words), more = {}) {
    this.transcript.push(who === "visitor" ? { who, at: "", text: words } : { who, at: "", parts, ...more });
    this.emit("said", {});
  }

  /** One call to a model. `reply` is { text, calls }, or { failed }. */
  call(agent, { calls = [], text: words = "", failed, ...more } = {}, { site = MAIN, ms = 1200 } = {}) {
    const entry = { id: this.log.length + 1, at: "", kind: "model", agent, site, to: "relay.example", ms, ...more };
    this.log.push(
      Object.assign(
        entry,
        failed
          ? { failed }
          : {
              reply: { text: words, calls: calls.map(([name, input]) => ({ name, arguments: JSON.stringify(input) })) },
            },
      ),
    );
    this.emit("sent", { id: entry.id, kind: "model" });
    return entry;
  }

  ask(what, more = {}) {
    const entry = {
      id: this.log.length + 1,
      at: "",
      kind: "partner",
      to: "evidence.example",
      site: "The evidence desk",
      whose: "evidence",
      what,
      reply: { text: "Try [E07].", shown: ["E07"] },
      ...more,
    };
    this.log.push(entry);
    this.emit("sent", { id: entry.id, kind: "partner" });
    return entry;
  }
}

async function open(...words) {
  const { visit, count } = await openVisit(),
    agents = new InventedAgents();
  count.regions = [{ id: "north" }];
  const story = new Story({ visit, agents });
  story.tell = () => tellOf(story, agents);
  const says = (one) => {
    agents.say("visitor", one);
    visit.say(one);
  };
  words.forEach(says);
  return { visit, agents, story, says };
}
/** The story as the page tells it when somebody opens "Who did what". */
const tellOf = ({ notes }, { transcript, log }) => storyOf({ notes, transcript, log });
/** The steps in short: ["you wrote", "goal_finder heard", …]. */
const inShort = ({ steps }) =>
  steps.map(
    ({ who, agent, site, acts }) => `${site ? "their AI" : agent || who} ${acts.map(({ did }) => did).join(", ")}`,
  );
const acts = (told) => told.steps.flatMap((step) => step.acts);
const goals = (...all) => ["website_propose_goals", { goals: all.map(([quote, question]) => ({ quote, question })) }];

test("with an AI the story has every hand in its order, and what the AI made up is crossed out", async () => {
  const { visit, agents, story, says } = await open("I want to kneel in my garden again. I live alone.");
  const proposal = {
    joint: "knee",
    goals: [
      { quote: "kneel in my garden", question: "knee-kneel" },
      { quote: "run a marathon", question: null },
    ],
    also: [
      { quote: "I live alone.", about: "lives alone" },
      { quote: "in my garden", about: "something else" },
      { quote: "I have stairs", about: "stairs at home" },
    ],
  };
  agents.call("goal_finder", { calls: [["website_propose_goals", proposal]] });
  visit.propose(proposal);
  for (const { id } of visit.goals) visit.keep(id);
  tapAll(visit);
  await visit.answer("knee-kneel");
  agents.emit("decided", {
    yes: true,
    sites: [{ kind: "evidence", name: "The evidence desk" }],
    quotes: ["I live alone"],
  });
  agents.ask("What helps people kneel?");
  agents.call("evidence_desk", { calls: [["website_find_evidence", {}]] }, { site: EVIDENCE, ms: 400 });
  says("Will it hurt?");
  agents.call("guide", { text: "[count:knee-pain] of 100, and 87% are happy." });
  agents.say("guide", "", [
    { type: "number", value: "12" },
    ...text(" of 100, and "),
    { type: "struck", text: "87%", why: "a percentage without a source" },
  ]);

  const told = story.tell();
  assert.deepEqual(inShort(told), [
    "you wrote",
    "goal_finder heard",
    "page read",
    "you tapped",
    "page counted, offered",
    "you agreed",
    "their AI looked",
    "you wrote",
    "guide answered",
    "page filled in",
  ]);
  const [, heard, read, tapped, counted, , , looked, , answered, filled] = acts(told);
  assert.deepEqual(
    heard.quotes,
    ["kneel in my garden", "run a marathon", "I live alone."],
    "what the AI said, as it said it, and of what they told about their life only what they wrote",
  );
  assert.deepEqual([read.asked, read.refused], [1, ["run a marathon"]]);
  assert.deepEqual(
    heard.made.read.refused.map(({ quote }) => quote),
    ["run a marathon"],
  );
  assert.ok(tapped.answered >= 2);
  assert.equal(counted.question, "knee-kneel");
  assert.equal(counted.region, "north", "one that the figure was added up from");
  assert.equal(told.steps[6].ms, 400);
  assert.equal(looked.entry.what, "What helps people kneel?");
  assert.deepEqual(filled.struck, [{ text: "87%", why: "a percentage without a source" }]);
  assert.equal(filled.figures, 1);
  assert.equal(answered.made.line, agents.transcript.at(-1).parts, "next to the AI's words stands what became of them");
  assert.ok(told.hasAi);
});

test("without an AI the story holds, and no step says that one took part", async () => {
  const { visit, agents, story, says } = await open(
    "I want to kneel in my garden again after my new knee. I live alone.",
  );
  visit.matchWords();
  for (const { id } of visit.goals) visit.keep(id);
  tapAll(visit);
  await visit.answer("knee-kneel");
  agents.emit("decided", { yes: true, sites: [{ kind: "evidence", name: "The evidence desk" }], quotes: [] });
  agents.ask("What helps people kneel?", { byCode: "alone" });
  says("Who made this?");
  agents.say("page", "We did.");
  const told = story.tell();
  assert.deepEqual(inShort(told), [
    "you wrote",
    "page read",
    "you tapped",
    "page counted, offered",
    "you agreed",
    "page asked",
    "you wrote",
    "page replied",
  ]);
  assert.equal(acts(told)[1].by, "words");
  assert.ok(!told.hasAi);
});

test("whoever taps pictures has chosen goals, and one tap after the other is one step", async () => {
  const { visit, story } = await open();
  visit.add("knee-kneel");
  visit.add("knee-night");
  tapAll(visit);
  await visit.answer("knee-night");
  assert.deepEqual(inShort(story.tell()), ["you chose goals, tapped", "page counted"]);
  assert.deepEqual(acts(story.tell())[0].questions, ["knee-kneel", "knee-night"]);
});

test("a message in which an AI hears no wish, but how somebody lives, is one in which it has heard something", async () => {
  const words = "Ich wohne allein. Was brauche ich in den ersten Wochen?",
    { agents, story } = await open(words),
    also = [{ quote: "Ich wohne allein", about: "lives alone" }, null, { about: "has a job" }];
  agents.call("goal_finder", { calls: [["website_propose_goals", { joint: "knee", goals: [], unasked: [], also }]] });
  agents.call("goal_finder", { calls: [["website_propose_goals", { joint: "knee", goals: [], also: "nothing" }]] });
  assert.deepEqual(
    acts(story.tell())
      .slice(1)
      .map(({ quotes }) => quotes),
    [["Ich wohne allein"], []],
  );
});

test("a call that failed is a step, and so is a site that code had to ask after its AI", async () => {
  const { visit, agents, story } = await open("I want to kneel again after my new knee.");
  agents.call("goal_finder", { failed: "The AI did not answer." }, { ms: 9000 });
  visit.matchWords();
  agents.emit("ask-partner", { remembered: false });
  agents.ask("What helps people kneel?", { byCode: "instead" });
  agents.call("evidence_desk", { failed: "It took too long, so nobody waited for it." }, { site: EVIDENCE });
  const told = story.tell();
  assert.deepEqual(inShort(told), [
    "you wrote",
    "goal_finder failed",
    "page read",
    "you agreed",
    "their AI failed",
    "page asked",
  ]);
  assert.deepEqual(
    acts(told)
      .filter(({ did }) => did === "failed")
      .map(({ why }) => why),
    ["The AI did not answer.", "It took too long, so nobody waited for it."],
  );
});

test("whoever listens for a call for help has a line of their own, and an agent that nobody knows breaks nothing", async () => {
  for (const [said, heard] of [
    ["NO", "NO"],
    ["NOW", "NOW"],
    ["today.", "TODAY"],
    ["TALK", "TALK"],
    ["Maybe?", null],
    ["", null],
  ]) {
    const { agents, story } = await open("Thank you.");
    agents.call("listener", { text: said });
    agents.call("some_helper", { text: "12 of 100." });
    agents.call("guide", { text: "[count:knee-kneel] of 100." });
    agents.say("guide", "", [{ type: "number", value: "12" }, ...text(" of 100.")]);
    const told = story.tell();
    assert.deepEqual(
      inShort(told),
      ["you wrote", "listener listened", "some_helper took part", "guide answered", "page filled in"],
      said,
    );
    assert.equal(acts(told)[1].heard, heard, said);
    assert.equal(acts(told)[1].entry.reply.text, said, "its answer can be read word for word");
  }
});

test("a listener who only listens does not answer: what the page says by itself is still its own", async () => {
  const { agents, story } = await open("Who made this?");
  agents.call("listener", { text: "NO" });
  agents.say("page", "We did.");
  assert.deepEqual(inShort(story.tell()), ["you wrote", "listener listened", "page replied"]);
});

test("whom to call is what the page made of the listener's word, and not of the guide's answer", async () => {
  const { agents, story } = await open("نانی ہمیں دیکھ رہی ہیں مگر کچھ نہیں بول رہیں"),
    answer = text("What do you want to do again?");
  agents.call("listener", { text: "NOW" });
  agents.call("guide", { text: "What do you want to do again?" });
  for (const line of ["اگر یہ ابھی ہو رہا ہے تو 999 پر فون کریں۔", "If this is happening now, call 999."])
    agents.say("page", line, text(line), { heard: "NOW" });
  agents.say("guide", "", answer);
  const told = story.tell(),
    [, listened, answered] = acts(told);
  assert.deepEqual(inShort(told), ["you wrote", "listener listened", "guide answered"]);
  assert.deepEqual(
    [listened.heard, listened.made.line, answered.made.line],
    ["NOW", text("اگر یہ ابھی ہو رہا ہے تو 999 پر فون کریں۔"), answer],
  );
});

test("a no is a step, and nothing was sent", async () => {
  const { agents, story } = await open("What helps?");
  agents.emit("ask-partner", { remembered: false });
  agents.emit("partner-reply", { declined: true });
  assert.deepEqual(inShort(story.tell()), ["you wrote, declined"]);
});

test("what the page would not let stand is told, and the AI's own words can still be read there", async () => {
  const { agents, story } = await open("Is it safe?");
  const entry = agents.call("guide", { text: "It is perfectly safe." });
  entry.isUnsaid = true;
  agents.say("guide", "", text("Nobody can promise that."));
  const told = story.tell(),
    [, answered] = acts(told);
  assert.deepEqual(inShort(told), ["you wrote", "guide answered", "page said instead"]);
  assert.equal(answered.entry.reply.text, "It is perfectly safe.");
  assert.deepEqual(answered.made.line, text("Nobody can promise that."));
});

test("a button with which other websites are asked is a step of theirs, and what comes back is no answer to the last message", async () => {
  const { agents, story } = await open("What helps people kneel?");
  const chose = agents.call("guide", { calls: [["evidence_desk", { inquiry: "What helps people kneel?" }]] });
  agents.ask("What helps people kneel?");
  story.press("Ask CiteGuard");
  agents.ask("10.1000/invented", { site: "CiteGuard", whose: "partner", to: "citeguard.example", byCode: "alone" });
  const told = story.tell();
  assert.deepEqual(inShort(told), ["you wrote", "guide chose", "their AI looked", "you pressed", "page asked"]);
  const [, asking, , pressed] = acts(told);
  assert.equal(asking.entry, chose);
  assert.deepEqual(
    asking.made.sent.map(({ site }) => site),
    ["The evidence desk"],
  );
  assert.equal(pressed.button, "Ask CiteGuard");
  assert.deepEqual(JSON.parse(JSON.stringify(story.notes)), story.notes, "it can be kept over a reload");
});

test("who only taps after the first message has the whole way to the paper in sight", async () => {
  const { agents, story } = await open("I want to kneel again.");
  const askCiteGuard = () =>
    agents.ask("10.1000/invented", { site: "CiteGuard", whose: "partner", to: "citeguard.example", byCode: "alone" });
  agents.call("listener", { text: "NO" });
  for (let i = 0; i < 6; i += 1) {
    story.press("Ask CiteGuard");
    askCiteGuard();
  }
  story.press("Ask CiteGuard");
  assert.deepEqual([story.tell().steps.length, story.tell().more], [15, []]);
  askCiteGuard();
  const { steps, more } = story.tell();
  assert.deepEqual([steps.length, more.length, more[0].after, more[0].steps.length], [14, 1, 14, 2]);
});

test("many questions fold in their place, and one where something was crossed out stays in sight", async () => {
  const { agents, story, says } = await open("I want to kneel again.");
  for (let i = 1; i <= 9; i += 1) {
    says(`Question ${i}?`);
    agents.call("guide", { text: "Yes." });
    agents.say(
      "guide",
      "",
      i === 8
        ? [{ type: "struck", text: "87%", why: "a percentage without a source" }]
        : [{ type: "number", value: "12" }],
    );
  }
  const { steps, more } = story.tell();
  assert.ok(steps.length <= 12, `${steps.length} steps`);
  assert.ok(steps.some((step) => step.acts.some(({ struck }) => struck?.length)));
  assert.equal(
    more.reduce((sum, { questions }) => sum + questions, 0) + steps.filter(({ who }) => who === "you").length,
    10,
    "no question is missing",
  );
  assert.deepEqual(
    more.map(({ after }) => after),
    more.map(({ after }) => after).toSorted((one, other) => one - other),
  );
});

test("after a reload the story goes on, and an old visit without notes has what its agents remember", async () => {
  const { visit, agents, story } = await open("I want to kneel in my garden again after my new knee.");
  visit.matchWords();
  const kept = JSON.parse(JSON.stringify(story.notes));
  assert.deepEqual(tellOf(new Story({ visit, agents, notes: kept }), agents), story.tell());
  assert.deepEqual(inShort(tellOf(new Story({ visit, agents }), agents)), ["you wrote"]);
  assert.deepEqual(storyOf({ notes: [], transcript: [], log: [] }), { steps: [], more: [], hasAi: false });
});

test("the story keeps how many answers were tapped, and none of them", async () => {
  const { visit, story } = await open("I want to kneel again after my new knee.");
  visit.matchWords();
  for (const { id } of visit.goals) visit.keep(id);
  tapAll(visit);
  const values = Object.values(catalogue.traits).flatMap(({ answers = {} }) => Object.keys(answers));
  assert.deepEqual(Object.keys(story.notes.find(({ tapped }) => tapped).tapped).sort(), ["answered", "skipped"]);
  const own = story.notes
    .filter(({ line }) => line === undefined)
    .map((note) => JSON.stringify(note))
    .join();
  for (const value of new Set(values)) assert.ok(!own.includes(`:"${value}"`), value);
});
