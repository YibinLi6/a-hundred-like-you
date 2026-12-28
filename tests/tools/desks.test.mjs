import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { deskList } from "../../tools/desk-names.mjs";
import { inRoot, readJson } from "../../tools/files.mjs";
import { readPrivate } from "../../tools/leftovers.mjs";
import { firstOperations, peopleAt } from "../../tools/records.mjs";
import { REGIONS } from "../../tools/regions.mjs";
import { NEEDS_DATA } from "../needs.mjs";

const desks = await readJson(inRoot("data", "desks.json"));

test("names get the spelling people know, and two hospitals of one name are told apart", () => {
  const place = { region: "East Midlands", latitude: 53, longitude: -1 };
  const people = new Map([
    ["X1", { people: 3, blanked: 1 }],
    ["X2", { people: 6, blanked: 6 }],
    ["X3", { people: 900, blanked: 12 }],
  ]);
  const named = deskList(
    {
      X1: { name: "THE QUEEN'S HOSPITAL OF ST. MARY & JOHN NHS TRUST", town: "ST. LEONARDS-ON-SEA", ...place },
      X3: { name: "SPIRE - NORTH CLINIC", town: "YORK", ...place },
      X2: { name: "SPIRE - NORTH CLINIC", town: "NEWCASTLE UNDER LYME", ...place, note: "Moved." },
    },
    people,
  );
  assert.deepEqual(
    named.map(({ code, name, town, region, blanked, note }) => [code, name, town, region, blanked, note]),
    [
      [
        "X1",
        "The Queen's Hospital of St Mary and John NHS Trust",
        "St Leonards-on-Sea",
        "east-midlands",
        33,
        undefined,
      ],
      ["X2", "Spire, North Clinic, Newcastle-under-Lyme", "Newcastle-under-Lyme", "east-midlands", 100, "Moved."],
      ["X3", "Spire, North Clinic, York", "York", "east-midlands", 1, undefined],
    ],
  );
});

test("the list is what the rules make of the register and of the records", { skip: NEEDS_DATA }, async () => {
  const catalogue = await readJson(inRoot("shared", "catalogue", "catalogue.json"));
  const people = peopleAt(catalogue, await firstOperations(catalogue));
  assert.deepEqual(
    deskList(await readJson(inRoot("data", "hospitals.json")), people),
    desks,
    'run "node tools/desk-names.mjs"',
  );
  // Counted before in Python, from the same files.
  assert.deepEqual(
    [people.get("RRJ"), people.get("RVJ")],
    [
      { people: 4749, blanked: 59 },
      { people: 24, blanked: 24 },
    ],
  );
  assert.ok(desks.every(({ blanked }) => blanked >= 1 && blanked <= 100));
});

test("every desk has a code and a name of its own", () => {
  for (const key of ["code", "name"])
    assert.equal(new Set(desks.map((desk) => desk[key].toLowerCase())).size, desks.length, key);
});

test("two desks whose hospitals are one organisation by now say so, each about the other", () => {
  const desk = (code) => desks.find((one) => one.code === code);
  for (const [gone, now] of [
    ["RVY", "RBN"],
    ["RVJ", "RA7"],
  ]) {
    assert.ok(
      desk(gone).note.includes(desk(now).name) && desk(now).note.includes(desk(gone).name),
      `${gone} and ${now}`,
    );
  }
});

test("every desk has a proper name, a town, a region and a place in England", () => {
  const regions = new Set(REGIONS.map(({ id }) => id));
  for (const { code, name, town, region, lat, lon } of desks) {
    assert.match(code, /^[A-Z0-9]{3,6}$/);
    assert.ok(regions.has(region), `${code}: ${region}`);
    assert.ok(town.length > 1, code);
    // The source shouts every name in capitals. Any left over is a name nobody tidied up.
    const shouted = (`${name} ${town}`.match(/\b[A-Z]{3,}\b/g) ?? []).filter((word) => !["NHS", "KIMS"].includes(word));
    assert.deepEqual(shouted, [], name);
    assert.doesNotMatch(name, /\s\s|^\s|\s$|\b(Nhs|Of|And)\b/, name);
    assert.ok(lat > 49.8 && lat < 55.9 && lon > -6.5 && lon < 1.9, `${code} lies at ${lat}, ${lon}`);
  }
});

test("every region has enough desks to hide in", () => {
  for (const { id } of REGIONS) assert.ok(desks.filter(({ region }) => region === id).length >= 12, id);
});

test("no private key is in any file that git would take", async (t) => {
  const { secrets } = await readPrivate();
  if (secrets.size === 0) return t.skip("no desk has been built here yet");
  const { status, stdout } = spawnSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], {
    cwd: inRoot(),
    encoding: "utf8",
    maxBuffer: 1e8,
  });
  if (status !== 0) return t.skip("needs git, and the project as a clone and not as a ZIP");
  const files = stdout.split("\0").filter(Boolean);
  assert.deepEqual(
    files.filter((file) => /^\.private\/|\.private\.json$/.test(file)),
    [],
  );
  let looked = 0;
  for (const file of files) {
    let text;
    try {
      text = readFileSync(inRoot(file), "latin1");
    } catch {
      continue;
    } // deleted, but not yet for git
    for (const [word] of text.matchAll(/[\w-]{40,}/g)) assert.ok(!secrets.has(word), `${file} holds a private key`);
    looked += 1;
  }
  t.diagnostic(`${secrets.size} secrets, ${looked} files`);
});
