// The third letter: to Sow Clock, a website of another team, for whoever wants to sow or plant something and has kept a
// goal that it goes with.

import assert from "node:assert/strict";
import { test } from "node:test";
import { read } from "../agents/helpers/source.mjs";
import { load, openVisit, PUBLISHED } from "./helpers/world.mjs";

const { VisitAgents } = await load("sites/main/js/agents.js");
const { learnLife } = await load("sites/main/js/life.js");
const { plantsWanted } = await load("sites/main/js/sow-clock.js");

PUBLISHED.set("http://localhost/neighbours.json", read("sites/main/neighbours.json"));

const HERS =
  "My knee won't let me get down to plant my sunflowers any more. And if I do get down, there's nobody in the house to help me up.";
const LETTER = "When can I sow sunflowers, counted from the last spring frost?";

class Quick extends VisitAgents {
  ai = "own";
  asked = [];

  get mode() {
    return this.ai;
  }

  async askSites(requests) {
    this.asked.push(requests);
    return { ok: true, parts: [], text: "", unanswered: [] };
  }
}

async function visiting(words, { keep = true, ai = "own", told = [["alone", "there's nobody in the house"]] } = {}) {
  const { visit } = await openVisit({ words: [words], joint: "knee" });
  await Promise.all([visit.finder.learn(words), learnLife(visit.finder, words)]);
  visit.matchWords();
  if (!visit.goals.length) visit.propose({ goals: [{ quote: words, question: "knee-kneel" }] });
  if (keep) for (const goal of visit.goals) visit.keep(goal.id);
  const agents = new Quick({ visit, base: "http://localhost/" });
  agents.ai = ai;
  agents.restore({ offers: { told } });
  await agents.knowNeighbours();
  return { visit, agents, requests: () => agents.offers.map(({ request }) => request) };
}

test("her first message leads to three letters, the last one to Sow Clock", async () => {
  const { agents } = await visiting(HERS);
  assert.deepEqual(
    agents.offers.map(({ site, request }) => [site.short, request]),
    [
      ["The recovery desk", "What should somebody who lives alone get ready before a new knee?"],
      ["The evidence desk", "What helps people kneel after a new knee?"],
      ["Sow Clock", LETTER],
    ],
  );
  assert.match(agents.offers[2].quote, /plant my sunflowers/);
});

test("one yes sends all three, and a no declines all three for good", async () => {
  const yes = await visiting(HERS);
  await yes.agents.ask(yes.agents.offers.map(({ id }) => id));
  assert.deepEqual(
    yes.agents.asked[0].map(({ tool, request }) => [tool, request]),
    [
      ["recovery", "What should somebody who lives alone get ready before a new knee?"],
      ["evidence", "What helps people kneel after a new knee?"],
      ["sow_clock", LETTER],
    ],
  );
  assert.deepEqual(yes.requests(), []);
  const no = await visiting(HERS);
  no.agents.decline(no.agents.offers.map(({ id }) => id));
  assert.deepEqual(no.requests(), []);
  const again = new Quick({ visit: no.visit, base: "http://localhost/" });
  again.restore(no.agents.snapshot());
  await again.knowNeighbours();
  assert.deepEqual(again.offers, []);
  assert.equal(again.hasOfferedGarden, true);
});

test("without an AI, without the goal, or without a wish to sow, there are only our two", async () => {
  for (const [words, options] of [
    [HERS, { ai: "none" }],
    [HERS, { keep: false }],
    ["My plants need watering and I can't kneel. It's my knee.", {}],
    ["I love tomato soup and I want to kneel again. It's my knee.", {}],
    ["I love sunflowers and I want to kneel again. It's my knee.", {}],
  ])
    assert.ok(!(await visiting(words, options)).requests().some((one) => one.startsWith("When can I sow")), words);
});

test("the wish is heard in ten languages, and a plant that is only there is none", () => {
  for (const sentence of [
    "I can't get down to plant my sunflowers any more.",
    "La rodilla ya no me deja arrodillarme en la tierra para plantar mis girasoles.",
    "Je ne peux plus planter mes tournesols.",
    "Ich kann meine Sonnenblumen nicht mehr pflanzen.",
    "Non riesco più a seminare i girasoli.",
    "Já não consigo plantar os meus girassóis.",
    "Nie mogę już siać słoneczników.",
    "Nu mai pot să semăn floarea soarelui.",
    "Artık ayçiçeği ekemiyorum, ayçiçeği ekmek istiyorum.",
    "我的膝盖不让我再跪在地上种向日葵了。",
  ])
    assert.deepEqual([...plantsWanted([sentence])], ["sunflower"], sentence);
  for (const sentence of ["My plants need watering.", "I cook pumpkin soup.", "我喜欢向日葵这种花。"])
    assert.equal(plantsWanted([sentence]).size, 0, sentence);
});
