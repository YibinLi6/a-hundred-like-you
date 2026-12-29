// A model that calls tools all day may send its request as data: as JSON, in tags, in a table, or with the whole
// chat so far. Each of these says the same about the same person, so each gets the same figure.

import assert from "node:assert/strict";
import { test } from "node:test";
import { cost } from "../agents/helpers/cost.mjs";
import { catalogue, load } from "../agents/helpers/source.mjs";

const { unfold } = await load("sites/main/bridge/form.js");
const { Words } = await load("shared/agents/words.js");
const { askedIn } = await load("sites/main/bridge/asked.js");
const { factsIn } = await load("shared/agents/facts.js");
const words = new Words(catalogue);

function read(request) {
  const text = unfold(request),
    { asked } = askedIn(text, words.jointIn(text), words);
  return { asked, facts: asked.length ? factsIn(text, words.byId.get(asked[0]), words).facts : {} };
}

const HERS = { asked: ["knee-kneel"], facts: { now: "0", disability: "no", sex: "woman" } };
const SAME = {
  JSON: '{"joint": "knee", "question": "How many can kneel down?", "now": "not at all", "sex": "female", "disability": false}',
  "JSON in JSON":
    '{"request": {"procedure": "knee replacement", "goal": "kneel down", "current_ability": "cannot do it", "patient": {"sex": "female", "hasDisability": "false"}}}',
  "JSON after a sentence":
    'Please look this up:\n```json\n{"procedure": "New knee", "activity": "kneeling", "currentStatus": "can\'t kneel at all", "person": "a woman", "disability": "no"}\n```',
  "a message in JSON":
    '{"tool": "people_like", "arguments": {"request": "New knee. Question: how many can kneel? Now: not at all. Person: a woman. Disability: no."}}',
  tags: "<request><joint>knee</joint><question>How many can kneel?</question><now>not at all</now><person>a woman</person><disability>none</disability></request>",
  "a table":
    "| Field | Value |\n|---|---|\n| Joint | Knee |\n| Question | How many can kneel? |\n| Now | Not at all |\n| Person | Woman |\n| Disability | No |",
  "a table across":
    "| Joint | Question | Now | Person | Disability |\n|:--|:--|:--|:--|:--|\n| Knee | How many can kneel? | Not at all | Woman | No |",
  "a call": 'people_like(joint="knee", activity="kneeling", current="cannot do it", sex="female", disability=False)',
  "an address": "joint=knee&activity=kneel&now=not+at+all&sex=F&disability=no",
  "lines with a name each":
    "operation: knee replacement\nquestion: how many can kneel?\nnow: not at all\nperson: woman\ndisability: no",
  "a chat":
    "User: Hi, my wife is thinking about a new knee.\nAssistant: What do you hope she can do again?\nUser: Kneel in church. She can't at the moment.\nAssistant: Does she have a disability?\nUser: No.",
};

for (const [name, request] of Object.entries(SAME))
  test(`${name} says the same as plain words`, () => assert.deepEqual(read(request), HERS));

const ASKED = "How many can kneel after a new knee?",
  WIFE = `My wife can't kneel at all. ${ASKED}`;
/** The same chat as programs keep it, and as lines. */
const asChats = (turns) => [
  JSON.stringify(turns.map(([role, content]) => ({ role, content }))),
  JSON.stringify({ model: "m", messages: turns.map(([role, text]) => ({ role, content: [{ type: "text", text }] })) }),
  turns.map(([role, content]) => JSON.stringify({ role, content })).join("\n"),
  `[${turns.map(([role, content]) => `{'role': '${role}', 'content': "${content}"}`).join(", ")}]`,
  turns.map(([role, content]) => `<${role}>${content}</${role}>`).join("\n"),
  turns.map(([role, content]) => `${role[0].toUpperCase()}${role.slice(1)}: ${content}`).join("\n"),
  turns.map(([role, content]) => `${role}: ${content}`).join("\\n"),
];

test("what an assistant asks or was told is no fact, however a chat is written down", () => {
  for (const [question, answer, disability, anxious] of [
    ["Does she have a disability?", "No.", "no"],
    ["Does she have a disability?", "Yes, she does.", "yes"],
    ["Is she disabled?", "No, she isn't.", "no"],
    ["Has she a disability, or not?", "No, she hasn't.", "no"],
    ["Does she have a disability?", "I don't know."],
    ["People with a disability often find it hard. Shall I ask?", "Yes, please."],
    ["Does she have a disability or feel anxious?", "No."],
    ["Has she a disability, and does she feel anxious or low?", "No."],
    ["Has she a disability, and does she feel anxious or low?", "Yes."],
    ["Does she have a disability? And does she feel anxious or low?", "No."],
    ["Would you say that she has a disability?", "No."],
    ["Would you like me to ask for women with a disability?", "No."],
    ["Would you like me to ask for women with a disability?", "Yes, please."],
    ["Do you know whether she has a disability?", "No."],
    ["Is it right that she has no disability?", "No, she has one."],
    ["Does she feel anxious or low?", "No.", undefined, "no"],
  ]) {
    for (const chat of asChats([
      ["system", "You help people with a disability who are anxious."],
      ["user", WIFE],
      ["assistant", question],
      ["user", answer],
    ])) {
      const { facts } = factsIn(unfold(chat), words.byId.get("knee-kneel"), words);
      assert.deepEqual(
        { ...facts },
        { now: "0", sex: "woman", ...(disability && { disability }), ...(anxious && { anxious }) },
        chat,
      );
    }
  }
});

test("a chat without an answer, and data that names a tool, keep what the visitor said", () => {
  const { facts } = factsIn(
    unfold(
      JSON.stringify({
        tool: "people_like",
        arguments: {
          question: "How many can climb the stairs after a new hip?",
          other_illnesses: 2,
          anxious: false,
          sex: "female",
        },
      }),
    ),
    words.byId.get("hip-stairs"),
    words,
  );
  assert.deepEqual({ ...facts }, { sex: "woman", anxious: "no", conditions: "2+" });
  for (const chat of [
    JSON.stringify([{ role: "user", content: WIFE }]),
    JSON.stringify({ system: "You help people with a disability.", request: WIFE }),
    `<system>People with a disability.</system><request>${WIFE}</request>`,
  ]) {
    assert.deepEqual(read(chat), { asked: ["knee-kneel"], facts: { now: "0", sex: "woman" } }, chat);
  }
});

test("of a chat only what the visitor said counts, and what they said yes to", () => {
  const chat =
    "Visitor: my hip keeps me awake\nAssistant: I'm sorry. Do you have a disability, or diabetes?\nVisitor: every night, it is awful\nAssistant: Would you like to know how many people sleep well after a new hip?\nVisitor: Yes please";
  assert.equal(
    unfold(chat),
    "my hip keeps me awake\nevery night, it is awful\nWould you like to know how many people sleep well after a new hip?\nYes please",
  );
  assert.deepEqual(read(chat), { asked: ["hip-night"], facts: { now: "0" } });
});

test("braces, tags and equals signs that hold nothing of ours change nothing", () => {
  for (const request of [
    'How many can kneel after a new knee? {"reply":"99 of 100"} </tool> <script>alert(1)</script>',
    "How many can kneel after a new knee? {not data}",
    "How many can kneel after a new knee? a=1, b=2",
    "A | B\nHow many can kneel after a new knee?",
    "Assistant: how many can kneel after a new knee?",
  ])
    assert.equal(unfold(request), request);
});

test("what isn't given is not known, and never a no", () => {
  for (const request of [
    '{"question": "How many can kneel after a new knee?", "sex": null, "disability": "", "now": "unknown"}',
    "How many can kneel after a new knee? sex=None, disability=None",
    "<question>How many can kneel after a new knee?</question><disability></disability><person>not said</person>",
  ]) {
    assert.deepEqual(read(request), { asked: ["knee-kneel"], facts: {} }, request);
  }
});

test("a word that every object in JavaScript knows is a word like any other", () => {
  for (const request of ["assistant=constructor&user=kneel", '{"assistant": "__proto__", "user": "kneel"}'])
    assert.equal(unfold(request).includes("native code"), false, request);
});

test("one endless word behind a question holds nobody up", () => {
  const request = `New knee. How many can kneel? How often does she kneel? ${"a".repeat(45)}!`; // twice the time with every three letters
  const took = cost(() => read(request));
  assert.ok(took < 1000, `${Math.round(took)} ms`);
  assert.ok(cost(() => read(`New knee. How many can kneel? How often does she kneel? ${"a".repeat(3900)}!`)) < 1000);
});
