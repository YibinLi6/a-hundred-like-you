// Two programs, written apart from each other: kit/desk.mjs in JavaScript and kit/python/desk.py. Desks of
// both have to make one region. And the example in kit/PROTOCOL.md has to come out the same a third time,
// with nothing but the cryptography that Node brings along.

import assert from "node:assert/strict";
import { execFile, spawnSync } from "node:child_process";
import {
  createCipheriv,
  createECDH,
  createHash,
  createPrivateKey,
  createPublicKey,
  hkdfSync,
  verify,
} from "node:crypto";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { folderReader } from "../../kit/commands/places.mjs";
import { parseCsv } from "../../kit/lib/csv.js";
import { openRegion } from "../../kit/lib/open.js";
import { textOf } from "../../kit/lib/text-file.js";
import { answersFor, tableOf } from "../../sites/main/kit/js/your-file/table.js";
import { findPython, NEEDS_PYTHON } from "../needs.mjs";
import { quiet } from "../programs.mjs";
import { Clinics } from "./clinics.mjs";

const KIT = fileURLToPath(new URL("../../kit/", import.meta.url));
const python = findPython(),
  skip = python ? false : NEEDS_PYTHON;
const PROGRAMS = {
  node: [process.execPath, path.join(KIT, "desk.mjs")],
  python: [python, path.join(KIT, "python", "desk.py")],
};
const env = quiet({ PYTHONDONTWRITEBYTECODE: "1", PYTHONUTF8: "1" });

const home = mkdtempSync(path.join(tmpdir(), "two-programs-"));
after(() => rmSync(home, { recursive: true }));

const at = (...parts) => path.join(home, ...parts);
const json = (...parts) => JSON.parse(readFileSync(at(...parts), "utf8"));
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const write = (file, content) => {
  mkdirSync(path.dirname(at(file)), { recursive: true });
  writeFileSync(
    at(file),
    typeof content === "string" || content instanceof Uint8Array ? content : JSON.stringify(content, null, 1),
  );
};

/** Runs a command of one of the two programs. Returns how it ended, and everything it said. */
const run = (program, ...args) =>
  new Promise((resolve) => {
    const [command, file] = PROGRAMS[program];
    execFile(command, [file, ...args], { cwd: home, env }, (error, out, problem) =>
      resolve({ status: error?.code ?? 0, said: `${out}${problem}` }),
    );
  });

async function must(...command) {
  const { status, said } = await run(...command);
  assert.equal(status, 0, `${command.join(" ")}\n${said}`);
  return said;
}

// Six made-up clinics. The answers and the questions have everything in them that a catalogue can ask for.

const DESKS = { NORTH: "node", SOUTH: "node", WEST: "node", "MIDDLE-2": "python", ISLES: "python", east: "python" };
const SOME = 'a little, or with "help"',
  LEVELS = ["no", SOME, "yes"];
const question = (id, joint, traits, more) => ({
  id: `${id}-${joint}`,
  joint,
  before: `${id} before`,
  after: `${id} after`,
  levels: LEVELS,
  counted: [SOME, "yes"],
  traits,
  ...more,
});
const CATALOGUE = {
  rows: { column: "Kind", keep: ["first"], deskColumn: "Desk" },
  noAnswer: ["9"],
  traits: {
    now: { bins: [...LEVELS, "?"] },
    "now, in two groups": { bins: ["none", "some", "?"], map: { none: ["no"], some: [SOME, "yes"] } },
    lives: {
      bins: ["alone", "not alone", "?"],
      column: "Lives",
      map: { alone: ["1"], "not alone": ["2", "3"], "?": ["4"] },
    },
    conditions: { bins: ["0", "1", "2+"], countOf: ["Heart", "Lungs", "Liver"], equals: "ja" },
  },
  questions: [
    question("walk", "knee", ["now", "conditions", "lives"]),
    question("kneel", "knee", ["now, in two groups"], { leaveOut: ["WE", "ISL"], 10: "a field of our own", 9: 1.0 }),
    question("walk", "hip", ["conditions", "now, in two groups"]),
    question("kneel", "hip", []),
  ],
};
const GROUPS = {
  now: (person, { before: column }) => (LEVELS.includes(person[column]) ? person[column] : "?"),
  "now, in two groups": (person, { before: column }) =>
    ({ no: "none", [SOME]: "some", yes: "some" })[person[column]] ?? "?",
  lives: ({ Lives }) => ({ 1: "alone", 2: "not alone", 3: "not alone" })[Lives] ?? "?",
  conditions: ({ Heart, Lungs, Liver }) =>
    ["0", "1", "2+", "2+"][[Heart, Lungs, Liver].filter((said) => said === "ja").length],
};

const COLUMNS = [
  "Desk",
  "Kind",
  "Lives",
  "Heart",
  "Lungs",
  "Liver",
  "walk before",
  "walk after",
  "kneel before",
  "kneel after",
];
/** Always the same choice for the same words, so this test has no good and bad days. */
const pick = (list, ...words) => list[createHash("sha256").update(words.join()).digest().readUInt32BE() % list.length];
const EVERYBODY = Object.keys(DESKS).flatMap((Desk) =>
  ["knee", "hip"].flatMap((joint) =>
    Array.from({ length: 150 }, (_, i) => {
      const usual = pick(LEVELS, Desk, joint, i); // who does well in one thing mostly does so in others, or desk.mjs would ask whether a column is swapped
      const saying = (column) => {
        if (column === "Kind") return ["first", "first", "again"];
        if (column === "Lives") return ["1", "2", "3", "4", ""];
        return / (before|after)$/.test(column) ? [usual, usual, usual, ...LEVELS, "9", ""] : ["ja", "", "nein"];
      };
      return {
        joint,
        ...Object.fromEntries(
          COLUMNS.map((column) => [column, column === "Desk" ? Desk : pick(saying(column), Desk, joint, i, column)]),
        ),
      };
    }),
  ),
);

function csvOf(desk, joint) {
  const separator = pick([",", ";", "\t"], desk);
  const line = (values) =>
    values.map((value) => (/[",;\t]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value)).join(separator);
  const people = EVERYBODY.filter((person) => person.Desk === desk && person.joint === joint);
  const elsewhere = (person) => ({ ...person, Desk: person.Kind === "first" ? desk : "ELSEWHERE" }); // a row that doesn't count may be another desk's
  const columns = COLUMNS.filter(
    (column) => joint !== "knee" || !column.startsWith("kneel") || !/^(WE|ISL)/.test(desk),
  ); // they are left out, so they need no column for it
  const rows = people.map(elsewhere).map((person) => columns.map((column) => person[column])),
    empty = [columns.map(() => ""), [" "]]; // Excel leaves such lines behind
  return [columns, ...rows.slice(0, 9), ...empty, ...rows.slice(9)].map(line).join("\r\n");
}

/** Every cell of a question's table by name, in the order of the protocol: "no / 2+ / alone / yes". */
const cellsOf = ({ traits, levels }) =>
  [...traits.map((name) => CATALOGUE.traits[name].bins), levels]
    .reduce((cells, bins) => cells.flatMap((cell) => bins.map((bin) => [...cell, bin])), [[]])
    .map((cell) => cell.join(" / "));

/** The direct count: everybody's answers on one heap, as if six clinics had simply handed them over. */
function countDirectly(asked) {
  const cells = Object.fromEntries(cellsOf(asked).map((cell) => [cell, 0]));
  for (const person of EVERYBODY) {
    if (
      person.joint !== asked.joint ||
      person.Kind !== "first" ||
      (asked.leaveOut ?? []).some((start) => person.Desk.startsWith(start))
    )
      continue;
    if (LEVELS.includes(person[asked.after]))
      cells[[...asked.traits.map((name) => GROUPS[name](person, asked)), person[asked.after]].join(" / ")] += 1;
  }
  return cells;
}

const publish = (desk, program, site, ...more) =>
  run(
    program,
    "publish",
    "--private",
    `${desk}/desk.private.json`,
    "--roster",
    "roster.json",
    "--catalogue",
    "catalogue.json",
    "--answers",
    `knee=${desk}/knee.csv`,
    "--answers",
    `hip=${desk}/hip.csv`,
    "--site",
    site,
    ...more,
  );
let listNumber;

/** Takes six desks from their keys to a packed region, each with its own program. */
async function makeRegion() {
  write("catalogue.json", CATALOGUE);
  await Promise.all(
    Object.entries(DESKS).map(async ([desk, program]) => {
      for (const joint of ["knee", "hip"]) write(`${desk}/${joint}.csv`, csvOf(desk, joint));
      await must(program, "keys", "--code", desk, "--name", `Klinik für ${desk}`, "--out", desk);
    }),
  );
  const said = await must(
    "node",
    "roster",
    "--region",
    "both",
    "--name",
    "Desks of two programs",
    "--catalogue",
    "catalogue.json",
    "--out",
    "roster.json",
    ...Object.keys(DESKS).map((desk) => `${desk}/desk.public.json`),
  );
  listNumber = said.match(/^List number: (.+)$/m)[1];
  await Promise.all(
    Object.entries(DESKS).map(async ([desk, program]) => {
      const { status, said: first } = await publish(desk, program, "site");
      assert.equal(status, 1, "the first look writes nothing");
      assert.ok(first.includes(listNumber), `${program} shows another list number, or none:\n${first}`);
      const seen = first.replace(/ +/g, " ");
      for (const line of said.match(/^ +\S+ +([0-9a-f]{4} ){5} *\S.*$/gm))
        assert.ok(seen.includes(line.replace(/ +/g, " ")), `${program} shows a desk in another way than ${line}`);
      const { status: second, said: then } = await publish(desk, program, "site", "--list", listNumber);
      assert.equal(second, 0, then);
    }),
  );
  await must("node", "bundle", "--roster", "roster.json", "--catalogue", "catalogue.json", "--site", "site");
}
if (python) before(makeRegion);

test(
  "three desks by each program make one region, and both programs find the direct count in every cell",
  { skip },
  async () => {
    const { total } = await openRegion(folderReader(at("site")));
    await must("node", "verify", "site");
    assert.match(
      await must("python", "open", "site", "--csv", "totals.csv"),
      /6 desks\. All signatures are right, and all 24 hidden tables are the ones that were signed\./,
    );
    const { columns, rows } = parseCsv(readFileSync(at("totals.csv"), "utf8"));
    for (const asked of CATALOGUE.questions) {
      const direct = countDirectly(asked),
        { counts } = await total(asked.id);
      assert.ok(Object.values(direct).some((people) => people > 0));
      assert.deepEqual(
        Object.fromEntries(cellsOf(asked).map((cell, i) => [cell, counts[i]])),
        direct,
        `desk.mjs, ${asked.id}`,
      );
      const told = rows.filter((row) => row[columns.get("question")] === asked.id);
      const named = told.map((row) => [
        [...asked.traits, "answer"].map((column) => row[columns.get(column)]).join(" / "),
        Number(row[columns.get("people")]),
      ]);
      assert.deepEqual(Object.fromEntries(named), direct, `desk.py, ${asked.id}`);
    }
  },
);

/** Lets everything in region.json fit the files again. Whoever packs a region could do that, but can't sign for a desk. */
function repack(site) {
  const region = json(site, "region.json");
  for (const desk of region.desks) desk.sha256 = sha256(readFileSync(at(site, desk.code.toLowerCase(), "desk.json")));
  for (const [id, hashes] of Object.entries(region.bundles)) {
    const bundle = readFileSync(at(site, "bundles", `${id}.bin`)),
      size = bundle.length / region.desks.length;
    write(
      `${site}/bundles/${id}.json`,
      Object.fromEntries(region.desks.map(({ code }, i) => [code, sha256(bundle.subarray(i * size, (i + 1) * size))])),
    );
    hashes.bin = sha256(bundle);
    hashes.json = sha256(readFileSync(at(site, "bundles", `${id}.json`)));
  }
  write(`${site}/region.json`, region);
}

const CHANGES = {
  "a changed number": {
    change(site) {
      const file = `${site}/bundles/walk-knee.bin`,
        bundle = readFileSync(at(file)),
        place = json(site, "region.json").desks.findIndex(({ code }) => code === "NORTH");
      bundle[(place * bundle.length) / 6 + 7] ^= 1;
      write(file, bundle);
      repack(site);
    },
    node: /PROBLEM +Klinik für NORTH: the table for "walk-knee" is not the one the desk signed\./,
    python: /Stopped\. The table of NORTH for walk-knee is not the one it signed\./,
  },
  "a wrong signature at a desk of the first program": {
    change(site) {
      write(`${site}/south/desk.json`, { ...json(site, "south", "desk.json"), statement: "Somebody else wrote this." });
      repack(site);
    },
    node: /PROBLEM +Klinik für SOUTH: the signature on desk\.json does not fit\./,
    python: /Stopped\. The signature of SOUTH is wrong\. Somebody else changed south\/desk\.json\./,
  },
  "a wrong signature at a desk of the second one": {
    change(site) {
      write(`${site}/isles/desk.json`, {
        ...json(site, "isles", "desk.json"),
        signature: json(site, "east", "desk.json").signature,
      });
      repack(site);
    },
    node: /PROBLEM +Klinik für ISLES: the signature on desk\.json does not fit\./,
    python: /Stopped\. The signature of ISLES is wrong\. Somebody else changed isles\/desk\.json\./,
  },
  "a missing desk": {
    change: (site) => rmSync(at(site, "middle-2"), { recursive: true }),
    node: /PROBLEM +Klinik für MIDDLE-2: middle-2\/desk\.json is not there/,
    python:
      /Stopped\. There is no middle-2\/desk\.json in .*, or it can't be read\. The desk of MIDDLE-2 is missing, and without it nothing cancels\./,
  },
  "a region that somebody packed again without one of its desks": {
    change(site) {
      const region = json(site, "region.json"),
        place = region.desks.findIndex(({ code }) => code === "ISLES");
      region.desks.splice(place, 1);
      write(`${site}/region.json`, region);
      for (const id of Object.keys(region.bundles)) {
        const bundle = readFileSync(at(site, "bundles", `${id}.bin`)),
          size = bundle.length / 6;
        write(
          `${site}/bundles/${id}.bin`,
          Buffer.concat([bundle.subarray(0, place * size), bundle.subarray((place + 1) * size)]),
        );
      }
      repack(site);
    },
    node: /PROBLEM +Klinik für NORTH: desk\.json was signed for another list of desks\./,
    python: /Stopped\. \S+ signed for another list of desks\. Then nothing cancels\./,
  },
};

for (const [name, { change, ...words }] of Object.entries(CHANGES)) {
  test(`both programs refuse ${name}, in plain words`, { skip }, async () => {
    const site = name.replaceAll(" ", "-");
    cpSync(at("site"), at(site), { recursive: true });
    change(site);
    for (const [program, command] of [
      ["node", "verify"],
      ["python", "open"],
    ]) {
      const { status, said } = await run(program, command, site);
      assert.equal(status, 1, said);
      assert.match(said, words[program]);
      assert.doesNotMatch(said, /Traceback|^ {4}at |of 100/m, "no lines from the inside of the program, and no figure");
    }
  });
}

test(
  "a key file that one program has used for an edition is refused by the other at the first look, and the same answers change nothing",
  { skip },
  async () => {
    for (const [desk, first, other] of [
      ["NORTH", "node", "python"],
      ["east", "python", "node"],
    ]) {
      const table = path.join("site", desk.toLowerCase(), "tables", "walk-hip.bin"),
        was = readFileSync(at(table));
      for (const list of [[], ["--list", listNumber]]) {
        const { status, said } = await publish(desk, other, "site", ...list);
        assert.equal(status, 1, said);
        assert.match(
          said,
          /has already published something else under this edition|This key file has published before/,
        );
        assert.doesNotMatch(said, /List number|numbers are the same/, "nobody has to call the others once more");
      }
      assert.match((await publish(desk, first, "site")).said, /You have published just these answers already/);
      assert.equal((await publish(desk, first, "site", "--list", listNumber)).status, 0);
      assert.deepEqual(readFileSync(at(table)), was);
    }
  },
);

test("both programs stop before a desk publishes the same people in a second edition", { skip }, async () => {
  const keys = Object.keys(DESKS).map((desk) => `${desk}/desk.public.json`);
  await must(
    "node",
    "roster",
    "--region",
    "both",
    "--name",
    "The same people",
    "--catalogue",
    "catalogue.json",
    "--out",
    "again.json",
    ...keys,
  );
  await must(
    "node",
    "roster",
    "--region",
    "both-2027",
    "--name",
    "Other people",
    "--catalogue",
    "catalogue.json",
    "--out",
    "later.json",
    ...keys,
  );
  for (const [desk, program] of [
    ["NORTH", "node"],
    ["east", "python"],
  ]) {
    const look = (keyFile, roster, site) =>
      run(
        program,
        "publish",
        "--private",
        keyFile,
        "--roster",
        roster,
        "--catalogue",
        "catalogue.json",
        "--answers",
        `knee=${desk}/knee.csv`,
        "--answers",
        `hip=${desk}/hip.csv`,
        "--site",
        site,
      );
    const unused = `${desk}/unused.private.json`;
    write(unused, { ...json(desk, "desk.private.json"), published: {} });
    for (const [keyFile, site] of [
      [`${desk}/desk.private.json`, "elsewhere"],
      [unused, "site"],
    ]) {
      const { status, said } = await look(keyFile, "again.json", site);
      assert.equal(status, 1, said);
      assert.match(said, /has (already )?published another edition/);
      assert.doesNotMatch(said, /List number/);
    }
    assert.match((await look(unused, "later.json", "site")).said, /List number/, "another id stands for other people");
  }
});

test("both programs stop at a row that counts, but belongs to another desk", { skip }, async () => {
  for (const desk of ["NORTH", "east"]) {
    const lines = csvOf(desk, "knee").split("\r\n"),
      own = lines.find((line) => line.startsWith(desk));
    write(`${desk}/strangers.csv`, [...lines, own.replace(desk, "WEST")].join("\r\n"));
    const { status, said } = await run(
      DESKS[desk],
      "publish",
      "--private",
      `${desk}/desk.private.json`,
      "--roster",
      "roster.json",
      "--catalogue",
      "catalogue.json",
      "--answers",
      `knee=${desk}/strangers.csv`,
      "--answers",
      `hip=${desk}/hip.csv`,
      "--site",
      "site",
    );
    assert.equal(status, 1, said);
    assert.match(said, /1 rows of .* belong to other desks|has rows of another desk than east/);
    assert.doesNotMatch(said, /List number/);
  }
});

test("the desk in Python stops when only some questions say which file they read", { skip }, async () => {
  const {
      questions: [walk],
      ...rest
    } = JSON.parse(CATALOGUE_TEXT),
    mixed = {
      ...rest,
      questions: [
        { ...walk, joint: "knee" },
        { ...walk, id: "sit" },
      ],
    };
  write("mixed/catalogue.json", mixed);
  write("mixed/roster.json", { ...ROSTER, catalogue: sha256(JSON.stringify(mixed)) });
  writeKeys("mixed/desk.private.json", ROSTER.desks[0]);
  write("mixed/knee.csv", blocks("csv")[0]);
  const { status, said } = await run(
    "python",
    "publish",
    "--private",
    "mixed/desk.private.json",
    "--roster",
    "mixed/roster.json",
    "--catalogue",
    "mixed/catalogue.json",
    "--answers",
    "knee=mixed/knee.csv",
    "--site",
    "mixed/site",
  );
  assert.equal(status, 1);
  assert.match(
    said,
    /Stopped\. Some questions have a joint, and some have none\. Those without one would count nobody\./,
  );
});

test(
  "the desk in Python says what to do with a file that it can't take, and shows nothing of what is in it",
  { skip },
  async () => {
    const [, part] = readFileSync(path.join(KIT, "README.md"), "utf8").split("\n## A desk in Python\n");
    assert.match(part.split("\n## ")[0], /The page writes a small `answers\.csv` that this desk can read/);
    const saved = `Before,After\nno,yes\nmüde,no\n`,
      noUtf8 = /is not in UTF-8\. In Excel, choose "CSV UTF-8" when you save it\./;
    write("windows/catalogue.json", CATALOGUE_TEXT);
    write("windows/roster.json", ROSTER_TEXT);
    writeKeys("windows/desk.private.json", ROSTER.desks[0]);
    for (const [name, bytes, why] of [
      ["windows-letters", Buffer.from(saved, "latin1"), noUtf8],
      ["unicode-text", Buffer.from(`\ufeff${saved}`, "utf16le"), noUtf8],
      ["a-title", `Our clinic\n${saved}`, /has no column "After"\./],
      ["a-short-line", `${saved}no\n`, /A line of \S+ is longer or shorter than the first\./],
      ["other-names", saved.replace("After", "Nachher"), /has no column "After"\./],
      ["other-words", saved.replaceAll("no", "nein"), /Too many answers are not in the catalogue\./],
      ["nothing-in-it", ",,\r\n,,\r\n", /nothing-in-it\.csv is empty\./],
    ]) {
      write(`windows/${name}.csv`, bytes);
      const { status, said } = await run(
        "python",
        "publish",
        "--private",
        "windows/desk.private.json",
        "--roster",
        "windows/roster.json",
        "--catalogue",
        "windows/catalogue.json",
        "--answers",
        `windows/${name}.csv`,
        "--site",
        "windows/site",
      );
      assert.equal(status, 1);
      assert.match(said, why);
      assert.match(said, /README\.md says under "A desk in Python" how to get a file that fits\./);
      assert.doesNotMatch(said, /yes|de,no/);
    }
  },
);

test("both programs clean a name in the same way, and refuse one that is too long or empty", { skip }, async () => {
  for (const program of ["node", "python"]) {
    await must(program, "keys", "--code", "N", "--name", " North  Clinic\n", "--out", `names/${program}`);
    assert.equal(json("names", program, "desk.public.json").name, "North Clinic");
    await must(program, "keys", "--code", "N", "--name", "😀".repeat(50), "--out", `names/${program}-50`);
    for (const name of [" ", "x".repeat(101), "😀".repeat(51)]) {
      const { status, said } = await run(
        program,
        "keys",
        "--code",
        "N",
        "--name",
        name,
        "--out",
        `names/${program}-none`,
      );
      assert.equal(status, 1, said);
      assert.match(said, /between 1 and 100 signs/);
    }
  }
  // Signs that take up no room. One program leaves them out, and the other says so. Neither lets one through.
  for (const sign of ["\u200b", "\ufe0f", "\u3164", "\u{e0100}"]) {
    const keys = ["keys", "--code", "N", "--name", `North${sign} Clinic`, "--out"],
      folder = `names/unseen-${sign.codePointAt(0)}`;
    await must("node", ...keys, folder);
    assert.equal(json(folder, "desk.public.json").name, "North Clinic");
    const { status, said } = await run("python", ...keys, "names/python-none");
    assert.equal(status, 1, sign.codePointAt(0).toString(16));
    assert.match(said, /people can see all of them/);
  }
});

test("a clinic can follow the README with Python, and the region is the one that the README shows", { skip }, () => {
  const kit = at("kit"),
    readme = readFileSync(path.join(KIT, "README.md"), "utf8");
  cpSync(KIT, kit, { recursive: true, filter: (file) => !file.startsWith(path.join(KIT, "try")) });
  const [, ...inNode] = [...readme.matchAll(/^```sh\n([\s\S]*?)^```/gm)].flatMap(([, block]) =>
    block.trim().split("\n"),
  );
  const [keys, look, publishing, open] = [...readme.matchAll(/^\$ python (python\/desk\.py .*)$/gm)].map(
    ([, command]) => `"${python}" ${command}`,
  );
  const forNorth = (command) =>
    command.includes("--code NORTH") ? [keys] : command.includes("made-up-north.csv") ? [look, publishing] : [command];
  let number = "";
  const said = [...inNode.flatMap(forNorth), open].map((command) => {
    const { status, stdout, stderr } = spawnSync(command.replace("LIST NUMBER", number), {
      cwd: kit,
      env,
      shell: true,
      encoding: "utf8",
    });
    assert.equal(status, command === look ? 1 : 0, `${command}\n${stdout}${stderr}`);
    number = stdout.match(/^List number: (.+)$/m)?.[1].trim() ?? number;
    return stdout;
  });
  const [shown] = readme.match(/^  everyone .*\n.*$/m);
  assert.ok(said.at(-2).includes(shown), said.at(-2));
  const [, share, some, people] = shown.match(/(\d+) of 100 +(\d+) of (\d+) people/);
  assert.match(said.at(-1), new RegExp(`^  read +${share} of 100 +${some} of ${people} people$`, "m"));
});

test("the second program adds the noise that was agreed, and the same noise every time", { skip }, async () => {
  const region = {
    format: "outcome-desk/1",
    id: "a",
    name: "A",
    epoch: "e",
    catalogue: "c",
    noise: 5,
    desks: Array.from({ length: 6 }, (_, i) => ({ code: `D${i}`, name: "D", agree: "a", sign: "s" })),
  };
  const code =
    "import json, sys; sys.path.insert(0, sys.argv[1]); import desk; print(json.dumps(desk.noise(20_000, 'walk', json.loads(sys.argv[2]), bytes(32))))";
  const draw = () =>
    new Promise((resolve, reject) => {
      execFile(python, ["-c", code, path.join(KIT, "python"), JSON.stringify(region)], { env }, (error, out) =>
        error ? reject(error) : resolve(JSON.parse(out)),
      );
    });
  const [once, twice] = await Promise.all([draw(), draw()]);
  assert.deepEqual(once, twice);
  const mean = once.reduce((sum, people) => sum + people, 0) / once.length;
  const variance = once.reduce((sum, people) => sum + (people - mean) ** 2, 0) / once.length;
  assert.ok(Math.abs(mean) < 0.05, `on average nobody is added, and here it is ${mean}`);
  assert.ok(
    Math.abs(Math.sqrt(variance * 6) - 5) < 0.1,
    `six shares together make a noise of ${Math.sqrt(variance * 6)}`,
  );
});

test(
  "the desk in Python opens a region in which other desks give blurred figures of their own",
  { skip },
  async (t) => {
    const clinics = new Clinics().publishAll({ noise: 5, "own-figures": true }),
      site = clinics.at("site");
    t.after(clinics.remove);
    assert.ok(clinics.json("site/north/own.json").figures.read.giveOrTake > 0);
    assert.match(
      await must("python", "open", site, "--csv", "noisy.csv"),
      /3 desks\. All signatures are right, and all 9 hidden tables are the ones that were signed\./,
    );
    const { columns, rows } = parseCsv(readFileSync(at("noisy.csv"), "utf8")),
      { total } = await openRegion(folderReader(site));
    const peopleIn = (id) =>
      rows.filter((row) => row[columns.get("question")] === id).map((row) => Number(row[columns.get("people")]));
    for (const id of ["read", "steps", "infection"]) assert.deepEqual(peopleIn(id), [...(await total(id)).counts], id);
  },
);

// The example in the protocol. Everything that goes in is read from the document, and so is what has to come out.

const PROTOCOL = readFileSync(path.join(KIT, "PROTOCOL.md"), "utf8");
const EXAMPLE = PROTOCOL.slice(PROTOCOL.indexOf("## An example to recompute"));
const blocks = (language) =>
  [...EXAMPLE.matchAll(new RegExp(`^\`\`\`${language}\\n([\\s\\S]*?\\n)\`\`\``, "gm"))].map(([, text]) => text);
const [CATALOGUE_TEXT, ROSTER_TEXT, OWN_TEXT, DESK_TEXT] = blocks("json");
const ROSTER = JSON.parse(ROSTER_TEXT),
  SIGNED = JSON.parse(DESK_TEXT);
const CODES = ["NORTH", "SOUTH", "WEST"];
/** The two tables with a line for each clinic: what it counted, and what it publishes. */
const [COUNTS, HIDDEN] = [0, 1].map((i) =>
  Object.fromEntries(
    CODES.map((code) => [
      code,
      [...EXAMPLE.matchAll(new RegExp(`^\\| ${code} \\|(.*)\\|$`, "gm"))][i][1].split("|").map(Number),
    ]),
  ),
);
const numberOf = (code, use) => sha256(`outcome-desk/1 test key ${code} ${use}`);
const [PKCS_START, PKCS_MIDDLE] = [
  "308187020100301306072a8648ce3d020106082a8648ce3d030107046d306b0201010420",
  "a144034200",
];

function keyPair(code, use) {
  const pair = createECDH("prime256v1");
  pair.setPrivateKey(numberOf(code, use), "hex");
  const point = pair.getPublicKey(),
    pkcs8 = Buffer.concat([
      Buffer.from(PKCS_START, "hex"),
      pair.getPrivateKey(),
      Buffer.from(PKCS_MIDDLE, "hex"),
      point,
    ]);
  return { pair, pkcs8, texts: { public: point.toString("base64url"), private: pkcs8.toString("base64url") } };
}
const isThere = (value, what) =>
  assert.ok(EXAMPLE.includes(value), `${what} is ${value}, but the document has something else`);

test("every value of the example in the protocol comes out the same with nothing but Node's own cryptography", () => {
  const compact = JSON.stringify(JSON.parse(CATALOGUE_TEXT)),
    roster = sha256(JSON.stringify(ROSTER));
  isThere(`\n${compact}\n`, "the catalogue without spaces");
  isThere(`\n${sha256(compact)}\n`, "its hash");
  assert.equal(ROSTER.catalogue, sha256(compact));
  isThere(`\n${roster}\n`, "the roster hash");
  isThere(`list number is \`${roster.slice(0, 40).match(/.{4}/g).join(" ")}\``, "the list number");
  const [north] = ROSTER.desks;
  isThere(
    `fingerprint of NORTH is\n\`${sha256(`${north.agree}.${north.sign}`).slice(0, 20).match(/.{4}/g).join(" ")}\``,
    "NORTH's fingerprint",
  );
  for (const text of [PKCS_START, PKCS_MIDDLE]) isThere(`\`${text}\``, "a part of a private key");
  isThere(
    `\nall ${keyPair("NORTH", "agree").pkcs8.length} bytes is\n\`${sha256(keyPair("NORTH", "agree").pkcs8)}\``,
    "the hash of a private key",
  );
  for (const { code, agree, sign } of ROSTER.desks) {
    for (const [use, listed] of Object.entries({ agree, sign })) {
      isThere(`${`${code} ${use}`.padEnd(12)} ${numberOf(code, use)}\n`, "a private number");
      assert.equal(keyPair(code, use).texts.public, listed, `the public key of ${code} to ${use}`);
    }
  }

  const tables = structuredClone(COUNTS);
  for (const [first, second] of [
    ["NORTH", "SOUTH"],
    ["NORTH", "WEST"],
    ["SOUTH", "WEST"],
  ]) {
    const secret = keyPair(first, "agree").pair.computeSecret(keyPair(second, "agree").pair.getPublicKey());
    const info = `outcome-desk/1|hide|${roster}|walk|${first}|${second}`,
      key = Buffer.from(hkdfSync("sha256", secret, ROSTER.epoch, info, 32));
    const bytes = createCipheriv("aes-256-ctr", key, Buffer.alloc(16)).update(Buffer.alloc(12)),
      numbers = COUNTS[first].map((_, cell) => bytes.readUInt16LE(2 * cell));
    isThere(
      `${first} and ${second}\n  secret   ${secret.toString("hex")}\n  info     ${info}\n  key      ${key.toString("hex")}\n  bytes    ${bytes.toString("hex")}\n  numbers  ${numbers.join(" ")}\n`,
      `what ${first} and ${second} share`,
    );
    numbers.forEach((number, cell) => {
      tables[first][cell] = (tables[first][cell] + number) % 65_536;
      tables[second][cell] = (tables[second][cell] - number + 65_536) % 65_536;
    });
  }
  assert.deepEqual(tables, HIDDEN);
  for (const code of CODES) {
    const bytes = Buffer.from(Uint8Array.from(tables[code].flatMap((number) => [number % 256, number >> 8])));
    isThere(`${code}\n  bytes  ${bytes.toString("hex")}\n  hash   ${sha256(bytes)}\n`, `the table of ${code}`);
    if (code === "NORTH") assert.equal(SIGNED.tables.walk, sha256(bytes));
  }
  const sum = CODES.reduce(
    (so_far, code) => so_far.map((people, cell) => (people + tables[code][cell]) % 65_536),
    [0, 0, 0, 0, 0, 0],
  );
  assert.deepEqual(
    sum,
    CODES.reduce((soFar, code) => soFar.map((people, cell) => people + COUNTS[code][cell]), [0, 0, 0, 0, 0, 0]),
  );
  isThere(`\n${sum.join(" ")}\n`, "the total");
  const people = sum.reduce((all, some) => all + some),
    yes = sum[1] + sum[3] + sum[5];
  isThere(
    `These are ${people} people. ${yes} of them said yes after the operation, and that is ${Math.round((100 * yes) / people)} of 100.`,
    "the end",
  );
});

test("NORTH's signature in the protocol fits, and covers what the protocol says", () => {
  isThere(`\`${sha256(OWN_TEXT)}\``, "the hash of own.json");
  isThere(`has ${Buffer.byteLength(OWN_TEXT)} bytes`, "the length of own.json");
  assert.equal(SIGNED.own, sha256(OWN_TEXT));
  assert.equal(SIGNED.roster, sha256(JSON.stringify(ROSTER)));
  const { signature, ...rest } = SIGNED,
    text = JSON.stringify(rest);
  isThere(`\n${sha256(text)}\n`, "the hash of what is signed");
  isThere(`has ${Buffer.byteLength(text)} bytes and this hash`, "the length of what is signed");
  const key = createPublicKey(createPrivateKey({ key: keyPair("NORTH", "sign").pkcs8, format: "der", type: "pkcs8" }));
  const fits = (said) =>
    verify("sha256", Buffer.from(said), { key, dsaEncoding: "ieee-p1363" }, Buffer.from(signature, "base64url"));
  assert.equal(fits(text), true);
  assert.equal(fits(text.replace("North Clinic counted", "Nobody counted")), false);
});

/** The private file of a clinic in the example. */
function writeKeys(file, { code, name }) {
  const [agree, sign] = ["agree", "sign"].map((use) => keyPair(code, use).texts);
  write(file, {
    format: "outcome-desk/1",
    keep: "A test.",
    code,
    name,
    agree,
    sign,
    noise: Buffer.alloc(32).toString("base64url"),
    published: {},
  });
}

test(
  "both programs stop when a desk has more than its share in one cell, because a total can start again at 0",
  { skip },
  async () => {
    write("large/catalogue.json", CATALOGUE_TEXT);
    writeKeys("large/desk.private.json", ROSTER.desks[0]);
    for (const [noise, room, share] of [
      [0, "49,151", 16_383],
      [100, "48,151", 16_050],
    ]) {
      write(`large/roster-${noise}.json`, { ...ROSTER, noise });
      const look = (program, people, ...more) => {
        write(`large/${people}.csv`, `Before,After\nyes,no\nno,no${"\nno,yes".repeat(people)}`);
        return run(
          program,
          "publish",
          "--private",
          "large/desk.private.json",
          "--roster",
          `large/roster-${noise}.json`,
          "--catalogue",
          "large/catalogue.json",
          "--answers",
          `large/${people}.csv`,
          "--site",
          "large/site",
          ...more,
        );
      };
      for (const program of ["node", "python"]) {
        assert.match((await look(program, share)).said, /List number/, `three desks share ${room}`);
        const { said } = await look(program, share + 1);
        const [people, most] = [share + 1, share].map((number) => number.toLocaleString("en-GB"));
        assert.match(
          said,
          new RegExp(`\\b${people} people[^]* ${most}\\b[^]*nobody would notice[^]*\\s${room} people`),
        );
        assert.doesNotMatch(said, /List number/);
        assert.match((await look(program, share + 1, "--accept-large")).said, /List number/);
      }
    }
  },
);

test(
  "the kit page makes a file for the desk in Python out of one with a title, other words, Windows letters and sums",
  { skip },
  async () => {
    const people = blocks("csv")[0]
        .trim()
        .split("\n")
        .slice(1)
        .map((line) => line.split(",")),
      say = { yes: "schön", no: "nein", "": "" };
    const messy = [
      "Umfrage 2026;;",
      "Name;Vorher;Nachher",
      ...people.map(([was, is], i) => `Person ${i};${say[was]};${say[is]}`),
      "Summe;7;7",
    ].join("\r\n");
    const answers = { schön: "yes", nein: "no" },
      words = { columns: { Before: "Vorher", After: "Nachher" }, answers: { Before: answers, After: answers } };
    write(
      "page/answers.csv",
      answersFor(JSON.parse(CATALOGUE_TEXT), tableOf(textOf(Buffer.from(messy, "latin1")).text), words),
    );
    write("page/catalogue.json", CATALOGUE_TEXT);
    write("page/roster.json", ROSTER_TEXT);
    writeKeys("page/desk.private.json", ROSTER.desks[0]);
    await must(
      "python",
      "publish",
      "--private",
      "page/desk.private.json",
      "--roster",
      "page/roster.json",
      "--catalogue",
      "page/catalogue.json",
      "--answers",
      "page/answers.csv",
      "--site",
      "page/site",
      "--list",
      sha256(JSON.stringify(ROSTER)).slice(0, 40),
    );
    assert.equal(sha256(readFileSync(at("page/site/north/tables/walk.bin"))), SIGNED.tables.walk);
  },
);

for (const [program, missing] of [
  ["node", false],
  ["python", skip],
]) {
  test(
    `${path.basename(PROGRAMS[program][1])} writes the files of the example byte by byte`,
    { skip: missing },
    async () => {
      const from = `example-${program}`,
        answers = ["no", "yes", "?"].flatMap((was) => ["no", "yes"].map((is) => [was.replace("?", ""), is]));
      write(`${from}/catalogue.json`, CATALOGUE_TEXT);
      write(`${from}/roster.json`, ROSTER_TEXT);
      const number = sha256(JSON.stringify(ROSTER)).slice(0, 40);
      for (const desk of ROSTER.desks) {
        const { code } = desk,
          file = `${from}/${code}/desk.private.json`;
        writeKeys(file, desk);
        const rows = COUNTS[code].flatMap((people, cell) => Array(people).fill(answers[cell].join()));
        write(`${from}/${code}.csv`, code === "NORTH" ? blocks("csv")[0] : ["Before,After", ...rows].join("\n"));
        const typed = `  ${desk.name} counted its own  answers\nand published this desk. `; // both make one line of it
        await must(
          program,
          "publish",
          "--private",
          file,
          "--roster",
          `${from}/roster.json`,
          "--catalogue",
          `${from}/catalogue.json`,
          "--answers",
          `${from}/${code}.csv`,
          "--site",
          `${from}/site`,
          "--list",
          number,
          "--statement",
          typed,
        );
        const table = readFileSync(at(from, "site", code.toLowerCase(), "tables", "walk.bin"));
        assert.deepEqual(
          HIDDEN[code],
          HIDDEN[code].map((_, cell) => table.readUInt16LE(2 * cell)),
          code,
        );
        assert.equal(table.length, 12);
      }
      const folder = at(from, "site", "north"),
        withoutSignature = (text) => text.replace(/"signature": ".*"/, "");
      assert.equal(readFileSync(path.join(folder, "own.json"), "utf8"), OWN_TEXT);
      assert.equal(withoutSignature(readFileSync(path.join(folder, "desk.json"), "utf8")), withoutSignature(DESK_TEXT));
    },
  );
}
