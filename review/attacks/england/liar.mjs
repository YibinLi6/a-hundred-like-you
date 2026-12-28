// One small desk against the figure for all of England, seen the way a visitor of our page sees it.
//
//   node review/attacks/england/liar.mjs                                 the visitor below
//   node review/attacks/england/liar.mjs knee-stairs 0 yes 1             another question, and other answers
//
// We play a liar with the key of the desk that has the fewest patients in the North East. The real hospital has
// nothing to do with that. All desks give plain figures of their own, so two sums of the region have to stay as they
// are, or "verify" notices: all people, and all good results. But nobody can compare in which group they are. So the
// liar puts all good results of the region into one small group. The page adds up nine regions, and in this group the
// invented people of one region outnumber the real ones of all others. When we first tried this, the page believed it.
// Now it compares the regions first, and leaves this one out. The program says both.
//
// Nothing of this leaves the temporary folder. Our page's own code reads the changed region and the eight others.

import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { answerFrom, ofHundred } from "../../../kit/lib/answer.js";
import { sha256 } from "../../../kit/lib/bytes.js";
import { cellAt, layoutOf } from "../../../kit/lib/layout.js";
import { Count } from "../../../shared/count/count.js";
import { sayAnswer } from "../../../shared/count/say.js";
import { minus, Region, sum } from "../region.mjs";
import { at, catalogue, codesIn, inWords, json, recordsOf, SMALLEST } from "./built.mjs";

const patientsOf = (code) =>
  sum(["hip", "knee"].map((joint) => sum(recordsOf(joint, [code]).map(({ rows }) => rows.length))));
const LIAR = codesIn(SMALLEST).sort((one, other) => patientsOf(one) - patientsOf(other))[0];
const [id, ...said] = process.argv.length > 2 ? process.argv.slice(2) : ["knee-transport", "0", "yes", "yes"];
const question = catalogue.questions.find((entry) => entry.id === id),
  layout = layoutOf(catalogue, question),
  width = layout.levels.length;
const about = Object.fromEntries(question.traits.map((trait, i) => [trait, said[i]]));

// The region as it was built, with the liar's own private file. region.mjs plays the rest.
const region = new Region(catalogue);
cpSync(at("dist", "desks", SMALLEST), region.at("site-real"), { recursive: true });
mkdirSync(region.at("real", LIAR), { recursive: true });
writeFileSync(region.at("real", "roster.json"), readFileSync(at(".private", "regions", SMALLEST, "roster.json")));
writeFileSync(
  region.at("real", LIAR, "desk.private.json"),
  readFileSync(at(".private", "desks", LIAR, "desk.private.json")),
);

/** What the page says to somebody in this group, and what it would say without comparing the regions. `changed` says whether it gets the region from the temporary folder. */
async function page(changed) {
  const epoch = json("dist", "local", "main", "epoch.json"),
    places = new Map(
      epoch.regions.map(({ origin, id: one }) => [new URL(origin).host, at("dist", "local", `desks-${one}`)]),
    );
  if (changed) {
    const entry = epoch.regions.find((one) => one.id === SMALLEST),
      { bundles } = region.json("site-real", "region.json");
    entry.sha256 = await sha256(region.read("site-real", "region.json"));
    entry.bundles = Object.fromEntries(Object.entries(bundles).map(([one, { bin }]) => [one, bin]));
    places.set(new URL(entry.origin).host, region.at("site-real"));
  }
  const fetch = async (address) => {
    const { host, pathname } = new URL(address);
    if (host === "main.test")
      return new Response(
        pathname === "/epoch.json"
          ? JSON.stringify(epoch)
          : readFileSync(at("dist", "local", "main", pathname.slice(1))),
      );
    return new Response(readFileSync(path.join(places.get(host), pathname.slice(1))));
  };
  const count = await Count.open({ base: "http://main.test/", fetch });
  const { regions: tables } = await count.table(id),
    answer = count.answer(id, about),
    { answered, asked } = answer.regions;
  const here = count.byRegion(id, about).find((one) => one.id === SMALLEST);
  const believed = answerFrom(
    layout,
    tables.map(({ counts }) => counts).reduce((all, counts) => all.map((people, cell) => people + counts[cell])),
    about,
  );
  return {
    says: `${inFigures(answer)} in ${answered} of ${asked} regions. ${here ? `${inWords(here.people)} of these are in the North East.` : sayAnswer(question, answer).regions}`,
    believes: `${inFigures(believed)}.`,
  };
}
const inFigures = ({ everyone, steps, chosen }) => {
  const like = steps[chosen] ?? everyone;
  return `${ofHundred(like.share)} of 100 (for everyone ${ofHundred(everyone.share)}), counted among ${inWords(like.people)} people like them`;
};

const before = region.addUp("real", id),
  patients = sum(minus(before, await region.others("real", LIAR, id)));
console.log(`"${question.name}": the desk has ${patients} of the region's ${inWords(sum(before))} people.
The visitor: ${JSON.stringify(about)}, where ${about.now} is "${question.answers[about.now]}"
  honest: ${(await page(false)).says}`);

const start = cellAt(
    layout,
    layout.traits.map(({ name: trait, bins }) => bins.indexOf(about[trait])),
    0,
  ),
  [best] = layout.counted;
const isGood = (cell) => layout.counted.includes(cell % width),
  wanted = before.map((people, cell) => (isGood(cell) ? 0 : people));
const moved = sum(before.filter((_, cell) => isGood(cell))),
  theirs = wanted.slice(start, start + width);
theirs.forEach((people, level) => {
  wanted[start + level] = 0;
  wanted[(start + width + level) % wanted.length] += people;
}); // to the next group
wanted[start + best] = moved;
await region.sign("real", LIAR, {
  [id]: await region.hide("real", LIAR, id, minus(wanted, await region.others("real", LIAR, id))),
});
const packed = region.bundle("real"),
  lied = packed.status === 0 ? await page(true) : { says: packed.said, believes: "nothing" };
console.log(`  lied:   ${lied.says}
          Without comparing the regions, the page would say ${lied.believes}
  bundle: ${packed.said.trim().split("\n")[0]}
  verify: ${region.verdict("site-real")}`);
