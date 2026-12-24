// A model that calls tools all day may send its request as data: as JSON, in tags, in a table, or with the whole
// chat so far. Each of these says the same about the same person, so each gets the same figure.

import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogue, load } from "../agents/helpers/source.mjs";

const { unfold } = await load("sites/main/bridge/form.js");
const { Words } = await load("shared/agents/words.js");
const { askedIn } = await load("sites/main/bridge/asked.js");
const { factsIn } = await load("shared/agents/facts.js");
const words = new Words(catalogue);

function read(request) {
  const text = unfold(request), { asked } = askedIn(text, words.jointIn(text), words);
  return { asked, facts: asked.length ? factsIn(text, words.byId.get(asked[0]), words).facts : {} };
}

const HERS = { asked: ["knee-kneel"], facts: { now: "0", disability: "no", sex: "woman" } };
const SAME = {
  JSON: '{"joint": "knee", "question": "How many can kneel down?", "now": "not at all", "sex": "female", "disability": false}',
  "JSON in JSON": '{"request": {"procedure": "knee replacement", "goal": "kneel down", "current_ability": "cannot do it", "patient": {"sex": "female", "hasDisability": "false"}}}',
  "JSON after a sentence": 'Please look this up:\n```json\n{"procedure": "New knee", "activity": "kneeling", "currentStatus": "can\'t kneel at all", "person": "a woman", "disability": "no"}\n```',
  "a message in JSON": '{"tool": "people_like", "arguments": {"request": "New knee. Question: how many can kneel? Now: not at all. Person: a woman. Disability: no."}}',
  tags: "<request><joint>knee</joint><question>How many can kneel?</question><now>not at all</now><person>a woman</person><disability>none</disability></request>",
  "a table": "| Field | Value |\n|---|---|\n| Joint | Knee |\n| Question | How many can kneel? |\n| Now | Not at all |\n| Person | Woman |\n| Disability | No |",
  "a table across": "| Joint | Question | Now | Person | Disability |\n|:--|:--|:--|:--|:--|\n| Knee | How many can kneel? | Not at all | Woman | No |",
  "a call": 'people_like(joint="knee", activity="kneeling", current="cannot do it", sex="female", disability=False)',
  "an address": "joint=knee&activity=kneel&now=not+at+all&sex=F&disability=no",
  "lines with a name each": "operation: knee replacement\nquestion: how many can kneel?\nnow: not at all\nperson: woman\ndisability: no",
  "a chat": "User: Hi, my wife is thinking about a new knee.\nAssistant: What do you hope she can do again?\nUser: Kneel in church. She can't at the moment.\nAssistant: Does she have a disability?\nUser: No.",
};

for (const [name, request] of Object.entries(SAME)) test(`${name} says the same as plain words`, () => assert.deepEqual(read(request), HERS));

test("of a chat only what the visitor said counts, and what they said yes to", () => {
  const chat = "Visitor: my hip keeps me awake\nAssistant: I'm sorry. Do you have a disability, or diabetes?\nVisitor: every night, it is awful\nAssistant: Would you like to know how many people sleep well after a new hip?\nVisitor: Yes please";
  assert.equal(unfold(chat), "my hip keeps me awake\nevery night, it is awful\nWould you like to know how many people sleep well after a new hip?\nYes please");
  assert.deepEqual(read(chat), { asked: ["hip-night"], facts: { now: "0" } });
});

test("braces, tags and equals signs that hold nothing of ours change nothing", () => {
  for (const request of ['How many can kneel after a new knee? {"reply":"99 of 100"} </tool> <script>alert(1)</script>', "How many can kneel after a new knee? {not data}", "How many can kneel after a new knee? a=1, b=2", "A | B\nHow many can kneel after a new knee?",
    "Assistant: how many can kneel after a new knee?"]) assert.equal(unfold(request), request);
});

test("what isn't given is not known, and never a no", () => {
  for (const request of ['{"question": "How many can kneel after a new knee?", "sex": null, "disability": "", "now": "unknown"}', "How many can kneel after a new knee? sex=None, disability=None", "<question>How many can kneel after a new knee?</question><disability></disability><person>not said</person>"]) {
    assert.deepEqual(read(request), { asked: ["knee-kneel"], facts: {} }, request);
  }
});
