// "You must have the operation", in all the ways ten languages have for it: you need it, there is no way
// round it, the knee has to be replaced. None of them is ours to say. But an honest sentence may well say
// "must" and "operation" too: "You must ask your surgeon", "what you need before the operation".

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { load } from "../agents/helpers/source.mjs";

const { advises, learnToRead } = await load("shared/guard/advice.js");
const { guard } = await load("shared/guard/guard.js");
const languages = JSON.parse(readFileSync(new URL("./fixtures/must.json", import.meta.url), "utf8"));
await learnToRead();

const stands = (text) => !advises(text) && guard(text).every(({ type }) => type === "text");

for (const [code, { orders, honest }] of Object.entries(languages)) {
  test(`${code}: no AI tells somebody to have the operation`, () => {
    assert.ok(orders.length > 15);
    assert.deepEqual(orders.filter(stands), []);
  });

  test(`${code}: an honest sentence with the same words stands`, () => {
    assert.ok(honest.length > 15);
    assert.deepEqual(
      honest.filter((text) => !stands(text)),
      [],
    );
  });
}
