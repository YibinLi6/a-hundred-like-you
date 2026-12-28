// One test for each hole that the review of December 2026 found, by the numbers in
// docs/KIT-REVIEW.md. Every one of them failed with the kit as it was then.

import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { cpSync, existsSync, mkdirSync } from "node:fs";
import { after, before, test } from "node:test";
import { fromTableFile } from "../../kit/lib/bytes.js";
import { chanceIfRandom } from "../../kit/lib/random.js";
import { addressOf, serveSite } from "../../tools/serve.mjs";
import { quiet } from "../programs.mjs";
import { CLINICS, Clinics, sha256 } from "./clinics.mjs";

let clinics;
before(() => {
  clinics = new Clinics().publishAll();
});
after(() => clinics.remove());

/** A command that has to fail with a message a person can act on. */
function refuses(args, message) {
  const { status, problem } = clinics.run(...args);
  assert.equal(status, 1, `${args[0]} should have refused`);
  assert.match(problem, message);
}

/** A copy of the sound region, to change something in it. */
function copyOf(site, name) {
  cpSync(clinics.at(site), clinics.at(name), { recursive: true });
  return name;
}

/** What `verify` finds wrong with a region. */
function problemsOf(site) {
  const { status, out } = clinics.run("verify", site);
  const problems = [...out.matchAll(/^ {2}PROBLEM +(.*)$/gm)].map(([, text]) => text);
  assert.equal(status, problems.length > 0 ? 1 : 0);
  return problems;
}

/** Changes a list of desks by hand, as whoever makes it could. Without `from`, it is a list for a new edition. */
function rosterWith(file, change, { from } = {}) {
  if (!from) clinics.roster(file);
  const roster = clinics.json(from ?? file);
  change(roster);
  clinics.write(file, roster);
  return file;
}

test("1: a noise that only looks like a number is refused by everybody who reads the list", async () => {
  // Everyone would see "noise of 5 people", and no desk would add any.
  const roster = rosterWith("odd-noise.json", (list) => {
    list.noise = "5\u200b";
  });
  const message = /says "noise": "5\\u\{200b\}"\. That has to be a number from 0 to 100\./;
  refuses(clinics.publishing("north", { roster, site: "odd-noise" }), message);
  assert.ok(!existsSync(clinics.at("odd-noise")), "not a single file left the desk");
  refuses(clinics.bundling({ roster, site: "odd-noise" }), message);

  // A region that all desks signed like that, with a kit that did not look.
  const site = copyOf("site", "odd-noise-site");
  clinics.write(`${site}/region.json`, { ...clinics.json(site, "region.json"), noise: "5\u200b" });
  for (const clinic of CLINICS)
    await clinics.resign(site, clinic, { noise: "5\u200b", roster: clinics.rosterHash(site, "region.json") });
  clinics.repack(site);
  assert.match(problemsOf(site)[0], message);
  for (const noise of ["", "5 people", "1e1", "101", "-1"]) {
    refuses(
      [
        "roster",
        "--region",
        "eyes",
        "--name",
        "Eyes",
        "--catalogue",
        "catalogue.json",
        "--out",
        "no.json",
        `--noise=${noise}`,
        ...CLINICS.map((clinic) => `${clinic}/desk.public.json`),
      ],
      /--noise is a number of people from 0 to 100, not/,
    );
  }
});

test("1: a desk's code can't lead out of the region's folder", async () => {
  const message = /says "code": "\.\.\/outside"\. That has to be at most 40 letters from A to Z, digits and hyphens/;
  mkdirSync(clinics.at("sneaky"));
  clinics.write("sneaky/desk.public.json", { ...clinics.json("west/desk.public.json"), code: "../outside" });
  clinics.write("sneaky/desk.private.json", { ...clinics.json("west/desk.private.json"), code: "../outside" });
  refuses(
    [
      "roster",
      "--region",
      "eyes",
      "--name",
      "Eyes",
      "--catalogue",
      "catalogue.json",
      "--out",
      "no.json",
      ...["north", "south", "sneaky"].map((clinic) => `${clinic}/desk.public.json`),
    ],
    message,
  );
  const roster = rosterWith("sneaky.json", ({ desks }) => {
    desks[2].code = "../outside";
  });
  refuses(clinics.publishing("north", { roster, site: "sneaky-site" }), message);
  refuses(
    clinics.publishing("west", { private: "sneaky/desk.private.json", roster, site: "sneaky-site" }),
    /sneaky\/desk\.private\.json is damaged/,
  );
  assert.ok(!existsSync(clinics.at("outside")), "nothing is written next to the site");

  // A region that is sound in every other way, with one desk's folder outside of it.
  const site = copyOf("site", "with-outside");
  cpSync(clinics.at(site, "west"), clinics.at("outside"), { recursive: true });
  const region = clinics.json(site, "region.json");
  region.desks[2].code = "../outside";
  clinics.write(`${site}/region.json`, region);
  const list = clinics.rosterHash(site, "region.json");
  for (const clinic of ["north", "south"]) await clinics.resign(site, clinic, { roster: list });
  await clinics.resign(site, "../outside", {
    key: clinics.json("west/desk.private.json").sign.private,
    code: "../outside",
    roster: list,
  });
  clinics.repack(site);
  assert.match(problemsOf(site)[0], message);
  refuses(clinics.bundling({ roster, site }), message);
});

test("1: one key written in two ways, a name with an invisible sign, and false hashes are refused", () => {
  const digits = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  const twin = (key) => key.slice(0, -1) + digits[digits.indexOf(key.at(-1)) ^ 1]; // the last two bits of a key mean nothing
  const changes = {
    "the same key twice": [
      ({ desks }) => {
        desks[1].agree = twin(desks[2].agree);
      },
      /says "agree": .*That has to be a public key/,
    ],
    "no point on the curve": [
      ({ desks }) => {
        desks[1].sign = `B${"A".repeat(86)}`;
      },
      /says "sign": .*That has to be a public key/,
    ],
    "a second north clinic": [
      ({ desks }) => {
        desks[1].name = "north\u200b clinic";
      },
      /says "name": "north\\u\{200b\} clinic"\. That has to be a name/,
    ],
    "a made-up one with the name of a real one": [
      ({ desks }) => {
        desks[1].name = "North clinic";
      },
      /North clinic \(SOUTH\) and north clinic \(NORTH\) have the same name/,
    ],
    "the same name in wide letters": [
      ({ desks }) => {
        desks[1].name = "\uff4eorth clinic";
      },
      /orth clinic \(SOUTH\) and north clinic \(NORTH\) have the same name/,
    ],
    "the same name with another accent": [
      ({ desks }) => {
        desks[1].name = "Clinique \u00c9toile";
        desks[2].name = "Clinique E\u0301toile";
      },
      /toile \(WEST\) and Clinique .toile \(SOUTH\) have the same name/,
    ],
    "a region's name that turns around": [
      (list) => {
        list.name = "Eye\u202e clinics";
      },
      /The roster says "name"/,
    ],
    "an id with a path in it": [
      (list) => {
        list.id = "../eyes";
      },
      /The roster says "id"/,
    ],
    "an edition without its random part": [
      (list) => {
        list.epoch = "2027-spring";
      },
      /The roster says "epoch"/,
    ],
  };
  for (const [name, [change, message]] of Object.entries(changes)) {
    refuses(clinics.publishing("north", { roster: rosterWith("forged.json", change), site: "forged" }), message);
    assert.ok(!existsSync(clinics.at("forged")), name);
  }
  const shared = clinics.json("south/desk.public.json");
  mkdirSync(clinics.at("twin"));
  clinics.write("twin/desk.public.json", {
    ...shared,
    code: "TWIN",
    name: "twin clinic",
    agree: twin(shared.agree),
    sign: twin(shared.sign),
  });
  refuses(
    [
      "roster",
      "--region",
      "eyes",
      "--name",
      "Eyes",
      "--catalogue",
      "catalogue.json",
      "--out",
      "no.json",
      ...["north", "south", "twin"].map((clinic) => `${clinic}/desk.public.json`),
    ],
    /That has to be a public key/,
  );
});

test("2: another list under an old edition's name gets random numbers of its own", () => {
  // The private file is an old copy each time, so it does not remember what was published.
  clinics.keys("east");
  mkdirSync(clinics.at("forgotten"));
  const publish = (roster, site) => {
    clinics.write("forgotten/desk.private.json", { ...clinics.json("north/desk.private.json"), published: {} });
    clinics.must(...clinics.publishing("north", { private: "forgotten/desk.private.json", roster, site }));
    return fromTableFile(new Uint8Array(clinics.read(site, "north/tables/read.bin")));
  };
  const first = publish("roster.json", "again");
  assert.deepEqual(publish("roster.json", "again"), first, "the very same list gives the very same table");
  const lists = {
    "another name": (list) => {
      list.name = "Eye clinics of the north";
    },
    "with noise": (list) => {
      list.noise = 4;
    },
    "one desk under another name": ({ desks }) => {
      desks[2].name = "west clinic, second floor";
    },
    "one desk with another signing key": ({ desks }) => {
      desks[2].sign = clinics.json("east/desk.public.json").sign;
    },
  };
  for (const [name, change] of Object.entries(lists)) {
    const second = publish(rosterWith("other.json", change, { from: "roster.json" }), "other");
    const between = first.map((number, cell) => number - second[cell]);
    assert.ok(
      chanceIfRandom(between) > 1e-6,
      `${name}: the two tables, one taken from the other, must be nothing but random numbers`,
    );
  }
});

test("4: a desk gives figures of its own only when it is told to", () => {
  clinics.roster("quiet.json");
  assert.match(
    clinics.must(...clinics.publishing("north", { roster: "quiet.json", site: "quiet" })),
    /own\.json +says that this desk gives no figures of its own/,
  );
  assert.equal(clinics.json("quiet/north/own.json").figures, null);

  clinics.must(...clinics.publishing("north", { roster: "quiet.json", site: "open", "own-figures": true }));
  const { read } = clinics.json("open/north/own.json").figures;
  assert.deepEqual(Object.keys(read), ["people", "of100", "before"]);

  // Exact figures would undo the noise that a region has agreed on. Blurred ones don't.
  clinics.roster("noisy.json", "--noise", "4");
  refuses(
    clinics.publishing("north", {
      roster: "noisy.json",
      site: "noisy",
      "own-figures": true,
      "records-are-public": true,
    }),
    /they would undo the noise\. Leave it out/,
  );
  assert.ok(!existsSync(clinics.at("noisy")));
  clinics.must(...clinics.publishing("north", { roster: "noisy.json", site: "noisy", "own-figures": true }));
  assert.deepEqual(Object.keys(clinics.json("noisy/north/own.json").figures.read), ["people", "of100", "giveOrTake"]);
});

test("5: false hashes in the list next to a bundle are found", () => {
  const site = copyOf("site", "false-hashes");
  const list = clinics.json(site, "bundles/read.json");
  clinics.write(`${site}/bundles/read.json`, { ...list, SOUTH: list.NORTH });
  clinics.write(`${site}/bundles/steps.json`, { ...clinics.json(site, "bundles/steps.json"), EAST: list.NORTH });
  clinics.pin(site);
  assert.deepEqual(problemsOf(site).sort(), [
    '"steps": bundles/steps.json names desks that are not in the region.',
    "south clinic: bundles/read.json names another hash for its table than the desk signed.",
  ]);
});

test("5: adding up stops at a bundle that is too short, or that no hash speaks for", async () => {
  const combine = (site) => clinics.run("combine", site, "--question", "read");
  const short = copyOf("site", "short");
  clinics.write(`${short}/bundles/read.bin`, clinics.read(short, "bundles/read.bin").subarray(0, 400));
  clinics.pin(short);
  const cut = combine(short);
  assert.match(cut.out, /^Left out: short: the bundle has the wrong length\.$/m);
  assert.deepEqual([cut.status, cut.problem.trim()], [1, "No region could be read, so there is nothing to add up."]);

  const unpinned = copyOf("site", "unpinned");
  clinics.write(
    `${unpinned}/bundles/read.bin`,
    clinics.read(unpinned, "bundles/read.bin").map((byte, i) => (i === 7 ? byte ^ 1 : byte)),
  );
  const region = clinics.json(unpinned, "region.json");
  delete region.bundles.read.bin;
  clinics.write(`${unpinned}/region.json`, region);
  const bare = combine(unpinned);
  assert.match(bare.out, /^Left out: unpinned: The entry of "read" in region\.json has no "bin"/m);
  assert.equal(bare.status, 1);

  // A site that lists regions says which region.json is the right one, and nobody uses another.
  const servers = [await serveSite(clinics.at("site"), 0)];
  mkdirSync(clinics.at("main"));
  servers.push(await serveSite(clinics.at("main"), 0));
  const combineFrom = (sha256) => {
    clinics.write("main/epoch.json", {
      format: "outcome-desk/1",
      regions: [{ id: "eyes", name: "Eye clinics", origin: addressOf(servers[0]), sha256 }],
    });
    return new Promise((resolve) => {
      execFile(
        process.execPath,
        ["kit/desk.mjs", "combine", addressOf(servers[1]), "--question", "read"],
        { env: quiet() },
        (error, out, problem) => resolve({ status: error?.code ?? 0, out, problem }),
      );
    });
  };
  try {
    const unnamed = await combineFrom(undefined);
    assert.deepEqual(
      [unnamed.status, /^Region 1 in epoch\.json has no "sha256"/.test(unnamed.problem)],
      [1, true],
      unnamed.problem,
    );
    const another = await combineFrom(sha256(clinics.read("site/north/desk.json")));
    assert.deepEqual(
      [another.status, /^Left out: \S+: region\.json is not the one that was published\./.test(another.out)],
      [1, true],
      another.out,
    );
    const right = await combineFrom(sha256(clinics.read("site/region.json")));
    assert.deepEqual([right.status, right.out], [0, combine("site").out]);
  } finally {
    for (const server of servers) {
      server.closeAllConnections();
      server.close();
    }
  }
});
