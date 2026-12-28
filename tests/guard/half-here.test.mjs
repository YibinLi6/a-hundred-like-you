// The check for advice reads a language with the words of two files. A slow connection can bring one long before the
// other, while the page already reads something else. This has a file of its own, because a file that is here stays.

import assert from "node:assert/strict";
import { test } from "node:test";
import { advises } from "../../shared/guard/advice.js";
import { CLAIMS } from "../../shared/guard/claims.js";
import { PROMISES } from "../../shared/guard/promises.js";

const IN_SPANISH = "Debería operarse la rodilla cuanto antes.",
  IN_ENGLISH = "You should have the operation as soon as you can.";

test("with one of a language's two files it reads English only, as before the first came", async () => {
  await PROMISES.learn(["es"]);
  assert.equal(advises(IN_SPANISH), false);
  assert.equal(advises("Kneel."), false, "and a text that could be in any language");
  assert.equal(advises("Kneel.", { language: "es" }), false);
  assert.equal(advises(IN_ENGLISH), true);

  await CLAIMS.learn(["es"]);
  assert.equal(advises(IN_SPANISH), true, "with both it knows Spanish");
});
