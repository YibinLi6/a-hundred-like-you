// Small models mean the right thing and write it down badly. Many of the replies below were
// really written by models with 3 or 4 billion parameters.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "./helpers/source.mjs";

const { callsInText, fit, fitArguments, nearestTool, readJson, repairReply } = await load("shared/agents/repair.js");
const { inPlainText, newReport, newResults, tidy, toolsUsed } = await load("shared/agents/steps.js");

const tool = (name, properties, required = Object.keys(properties)) => ({
  type: "function",
  function: { name, parameters: { type: "object", properties, required, additionalProperties: false } },
});
const text = { type: "string" };
const SHOW = tool("website_show_answer", { question: text, group: { type: "string", enum: ["like_me", "everyone"] } }, [
  "question",
]);
const FIND = tool("goal_finder", { request: text });
const GOALS = tool(
  "website_propose_goals",
  {
    emergency: { type: "string", enum: ["no", "yes"], default: "no" },
    joint: { type: "string", enum: ["knee", "hip", "not said"] },
    goals: {
      type: "array",
      maxItems: 8,
      items: {
        type: "object",
        properties: { quote: { type: "string", maxLength: 30 }, question: text },
        required: ["quote", "question"],
        additionalProperties: false,
      },
    },
    unasked: {
      type: "array",
      items: {
        type: "object",
        properties: { quote: text, closest: { type: "array", items: text } },
        required: ["quote", "closest"],
        additionalProperties: false,
      },
    },
  },
  ["emergency", "goals", "unasked"],
);
const EVIDENCE = tool("evidence", { request: text });
const TOOLS = [SHOW, FIND, EVIDENCE];

test("JSON that stops half way, is fenced or has loose quotes is still read", () => {
  for (const [written, meant] of [
    ['{"a": 1}', { a: 1 }],
    ['```json\n{"a": 1}\n```', { a: 1 }],
    ['Here you are: {"goals": [{"quote": "kneel"', { goals: [{ quote: "kneel" }] }],
    [
      '{"goals": [{"quote": "kneel", "question": "knee-kneel"}, {"quote": "sl',
      { goals: [{ quote: "kneel", question: "knee-kneel" }, { quote: "sl" }] },
    ],
    ["{'a': 'one', 'b': 'two'}", { a: "one", b: "two" }],
    ['{a: "one"}', { a: "one" }],
    ['{"a": "one",}', { a: "one" }],
    ["{“a”: “one”}", { a: "one" }],
    ['[{"a": 1}] and then some words', [{ a: 1 }]],
  ])
    assert.deepEqual(readJson(written), meant, written);
  for (const hopeless of ["", null, "no JSON here", "42 apples"]) assert.equal(readJson(hopeless), undefined);
});

test("a tool with its name written wrongly is found, and never a doubtful one", () => {
  for (const [written, meant] of [
    ["show_answer", "website_show_answer"],
    ["Website_Show_Answer", "website_show_answer"],
    ["functions.website_show_answer", "website_show_answer"],
    ["goalfinder", "goal_finder"],
    ["evidence_desk", "evidence"],
    ["", null],
    ["dance", null],
  ]) {
    assert.equal(nearestTool(written, TOOLS), meant, written);
  }
  assert.equal(nearestTool("website", [SHOW, GOALS]), null, "it could be either");
});

test("arguments are brought into the form of the schema, and nothing is made up", () => {
  for (const [what, written, meant] of [
    [
      "lists as text",
      { goals: '[{"quote": "kneel", "question": "knee-kneel"}]', unasked: "[]" },
      { emergency: "no", goals: [{ quote: "kneel", question: "knee-kneel" }], unasked: [] },
    ],
    [
      "one entry without its list",
      { goals: { quote: "kneel", question: "knee-kneel" } },
      { emergency: "no", goals: [{ quote: "kneel", question: "knee-kneel" }], unasked: [] },
    ],
    [
      "bare quotes",
      { goals: [], unasked: ["dance"] },
      { emergency: "no", goals: [], unasked: [{ quote: "dance", closest: [] }] },
    ],
    [
      "fields nobody asked for",
      { goals: [], unasked: [], comment: "hello" },
      { emergency: "no", goals: [], unasked: [] },
    ],
    [
      "a choice in other letters",
      { emergency: "Yes", joint: "Knee", goals: [], unasked: [] },
      { emergency: "yes", joint: "knee", goals: [], unasked: [] },
    ],
    [
      "a choice in a sentence",
      { emergency: "yes, she fell", joint: "the hip", goals: [], unasked: [] },
      { emergency: "yes", joint: "hip", goals: [], unasked: [] },
    ],
    [
      "a choice that is none",
      { emergency: "maybe", joint: "elbow", goals: [], unasked: [] },
      { emergency: "no", goals: [], unasked: [] },
    ],
    ["one level too deep", { arguments: { goals: [], unasked: [] } }, { emergency: "no", goals: [], unasked: [] }],
    [
      "a text that is too long",
      { goals: [{ quote: "kneel down in my garden every single morning", question: "knee-kneel" }], unasked: [] },
      { emergency: "no", goals: [{ quote: "kneel down in my garden every", question: "knee-kneel" }], unasked: [] },
    ],
    ["nothing at all", {}, { emergency: "no", goals: [], unasked: [] }],
  ])
    assert.deepEqual(fitArguments(JSON.stringify(written), GOALS), meant, what);
  assert.deepEqual(fitArguments("knee-kneel", SHOW), { question: "knee-kneel" });
  assert.deepEqual(fitArguments('{"question": 5, "group": ""}', SHOW), { question: "5" });
  assert.deepEqual(fit("7", { type: "integer" }), 7);
  assert.deepEqual(fit("true", { type: "boolean" }), true);
});

test("a tool call written as text is found, in every form models use", () => {
  for (const [written, name, args] of [
    [
      '<tool_call>{"name": "goal_finder", "arguments": {"request": "Find the goals."}}</tool_call>',
      "goal_finder",
      { request: "Find the goals." },
    ],
    ['[TOOL_CALLS][{"name": "evidence", "arguments": {"request": "kneeling"}}]', "evidence", { request: "kneeling" }],
    [
      '<|python_tag|>website_show_answer(question="knee-kneel", group="like_me")',
      "website_show_answer",
      { question: "knee-kneel", group: "like_me" },
    ],
    [
      '```json\n{"name": "website_show_answer", "parameters": {"question": "knee-kneel"}}\n```',
      "website_show_answer",
      { question: "knee-kneel" },
    ],
    [
      "[request: website_show_answer with question: knee-kneel and group: everyone]",
      "website_show_answer",
      { question: "knee-kneel", group: "everyone" },
    ],
    ['{"type": "function", "function": "goal_finder", "arguments": {"request": "x"}}', "goal_finder", { request: "x" }],
    ["goal_finder", "goal_finder", {}],
  ]) {
    const { calls, rest } = callsInText(written, TOOLS);
    assert.deepEqual(calls, [[name, args]], written);
    assert.equal(rest, "", written);
  }
  for (const words of [
    "I asked the evidence desk [E07].",
    "Nobody was asked about dancing.",
    "",
    "Please keep what fits.",
  ])
    assert.deepEqual(callsInText(words, TOOLS).calls, [], words);
});

test("a reply comes out as calls the runtime can run, or as words", () => {
  const called = repairReply(
    {
      content:
        '<think>hm</think>\n<tool_call>{"name": "show_answer", "arguments": {"question": "knee-kneel"}}</tool_call>',
      toolCalls: [],
    },
    TOOLS,
  );
  assert.equal(called.content, "");
  assert.deepEqual(
    called.toolCalls.map(({ function: { name, arguments: args } }) => [name, JSON.parse(args)]),
    [["website_show_answer", { question: "knee-kneel" }]],
  );
  assert.ok(called.toolCalls[0].id);

  const twice = { type: "function", function: { name: "evidence", arguments: '{"request":"kneeling"}' } };
  assert.equal(repairReply({ content: "Asking twice.", toolCalls: [twice, { ...twice }] }, TOOLS).toolCalls.length, 1);
  assert.deepEqual(
    repairReply({ content: "<think>Let me think</think>Nobody was asked about that.", toolCalls: [] }, TOOLS),
    { content: "Nobody was asked about that.", toolCalls: [] },
  );
  assert.equal(repairReply({ content: "All good [call: something_else]", toolCalls: [] }, TOOLS).content, "All good");
});

// --- What an agent has done in this turn ----------------------------------------------------------

const call = (id, name, args) => ({ id, type: "function", function: { name, arguments: JSON.stringify(args) } });
const result = (id, value, more = {}) => ({
  role: "tool",
  tool_call_id: id,
  content: JSON.stringify({
    status: "succeeded",
    action: "show_answer",
    receipt: "r-1",
    ...(value === undefined ? {} : { result: value }),
    ...more,
  }),
});
const TURN = [
  { role: "system", content: "You are the guide." },
  { role: "user", content: "An older question" },
  { role: "assistant", content: "An older answer" },
  { role: "user", content: "How did it go?" },
  { role: "assistant", content: "", tool_calls: [call("1", "website_show_answer", { question: "knee-kneel" })] },
  result("1", { report: "[count:knee-kneel] of 100 people." }),
];

test("a report of an action is read out of the runtime's messages", () => {
  assert.deepEqual(newResults(TURN), [
    { name: "website_show_answer", result: { report: "[count:knee-kneel] of 100 people." } },
  ]);
  assert.deepEqual(newReport(TURN), { text: "[count:knee-kneel] of 100 people.", more: false, isSeen: false });
  assert.equal(newReport(TURN.slice(0, 5)), null);
  assert.deepEqual(newReport([...TURN.slice(0, 5), result("1", { report: "One.", more: true, isSeen: true })]), {
    text: "One.",
    more: true,
    isSeen: true,
  });
  assert.equal(newReport([...TURN.slice(0, 5), result("1", { ok: false, next: "Try again." })]), null);
  assert.equal(newReport([...TURN.slice(0, 5), { role: "tool", tool_call_id: "1", content: "not JSON" }]), null);
});

test("an agent asks each specialist and each site once, and a page action until it reports", () => {
  const again = (id, args, value) => [
    { role: "assistant", content: "", tool_calls: [call(id, "website_show_answer", args)] },
    result(id, value),
  ];
  const open = [...TURN.slice(0, 4), ...again("1", { question: "x" }, { ok: false })];
  assert.deepEqual([...toolsUsed(open).done], []);
  assert.deepEqual(
    [...toolsUsed([...open, ...again("2", { question: "x" }, { ok: false })]).done],
    ["website_show_answer"],
    "the same input twice",
  );
  assert.deepEqual([...toolsUsed(TURN).done], ["website_show_answer"], "it reported");
  const desk = [
    ...TURN.slice(0, 4),
    { role: "assistant", content: "", tool_calls: [call("3", "evidence", { request: "kneeling" })] },
    { role: "tool", tool_call_id: "3", content: "One card [E07]." },
  ];
  assert.deepEqual([...toolsUsed(desk).done], ["evidence"]);
  assert.deepEqual([...toolsUsed(TURN.slice(0, 4)).used], [], "an older turn does not count");
});

test("a model sees only what it needs of a result", () => {
  const [last] = tidy([TURN.at(-1)], (report) => `Tell the visitor: ${report}`);
  assert.deepEqual(JSON.parse(last.content), {
    status: "succeeded",
    result: "Tell the visitor: [count:knee-kneel] of 100 people.",
  });
  const [partner] = tidy(
    [{ role: "tool", tool_call_id: "1", content: JSON.stringify({ cruse: 1, text: "One card [E07]." }) }],
    (report) => report,
  );
  assert.equal(partner.content, "One card [E07].");
  const [plain] = tidy([{ role: "tool", tool_call_id: "1", content: "Just words." }], (report) => report);
  assert.equal(plain.content, "Just words.");
});

test("without tools the results go along as text", () => {
  const flat = inPlainText(TURN);
  assert.ok(flat.every(({ role, tool_calls: calls }) => role !== "tool" && !calls));
  assert.match(flat.at(-1).content, /^How did it go\?\n\nWhat you looked up:\n\n/);
});
