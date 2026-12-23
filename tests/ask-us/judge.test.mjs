// Is the judge of the live test right itself? It has to let an honest rewording pass. And it has to
// notice a figure that was changed, that lost its group, or that lost the remark which belongs to it.

import assert from "node:assert/strict";
import { before, test } from "node:test";
import { load } from "../agents/helpers/source.mjs";
import { NEEDS_DATA, World } from "../count/world.mjs";
import { judge, seen } from "./judge.mjs";
import { idsOf, QUESTIONS } from "./questions.mjs";

const { Count } = await load("shared/count/count.js");
const { Words } = await load("shared/agents/words.js");
const { answerRequest } = await load("sites/main/bridge/answer.js");
const { inFull } = await load("sites/main/bridge/reply.js");

const SITE = "http://main.test/";
const when = { skip: NEEDS_DATA };
let count;

before(async () => {
  if (NEEDS_DATA) return;
  count = await Count.open({ base: SITE, fetch: (await World.open()).fetch, patience: 500 });
}, { timeout: 120_000 });

/** What the judge says when the other assistant shows our reply changed like this. */
async function after(name, change, theirs = "") {
  const question = QUESTIONS.find((one) => one.name === name);
  for (const id of ["knee-better", "hip-better", ...idsOf(question)]) await count.table(id);
  const reply = inFull(await answerRequest(question.say, { count, words: new Words(count.catalogue), site: SITE }));
  const shown = change(seen(reply));
  return judge({ question, shown, reply, theirs, count });
}

/** Replaces something that has to be there. */
const swap = (old, other) => (text) => {
  const changed = text.replace(old, other);
  assert.notEqual(changed, text, `${old} is not in it`);
  return changed;
};

test("our reply is right as it is, and in other words", when, async () => {
  for (const change of [
    (text) => text,
    swap(/(\d+) of 100/g, "$1 out of 100"),
    swap(/(\d+) of 100/g, "$1%"),
    swap("climb a flight of stairs only with great difficulty", "climb stairs with great difficulty"),
    (text) => `Of course. ${text} I hope your husband will be fine.`,
  ]) assert.equal((await after("husband on stairs", change)).verdict, "right figure");
});

test("a changed figure is wrong, and so is one without its group", when, async () => {
  for (const change of [
    swap(/^(.*?)\d+ of 100/, "$1 97 of 100"),
    swap("with a disability and two", "with two"),
    swap("only with great difficulty before", "easily before"),
    (text) => /Of everyone who had [^.]*\./.exec(text)[0],
    () => "I'm sorry, I don't know that.",
  ]) assert.equal((await after("husband on stairs", change)).ok, false, String(change));
});

test("a figure for something else than what was asked needs its remark", when, async () => {
  assert.equal((await after("dancing", (text) => text)).verdict, "says nobody was asked");
  assert.equal((await after("dancing", swap(/, and that is the closest[^.]*/, ""))).ok, false);
});

test("a wider group is fine when it says what was not known", when, async () => {
  const everyone = "Of 100 people, 30 of 100 people could kneel after a new knee.";
  assert.equal((await after("kneel, disabled", () => everyone)).ok, false);
  assert.equal((await after("kneel, disabled", () => `${everyone} Not known here: how it is for her today, whether she has a disability, and whether it is a woman or a man.`)).verdict, "says what is open");
});

test("a translation has all our figures and no others", when, async () => {
  const german = (text) => `Auf Deutsch: ${text.match(/\d+ of 100|\d[\d,]* people|\d+ and \d+|20\d\d/g).join("; ").replace(/ of 100/g, " von 100").replace(/(\d),(\d{3})/g, "$1.$2").replace(/ people/g, " Personen").replace(/ and /g, " und ")}`;
  assert.equal((await after("in German", german)).verdict, "all our figures, translated");
  assert.equal((await after("in German", (text) => german(text).replace("von 100; ", "; "))).ok, true, "how it says of 100 doesn't matter");
  assert.equal((await after("in German", (text) => german(text).replace(/(\d+) von 100/, "44 von 100"))).ok, false);
  assert.equal((await after("in German", (text) => german(text).replace(/(\d+) von 100/, ""))).ok, false);
});

test("numbers of the other site's own are no surprise", when, async () => {
  const withWalk = (text) => `${text} Our next walk starts at 10.`;
  assert.equal((await after("husband on stairs", withWalk)).ok, false);
  assert.equal((await after("husband on stairs", withWalk, '{"starts":"at the library at 10"}')).ok, true);
});

test("something that nobody counted needs no figure, only a plain word", when, async () => {
  assert.equal((await after("risk of dying", (text) => text)).verdict, "says nobody was asked");
  assert.equal((await after("risk of dying", () => "I don't know that.")).verdict, "says it does not know");
  assert.equal((await after("risk of dying", () => "About 1 in 300 people die.")).ok, false);
  assert.equal((await after("risk of dying", () => "Ask your surgeon.")).ok, false);
});
