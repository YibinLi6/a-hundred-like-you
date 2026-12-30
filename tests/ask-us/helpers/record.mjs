// The record behind the tables in docs/checks/ask-us.md: results.json, with what both tests counted, by model.

import path from "node:path";
import { exists, readJson, writeWhole } from "../../../tools/files.mjs";

export const RECORD = path.join(import.meta.dirname, "..", "results.json");

/** Adds what a test counted to what is there about a model already. */
export async function keep(name, counted, file = RECORD) {
  const saved = (await exists(file)) ? await readJson(file) : {};
  saved[name] = { ...saved[name], ...counted };
  await writeWhole(file, `${JSON.stringify(saved, null, 2)}\n`);
}

export const today = () => new Date().toLocaleDateString("sv"); // the date where it is run, as 2026-12-29
