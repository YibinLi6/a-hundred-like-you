// Some questions have no figure here, and the closest one would stand there as the answer: "When can she drive
// again?" is not answered by how many could get into a car. The reply says what is not counted, and leads to the
// card of the desk that knows it.

import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { catalogue, load, read } from "../agents/helpers/source.mjs";
import { NEEDS_DATA, openMain } from "./helpers/main.mjs";
import { COPY } from "./judge.mjs";

const { Words } = await load("shared/agents/words.js");
const { askedIn } = await load("sites/main/bridge/asked.js");
const { isAboutChild, notCounted, saysFirst } = await load("shared/agents/not-counted.js");

/** What the card says that a question leads to, or says of itself. */
const cardsOf = (desk) => {
  const file = JSON.parse(read(`sites/${desk}/cards.json`));
  return Array.isArray(file) ? file : file.cards;
};
const CARDS = Object.fromEntries(
  ["evidence", "recovery"].flatMap((desk) => cardsOf(desk).map((card) => [card.ref, { ...card, desk }])),
);

/** The question, how the reply begins, the card it leads to, and a word that has to be on that card. */
const NO_FIGURE = [
  ["When can someone drive again after a new hip?", "When people drive again is not counted here.", "H19", /driv/i],
  ["Will my dad be able to drive after a new hip?", "When people drive again is not counted here.", "H19", /driv/i],
  [
    "New hip. Question: when can they drive? Now: not said. Person: not said. Disability: not said.",
    "When people drive again is not counted here.",
    "H19",
    /driv/i,
  ],
  [
    "How many people can drive again after a new hip?",
    "How many people drive again is not counted here.",
    "E17",
    /driv/i,
  ],
  [
    "Can our customer fly to Spain five weeks after a new hip?",
    "When people fly again is not counted here.",
    "H24",
    /fly/i,
  ],
  ["How many weeks after a new knee can I fly?", "When people fly again is not counted here.", "H24", /fly/i],
  ["Is it safe to kneel on a new knee?", "Whether that is safe is not counted here.", "H21", /kneel/i],
  [
    "New knee. Question: is it safe to kneel? Now: can't kneel. Person: a woman. Disability: no.",
    "Whether that is safe is not counted here.",
    "H21",
    /kneel/i,
  ],
  ["Is it safe to climb stairs after a new hip?", "Whether that is safe is not counted here.", "H08", /stairs/i],
  ["May she sleep on her side after a new hip?", "Whether that is safe is not counted here.", "H13", /sleep/i],
  [
    "Is a new knee safe for a woman of 85?",
    "Whether the operation is safe is not counted here. A surgeon can say what the risk is for one person.",
    "E23",
    /problems/i,
  ],
  [
    "How dangerous is a hip replacement?",
    "Whether the operation is safe is not counted here. A surgeon can say what the risk is for one person.",
    "E23",
    /problems/i,
  ],
  [
    "A guest who had a new hip three weeks ago arrives on Friday. How high should the chair and the bed be?",
    "How high a chair or a bed should be is not counted here.",
    "H16",
    /low chair/i,
  ],
  [
    "How high should the bed be after a new knee?",
    "How high a chair or a bed should be is not counted here.",
    "H13",
    /sleep/i,
  ],
  ["How long does a new knee last?", "How long a new joint lasts is not counted here.", "E25", /knee lasts/i],
  ["How many years does a new hip last?", "How long a new joint lasts is not counted here.", "E26", /hip lasts/i],
  ["How many days in hospital after a new hip?", "How long that takes is not counted here.", "H06", /hospital/i],
  [
    "What do I need at home after a new hip?",
    "What to do before and after the operation is not counted here.",
    "H03",
    /house/i,
  ],
  ["When can he play tennis after a new knee?", "How long that takes is not counted here.", "H26", /sport/i],
  ["What helps people kneel after a new knee?", "What helps is not counted here.", ""],
  ["Which exercises before a knee replacement are proven to help?", "What helps is not counted here.", ""],
];
/** The figure is about what they ask, and still it is only half an answer: what the reply says first, and where it leads. */
const FIRST = [
  ["When can people kneel again after a new knee?", "How long that takes is not counted here.", "H21"],
  ["How soon can she climb the stairs after a new hip?", "How long that takes is not counted here.", "H08"],
  ["When can he go back to his usual work after a new knee?", "How long that takes is not counted here.", "H20"],
  [
    "How many knee replacements have to be done again within ten years?",
    "Only the first six months are counted here.",
    "E25",
  ],
  [
    "How many people had another operation on the same hip five years later?",
    "Only the first six months are counted here.",
    "E26",
  ],
  [
    "How many can kneel three weeks after a new knee?",
    "People were asked once after the operation, about six months later.",
    "H21",
  ],
  [
    "How many can walk far in the long run with a new hip?",
    "People were asked once after the operation, about six months later.",
    null,
  ],
  [
    "Do robot-assisted knee replacements give better results?",
    "Operations with a robot are not counted apart here.",
    null,
  ],
  [
    "Is a partial knee replacement better than a full one for people who want to kneel?",
    "Partial and full new knees are not counted apart here.",
    null,
  ],
];
/** These ask for a figure and nothing else, whatever else they mention. */
const COUNTED = [
  "She wants to drive to church and kneel there. How many people can kneel after a new knee?",
  "How likely is it that they can climb two flights of stairs about six months after a new hip?",
  "How long can people walk after a new hip?",
  "How many can kneel after twenty years of pain and a new knee?",
  "How many 70 years old women can kneel after a new knee?",
  "How many people can safely get in and out of a car after a new hip?",
  "Can my mother kneel after a new knee?",
  "How do people get on after a new hip?",
  "How many people are all right after a new hip?",
  "How many people have pain when they are in bed after a new knee?",
  "What can they expect after a new hip?",
  "How do they get on after a new hip?",
  "How many people are back at work after a new hip?",
  "She drives a taxi. How many people are free of pain after a new hip?",
];
/** Nobody names an operation here, so nothing of ours can be about it. */
const NOT_OURS = [
  "What helps against hay fever?",
  "Is it safe to fly a kite here?",
  "When can I plant potatoes?",
  "How high should a bed for tomatoes be?",
];
const CHILDREN = [
  "A pupil, 12 years old, is getting a new hip. How many children can run again afterwards?",
  "My son is 9. Will he run again after a new hip?",
  "For a teenager of 15 with a new hip: how many can walk far?",
  "Can children get a new hip?",
  "How many children can kneel after a new knee?",
  "New knee. Question: how many can kneel? Now: not said. Person: a girl aged 14. Disability: no.",
  "Our pupil needs a new knee. How many can climb the stairs?",
];
const GROWN_UP = [
  "How many grandchildren can people carry after a new hip?",
  "Can she play with her children on the floor after a new knee?",
  "She has three kids. How many can kneel after a new knee?",
  "My hip is 10 years old. How many need another operation on the same hip?",
  "How many can walk for 15 minutes after a new hip?",
  "The pain is 8 out of 10. How many are free of pain after a new knee?",
  "Her daughter is 45. How many can kneel after a new knee?",
  "He is 5 days after the operation. How many can climb the stairs after a new hip?",
  "My son is 40 and needs a new hip. How many can run?",
  "How many children can people lift after a new hip?",
];

test("each of these questions leads to a card that is about it", () => {
  for (const [question, , ref, word] of NO_FIGURE.filter(([, , ref]) => ref))
    assert.match(`${CARDS[ref]?.title} ${CARDS[ref]?.says}`, word, `${question} leads to ${ref}`);
  for (const [question, , ref] of [...NO_FIGURE, ...FIRST].filter(([, , ref]) => ref)) {
    const joint = /knee/.test(question) ? "knee" : "hip";
    assert.ok(CARDS[ref].joints.includes(joint), `${question} leads to ${ref}, which is not about a new ${joint}`);
  }
});

test("whatever somebody wants to do again, the card that a question about it leads to is there", () => {
  const words = new Words(catalogue);
  const refs = new Set();
  for (const thing of [
    "drive",
    "fly",
    "climb the stairs",
    "leave the hospital",
    "kneel",
    "make love",
    "swim",
    "sit on a low chair",
    "sleep",
    "wash",
    "shop",
    "work",
    "ride in a car",
    "walk",
    "live alone",
    "buy equipment",
    "feel normal",
  ]) {
    for (const joint of ["knee", "hip"]) {
      const { left } = notCounted(
        `Is it safe to ${thing} after a new ${joint}?`,
        joint,
        (text) => askedIn(text, joint, words).asked.length > 0,
      );
      assert.ok(left, thing);
      if (left.ref)
        assert.ok(
          CARDS[left.ref]?.desk === left.desk && CARDS[left.ref].joints.includes(joint),
          `${thing}, ${joint}: ${left.ref}`,
        );
      refs.add(left.ref);
    }
  }
  assert.ok(refs.size > 15, [...refs].join());
});

test("a child is told from the children of somebody who gets a new joint", () => {
  for (const request of CHILDREN) assert.ok(isAboutChild(request), request);
  for (const request of GROWN_UP) assert.ok(!isAboutChild(request), request);
});

test("a time is named only when it is another one than that of our figures", () => {
  for (const request of [
    "How many can kneel six months after a new knee?",
    "How many can kneel half a year after a new knee?",
    ...COUNTED,
  ])
    assert.deepEqual(saysFirst(request, "knee", ["knee-kneel"]), [], request);
});

const when = { skip: NEEDS_DATA };
let bridge;
const ask = async (request) => (await bridge.ask(request)).reply;
const linkTo = (ref) =>
  ref === null
    ? ""
    : `[A Hundred Like You](http://${ref.startsWith("H") ? "recovery" : "evidence"}.test/${ref && `#${ref}`}).`;

before(async () => {
  if (!NEEDS_DATA) bridge = await openMain();
});
after(() => bridge?.close());

test("no figure stands there as the answer to a question that nobody counted", when, async () => {
  for (const [question, says, ref] of NO_FIGURE) {
    const {
      reply,
      sly_data: { a_hundred_like_you: note },
    } = await bridge.ask(question);
    assert.ok(reply.startsWith(says) && reply.endsWith(linkTo(ref)), `${question}\n${reply}`);
    assert.ok(note.startsWith(`${COPY} ${says}`) && /A Hundred Like You: http\S+$/.test(note), note);
    assert.doesNotMatch(reply + note, /\d of 100/, question);
    assert.ok(reply.length < 220, `${question}: ${reply.length} characters`);
  }
});

test(
  "a figure that is only half an answer comes with what it leaves open, and then with who knows more",
  when,
  async () => {
    for (const [question, says, ref] of FIRST) {
      const reply = await ask(question);
      assert.ok(reply.startsWith(`${says} About six months after a new `), `${question}\n${reply}`);
      assert.match(
        reply,
        /\d+ of 100 [\s\S]+ Source: \[A Hundred Like You\]\(http:\/\/main\.test\/#[a-z-]+\), counted from NHS England patient questionnaires/,
        question,
      );
      assert.ok(reply.endsWith(ref ? linkTo(ref) : "March 2025."), reply);
    }
  },
);

test("without a hip, a knee or an operation nothing leads to our other desks", when, async () => {
  for (const question of NOT_OURS)
    assert.match(
      await ask(question),
      /^Only first operations on a hip or a knee are counted here\. Ask, for example, /,
      question,
    );
});

test("two questions in one: the figure for one of them, and the reply names the other", when, async () => {
  const reply = await ask(
    "How many people can get in and out of a car after a new hip, and when can they drive again?",
  );
  assert.match(
    reply,
    /^About six months after a new hip, \d+ of 100 people could get in and out of a car .+\n\nWhen people drive again is not counted here\. Not known here: /,
  );
  assert.ok(
    reply.endsWith(` The recovery desk has advice from the NHS and some of its hospitals: ${linkTo("H19")}`),
    reply,
  );
  const other = await ask("When can she fly after a new knee, and how many people can kneel?");
  assert.match(
    other,
    /^About six months after a new knee, \d+ of 100 women could kneel .+[\s\S]+When people fly again is not counted here\./,
  );
});

test("whoever asks for a figure gets it at once", when, async () => {
  for (const question of COUNTED)
    assert.match(await ask(question), /^About six months after a new (?:hip|knee), \d+ of 100/, question);
});

test("children are not counted here, and no figure pretends that they are", when, async () => {
  for (const question of CHILDREN)
    assert.match(
      await ask(question),
      /^Children are not counted here\. A child's surgeon can say what to expect\. See \[A Hundred Like You\]\(http:\/\/main\.test\/\)\.$/,
      question,
    );
  for (const question of GROWN_UP) assert.doesNotMatch(await ask(question), /Children/, question);
});

test("nobody was asked whether they regret it, and the sentence with the figure says so", when, async () => {
  assert.match(
    await ask("How many people regret having had a new knee?"),
    /^About six months after a new knee, \d+ of 100 people called the result good, very good or excellent, and that is the closest answer there is/,
  );
});
