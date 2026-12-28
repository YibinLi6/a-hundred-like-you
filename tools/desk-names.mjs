// Writes data/desks.json from data/hospitals.json. The NHS register spells every name in capitals.
// This gives them the spelling people know, by rule and, where a rule would get it wrong, by hand.
// To each desk it adds `blanked`: of 100 people operated on there, how many have their age and sex
// blanked out in the public files.
//
//   node tools/desk-names.mjs

import { writeFile } from "node:fs/promises";
import { ofHundred } from "../kit/lib/answer.js";
import { inRoot, isStarted, readJson } from "./files.mjs";
import { firstOperations, peopleAt } from "./records.mjs";
import { REGIONS } from "./regions.mjs";

const SMALL = new Set(["and", "in", "of", "on", "the", "under", "upon"]);
const CAPITALS = new Set(["NHS", "KIMS"]);

/** Names the rules can't get right, or that carry an address nobody uses. */
const BY_HAND = {
  ADP02: "KIMS Hospital",
  NQM01: "Orthopaedics and Spine Specialist Hospital",
  NT206: "Nuffield Health Bristol Hospital",
  NT314: "Spire London East Hospital",
  NVG01: "Fairfield Independent Hospital",
  NXM01: "The Horder Centre",
  RCX: "The Queen Elizabeth Hospital King's Lynn NHS Foundation Trust",
};
const TOWNS_BY_HAND = { "NEWCASTLE UNDER LYME": "Newcastle-under-Lyme" };

/** "ST. LEONARDS-ON-SEA" becomes "St Leonards-on-Sea". */
function properCase(capitals) {
  let first = true;
  return capitals.replaceAll("ST.", "ST").replace(/[A-Z']+/g, (word) => {
    const small = word.toLowerCase();
    const isFirst = first;
    first = false;
    if (CAPITALS.has(word)) return word;
    if (SMALL.has(small) && !isFirst) return small;
    return small.charAt(0).toUpperCase() + small.slice(1);
  });
}

/** Puts the chain and the place the way people say them: "Nuffield Health York Hospital". */
function displayName(capitals) {
  return properCase(
    capitals.replace("NUFFIELD HEALTH, ", "NUFFIELD HEALTH ").replace(" - ", ", ").replace(" & ", " AND "),
  ).replace("Nuffield Health the ", "Nuffield Health The ");
}

/**
 * :param hospitals: what data/hospitals.json holds
 * :param people: what peopleAt returns
 */
export function deskList(hospitals, people) {
  const desks = Object.entries(hospitals).map(([code, hospital]) => ({
    code,
    name: BY_HAND[code] ?? displayName(hospital.name),
    town: TOWNS_BY_HAND[hospital.town] ?? properCase(hospital.town),
    region: REGIONS.find(({ register }) => register === hospital.region).id,
    lat: hospital.latitude,
    lon: hospital.longitude,
    blanked: ofHundred(people.get(code).blanked / people.get(code).people),
    ...(hospital.note ? { note: hospital.note } : {}),
  }));
  // Two hospitals with one name are told apart by their town.
  const sameName = (desk) => desks.filter(({ name }) => name === desk.name).length > 1;
  return desks
    .map((desk) => (sameName(desk) ? { ...desk, name: `${desk.name}, ${desk.town}` } : desk))
    .sort((a, b) => (a.code < b.code ? -1 : 1));
}

if (isStarted(import.meta)) {
  const catalogue = await readJson(inRoot("shared", "catalogue", "catalogue.json"));
  const desks = deskList(
    await readJson(inRoot("data", "hospitals.json")),
    peopleAt(catalogue, await firstOperations(catalogue)),
  );
  await writeFile(
    inRoot("data", "desks.json"),
    `[\n${desks.map((desk) => ` ${JSON.stringify(desk)}`).join(",\n")}\n]\n`,
  );
  console.log(`Wrote data/desks.json with ${desks.length} desks.`);
}
