// Runs the whole kit on three made-up eye clinics, one command after another, and shows each one.
//
//   node examples/eyes/run.mjs [folder]     the folder for the results, or a new temporary one

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { play } from "../play.mjs";

console.log("Three clinics that do not exist, and people who never had an operation.");
await play(
  {
    region: { id: "example", name: "Example clinics (made up)" },
    desks: ["North", "South", "West"].map((name) => ({
      code: name.toUpperCase(),
      name: `${name} Eye Clinic (made up)`,
      answers: readFileSync(new URL(`made-up-${name.toLowerCase()}.csv`, import.meta.url), "utf8"),
    })),
    catalogue: fileURLToPath(new URL("catalogue.json", import.meta.url)),
    statement: "An example with made-up answers. This clinic does not exist.",
    ask: ["--question", "read", "--with", "now=not at all"],
  },
  process.argv[2],
);
