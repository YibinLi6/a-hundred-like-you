// Two editions with the same people in them give away what changed in between: the table of a hospital
// that joined or left, or the answers of one patient. Each test here does just that, step by step, the way
// somebody would who doesn't know it. The kit has to stop at every step where it can notice.

import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { after, before, test } from "node:test";
import { openRegion } from "../../kit/lib/open.js";
import { CLINICS, Clinics } from "./clinics.mjs";

const FOUR = [...CLINICS, "east"];
const WHY =
  /If the same people are counted in two editions, anybody can take one total away from the other, and\nwhat changed is left: the table of a hospital that joined or left, or the answers of one patient\./;

let clinics;
const home = (keys, clinic) => `${keys}/${clinic}`;
const newKeys = (keys, members) =>
  members.forEach((clinic) =>
    clinics.must("keys", "--code", clinic.toUpperCase(), "--name", `${clinic} clinic`, "--out", home(keys, clinic)),
  );
const listing = (keys, members, { out, id = "eyes", more = [] }) => [
  "roster",
  "--region",
  id,
  "--name",
  "Eye clinics",
  "--catalogue",
  "catalogue.json",
  "--edition",
  keys,
  "--out",
  out,
  ...members.map((clinic) => `${home(keys, clinic)}/desk.public.json`),
  ...more,
];
const publishing = (keys, clinic, { roster, site, ...changes }) =>
  clinics.publishing(clinic, {
    private: `${home(keys, clinic)}/desk.private.json`,
    roster,
    site,
    answers: clinic === "east" ? "east.csv" : `${clinic}/answers.csv`,
    ...changes,
  });

/** Everything from new keys to a packed region: `${name}.json` and `${name}-site`. */
function edition(name, members, { last, ...options } = {}) {
  const roster = `${name}.json`,
    site = `${name}-site`;
  newKeys(name, members);
  clinics.must(...listing(name, members, { out: roster, ...options }));
  for (const clinic of members) clinics.must(...publishing(name, clinic, { roster, site }));
  return clinics.must(...clinics.bundling({ roster, site }), ...(last ? ["--last", last] : []));
}

/** A command that has to stop, say why, and say what is safe instead. */
function stops(args, ...sentences) {
  const { status, problem } = clinics.run(...args);
  assert.equal(status, 1, `${args[0]} should have stopped`);
  for (const sentence of [
    ...sentences,
    /Whoever wants to join or leave does so\s+with the next period\./,
    /--noise 10/,
  ])
    assert.match(problem, sentence);
}

before(() => {
  clinics = new Clinics();
  const [headings, ...rows] = clinics.read("west/answers.csv").toString().trim().split("\n");
  clinics.write("east.csv", [headings, ...rows.slice(0, 90).map((row) => row.replace("WEST", "EAST"))].join("\n"));
  // Two regions that are online already: one of three clinics, and one of four.
  for (const [name, members] of [
    ["three", CLINICS],
    ["four", FOUR],
  ])
    edition(name, members);
});
after(() => clinics.remove());

const cases = {
  "a hospital joins, and the others publish the same year again": {
    first: "three",
    members: FOUR,
    changed: "New in the list: east clinic (EAST).",
  },
  "a hospital leaves, and the others publish the same year again": {
    first: "four",
    members: CLINICS,
    changed: "Not in the list any more: east clinic (EAST).",
  },
};
for (const [name, { first, members, changed }] of Object.entries(cases)) {
  test(`${name}: every step stops, and says whose table it would show`, () => {
    const next = `${first}-again`,
      says = new RegExp(changed.replace(/[().]/g, "\\$&"));
    newKeys(next, members);

    // The new list goes where the old one is.
    const old = clinics.read(`${first}.json`);
    stops(
      listing(next, members, { out: `${first}.json` }),
      new RegExp(`^No new list is made\\. ${first}\\.json already holds one for "eyes", the edition ${first}\\. `),
      says,
      WHY,
      /Has nobody published with the old list yet\? Then delete/,
    );
    assert.deepEqual(clinics.read(`${first}.json`), old, "the old list is still there");

    // It goes somewhere else. Then the clinics that were there before notice it: by their old keys, ...
    const oldKeys = members.filter((clinic) => existsSync(clinics.at(first, clinic)));
    clinics.must(
      "roster",
      "--region",
      "eyes",
      "--name",
      "Eye clinics",
      "--catalogue",
      "catalogue.json",
      "--out",
      `${next}-old-keys.json`,
      ...members.map((clinic) => `${oldKeys.includes(clinic) ? first : next}/${clinic}/desk.public.json`),
    );
    stops(
      publishing(first, "north", { roster: `${next}-old-keys.json`, site: "nowhere" }),
      new RegExp(
        `^Nothing is published\\. north clinic has already published another edition, ${first}\\. This is noted in ${first}/north/desk\\.private\\.json\\.`,
      ),
      WHY,
    );
    assert.ok(!existsSync(clinics.at("nowhere")), "not a single file left the desk");

    // ... or by what is still in their folder.
    clinics.must(...listing(next, members, { out: `${next}.json` }));
    const signed = clinics.read(`${first}-site/north/desk.json`);
    stops(
      publishing(next, "north", { roster: `${next}.json`, site: `${first}-site` }),
      new RegExp(`another edition, ${first}\\. Its files are still in ${first}-site.north\\.`),
      WHY,
    );
    assert.deepEqual(clinics.read(`${first}-site/north/desk.json`), signed);

    // With new keys and a new folder nothing is left to notice. So everybody is asked before the first file is written.
    assert.match(
      clinics.run(...publishing(next, "north", { roster: `${next}.json`, site: `${next}-site`, list: null })).problem,
      /^Did you ever publish the answers of these same people before\? Then stop here\. Whoever takes the old\ntotal away from the new one sees what changed/m,
    );

    // They all go on. The one who packs the region is stopped, now and at the next try.
    for (const clinic of members)
      clinics.must(...publishing(next, clinic, { roster: `${next}.json`, site: `${next}-site` }));
    for (let tries = 0; tries < 2; tries += 1) {
      stops(
        [...clinics.bundling({ roster: `${next}.json`, site: `${next}-site` }), "--last", `${first}-site`],
        /^Nothing is packed\. More than half of the answers/,
        says,
        /So what is left is the table of this one desk\./,
      );
      assert.ok(
        !existsSync(clinics.at(`${next}-site`, "region.json")) && !existsSync(clinics.at(`${next}-site`, "bundles")),
        "nothing that anybody could take for a region",
      );
    }
  });
}

test("the same year is published again because of one patient: every step stops, and what is left would be this one", async () => {
  // The first patient in the file objects. So the three clinics want to start again without them.
  const [headings, patient, ...others] = clinics.read("north/answers.csv").toString().trim().split("\n");
  clinics.write("one-less.csv", [headings, ...others].join("\n"));
  newKeys("without", CLINICS);
  stops(
    listing("without", CLINICS, { out: "three.json" }),
    /^No new list is made\. .* The desks are the same ones\.\n/,
    WHY,
  );
  clinics.must(
    "roster",
    "--region",
    "eyes",
    "--name",
    "Eye clinics",
    "--catalogue",
    "catalogue.json",
    "--out",
    "without-old-keys.json",
    ...CLINICS.map((clinic) => `three/${clinic}/desk.public.json`),
  );
  stops(
    publishing("three", "north", { roster: "without-old-keys.json", site: "nowhere", answers: "one-less.csv" }),
    /^Nothing is published\. .* This is noted in three\/north/,
    WHY,
  );
  clinics.must(...listing("without", CLINICS, { out: "without.json" }));
  stops(
    publishing("without", "north", { roster: "without.json", site: "three-site", answers: "one-less.csv" }),
    /^Nothing is published\. .* Its files are still in three-site/,
    WHY,
  );

  for (const clinic of CLINICS)
    clinics.must(
      ...publishing("without", clinic, {
        roster: "without.json",
        site: "without-site",
        ...(clinic === "north" && { answers: "one-less.csv" }),
      }),
    );
  const packing = [...clinics.bundling({ roster: "without.json", site: "without-site" }), "--last", "three-site"];
  stops(
    packing,
    /^Nothing is packed\. .*\nThe desks are the same ones, so that is whatever they put right\. It may be one person's answers\./s,
  );

  // That is no guess. Whoever says that it is fine gets a region, and whoever has both gets the patient.
  assert.match(clinics.must(...packing, "--accept-same"), /It may be one person's answers\./);
  const [last, now] = await Promise.all(
    ["three-site", "without-site"].map(async (site) =>
      (await openRegion(async (file) => new Uint8Array(clinics.read(site, file)))).total("infection"),
    ),
  );
  assert.match(patient, /^NORTH,first eye,.*,No$/);
  assert.deepEqual(
    last.counts.map((people, cell) => people - now.counts[cell]),
    [0, 1],
    "one person, and no infection",
  );
});

test("what the kit offers instead does work", () => {
  // Nobody has published with the list yet, and there was a mistake in it.
  newKeys("early", CLINICS);
  clinics.must(...listing("early", CLINICS, { out: "early.json" }));
  stops(
    listing("early", CLINICS, { out: "early.json" }),
    /Has nobody published with the old list yet\? Then delete early\.json and run this again\./,
  );
  clinics.drop("early.json");
  clinics.must(...listing("early", CLINICS, { out: "early.json" }));

  // Other people, in the next period: a list with an id of its own, new keys, and the same folder as last time.
  const half = (which) =>
    Object.fromEntries(
      CLINICS.map((clinic) => {
        const [headings, ...rows] = clinics.read(`${clinic}/answers.csv`).toString().trim().split("\n"),
          file = `${clinic}/half-${which}.csv`;
        clinics.write(file, [headings, ...rows.filter((_, i) => i % 2 === which)].join("\n"));
        return [clinic, file];
      }),
    );
  for (const [i, id] of ["eyes-2027", "eyes-2028"].entries()) {
    const answers = half(i),
      roster = "period.json",
      site = "period-site";
    newKeys(id, CLINICS);
    clinics.must(...listing(id, CLINICS, { out: roster, id }));
    for (const clinic of CLINICS) clinics.must(...publishing(id, clinic, { roster, site, answers: answers[clinic] }));
    assert.doesNotMatch(clinics.must(...clinics.bundling({ roster, site })), /More than half/);
  }

  // The same people once more, but with noise, new keys and a new folder.
  assert.match(
    edition("noisy", FOUR, { more: ["--noise", "10"], last: "three-site" }),
    /With this noise, somebody who knows everybody else's answers still guesses right/,
  );
});
