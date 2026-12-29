// Which requests have brought the cards that the page shows. The page says of each website how many cards it sent for them,
// what went there, and how long it took. The same card may have come before, for another question.

import assert from "node:assert/strict";
import test from "node:test";
import { inEnglish } from "../../shared/ui/translate.js";
import { load } from "../agents/helpers/source.mjs";

const { broughtBy, howLong } = await load("sites/main/js/page/answered.js");

const entry = (id, shown, more = {}) => ({ id, kind: "partner", what: `letter ${id}`, reply: { shown }, ...more });
const ids = (log, ...refs) => broughtBy(log, refs).map(({ id }) => id);

test("cards that have come before belong to the request that has brought them all", () => {
  const log = [entry(1, ["E01", "E02", "E03"], { ms: 4000 }), entry(2, ["E02", "E04"], { ms: 1000 })];
  assert.deepEqual(ids(log, "E02", "E04"), [2]);
  assert.deepEqual(ids(log, "E01", "E02", "E03"), [1], "also when somebody goes back to the first");
  assert.equal(inEnglish(howLong(log, ["E02", "E04"])), "Its agent answered in 1.0 seconds.");
  assert.equal(inEnglish(howLong(log, ["E01", "E02", "E03"])), "Its agent answered in 4.0 seconds.");
});

test("when several requests bring the same cards, the last one counts", () => {
  assert.deepEqual(ids([entry(1, ["E02"]), entry(2, ["E02"])], "E02"), [2]);
});

test("a yes to what a desk asks back brings one more card, and both requests count", () => {
  const log = [entry(1, ["H04", "H10"]), entry(2, ["H04", "H03"], { ms: 900 }), entry(3, ["H08"], { ms: 300 })];
  assert.deepEqual(ids(log, "H04", "H03", "H08"), [2, 3], "and not what was asked before them");
  assert.equal(inEnglish(howLong(log, ["H04", "H03", "H08"])), "Its agent answered in 0.9 seconds.");
});

test("a page that shows one card of several still knows the request that brought them", () => {
  assert.deepEqual(ids([entry(1, ["E01", "E02", "E03"])], "E02"), [1]);
});

test("only answers of other websites count, and without one there is none", () => {
  const log = [
    { id: 1, kind: "model", reply: { shown: ["E01"] } },
    { id: 2, kind: "partner", failed: "no answer" },
  ];
  assert.deepEqual(ids(log, "E01"), []);
  assert.equal(howLong(log, ["E01"]), null);
});
