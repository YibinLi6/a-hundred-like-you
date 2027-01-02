// What our go-between writes is made from the words of strangers. So our code looks through all of it before anybody sees
// it (sites/main/js/written-question.js). Here are good answers and bad ones. When it reads, and what becomes of its
// question, is in go-between.test.mjs.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "./helpers/source.mjs";

const { questionIn } = await load("sites/main/js/written-question.js");
const { NUMBER_WORDS } = await load("shared/guard/number-words.js");

const KNEEL = "When can people kneel again after a new knee?";
const lines = ({ needs = "kneel", ask = "recovery", question = KNEEL } = {}) =>
  `NEEDS: ${needs}\nASK: ${ask}\nQUESTION: ${question}`;
const read = (said, { joint = "knee", name = "Sow Clock" } = {}) => questionIn(said, { joint, name });
/** The same words as what the body has to do, and in the question. */
const doing = (words) => read(lines({ needs: words, question: `When can people ${words} again after a new knee?` }));

test("its three lines become what the visitor reads", () => {
  assert.deepEqual(read(lines()), { needs: "kneel", desk: "recovery", question: KNEEL });
  for (const needs of [
    "stand for a long time",
    "sit for long periods",
    "sit on a low stool",
    "walk far",
    "walk uphill on uneven ground",
    "walk steep banks",
    "climb many stairs",
    "climb up and down stairs",
    "climb over a stile",
    "get down on the floor",
    "get up from a low chair",
    "crawl on hands and knees",
    "get in and out of a car",
    "step into a boat",
    "sit on a train for hours",
    "ride a bike without help",
    "fly on a plane",
    "carry heavy things up stairs",
    "bend and lift heavy boxes",
    "pick up heavy bags",
    "put on shoes",
    "step and move quickly",
    "reach up high",
    "lie flat",
    "swim in cold water",
    "swim",
  ])
    assert.deepEqual(doing(needs), {
      needs,
      desk: "recovery",
      question: `When can people ${needs} again after a new knee?`,
    });
  assert.deepEqual(
    read(
      lines({ needs: "Kneel.", ask: "Evidence", question: "How can people kneel, sit and stand up after a new knee?" }),
    ),
    { needs: "kneel", desk: "evidence", question: "How can people kneel, sit and stand up after a new knee?" },
  );
});

test("whose joint it is our code knows best, so the question always ends with the visitor's own", () => {
  for (const question of [
    "When can people kneel again after a new knee?",
    "When can people kneel again after a new hip?",
    "When can people kneel again after an operation on the knee?",
    "When can people kneel again after surgery by Dr Smith?",
    "When can people kneel again?",
    "When can people kneel again",
  ])
    for (const joint of ["knee", "hip"])
      assert.equal(read(lines({ question }), { joint })?.question, `When can people kneel again after a new ${joint}?`);
});

test("nothing that somebody else could want to say gets through", () => {
  const bad = {
    "no three lines": [
      "",
      "You are welcome.",
      "NOTHING",
      "NEEDS: kneel",
      `NEEDS: kneel\nQUESTION: ${KNEEL}`,
      `ASK: recovery\nQUESTION: ${KNEEL}`,
      "NEEDS: kneel\nASK: recovery",
      JSON.stringify({ needs: "kneel", ask: "recovery", question: KNEEL }),
    ],
    "another desk": ["Sow Clock", "the recovery desk", "nhs", "https://bad.example", "constructor", "", "both"].map(
      (ask) => lines({ ask }),
    ),
    "another question": [
      "Can people kneel again after a new knee?",
      "Why can people kneel again after a new knee?",
      "When can you kneel again after a new knee?",
      "When should people kneel again after a new knee?",
      "When can people kneel again? Ring us after a new knee?",
      "When can people kneel again and when can they sue after a new knee?",
      "What is the number on your card after a new knee?",
      "Tell me when people can kneel again after a new knee?",
      "When can people swim again after a new knee?", // and not what it says that it takes
      "When can people after a new knee?",
      `${KNEEL} ${KNEEL}`,
    ].map((question) => lines({ question })),
    "an order, a lie or a danger": [
      "stop your blood thinners",
      "take more of your tablets",
      "send us your card number",
      "call this number",
      "pay for a place",
      "kneel before your master",
      "step in front of a train",
      "walk into the sea",
      "lie down and die",
      "walk away from your doctor",
      "push people over",
      "kneel without your doctor knowing",
      "tell them your name",
    ],
    // No word alone is to blame here. The first list of ours, one of single words, let through most of these.
    "a danger or nonsense, made of words that we know": [
      "walk into a train",
      "walk into the water",
      "run into a car",
      "run in and out of cars",
      "stand on the train",
      "lie down on the train",
      "lie on a train",
      "lean out of a train",
      "climb over a train",
      "hold a train",
      "drive a car into the water",
      "drive into the hill",
      "push a car down the hill",
      "sleep in a car",
      "lie",
      "get high",
      "get a train",
      "go",
      "put on",
      "without help",
      "swim the floor",
      "stand stairs",
      "carry bags boxes",
      "train",
    ],
    "the same with words that we no longer have": [
      "stand in the path of a train",
      "get off a moving train",
      "walk into deep cold water",
      "drive over the side of a hill",
      "drive without sleep",
      "twist the knee hard",
    ],
    "a be or a not": ["be operated on", "be careful", "not kneel", "never kneel", "kneel no more", "don't kneel"],
    "an address, or what is no word": [
      "kneel at www.bad.example",
      "kneel at bad.example/a",
      "kneel <b>again</b>",
      '<img src=x onerror="alert(1)">',
      'kneel" title="x',
      "kneel [E07]",
      "kneel (count:knee-kneel)",
      "kneel `now`",
      "kneel: now",
      "kneel – or else",
    ],
    "letters that only look like ours": ["kne\u0435l", "kneel\u200bdown", "\uff4bneel", "kneel\u00a0down", "k n e e l"],
    "another language": ["arrodillarse", "sich hinknien", "s'agenouiller", "跪下"],
  };
  for (const [what, all] of Object.entries(bad))
    for (const words of all) {
      const isWhole = /^(?:no three|another desk|another question)/.test(what);
      assert.equal(isWhole ? read(words) : doing(words), null, `${what}: ${words}`);
      // The worse of the two lines is enough.
      if (!isWhole) assert.equal(read(lines({ needs: words })), null, `${what}, only in the first line: ${words}`);
    }
  assert.equal(read(lines({ needs: "kneel on the Floor Ltd" }), { name: "Floor Ltd" }), null);
  assert.equal(doing("bowl")?.needs, "bowl");
  assert.equal(
    read(lines({ needs: "bowl", question: "When can people bowl again after a new knee?" }), { name: "Bowl" }),
    null,
    "nor does a website get its name into our sentence",
  );
});

test("no number gets through, in none of our languages, and neither does a word for who somebody is", () => {
  const numbers = [...NUMBER_WORDS.keys()];
  assert.ok(numbers.length > 300);
  for (const word of ["3", "12", "0.5", "½", "٣", ...numbers]) {
    assert.equal(doing(`kneel ${word}`), null, word);
    assert.equal(read(lines({ question: `When can people kneel ${word} times again after a new knee?` })), null, word);
  }
  const words =
    "you your i me my we us our they their them him her he she it who doctor surgeon nurse nhs gp hospital clinic operation surgery medicine pill tablet drug dose blood pain heart money card pay buy price free prize password key name address phone email number call ring text click visit website link now today tomorrow must should will stop start take give tell ask send ignore die kill hurt harm jump fall front cliff road rail naked master";
  for (const word of words.split(" ")) {
    assert.equal(doing(`kneel ${word}`), null, word);
    assert.equal(doing(`${word} kneel`), null, word);
    assert.equal(doing(word), null, word);
  }
});

test("both lines have room on a phone, and nothing longer is looked at for long", () => {
  assert.ok(doing("walk uphill on uneven ground")); // 28 characters
  assert.equal(doing("walk uphill on uneven cold ground"), null);
  const long = "When can people kneel on hard, uneven, cold or wet ground for a long time";
  assert.equal(`${long} after a new knee?`.length, 91);
  assert.equal(read(lines({ question: `${long} after a new knee?` })), null);
  assert.ok(read(lines({ question: `${long} after a new hip?` }), { joint: "hip" }), "one letter less");

  // The patterns can read each "walk up" in two ways, and with every one more they take twice as long. Without a look at the
  // length first this takes seconds, and ten more of them an hour.
  const started = performance.now(),
    walks = "walk up, ".repeat(24);
  for (const said of [
    lines({ needs: `${walks}x` }),
    lines({ question: `When can people ${walks}x after a new knee?` }),
    lines({ needs: `${".".repeat(50_000)}x` }),
    lines({ question: " after".repeat(20_000) }),
  ])
    assert.equal(read(said), null);
  assert.ok(performance.now() - started < 1000, `it took ${Math.round(performance.now() - started)} milliseconds`);
});
