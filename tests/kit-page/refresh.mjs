// Renews everything on the page that is made from the kit: the copies of its example, what its commands
// print, and the ZIP to take home. Run it whenever the kit changes:
//
//   node tests/kit-page/refresh.mjs

import { copyFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isStarted } from "../../tools/files.mjs";
import { messyFile } from "./make-messy.mjs";
import { pack } from "./pack.mjs";
import { record } from "./record.mjs";

export const EXAMPLE = fileURLToPath(new URL("../../kit/examples/eyes/", import.meta.url));
export const PAGE = fileURLToPath(new URL("../../sites/main/kit/", import.meta.url));
export const COPIES = ["catalogue.json", "made-up-north.csv", "made-up-south.csv", "made-up-west.csv"];

if (isStarted(import.meta)) {
  for (const name of COPIES) await copyFile(path.join(EXAMPLE, name), path.join(PAGE, "example", name));
  await writeFile(path.join(PAGE, "example", "messy.csv"), messyFile());
  await writeFile(path.join(PAGE, "data", "run.json"), `${JSON.stringify(record(), null, 1)}\n`);
  await writeFile(path.join(PAGE, "outcome-desk-kit.zip"), pack());
  console.log("The page has the kit as it is now.");
}
