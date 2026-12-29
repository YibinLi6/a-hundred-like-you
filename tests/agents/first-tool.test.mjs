// The challenge's own check calls one tool on each of our pages, with a text of its own wherever a text
// goes, and waits for the request to the model that carries the result. A report would end the turn
// before that, and so would an answer the page has by itself: see shared/agents/steps.js. This finds it
// in a second. The check itself runs in browser.test.mjs.

import assert from "node:assert/strict";
import { test } from "node:test";
import { ScriptedModel } from "../../vendor/conformance/scripted_model.mjs";
import { ToolArguments } from "../../vendor/conformance/tool_arguments.mjs";
import { load, openVisit } from "../visit/helpers/world.mjs";
import { catalogue, read } from "./helpers/source.mjs";

const { newReport } = await load("shared/agents/steps.js");
const { Words } = await load("shared/agents/words.js");
const { visitActions } = await load("sites/main/js/actions.js");
const { toolsFor } = await load("sites/main/js/route.js");
const { knownAnswer } = await load("sites/main/js/route/known-answer.js");
const { outcomeAction } = await load("sites/desk/js/outcome.js");
const { searchAction } = await load("shared/agents/card-desk.js");

const MESSAGES = Object.values(ScriptedModel.TURN_TEXT);
const [FIRST] = MESSAGES;
const words = new Words(catalogue);

// Whether the wrapper ends the turn with an action's result, when the check has called it.
async function endsTheTurn({ name, inputSchema, execute }) {
  const result = await execute(ToolArguments.build(inputSchema, []));
  const call = { id: "1", function: { name: `website_${name}`, arguments: "{}" } };
  const report = newReport([
    { role: "user", content: FIRST },
    { role: "assistant", content: "", tool_calls: [call] },
    { role: "tool", tool_call_id: call.id, content: JSON.stringify({ action: name, status: "succeeded", result }) },
  ]);
  return Boolean(report && !report.more);
}

test("on the main page, whatever the check can call leads to a second request", async () => {
  const { visit } = await openVisit({ words: [FIRST] });
  const actions = Object.fromEntries(visitActions(visit).map((action) => [action.name, action]));
  const behind = {
    goal_finder: "propose_goals",
    sheet_writer: "write_sheet",
    website_look: "look",
    website_show_answer: "show_answer",
    website_compare: "compare",
  };
  const offered = toolsFor(visit, Object.keys(behind), { used: new Set(), named: [] });
  assert.ok(offered.length > 0);
  for (const tool of offered) assert.equal(await endsTheTurn(actions[behind[tool]]), false, tool);
});

test("asked to compare while no figure is on the page, it has nothing to say, whatever it is asked", async () => {
  const { visit } = await openVisit({ words: [FIRST] }),
    compare = visitActions(visit).find(({ name }) => name === "compare");
  assert.equal(await endsTheTurn(compare), false);
  for (const asked of [{}, { by: "the moon", question: "g7" }, { by: "age", question: "" }])
    assert.ok((await compare.execute(asked)).next, JSON.stringify(asked));
});

test("at the evidence desk and the recovery desk, too", async () => {
  const before = globalThis.fetch;
  try {
    for (const desk of ["evidence", "recovery"]) {
      const files = {
        "cards.json": read(`sites/${desk}/cards.json`),
        "catalogue.json": read("shared/catalogue/catalogue.json"),
      };
      globalThis.fetch = async (url) => new Response(files[String(url).split("/").at(-1)]);
      const { search } = await load(`sites/${desk}/js/search.js`);
      assert.equal(await endsTheTurn(searchAction({ ...search, typed: () => FIRST })), false, desk);
    }
  } finally {
    globalThis.fetch = before;
  }
});

test("and at a hospital's desk", async () => {
  const [{ code, name }] = JSON.parse(read("data/desks.json"));
  const figures = Object.fromEntries(catalogue.questions.map(({ id }) => [id, { people: 214, of100: 63 }]));
  const outcome = async () => ({
    code,
    name,
    url: `http://localhost/${code.toLowerCase()}/`,
    catalogue,
    words,
    figures,
    usual: { figures: {} },
    hospitals: null,
  });
  assert.equal(await endsTheTurn(outcomeAction({ outcome })), false);
});

test("no page has an answer ready for what the check writes", async () => {
  for (const message of MESSAGES) {
    const { visit } = await openVisit({ words: [message] });
    assert.equal(knownAnswer(visit, { named: [], askedAt: new Set() }), null, message);
    assert.equal(words.asksAboutThePage(message), null, message);
    assert.equal(words.asksWhetherToOperate(message), false, message);
  }
});
