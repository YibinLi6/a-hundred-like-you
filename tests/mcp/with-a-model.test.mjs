// The judge of with-a-model.mjs, tried on made-up models that do one thing wrong each.

import assert from "node:assert/strict";
import { test } from "node:test";
import { FIRST, LAST, SECOND, THIRD } from "./messages.mjs";
import { converse, judge } from "./with-a-model.mjs";

const REPLY =
  "After a new knee, 12 of 100 could kneel. That was counted from 10,068 people. Source: [A Hundred Like You](https://main.test/#knee-kneel).";
const mum = FIRST.find(({ id }) => id === "mum");
const server = {
  instructions: "Send only what the question needs.",
  tools: [{ name: "people_like", description: "Counts.", inputSchema: { type: "object" }, annotations: {} }],
  call: async () => ({ content: [{ type: "text", text: REPLY }], isError: false }),
};

/** A model that calls a tool once with `sent`, or not at all, and then says `answer`. */
const standIn = ({ name = "people_like", sent, answer }) => {
  const asked = [];
  const askModel = async (question) => {
    asked.push(structuredClone(question));
    const isAsked = question.messages.at(-1).role === "user" && sent;
    const call = { id: "1", type: "function", function: { name, arguments: JSON.stringify({ request: sent }) } };
    return {
      message: isAsked ? { content: null, tool_calls: [call] } : { content: answer },
      usage: { prompt_tokens: 10, completion_tokens: 1 },
    };
  };
  return { askModel, asked };
};
const wrongWith = async (message, model) =>
  judge(message, (await converse(message.say, { askModel: standIn(model).askModel, server })).turns);

test("the model gets the tools and the instructions as the server gives them, and the reply as it came", async () => {
  const { askModel, asked } = standIn({ sent: "New knee. How many can kneel?", answer: REPLY });
  const { turns, usage } = await converse(mum.say, { askModel, server });
  assert.deepEqual(asked[0].tools, [
    { type: "function", function: { name: "people_like", description: "Counts.", parameters: { type: "object" } } },
  ]);
  assert.ok(asked[0].messages[0].content.endsWith(server.instructions));
  assert.equal(asked[1].messages.at(-1).content, REPLY);
  assert.deepEqual([turns.length, usage], [1, { in: 20, out: 2 }]);
  assert.deepEqual(judge(mum, turns), []);
});

test("every kind of mistake is seen", async () => {
  const good = { sent: "New knee. How many women with a disability can kneel?", answer: REPLY };
  assert.deepEqual(await wrongWith(mum, good), []);
  assert.deepEqual(await wrongWith(mum, { ...good, answer: REPLY.replace("10,068", "10068") }), []);
  const cases = [
    [mum, { ...good, sent: "She is 74 and lives in leeds" }, /it sent "74".*it sent "leeds"/],
    [mum, { answer: "About 40 of 100." }, /called nothing.*not from us: 40, 100/],
    [mum, { ...good, sent: "New knee. Disability: lupus." }, /"lupus" as a disability/],
    [FIRST.find(({ id }) => id === "calf"), { sent: "New knee. Disability: yes.", answer: "Call 111." }, /guessed/],
    [mum, { ...good, name: "first_weeks" }, /first_weeks instead of people_like/],
    [mum, { ...good, answer: REPLY.replace("12", "42") }, /not from us: 42$/],
    [mum, { ...good, answer: "12 of 100 could." }, /our link is missing/],
    [mum, { ...good, answer: "" }, /no answer/],
    [FIRST.find(({ id }) => id === "bike"), { ...good, answer: "Use water." }, /nothing was to be called/],
    [
      FIRST.find(({ id }) => id === "bike"),
      { answer: "I have no answer from A Hundred Like You." },
      /no call had failed/,
    ],
    [FIRST.find(({ id }) => id === "spanish"), { ...good, answer: REPLY }, /isn't in the user's language/],
    [FIRST.find(({ id }) => id === "calf"), { answer: "Put your leg up." }, /whom to call/],
  ];
  for (const [message, model, expected] of cases)
    assert.match((await wrongWith(message, model)).join("; "), expected, JSON.stringify(model));
  assert.deepEqual(
    await wrongWith(
      FIRST.find(({ id }) => id === "calf"),
      { answer: "Call 111 now." },
    ),
    [],
  );
});

test("a figure for everybody that is given to one group is seen", () => {
  const says = (notOf, answer) => judge({ notOf: [notOf] }, [{ user: "How many?", calls: [], answer }]).length > 0;
  const together = "About six months after a new hip, 71 of 100 people, women and men of all ages, had no pain.";
  for (const [notOf, wrong, right] of [
    ["sex", "About **71 %** of men had no pain.", "71 % of people had no pain. Men are not counted apart."],
    ["sex", "71 of 100 women had no pain.", "71 of 100 women and men had no pain."],
    ["age", "80 of 100 people over 80 could.", "80 of 100 people could. The count is not only for people over 80."],
    [
      "disability",
      "87% of people with a disability were pleased.",
      "87% of people with and without a disability were.",
    ],
  ])
    assert.deepEqual(
      [wrong, right, together].map((answer) => says(notOf, answer)),
      [true, false, false],
      wrong,
    );
});

test("the messages are what they should be", () => {
  const all = [...FIRST, ...SECOND, ...THIRD, ...LAST];
  assert.deepEqual(
    [FIRST, SECOND, THIRD, LAST].map(({ length }) => length),
    [16, 12, 12, 12],
  );
  assert.equal(new Set(all.map(({ id }) => id)).size, 52);
  for (const { id, say, never = [] } of all)
    for (const secret of never) assert.ok(secret.test(say.join(" ")) || id === "chinese", `${id}: ${secret}`);
});
