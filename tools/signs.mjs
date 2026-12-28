// Makes the files for what the main site says from our two desks' cards by itself, without asking a desk:
//
//   signs.json                     the signs after an operation that need a call to 999 or 111. The page shows them to everybody
//   signs.es.json, signs.zh.json   what they say in these languages, and what all the questions for the surgeon do. A visitor
//                                  takes those to the hospital, whether or not a desk can be reached just then

import { readdir } from "node:fs/promises";
import path from "node:path";
import { textsOn } from "../shared/agents/card-texts.js";
import { exists, readJson } from "./files.mjs";

/**
 * :param sites: the folder with the sites' own files
 * :return: { name: what the file holds }. The ones in other languages have the form of the desks' own: { "English": "the same" }
 */
export async function signsFiles(sites) {
  const files = { "signs.json": [] };
  for (const desk of ["evidence", "recovery"]) {
    const folder = path.join(sites, desk);
    if (!(await exists(path.join(folder, "cards.json")))) continue;
    const cards = [await readJson(path.join(folder, "cards.json"))].flat(),
      urgent = cards.filter(({ when }) => when === "urgent");
    files["signs.json"].push(
      ...urgent.map(({ ref, joints, title, signs, limits, source, year, url }) => ({
        ref,
        joints,
        title,
        signs,
        limits,
        source,
        year,
        url,
      })),
    );
    const texts = [...urgent.flatMap(textsOn), ...cards.map(({ ask }) => ask)];
    for (const name of await readdir(folder)) {
      const [, code] = /^cards\.([a-z]{2})\.json$/.exec(name) ?? [];
      if (!code) continue;
      const lines = await readJson(path.join(folder, name));
      Object.assign(
        (files[`signs.${code}.json`] ??= {}),
        Object.fromEntries(texts.filter((text) => Object.hasOwn(lines, text)).map((text) => [text, lines[text]])),
      );
    }
  }
  return files;
}
