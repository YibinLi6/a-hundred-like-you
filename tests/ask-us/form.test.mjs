// Other sites' agents are asked to send a short form instead of the visitor's message, so that names,
// ages and illnesses stay where they are. Small models fill it in loosely. Whatever they make of
// it, nothing may count that nobody said.

import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogue, load } from "../agents/helpers/source.mjs";

const { unfold } = await load("sites/main/bridge/form.js");
const { Words } = await load("shared/agents/words.js");
const { askedIn } = await load("sites/main/bridge/asked.js");
const { factsIn } = await load("shared/agents/facts.js");
const words = new Words(catalogue);

test("the form becomes plain sentences, the question first", () => {
  assert.equal(
    unfold("New hip. Question: how many can climb the stairs? Now: can hardly climb them. Person: a man. Disability: yes."),
    "New hip. how many can climb the stairs? can hardly climb them now. a man. Disability: yes.",
  );
  assert.equal(unfold("New hip. Question: can kneel. Person: a woman."), "New hip. How many can kneel? a woman.");
});

test("every part of what stands behind Now says so, because it counts more than the rest", () => {
  assert.equal(unfold("New hip. Now: has moderate pain, can hardly walk. Question: can walk far."), "New hip. How many can walk far? has moderate pain now, can hardly walk now.");
  const form = "New hip. Question: how many have no pain? Now: has mild pain. Person: a woman, had severe pain at first.";
  assert.equal(factsIn(unfold(form), words.byId.get("hip-pain"), words).facts.now, "2");
});

test("a request in plain words stays as it is", () => {
  for (const request of ["", "How many can kneel after a new knee? She can't now.", "Doreen's knee: can she kneel? Disability: yes."]) assert.equal(unfold(request), request);
});

/** Each line: a form as small models filled it in, what it asks, and what it says about the person. */
const FORMS = [
  ["New hip. Question: how many can climb the stairs? Now: can hardly climb them. Person: a man. Disability: yes.", "hip-stairs", { now: "1", sex: "man", disability: "yes" }],
  ["New knee. Question: can kneel. Now: can't kneel. Person: a woman. Disability: yes.", "knee-kneel", { now: "0", sex: "woman", disability: "yes" }],
  ["New hip. Question: can do own socks. Now: can't get own socks on. Person: dad. Disability: no.", "hip-socks", { now: "0", sex: "man", disability: "no" }],
  ["New hip. Question: how many can dance? Now: not said. Person: not said. Disability: not said.", "hip-walk", {}],
  ["New knee. Question: how many women can kneel? Now: not said. Person: not said. Disability: not said.", "knee-kneel", { sex: "woman" }],
  ["New knee. Question: how many can kneel Now: can't Person: a woman Disability: yes", "knee-kneel", { now: "0", sex: "woman", disability: "yes" }],
  ["New knee\n- **Question:** how many can kneel?\n- **Now:** can't\n- **Person:** a woman\n- **Disability:** no", "knee-kneel", { now: "0", sex: "woman", disability: "no" }],
  // What the question hopes for is not how it is today.
  ["New hip. Question: can walk for half an hour. Now: can only walk around the house. Person: not said. Disability: not said.", "hip-walk", { now: "1" }],
  ["New knee. Question: can wash herself easily. Now: with great difficulty. Person: a woman. Disability: not said.", "knee-wash", { now: "1", sex: "woman" }],
  ["New knee. Question: can sleep again. Now: knee wakes every night. Person: not said. Disability: not said.", "knee-night", { now: "0" }],
  ["New knee. Question: how many can do housework? Now: pain stops them doing housework. Person: a man. Disability: yes.", "knee-work", { now: "0", sex: "man", disability: "yes" }],
  ["New knee. Question: can do housework. Now: pain stops housework. Person: a person. Disability: yes.", "knee-work", { now: "0", disability: "yes" }],
  ["New knee. Question: can do housework. Now: pain doesn't stop housework. Person: a person. Disability: yes.", "knee-work", { disability: "yes" }],
  // "Little or no pain" is what the question hopes for, and no second question. goal-words.test.mjs has many more.
  ["New hip. Question: what is the chance of having little or no pain? Now: has moderate pain. Person: a woman. Disability: no.", "hip-pain", { now: "1", sex: "woman", disability: "no" }],
  ["New knee. Question: can do usual work and housework with little or no pain. Now: not said. Person: a man. Disability: no.", "knee-work", { sex: "man", disability: "no" }],
  // "How difficult is it?" asks. It doesn't say that it is difficult now.
  ["New knee. Question: how difficult is washing? Now: great difficulty. Person: a woman. Disability: no.", "knee-wash", { now: "1", sex: "woman", disability: "no" }],
  ["New hip. Question: how hard are the stairs? Now: not said. Person: a man. Disability: not said.", "hip-stairs", { sex: "man" }],
  // Everything in the form is about one person, whether it says "I" or "she".
  ["New knee. Question: will I sleep again? Now: knee wakes her every night. Person: a woman. Disability: not said.", "knee-night", { now: "0", sex: "woman" }],
  ["New knee. Question: how many women like me can kneel? Now: they can't kneel. Person: a woman. Disability: not said.", "knee-kneel", { now: "0", sex: "woman" }],
  ["New knee. Question: can she kneel again? Now: I can't kneel at all. Person: a woman. Disability: not said.", "knee-kneel", { now: "0", sex: "woman" }],
  // A part that nobody asked for may still say "no".
  ["New knee. Question: how does it feel? Now: feels as if it will give way. Person: not said. Anxiety: not anxious. Depression: not low.", "knee-giveway", { anxious: "no" }],
  ["New knee. Question: how many can kneel? Now: can't kneel. Person: a woman. Disability: not disabled.", "knee-kneel", { now: "0", sex: "woman", disability: "no" }],
  // An illness is not a disability, and "yes" or trouble with something else says nothing about today.
  ["New knee. Question: can wash herself. Now: with great difficulty. Person: a woman. Disability: asthma.", "knee-wash", { now: "1", sex: "woman" }],
  ["New knee. Question: can wash herself. Now: with great difficulty. Person: a woman. Disability: no information.", "knee-wash", { now: "1", sex: "woman" }],
  ["New knee. Question: can wash herself. Now: with great difficulty. Person: a woman. Disability: registered disabled.", "knee-wash", { now: "1", sex: "woman", disability: "yes" }],
  ["New knee. Question: can still kneel. Now: yes. Person: a woman. Disability: no.", "knee-kneel", { sex: "woman", disability: "no" }],
  ["New knee. Question: how many can kneel? Now: can't climb the stairs. Person: a man. Disability: not said.", "knee-kneel", { sex: "man" }],
];
for (const [form, id, wanted] of FORMS) {
  test(`form: ${form.replaceAll("\n", " ")}`, () => {
    const request = unfold(form);
    const { asked, near } = askedIn(request, id.split("-")[0], words);
    assert.equal([...asked, ...near][0], id);
    assert.deepEqual(factsIn(request, words.byId.get(id), words).facts, wanted);
  });
}
