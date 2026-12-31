// Plays the visitor of the garden club as it stands online: taps the question at the top, says yes on the card, and
// says what is missing in the answer. A real model answers there, so each visit takes about five calls of our free AI.
//
//   node tests/ask-us/club-live.mjs              one visit, at the club's address in tools/origins.json
//   node tests/ask-us/club-live.mjs --runs 3     three of them, one after the other
//   node tests/ask-us/club-live.mjs --at http://localhost:8103

import { parseArgs } from "node:util";
import { originsOf } from "../../tools/origins.mjs";
import { openCaller } from "./helpers/caller.mjs";
import { missingFor, MOTHER, tapAndAsk } from "./helpers/club.mjs";
import { openBrowser } from "./helpers/world.mjs";

const {
  values: { at, runs },
} = parseArgs({
  options: {
    at: { type: "string", default: originsOf("prod").examples["garden-club"] },
    runs: { type: "string", default: "1" },
  },
});
const indented = (text) => text.replace(/^/gm, "    ");
const browser = await openBrowser({ online: true }); // the club, our agent and its AI are on the internet
let good = 0;
try {
  console.log(`At ${at}, "${MOTHER}"`);
  for (let run = 1; run <= Number(runs); run += 1) {
    const caller = await openCaller(browser, at);
    const answer = await tapAndAsk(caller, MOTHER),
      missing = missingFor(answer);
    if (missing.length === 0) good += 1;
    console.log(`\nVisit ${run}, ${answer.seconds.toFixed(1)} seconds. ${missing.join(" ") || "Everything is there."}`);
    console.log(
      `  Sent:\n${indented(answer.cards.map(({ request }) => request).join("\n") || "nothing")}\n  Answer:\n${indented(answer.text)}`,
    );
    await caller.close();
  }
  console.log(`\n${good} of ${runs} visits got everything.`);
} finally {
  await browser.close();
}
if (good < Number(runs)) process.exitCode = 1;
