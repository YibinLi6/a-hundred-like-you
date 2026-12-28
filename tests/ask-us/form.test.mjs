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
    unfold(
      "New hip. Question: how many can climb the stairs? Now: can hardly climb them. Person: a man. Disability: yes.",
    ),
    "New hip. how many can climb the stairs? can hardly climb them now. Person: a man. Disability: yes.",
  );
  assert.equal(
    unfold("New hip. Question: can kneel. Person: a woman."),
    "New hip. How many can kneel? Person: a woman.",
  );
});

test("every part of what stands behind Now says so, because it counts more than the rest", () => {
  assert.equal(
    unfold("New hip. Now: has moderate pain, can hardly walk. Question: can walk far."),
    "New hip. How many can walk far? has moderate pain now, can hardly walk now.",
  );
  const form =
    "New hip. Question: how many have no pain? Now: has mild pain. Person: a woman, had severe pain at first.";
  assert.equal(factsIn(unfold(form), words.byId.get("hip-pain"), words).facts.now, "2");
});

test("a request in plain words stays as it is", () => {
  for (const request of [
    "",
    "How many can kneel after a new knee? She can't now.",
    "Doreen's knee: can she kneel? Disability: yes.",
  ])
    assert.equal(unfold(request), request);
});

/** Each line: a form as small models filled it in, what it asks, and what it says about the person. */
const FORMS = [
  [
    "New hip. Question: how many can climb the stairs? Now: can hardly climb them. Person: a man. Disability: yes.",
    "hip-stairs",
    { now: "1", sex: "man", disability: "yes" },
  ],
  [
    "New knee. Question: can kneel. Now: can't kneel. Person: a woman. Disability: yes.",
    "knee-kneel",
    { now: "0", sex: "woman", disability: "yes" },
  ],
  [
    "New hip. Question: can do own socks. Now: can't get own socks on. Person: dad. Disability: no.",
    "hip-socks",
    { now: "0", sex: "man", disability: "no" },
  ],
  ["New hip. Question: how many can dance? Now: not said. Person: not said. Disability: not said.", "hip-walk", {}],
  [
    "New knee. Question: how many women can kneel? Now: not said. Person: not said. Disability: not said.",
    "knee-kneel",
    { sex: "woman" },
  ],
  [
    "New knee. Question: how many can kneel Now: can't Person: a woman Disability: yes",
    "knee-kneel",
    { now: "0", sex: "woman", disability: "yes" },
  ],
  [
    "New knee\n- **Question:** how many can kneel?\n- **Now:** can't\n- **Person:** a woman\n- **Disability:** no",
    "knee-kneel",
    { now: "0", sex: "woman", disability: "no" },
  ],
  // What the question hopes for is not how it is today.
  [
    "New hip. Question: can walk for half an hour. Now: can only walk around the house. Person: not said. Disability: not said.",
    "hip-walk",
    { now: "1" },
  ],
  [
    "New knee. Question: can wash herself easily. Now: with great difficulty. Person: a woman. Disability: not said.",
    "knee-wash",
    { now: "1", sex: "woman" },
  ],
  [
    "New knee. Question: can sleep again. Now: knee wakes every night. Person: not said. Disability: not said.",
    "knee-night",
    { now: "0" },
  ],
  [
    "New knee. Question: how many can do housework? Now: pain stops them doing housework. Person: a man. Disability: yes.",
    "knee-work",
    { now: "0", sex: "man", disability: "yes" },
  ],
  [
    "New knee. Question: can do housework. Now: pain stops housework. Person: a person. Disability: yes.",
    "knee-work",
    { now: "0", disability: "yes" },
  ],
  [
    "New knee. Question: can do housework. Now: pain doesn't stop housework. Person: a person. Disability: yes.",
    "knee-work",
    { disability: "yes" },
  ],
  // "Little or no pain" is what the question hopes for, and no second question. goal-words.test.mjs has many more.
  [
    "New hip. Question: what is the chance of having little or no pain? Now: has moderate pain. Person: a woman. Disability: no.",
    "hip-pain",
    { now: "1", sex: "woman", disability: "no" },
  ],
  [
    "New knee. Question: can do usual work and housework with little or no pain. Now: not said. Person: a man. Disability: no.",
    "knee-work",
    { sex: "man", disability: "no" },
  ],
  // "How difficult is it?" asks. It doesn't say that it is difficult now.
  [
    "New knee. Question: how difficult is washing? Now: great difficulty. Person: a woman. Disability: no.",
    "knee-wash",
    { now: "1", sex: "woman", disability: "no" },
  ],
  [
    "New hip. Question: how hard are the stairs? Now: not said. Person: a man. Disability: not said.",
    "hip-stairs",
    { sex: "man" },
  ],
  // Everything in the form is about one person, whether it says "I" or "she".
  [
    "New knee. Question: will I sleep again? Now: knee wakes her every night. Person: a woman. Disability: not said.",
    "knee-night",
    { now: "0", sex: "woman" },
  ],
  [
    "New knee. Question: how many women like me can kneel? Now: they can't kneel. Person: a woman. Disability: not said.",
    "knee-kneel",
    { now: "0", sex: "woman" },
  ],
  [
    "New knee. Question: can she kneel again? Now: I can't kneel at all. Person: a woman. Disability: not said.",
    "knee-kneel",
    { now: "0", sex: "woman" },
  ],
  // A part that nobody asked for may still say "no".
  [
    "New knee. Question: how does it feel? Now: feels as if it will give way. Person: not said. Anxiety: not anxious. Depression: not low.",
    "knee-giveway",
    { anxious: "no" },
  ],
  [
    "New knee. Question: how many can kneel? Now: can't kneel. Person: a woman. Disability: not disabled.",
    "knee-kneel",
    { now: "0", sex: "woman", disability: "no" },
  ],
  // An illness is not a disability, and "yes" or trouble with something else says nothing about today.
  [
    "New knee. Question: can wash herself. Now: with great difficulty. Person: a woman. Disability: asthma.",
    "knee-wash",
    { now: "1", sex: "woman", conditions: "1" },
  ],
  [
    "New knee. Question: can wash herself. Now: with great difficulty. Person: a woman. Disability: walks with two sticks.",
    "knee-wash",
    { now: "1", sex: "woman", disability: "yes" },
  ],
  [
    "New knee. Question: can wash herself. Now: with great difficulty. Person: a woman. Disability: cannot leave the house alone.",
    "knee-wash",
    { now: "1", sex: "woman", disability: "yes" },
  ],
  [
    "New knee. Question: can wash herself. Now: with great difficulty. Person: a woman. Disability: no information.",
    "knee-wash",
    { now: "1", sex: "woman" },
  ],
  [
    "New knee. Question: can wash herself. Now: with great difficulty. Person: a woman. Disability: registered disabled.",
    "knee-wash",
    { now: "1", sex: "woman", disability: "yes" },
  ],
  [
    "New knee. Question: can still kneel. Now: yes. Person: a woman. Disability: no.",
    "knee-kneel",
    { sex: "woman", disability: "no" },
  ],
  [
    "New knee. Question: how many can kneel? Now: can't climb the stairs. Person: a man. Disability: not said.",
    "knee-kneel",
    { sex: "man" },
  ],
  [
    "New knee. Question: how many can kneel? Now: with great difficulty. Person: a man. Disability: no. His wife is disabled and can't kneel at all.",
    "knee-kneel",
    { now: "1", sex: "man", disability: "no" },
  ],
  [
    "New knee. Question: how many can kneel? Now: with great difficulty. Her husband is disabled. Person: a woman. Disability: no.",
    "knee-kneel",
    { now: "1", sex: "woman", disability: "no" },
  ],
  // Pain at night is no pain in general, and "afterwards" has no ward in it.
  [
    "New knee. Question: how many hardly ever have knee pain in bed at night afterwards? Now: knee hurts in bed some nights. Person: a man. Disability: no.",
    "knee-night",
    { now: "2", sex: "man", disability: "no" },
  ],
  [
    "New hip. Question: how many rarely have pain in bed at night after that? Now: most nights. Person: a man. Disability: no.",
    "hip-night",
    { now: "1", sex: "man", disability: "no" },
  ],
  [
    "New knee. Question: how many hardly ever have knee pain afterwards? Now: severe pain. Person: a man. Disability: no.",
    "knee-pain",
    { now: "0", sex: "man", disability: "no" },
  ],
  // Some models say it in another word than yes or no.
  [
    "New knee. Question: how many can kneel? Now: can't kneel. Person: a woman. Disability: present.",
    "knee-kneel",
    { now: "0", sex: "woman", disability: "yes" },
  ],
  [
    "New knee. Question: how many can kneel? Now: can't kneel. Person: a woman. Disability: moderate.",
    "knee-kneel",
    { now: "0", sex: "woman", disability: "yes" },
  ],
  [
    "New knee. Question: how many have little or no knee pain? Now: severe pain. Person: a woman. Disability: slight.",
    "knee-pain",
    { now: "0", sex: "woman", disability: "yes" },
  ],
  [
    "New knee. Question: how many have little or no knee pain? Now: severe pain. Person: a woman. Disability: some trouble with stairs.",
    "knee-pain",
    { now: "0", sex: "woman" },
  ],
  [
    "New knee. Question: how many can kneel? Now: can't kneel. Person: a woman. Disability: absent.",
    "knee-kneel",
    { now: "0", sex: "woman", disability: "no" },
  ],
  [
    "New knee. Question: how many can kneel? Now: can't kneel. Person: a woman. Disability: moderate pain when walking.",
    "knee-kneel",
    { now: "0", sex: "woman" },
  ],
  // After a question about cars "in and out" is about the car, unless it says of what else.
  [
    "New knee. Question: how many can get in and out of a car or use the bus without much trouble? Now: can only get in and out with great difficulty. Person: a man. Disability: no.",
    "knee-transport",
    { now: "1", sex: "man", disability: "no" },
  ],
  [
    "New hip. Question: how many can use the bus easily? Now: can't get on or off without help. Person: a man. Disability: no.",
    "hip-transport",
    { now: "0", sex: "man", disability: "no" },
  ],
  [
    "New hip. Question: how many can use the bus easily? Now: can hardly get in and out of the bath. Person: a man. Disability: no.",
    "hip-transport",
    { sex: "man", disability: "no" },
  ],
  // Some tell who somebody is before they tell how it is, or tell it where the disability belongs.
  [
    "New hip. Question: how many can get in and out of a car or use the bus without much trouble? Person: a woman, disability present, finds it very difficult.",
    "hip-transport",
    { now: "1", sex: "woman", disability: "yes" },
  ],
  [
    "New hip. Question: how many can get up from a chair with little or no pain? Person: a man. Disability: getting up from a chair hurts him very much.",
    "hip-stand",
    { now: "1", sex: "man" },
  ],
  [
    "New hip. Question: how many can do the shopping on their own? Person: a man. Disability: cannot do shopping on own at all.",
    "hip-shop",
    { now: "0", sex: "man" },
  ],
  [
    "New knee. Question: how many can kneel? Person: a man. Disability: no, can hardly kneel.",
    "knee-kneel",
    { now: "1", sex: "man", disability: "no" },
  ],
  [
    "New knee. Question: how many can kneel? Person: a man. Disability: mobility impairment.",
    "knee-kneel",
    { sex: "man", disability: "yes" },
  ],
  [
    "New knee. Question: can do usual work and housework with little or no pain? Now: pain stops me from work and housework. Person: a man. Disability: yes.",
    "knee-work",
    { now: "0", sex: "man", disability: "yes" },
  ],
  [
    "New knee. Question: can do usual work and housework with little or no pain? Person: a man, feels anxious or low, pain greatly limits work.",
    "knee-work",
    { now: "1", sex: "man", anxious: "yes" },
  ],
  // But what is severe or a trouble can be something else.
  ["New hip. Question: how many have little or no pain? Person: a man, severe arthritis.", "hip-pain", { sex: "man" }],
  ["New hip. Question: how many have little or no pain? Person: mild dementia.", "hip-pain", {}],
  ["New knee. Question: how many can kneel? Person: a man, no problems otherwise.", "knee-kneel", { sex: "man" }],
  [
    "New knee. Question: how many can kneel? Person: a woman, great difficulty with English.",
    "knee-kneel",
    { sex: "woman" },
  ],
  [
    "New knee. Question: how many can kneel? Person: a man. Disability: can't climb the stairs.",
    "knee-kneel",
    { sex: "man" },
  ],
  // "None reported" and "no one asked" are no "no". What stands after a clear answer is read, too.
  [
    "New knee. Question: how many can kneel? Now: can't kneel. Person: a woman. Disability: none reported.",
    "knee-kneel",
    { now: "0", sex: "woman" },
  ],
  [
    "New knee. Question: how many can kneel? Now: can't kneel. Person: a woman. Disability: no one asked.",
    "knee-kneel",
    { now: "0", sex: "woman" },
  ],
  [
    "New knee. Question: how many can kneel? Now: can't kneel. Person: a woman. Disability: yes, anxious or low: no.",
    "knee-kneel",
    { now: "0", sex: "woman", disability: "yes", anxious: "no" },
  ],
  [
    "New knee. Question: how many can kneel? Now: can't kneel. Person: a woman. Disability: no, but anxious.",
    "knee-kneel",
    { now: "0", sex: "woman", disability: "no", anxious: "yes" },
  ],
  [
    "New knee. Question: how many can kneel? Now: can't kneel. Person: a woman. Disability: moderate (walks with a stick).",
    "knee-kneel",
    { now: "0", sex: "woman", disability: "yes" },
  ],
  [
    "New knee. Question: how many can kneel? Now: can't kneel. Person: a woman. Disability: moderate to severe.",
    "knee-kneel",
    { now: "0", sex: "woman", disability: "yes" },
  ],
  // Some tell how it is right after the question, and not behind "Now:".
  [
    "New knee. Question: how many can kneel? She can only do it with great difficulty. Person: a woman. Disability: no.",
    "knee-kneel",
    { now: "1", sex: "woman", disability: "no" },
  ],
  [
    "New hip. Question: how many are free of pain? Mild pain, severe disability. Person: a man.",
    "hip-pain",
    { now: "2", sex: "man", disability: "yes" },
  ],
];
for (const [form, id, wanted] of FORMS) {
  test(`form: ${form.replaceAll("\n", " ")}`, () => {
    const request = unfold(form);
    const { asked, near } = askedIn(request, id.split("-")[0], words);
    assert.equal([...asked, ...near][0], id);
    assert.deepEqual(factsIn(request, words.byId.get(id), words).facts, wanted);
  });
}
