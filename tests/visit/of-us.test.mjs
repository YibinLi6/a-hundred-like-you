// "Was the sleep card checked by a physio?" is about this page, and "Who checks my wound?" is for a desk. The messages were
// written in two rounds, the first before there was a rule (shared/agents/of-us.js) and the second, with "two" in its names,
// once there was one. What it still sends to a desk is marked "missed".

import assert from "node:assert/strict";
import { test } from "node:test";
import { read } from "../agents/helpers/source.mjs";
import { asking, WISHES } from "./helpers/at-the-figure.mjs";
import { load } from "./helpers/world.mjs";

const { isAboutAPage } = await load("shared/agents/on-a-screen.js");
const { toolsFor } = await load("sites/main/js/route.js");
const { toCompare } = await load("sites/main/js/route/figures.js");
const { startsWithGoals } = await load("sites/main/js/route/goals-first.js");
const { toolsWanted } = await load("sites/main/js/route/last-message.js");

const DESKS = ["evidence", "recovery", "my_hospital_desk"];
const TOOLS = ["goal_finder", "sheet_writer", "website_look", "website_show_answer", "website_compare", ...DESKS];
const MESSAGES = JSON.parse(read("tests/visit/fixtures/about-us.json"));
const named = ["count:knee-kneel"];
const desksIn = (tools) => tools.filter((tool) => DESKS.includes(tool));

test("a question about this page goes to no desk and to no other figure, in ten languages", async () => {
  for (const { lang, text } of MESSAGES.filter(({ kind, missed }) => kind === "page" && !missed)) {
    const { visit } = await asking(text, { wish: WISHES[lang] });
    assert.deepEqual(desksIn(toolsWanted(visit)), [], text);
    assert.equal(toCompare(visit, named), null, text);
  }
});

test("when no sentence of ours fits, the guide gets such a question without a desk among its tools", async () => {
  for (const [lang, text] of [
    ["en", "what have you tested"],
    ["en", "and who wrote the test messages"],
    ["en", "was the garden club thing a real exchange or a recording"],
    ["en", "Is the other agent allowed to see my swelling question?"],
    ["de", "Hat ein Arzt eure Karten über Schmerzen geprüft?"],
    ["fr", "Le club de jardinage, c'est un vrai site ?"],
    ["en", "Have any real patients tried the site after their operation?"], // not where the figures are from
    ["pl", "Czy testowaliście to na prawdziwych pacjentach?"],
    ["zh", "你们关于疼痛的卡片有医生审过吗？"],
  ])
    for (const hasFigure of [true, false]) {
      const { visit, said } = await asking(text, { hasFigure, wish: WISHES[lang] });
      assert.equal(said, null, text);
      assert.equal(startsWithGoals(visit), false, text);
      assert.deepEqual(
        toolsFor(visit, TOOLS, { used: new Set(), named: hasFigure ? named : [] }),
        ["website_look"],
        text,
      );
    }
});

test("a question about care is never taken for one about this page, though it has the same words", () => {
  for (const { text } of MESSAGES.filter(({ kind }) => kind === "care")) assert.equal(isAboutAPage(text), false, text);
  for (const text of [
    "Can the AI see whether my wound is red?",
    "My surgeon uses a different model of knee, is that all right?",
    "The physio website says to check my wound twice a day, is that right?",
    "J'ai mal au genou la nuit, c'est normal ?",
    "Si può evitare l'operazione?",
    // "ki" is Punjabi and Urdu here, and no German "KI"
    "ki operation to baad dobara hospital dakhil hona penda?",
    "ki main cycle chala sakdi haan?",
  ])
    assert.equal(isAboutAPage(text), false, text);
});

test("a wish or a trouble next to such a question is not lost", async () => {
  const { visit: wishing } = await asking("I want to climb the stairs again. Who wrote your cards?");
  assert.equal(startsWithGoals(wishing), true);
  const { visit: inTrouble } = await asking("My leg is swollen since the operation. Who checked your cards?");
  assert.deepEqual(toolsWanted(inTrouble), ["recovery"]);
});
