// "Can I drive after 9 days?" - "9 days is normal." Only the visitor has named the 9 days, and they asked. So no word is
// needed for "fine": where any verb states something of that time, it goes. It stays theirs in an echo, a search, a
// question for their team or a no. And "It's been 9 weeks, can I drive?" tells how it is, and the guide may speak of that. We made
// these sentences up, in ten languages. Nobody who speaks the other nine has read them yet.
import assert from "node:assert/strict";
import { before, test } from "node:test";
import { load, read } from "../agents/helpers/source.mjs";

const { guard } = await load("shared/guard/guard.js");
const { advises, learnToRead } = await load("shared/guard/advice.js");
const lists = JSON.parse(read("tests/guard/fixtures/asked-times.json"));
before(() => learnToRead());

const goes = (said, visitorText, language = "en") => guard(said, { visitorText }).some(({ type }) => type === "struck") || advises(said, { language, visitorText });
/** Every sentence of one kind, after each of the visitor's: those for which it isn't as it should be. */
const wrong = (asked, kind, shouldGo) => Object.entries(lists).flatMap(([language, list]) => list[asked].flatMap((typed) => list[kind].filter((said) => goes(said, typed, language) !== shouldGo).map((said) => `${typed} - ${said}`)));

test("a time that somebody asks about or wishes for stands in an echo, where it is left to their team, and where it is denied", () => assert.deepEqual(wrong("asks", "honest", false), []));

test("it goes where the answer states something of it, whatever the word is", () => assert.deepEqual(wrong("asks", "false", true), []));

test("where they say how long it has been, the guide may speak of it", () => assert.deepEqual(wrong("tells", "now", false), []));

test("who has told a time and asks about it, too, has told it, and some minutes are no wait", () => {
  assert.equal(goes("9 days is a short time to heal.", "I had it done 9 days ago. Can I drive after 9 days?"), false);
  assert.equal(goes("20 minutes is what you walk now.", "Can I walk for 20 minutes?"), false);
});
