// How it works, without a browser: what its example says is what we really answer, and its links lead somewhere.

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { inRoot } from "../../tools/files.mjs";
import { load } from "../agents/helpers/source.mjs";
import { NEEDS_DATA, World } from "../count/world.mjs";

const read = (...file) => readFile(inRoot(...file), "utf8");
const html = await read("sites", "main", "index.html");
const how = html.slice(html.indexOf('id="how"'), html.indexOf("</main>"));
const words = (part) => part.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

test("another website gets the answer that stands in the example", { skip: NEEDS_DATA, timeout: 120_000 }, async () => {
  const [question, reply] = [...how.matchAll(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/g)].map(([, part]) => words(part));
  const { Count } = await load("shared/count/count.js"), { Words } = await load("shared/agents/words.js");
  const { answerRequest } = await load("sites/main/bridge/answer.js"), { inFull } = await load("sites/main/bridge/reply.js");
  const site = "http://main.test/", { fetch } = await World.open(), count = await Count.open({ base: site, fetch, patience: 500 });
  const answer = inFull(await answerRequest(question, { count, words: new Words(count.catalogue), site }));
  assert.ok(answer.startsWith(`${reply} `), answer);
});

test("its links lead to parts of our own pages that are there", async () => {
  const links = [...how.matchAll(/href="((?:check|kit)\/(?:#[\w-]+)?|#[\w-]+)"/g)].map(([, link]) => link);
  assert.ok(links.length >= 7);
  for (const link of links) {
    const [folder, id] = link.split("#"), page = folder ? await read("sites", "main", folder, "index.html") : html;
    if (id) assert.match(page, new RegExp(`id="${id}"`), link);
  }
});

test("the AI reads what is typed and the goals, and the page says so in these words", () => {
  assert.ok(words(how).includes("The AI reads what you type and the goals on your list. Your answers about yourself never leave this page."));
});
