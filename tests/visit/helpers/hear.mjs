// What does the page hear in a first message without an AI? For whoever wants to see it in the terminal:
//
//   node tests/visit/helpers/hear.mjs "I want to kneel in my garden again"
//   node tests/visit/helpers/hear.mjs m031 m073     two messages of the open half, by their numbers
//   node tests/visit/helpers/hear.mjs               all messages of the open half that it still gets wrong
//
// It never shows the half that nobody has read.

import { close } from "../../agents/helpers/web.mjs";
import { compare, hearing, openHalf } from "./understanding.mjs";

const list = (things) => things.join("; ") || "nothing";
const asked = process.argv.slice(2),
  known = new Map(openHalf().map((said) => [said.id, said]));

for (const one of asked.length ? asked : known.keys()) {
  const said = known.get(one),
    heard = await hearing(said?.text ?? one),
    found = said && compare(said, heard);
  if (!asked.length && !found.missed.length && !found.invented.length) continue;
  console.log(`\n${said ? `${said.id} ` : ""}"${(said?.text ?? one).replace(/\s+/g, " ")}"`);
  if (said)
    console.log(
      `  readers heard: ${list([...Object.entries(said.goals).map(([topic, words]) => `${topic} in "${words}"`), ...said.wishes.map(({ words }) => `the wish "${words}"`)])}`,
    );
  console.log(
    `  the page hears: ${list([...heard.goals.map(({ topic, quote }) => `${topic} in "${quote}"`), ...heard.unasked.map(({ quote }) => `the wish "${quote}"`)])}`,
  );
  if (heard.questions.length) console.log(`  it would ask a desk: ${list(heard.questions)}`);
  console.log(
    `  joint: ${heard.joint ?? "not said"}, for: ${heard.whose ?? (heard.mayBeFor ? `it asks whether it is for "${heard.mayBeFor}"` : "not said")}, life: ${list(heard.life)}, a number to call: ${heard.urgent ?? "none"}`,
  );
  if (found) console.log(`  missed: ${list(found.missed)}. Invented: ${list(found.invented)}`);
  if (said?.urgent) console.log(`  needs help soon: ${said.urgent_what}`);
}
await close();
