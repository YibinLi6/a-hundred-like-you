// Many people don't begin with a wish. They begin with what a neighbour said, with a number out of a leaflet, or with a
// fear. If there is a goal in it, the page hears it. If not, it says so, and makes nothing up.

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { load } from "../agents/helpers/source.mjs";
import { close } from "../agents/helpers/web.mjs";
import { hearing } from "./helpers/understanding.mjs";

const { sentencesIn } = await load("sites/main/js/sentences.js");
const say = sentencesIn("en");
after(close);

const goalsOf = ({ goals }) => goals.map(({ topic }) => topic).sort();

test("a goal in a doubt, a fear or somebody else's number is heard", async () => {
  for (const [text, goals] of [
    ["My surgeon said 9 out of 10 can kneel after a new knee. Is that right?", ["kneel"]],
    ["What if I never walk again?", ["walk"]],
    ["What happens if I never get up the stairs again?", ["stairs"]],
    ["I've heard stairs are the last thing that comes back", ["stairs"]],
    ["Do people really sleep better afterwards, or is that just talk?", ["night"]],
    ["I lie awake half the night with it", ["night"]],
    ["I read that some wish they'd never had it done", ["result"]],
    ["One in five regret it, it says here", ["result"]],
    // How many could, asked in the very first words.
    ["How many people like me can kneel again after a new knee?", ["kneel"]],
    ["What share of women my age can climb stairs again?", ["stairs"]],
  ]) {
    const heard = await hearing(text);
    assert.deepEqual([goalsOf(heard), heard.unasked, heard.whose, heard.mayBeFor], [goals, [], null, null], text);
  }
  for (const [text, words] of [
    ["I'm 71. Do people like me ever ride a bike again?", "ride a bike"],
    ["The physio told me I'd never run again", "never run again"],
    ["A friend was back on her horse at 12 weeks and my doctor says I'm never to ride again", "never to ride again"],
  ]) {
    const { goals, unasked, whose } = await hearing(text);
    assert.deepEqual([goals, unasked.length, whose], [[], 1, null], text);
    assert.ok(unasked[0].quote.includes(words), `${text}: ${unasked[0].quote}`);
  }
});

test("what others want, say or can do again is no wish of the visitor's", async () => {
  for (const text of [
    "They want ten thousand pounds off me for this",
    "Is a private hip a better hip?",
    "Will I get a better knee if I pay?",
    "I wish I'd had it done sooner",
    "They want to do both knees at once",
    "Will I be awake during it?",
    "They told me I would be awake for the operation",
    "The man down the road was in a wheelchair for a year after his",
    "A woman at the bus stop told me not to do it",
    "wee man at the bus stop told my wife dont let them cement it",
    "Somebody in the shop said the new ones only last ten years",
    "They put a bed for my father in the lounge",
    "She sits up in the chair all night",
    "A mate of mine was back on his bike at six weeks. Is that normal?",
  ]) {
    const heard = await hearing(text);
    assert.deepEqual([goalsOf(heard), heard.unasked], [[], []], text);
  }
});

test("whoever means to go on with something, or must do it, has a wish. An errand or a duty is none", async () => {
  for (const text of [
    "I'd like to go on wearing high shoes",
    "I'd like to carry on looking after my wife",
    "I want to go on living on my own",
    "I have my own front door and I intend to keep it",
    "I must make the hay in July",
  ]) {
    const { goals, unasked } = await hearing(text);
    assert.deepEqual([goals.length, unasked.length], [0, 1], text);
  }
  for (const text of [
    "I must go to the hospital on Monday",
    "I must lose weight first",
    "I just want to go on",
    "I don't want it to go on hurting like this",
  ])
    assert.deepEqual((await hearing(text)).unasked, [], text);
});

test('"Is that right?" asks about whoever said it. Where our numbers come from would read like a yes', async () => {
  for (const text of [
    "Somebody told me they saw the bone off. Is that true?",
    "I've heard the new knee is always cold. Is that right?",
    "Is it true what they say about the robot?",
  ]) {
    assert.ok((await hearing(text)).says.startsWith(say.needsAi), text);
  }
  const { questions } = await hearing("The nurse said never cross your legs again. Is that right?");
  assert.deepEqual(
    questions,
    ["The nurse said never cross your legs again. Is that right?"],
    "one of our desks may know, and they are asked first",
  );
  for (const text of [
    "Is this true?",
    "Where do these numbers come from?",
    "They say 82 of 100. Is that right, and where do the numbers come from?",
  ])
    assert.equal((await hearing(text)).says, say.whereFrom, text);
});
