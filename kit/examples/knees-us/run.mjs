// Runs the kit on three made-up hospitals in the United States. One has a row for each patient. The other two
// have a row for each survey and a date of birth, and say in a file with their own words what that means.
//
//   node examples/knees-us/run.mjs [folder]     the folder for the results, or a new temporary one

import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { play } from "../play.mjs";

const read = (file) => {
  const at = new URL(file, import.meta.url);
  return existsSync(at) ? readFileSync(at, "utf8") : null;
};

console.log("Three hospitals that do not exist, and people who never had surgery.");
await play(
  {
    region: { id: "knees-us-example", name: "Example hospitals, new knees (made up)" },
    desks: ["East", "Midwest", "South"].map((name) => ({
      code: name.toUpperCase(),
      name: `Example Hospital ${name} (made up)`,
      answers: read(`made-up-${name.toLowerCase()}.csv`),
      words: read(`words-${name.toLowerCase()}.json`),
    })),
    catalogue: fileURLToPath(new URL("catalogue.json", import.meta.url)),
    statement: "An example with made-up answers. This hospital does not exist.",
    ask: ["--question", "chair", "--with", "now=3"],
  },
  process.argv[2],
);
