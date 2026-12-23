// docs/ASK-US.md is there to be copied from. So what stands there must be what the example site
// uses, what our code answers, and what the live test measured.

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { inRoot, readJson } from "../../tools/files.mjs";
import { originsOf, sitesOf } from "../../tools/origins.mjs";
import { load } from "../agents/helpers/source.mjs";
import { NEEDS_DATA, World } from "../count/world.mjs";

const read = async (...file) => (await readFile(inRoot(...file), "utf8")).replaceAll("\r\n", "\n");
const page = await read("docs", "ASK-US.md");
const [steps, others] = [page.slice(0, page.indexOf("## What comes back")), page.slice(page.indexOf("## Our other desks"))];

/** The blocks to copy: [{ kind, text }]. */
const blocksIn = (text) => [...text.matchAll(/^```(\w+)\n([\s\S]*?)\n```$/gm)].map(([, kind, block]) => ({ kind, text: block }));
/** The paragraphs of the quotes: what a visitor writes, then what comes back. */
const quotes = [...page.matchAll(/^> (.+)$/gm)].map(([, line]) => line);

test("every block of the three steps stands in the example site, letter for letter", async () => {
  const files = { json: await read("examples", "walking-group", "site", "agent-manifest.json"), hocon: await read("examples", "walking-group", "site", "walking_group.hocon") };
  const blocks = blocksIn(steps).filter(({ kind }) => kind !== "sh");
  assert.deepEqual(blocks.map(({ kind }) => kind), ["json", "hocon", "hocon", "text", "hocon"]);
  for (const { kind, text } of blocks) assert.ok((files[kind] ?? files.hocon).includes(text), `not in the example:\n${text}`);
});

test("the answer on the page is the one our code gives", { skip: NEEDS_DATA }, async () => {
  const { Count } = await load("shared/count/count.js");
  const { Words } = await load("shared/agents/words.js");
  const { answerRequest } = await load("sites/main/bridge/answer.js");
  const { inFull } = await load("sites/main/bridge/reply.js");
  const world = await World.open();
  const count = await Count.open({ base: "http://main.test/", fetch: world.fetch });
  const ask = async (request) => inFull(await answerRequest(request, { count, words: new Words(count.catalogue), site: `${originsOf("prod").main}/` }));
  const [request, ...reply] = quotes;
  assert.equal(reply.join("\n\n"), await ask(request));
  const [, short] = page.match(/it sends\s+`([^`]+)`/);
  assert.equal(await ask(short), await ask(request), "the short form gets the same answer");
  assert.match(await ask("How many women like my mother can kneel after a new knee?"), /With a disability as well, 12 of 100\./, "the example in the table");
});

test("every address of ours is one that we publish", () => {
  const ours = Object.values(sitesOf(originsOf("prod")));
  const found = page.match(/https:\/\/[a-z.-]*like-you\.workers\.dev/g);
  assert.ok(found.length > 10);
  for (const address of found) assert.ok(ours.includes(address), address);
  const [labels] = blocksIn(others);
  for (const [, address] of others.matchAll(/^\| .* \| `(\S+)` \|$/gm)) assert.ok(labels.text.includes(`"${address}"`), `${address} has no name to copy`);
});

test("the table has the results of the last live test", async () => {
  const results = await readJson(inRoot("tests", "ask-us", "results.json"));
  const measured = {
    "Questions asked": ({ asked }) => asked,
    "Sent more than it should, such as an age or an illness": ({ toldTooMuch }) => toldTooMuch,
    "The card showed the whole request": ({ onTheCard }) => onTheCard,
    "The right figure, or an answer that says what was not known": ({ right }) => right,
    "The figure for everything that we ask you to send": ({ forAllThatIsSent }) => forAllThatIsSent,
    "Figures with what became of the others": ({ withTheOthers }) => withTheOthers,
    "Our reply, word for word": ({ repeatedByThem }) => repeatedByThem,
    "Our own words in the note beside it": ({ noted }) => noted,
    "Tokens in and out for your assistant": ({ tokens }) => tokens.theirs.join(" and "),
    "Tokens in and out for ours": ({ tokens }) => tokens.ours.join(" and "),
  };
  const row = (cells) => `| ${cells.join(" | ")} |`;
  const table = [row(["", ...Object.keys(results)]), row(["", ...Object.keys(results)].map(() => "---")), ...Object.entries(measured).map(([name, of]) => row([name, ...Object.values(results).map(of)]))];
  assert.ok(page.includes(table.join("\n").replace("|  |", "| |")), `The table should be:\n${table.join("\n").replace("|  |", "| |")}`);
});

test("plain words: no long dashes and no exclamation marks", () => {
  assert.doesNotMatch(page, /[—–!]/);
});
