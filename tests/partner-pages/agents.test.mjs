// What the agents of our desks are told. Any website may run them, with a model we don't know. So a few
// sentences have to stay as they are: with others, small models made up numbers and passed verdicts.

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const read = (path) => readFile(new URL(`../../sites/${path}`, import.meta.url), "utf8");

test("a visitor of another site gets a card word for word, with its link", async () => {
  for (const file of ["evidence/agents/evidence.hocon", "recovery/agents/recovery.hocon"]) {
    assert.match(
      await read(file),
      /If it returns replies, another website is asking, and its visitor sees only your answer\. Answer with the reply that fits the question, word for word, from its first word to its link\./,
      file,
    );
  }
});

test("a hospital's desk passes no verdict, says who runs it, and gives its report whole", async () => {
  const instructions = await read("desk/agents/desk.hocon"),
    [, noVerdict] = /are good, use no tool and say: (.+)/.exec(instructions) ?? [];
  assert.ok(
    noVerdict && (await read("desk/js/sentences.js")).includes(`"${noVerdict.replace("at {hospital}", "here")}"`),
    `The desk's own search says it in other words than: ${noVerdict}`,
  );
  assert.match(
    instructions,
    /who runs this desk, use no tool and say: .*The hospital does not run it and has not checked it\./,
  );
  assert.match(
    instructions,
    /your answer is its report, all of it, word for word, with any reference in square brackets and any link copied exactly\./,
  );
});
