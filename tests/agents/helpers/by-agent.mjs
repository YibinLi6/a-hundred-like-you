// How the guide asks a website of another team through the agent there, with every kind of errand: a word, a month, and
// the two steps for what can be sown once somebody may kneel again. Today our code asks Sow Clock for a month, and no
// entry of sites/main/neighbours.json takes the two steps. So here Sow Clock's agent is asked for a month, too.

import { readFileSync } from "node:fs";

const file = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const FOR_A_MONTH = JSON.parse(file("../fixtures/errand-by-agent.json"));

/** The list with this errand in it, as text. */
export function askedByAgents() {
  const all = JSON.parse(file("../../../sites/main/neighbours.json")),
    clock = all.neighbours.find(({ name }) => name === "Sow Clock");
  clock.errands = clock.errands.map((errand) => (errand.byCode ? FOR_A_MONTH : errand));
  delete clock.action;
  return JSON.stringify(all);
}
