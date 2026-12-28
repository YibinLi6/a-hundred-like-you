// Another website asks for somebody who can't put on their socks: "How many can do it after a new hip?" That is a
// question for our numbers, and the red notice with 999 would be the wrong answer to it.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { load } from "../agents/helpers/source.mjs";

const { urgentSign } = await load("shared/agents/urgent.js");
const { people, cant, requests, calls } = JSON.parse(readFileSync(new URL("./alarms.json", import.meta.url), "utf8"));

// Each request with each thing that somebody can't do. The people take turns, for all of them would take ten times as long.
test(`${cant.length} everyday things that somebody can't do, asked about in ${requests.length} ways, bring no number to call`, async () => {
  const alarms = [];
  for (const [i, one] of cant.entries())
    for (const [j, request] of requests.entries()) {
      const [who, their] = people[(i + j) % people.length],
        now = one.replaceAll("{their}", their);
      const text = request.replace("{it}", `${who} ${now}`).replace("{now}", now),
        sign = await urgentSign(text);
      if (sign) alarms.push(`${sign.id}: ${text}`);
    }
  assert.deepEqual(alarms, []);
});

test("whoever needs help is heard, with the same words", async () => {
  const wrong = [];
  for (const [id, text] of calls) {
    const sign = await urgentSign(text);
    if (sign?.id !== id) wrong.push(`${id} ≠ ${sign?.id}: ${text}`);
  }
  assert.deepEqual(wrong, []);
});
