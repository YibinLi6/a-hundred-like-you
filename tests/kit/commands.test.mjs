// The kit's commands on three made-up clinics: what works, and what they refuse and why.

import assert from "node:assert/strict";
import { chmodSync, cpSync, existsSync, readdirSync, statSync } from "node:fs";
import { after, before, test } from "node:test";
import { writeWhole } from "../../kit/commands/files.mjs";
import { catalogueHash } from "../../kit/lib/catalogue.js";
import { makeDesk } from "../../kit/lib/key-files.js";
import { CLINICS, Clinics } from "./clinics.mjs";

let clinics;
before(() => {
  clinics = new Clinics().publishAll();
});
after(() => clinics.remove());

/** A command that has to fail with a message a person can act on, and without a stack trace. */
function refuses(args, message) {
  const { status, problem } = clinics.run(...args);
  assert.equal(status, 1, `${args[0]} should have refused`);
  assert.match(problem, message);
  assert.doesNotMatch(problem, /\n\s+at |node:internal/);
}

const answersOf = (clinic) => clinics.read(clinic, "answers.csv").toString();

test("a published region holds what the README says, and nothing private", () => {
  const files = readdirSync(clinics.at("site"), { recursive: true }).map((file) => file.replaceAll("\\", "/"));
  for (const file of [
    "region.json",
    "catalogue.json",
    "bundles/read.bin",
    "bundles/read.json",
    "north/desk.json",
    "north/own.json",
    "north/tables/infection.bin",
  ]) {
    assert.ok(files.includes(file), `${file} is there`);
  }
  assert.deepEqual(
    files.filter((file) => /private/.test(file)),
    [],
  );
  const { agree, sign, noise } = clinics.json("north/desk.private.json");
  for (const file of files.filter((name) => /\.json$/.test(name))) {
    const text = clinics.read("site", file).toString();
    for (const secret of [agree.private, sign.private, noise])
      assert.ok(!text.includes(secret), `${file} holds no secret`);
  }
});

test("publishing the same answers again changes nothing", () => {
  const files = readdirSync(clinics.at("site/north"), { recursive: true }).filter((file) => /\./.test(file));
  const earlier = files.map((file) => clinics.read("site/north", file));
  clinics.must(...clinics.publishing("north"));
  files.forEach((file, i) => assert.deepEqual(clinics.read("site/north", file), earlier[i], file));
  refuses(
    clinics.publishing("north", { list: null }),
    /^You have published just these answers already, with this list\. Nothing new is written\./,
  );
  assert.match(clinics.must("verify", "site"), /Everything that can be checked from outside is in order/);
});

test("other answers under the same edition are refused, and nothing is written", () => {
  const [headings, ...rows] = answersOf("north").split("\n");
  clinics.write("north/one-less.csv", [headings, ...rows.slice(1)].join("\n"));
  refuses(
    clinics.publishing("north", { answers: "north/one-less.csv", site: "elsewhere" }),
    /has already published something else under this edition.*Ask for a new roster/s,
  );
  refuses(
    clinics.publishing("north", { answers: "north/one-less.csv", site: "elsewhere", list: null }),
    /^north clinic has already published something else/,
  ); // before anybody makes a call
  assert.throws(() => readdirSync(clinics.at("elsewhere")), "no file of the refused edition");
  assert.match(clinics.must("verify", "site"), /in order/);
});

test("two runs at the same moment can't publish different answers under one edition", async () => {
  clinics.roster("both.json");
  // So many rows that both have read the note in the private file long before either writes to it.
  const [headings, ...rows] = answersOf("north").trim().split("\n"),
    many = Array.from({ length: 30_000 }, (_, i) => rows[i % rows.length]);
  clinics.write("north/all.csv", [headings, ...many].join("\n"));
  clinics.write(
    "north/all-but-one.csv",
    [
      headings,
      ...many.toSpliced(
        many.findIndex((row) => row.includes("first eye")),
        1,
      ),
    ].join("\n"),
  );
  const runs = await Promise.all(
    ["all", "all-but-one"].map((name) =>
      clinics.start(
        ...clinics.publishing("north", {
          roster: "both.json",
          site: `both-${name}`,
          answers: `north/${name}.csv`,
          "accept-large": true,
        }),
      ),
    ),
  );
  assert.deepEqual(runs.map(({ status }) => status).sort(), [0, 1], "one goes through and the other doesn't");
  assert.match(
    runs.find(({ status }) => status === 1).problem,
    /has already published something else under this edition|is running right now/,
  );
  assert.equal(["all", "all-but-one"].filter((name) => existsSync(clinics.at(`both-${name}`))).length, 1);
  assert.deepEqual(
    readdirSync(clinics.at(clinics.keysOf("north", "both.json"))).filter((file) => file.endsWith(".lock")),
    [],
  );

  // A run that was cut off at the wrong moment leaves its lock behind. The next one says what to do.
  clinics.write("north/desk.private.json.lock", "");
  refuses(
    clinics.publishing("north"),
    /^Another "publish" with this key file is running right now\..*delete north.desk\.private\.json\.lock/s,
  );
  clinics.drop("north/desk.private.json.lock");
  clinics.must(...clinics.publishing("north"));
});

test("a file that can't be written is named, and no draft of it stays behind", () => {
  clinics.keys("locked");
  const roster = (out) => [
    "roster",
    "--region",
    "eyes",
    "--name",
    "Eyes",
    "--catalogue",
    "catalogue.json",
    "--out",
    out,
    ...CLINICS.map((clinic) => `${clinic}/desk.public.json`),
  ];
  refuses(
    ["keys", "--code", "EAST", "--name", "east clinic", "--out", "catalogue.json"],
    /^catalogue\.json.desk\.private\.json can't be written \(E[A-Z]+\)/,
  );
  refuses(roster("locked"), /^locked can't be written \(E[A-Z]+\)/); // it is a folder
  assert.deepEqual(
    readdirSync(clinics.home).filter((file) => file.endsWith(".new")),
    [],
  );
});

test(
  "a private file that can't be replaced leaves no copy of the keys behind",
  { skip: process.platform === "win32" ? false : "only Windows won't replace a file that is read-only" },
  () => {
    clinics.roster("read-only.json");
    const keys = clinics.keysOf("north", "read-only.json");
    chmodSync(clinics.at(keys, "desk.private.json"), 0o444);
    try {
      refuses(
        clinics.publishing("north", { roster: "read-only.json", site: "read-only" }),
        /^keys-read-only\.json.north.desk\.private\.json can't be written \(EPERM\)/,
      );
      assert.deepEqual(
        readdirSync(clinics.at(keys)).filter((file) => /private/.test(file)),
        ["desk.private.json"],
      );
      assert.throws(() => readdirSync(clinics.at("read-only")), "without the note, nothing is published");
    } finally {
      chmodSync(clinics.at(keys, "desk.private.json"), 0o600);
    }
  },
);

test("a file is written whole, or stays as it was", async () => {
  clinics.write("whole.txt", "the old one");
  const cutOff = async function* () {
    yield "half of the new one";
    throw new Error("the computer stopped");
  };
  await assert.rejects(writeWhole(clinics.at("whole.txt"), cutOff()), /the computer stopped/);
  assert.equal(clinics.read("whole.txt").toString(), "the old one");
  assert.deepEqual(
    readdirSync(clinics.home).filter((file) => file.endsWith(".new")),
    [],
  );
});

test(
  "nobody else on the computer can read a private key file",
  { skip: process.platform === "win32" ? "on Windows a file has the rights of its folder" : false },
  () => {
    const mayRead = () => (statSync(clinics.at("alone/desk.private.json")).mode & 0o777).toString(8);
    clinics.must("keys", "--code", "NORTH", "--name", "north clinic", "--out", "alone");
    assert.equal(mayRead(), "600", "as it was made");
    const files = ["alone", "south", "west"].map((clinic) => `${clinic}/desk.public.json`);
    clinics.must(
      "roster",
      "--region",
      "eyes",
      "--name",
      "Eye clinics",
      "--catalogue",
      "catalogue.json",
      "--out",
      "alone.json",
      ...files,
    );
    clinics.must(
      ...clinics.publishing("north", { private: "alone/desk.private.json", roster: "alone.json", site: "alone-site" }),
    );
    assert.equal(mayRead(), "600", "with the note of what was published");
  },
);

test("the same answers under a new edition give other tables", () => {
  clinics.roster("next.json");
  clinics.must(...clinics.publishing("north", { roster: "next.json", site: "next" }));
  assert.notDeepEqual(clinics.read("next/north/tables/read.bin"), clinics.read("site/north/tables/read.bin"));
});

test("another catalogue is refused, even under the edition's own name", () => {
  const catalogue = clinics.json("catalogue.json");
  catalogue.questions[0].traits.reverse();
  clinics.write("other-catalogue.json", catalogue);
  refuses(clinics.publishing("north", { catalogue: "other-catalogue.json" }), /not the catalogue the region agreed on/);

  // Somebody makes a roster that keeps the edition's name but has the other catalogue.
  clinics.must(
    "roster",
    "--region",
    "eyes",
    "--name",
    "Eye clinics",
    "--catalogue",
    "other-catalogue.json",
    "--out",
    "forged.json",
    ...CLINICS.map((clinic) => `${clinic}/desk.public.json`),
  );
  clinics.write("forged.json", { ...clinics.json("forged.json"), epoch: clinics.json("roster.json").epoch });
  refuses(
    clinics.publishing("north", { catalogue: "other-catalogue.json", roster: "forged.json" }),
    /already published something else under this edition/,
  );
});

test("a roster with somebody else's key in it is refused", async () => {
  const roster = clinics.json("roster.json");
  roster.desks[0].agree = (await makeDesk({ code: "NORTH", name: "north clinic" })).shared.agree;
  clinics.write("swapped.json", roster);
  refuses(
    clinics.publishing("north", { roster: "swapped.json" }),
    /other keys for NORTH than your private file.*Do not publish/s,
  );
  roster.desks[0] = (await makeDesk({ code: "EAST", name: "east clinic" })).shared;
  clinics.write("without.json", roster);
  refuses(clinics.publishing("north", { roster: "without.json" }), /is not in this roster/);
});

test("nobody publishes before the desks have compared the list number", () => {
  clinics.roster("first.json");
  const { problem } = clinics.run(
    ...clinics.publishing("north", { roster: "first.json", list: null, site: "unasked" }),
  );
  assert.match(problem, /^Nothing is published yet\. First make sure that every desk has the same list/);
  assert.match(problem, /SOUTH +([0-9a-f]{4} ){5} south clinic/);
  assert.match(problem, /Totals: +exact, without noise/);
  const [, shown] = problem.match(/--list "([0-9a-f ]{49})"/);
  assert.equal(shown.replaceAll(" ", ""), clinics.listNumber("first.json"));
  clinics.must(...clinics.publishing("north", { roster: "first.json", list: shown.toUpperCase(), site: "asked" }));

  // One clinic is given a list in which the keys of all the others are false.
  for (const name of ["false-south", "false-west"])
    clinics.must("keys", "--code", name.slice(6).toUpperCase(), "--name", `${name.slice(6)} clinic`, "--out", name);
  const roster = clinics.json("roster.json");
  roster.desks = roster.desks.map((desk) =>
    desk.code === "NORTH" ? desk : { ...desk, ...clinics.json(`false-${desk.code.toLowerCase()}`, "desk.public.json") },
  );
  clinics.write("false.json", roster);
  refuses(
    clinics.publishing("north", { roster: "false.json", site: "unasked", list: clinics.listNumber("roster.json") }),
    /another list number than the one you gave.*Do not publish/s,
  );
  assert.throws(() => readdirSync(clinics.at("unasked")), "not a single file left the desk");
});

test("a desk does not publish behind a list that can't hide it", () => {
  const roster = clinics.json("roster.json");
  const north = roster.desks.find(({ code }) => code === "NORTH");
  const tooFew = { ...roster, desks: [north, roster.desks.find(({ code }) => code === "SOUTH")] };
  const twice = { ...roster, desks: [north, north, north] };
  for (const [name, list, expected] of [
    ["few", tooFew, /at least 3 desks, and this list has 2/],
    ["twice", twice, /north clinic \(NORTH\) and north clinic \(NORTH\) have the same code/],
  ]) {
    clinics.write(`${name}.json`, list);
    refuses(clinics.publishing("north", { roster: `${name}.json`, site: `${name}-site` }), expected);
    assert.throws(() => readdirSync(clinics.at(`${name}-site`)), "not a single file left the desk");
  }
});

test("a private key file never gets into the site", () => {
  cpSync(clinics.at("north/desk.private.json"), clinics.at("site/north/desk.private.json"));
  refuses(
    clinics.publishing("north", { private: "site/north/desk.private.json" }),
    /lies inside site, the folder that gets published/,
  );
  refuses(clinics.bundling(), /looks like a private key file/);
  clinics.must(...clinics.publishing("north")); // the clinic's real file still works
  clinics.drop("site/north/desk.private.json");
  // Nor does a copy of it, whether an editor made it or this kit, when the computer stopped in between.
  for (const name of [
    "desk.private.json",
    "desk.private.json~",
    "desk.private.json.bak",
    "desk.private.json.1234.new",
  ]) {
    clinics.write(`site/north/${name}`, "");
    refuses(clinics.bundling(), /Take it out of the folder/);
    clinics.drop(`site/north/${name}`);
  }
  clinics.must(...clinics.bundling());
});

test("what a desk says about itself is one line that everybody can read", () => {
  clinics.roster("told.json");
  clinics.must(
    ...clinics.publishing("north", {
      roster: "told.json",
      site: "told",
      statement: "The clinic\n runs this desk\u200b itself. ",
    }),
  );
  assert.equal(clinics.json("told/north/desk.json").statement, "The clinic runs this desk itself.");
});

test("a private key file that is not whole is refused, and so is the one to share", () => {
  const secret = clinics.json("north/desk.private.json");
  const damaged = { ...secret, agree: { ...secret.agree, private: undefined } };
  for (const file of [
    damaged,
    { ...secret, noise: "short" },
    { ...secret, published: null },
    { ...secret, code: "NORTH/.." },
  ]) {
    clinics.write("damaged.json", file);
    refuses(
      clinics.publishing("north", { private: "damaged.json" }),
      /^damaged\.json is damaged\. It has to be just as "keys" and "publish" left it/,
    );
  }
  refuses(
    clinics.publishing("north", { private: "north/desk.public.json" }),
    /is the shared key file\. Give --private the desk\.private\.json/,
  );
});

test("answers that belong to another desk are refused", () => {
  refuses(
    clinics.publishing("north", { answers: "south/answers.csv" }),
    /rows of answers\.csv belong to other desks, such as "SOUTH"/,
  );
});

test("the same answers given twice are refused, because everybody would count twice", () => {
  clinics.write("north/copy.csv", answersOf("north"));
  for (const again of ["north/answers.csv", "north/copy.csv"]) {
    refuses(
      [...clinics.publishing("north", { list: null }), "--answers", again],
      new RegExp(`^${again} holds the same answers as north/answers\\.csv, so everybody in it would count twice\\.`),
    );
  }
  // Two files for two years are fine, and so is one that is still empty.
  const [headings, ...rows] = answersOf("north").trim().split("\n");
  for (const [name, some] of [
    ["first", rows.slice(0, 90)],
    ["second", rows.slice(90)],
    ["none", []],
    ["none-either", []],
  ])
    clinics.write(`north/${name}.csv`, [headings, ...some].join("\n"));
  const { out } = clinics.run(
    ...clinics.publishing("north", { list: null, answers: "north/first.csv" }),
    ...["second", "none", "none-either"].flatMap((name) => ["--answers", `north/${name}.csv`]),
  );
  assert.match(out, /first\.csv: 90 rows.*second\.csv: 50 rows.*none-either\.csv: 0 rows/s);
});

test("files a spreadsheet saves count the same, and broken ones are explained", () => {
  clinics.roster("spreadsheet.json");
  const publish = (answers) => clinics.publishing("west", { roster: "spreadsheet.json", site: "spreadsheet", answers });
  clinics.write("west/excel.csv", `\ufeff${answersOf("west").replaceAll("\n", "\r\n")}`);
  assert.doesNotMatch(clinics.must(...publish("west/answers.csv")), /separated by/);
  clinics.must(...publish("west/excel.csv")); // other counts would be refused as a change
  for (const [name, sign] of [
    ["semicolons", ";"],
    ["tabs", "\t"],
  ]) {
    clinics.write(
      `west/${name}.csv`,
      `\ufeff${answersOf("west").replace(/"[^"]*"|,/g, (part) => (part === "," ? sign : part))}`,
    );
    assert.match(
      clinics.must(...publish(`west/${name}.csv`)),
      new RegExp(`${name}\\.csv: \\d+ rows.*\\n +Its values are separated by ${name}\\.`),
    );
  }

  clinics.write("west/short.csv", answersOf("west").replace(/,No\n/, "\n"));
  refuses(publish("west/short.csv"), /Row \d+ of the CSV has 10 values, but the first line names 11 columns/);
  clinics.write("west/twice.csv", answersOf("west").replace("Steps after", "Reading after"));
  refuses(publish("west/twice.csv"), /twice\.csv has more than one column "Reading after"/);
  clinics.write("west/book.csv", "PK\x03\x04 ... xl/workbook.xml");
  refuses(
    publish("west/book.csv"),
    /^west\/book\.csv: This is an Excel workbook, not a CSV\. Open it in Excel, choose "Save as", then CSV, and use that file\.\n$/,
  );
  clinics.write("west/empty.csv", "");
  refuses(publish("west/empty.csv"), /The CSV is empty/);
  refuses(publish("west/nowhere.csv"), /The file with the answers is not there/);
});

test("a desk hears of answers that are not in the catalogue before anything is written", () => {
  clinics.roster("spelling.json");
  const publish = (answers, changes) =>
    clinics.publishing("north", { roster: "spelling.json", site: "spelling", answers, ...changes });
  const readSecret = () => clinics.read(clinics.keysOf("north", "spelling.json"), "desk.private.json"),
    secret = readSecret();
  const nothingIsWritten = () => {
    assert.throws(() => readdirSync(clinics.at("spelling")), "no file for the site");
    assert.deepEqual(readSecret(), secret, "and no note that something was published");
  };
  // In the column "Reading after", the third from the end, some answers get a capital letter.
  const spell = (file, most) => {
    let left = most;
    clinics.write(
      file,
      answersOf("north").replace(/,with a little difficulty(,[^,]*,[^,]*)$/gm, (all, rest) =>
        (left -= 1) >= 0 ? `,With a little difficulty${rest}` : all,
      ),
    );
  };
  spell("north/few.csv", 4);
  const { status, out, problem } = clinics.run(...publish("north/few.csv", { list: null }));
  assert.equal(status, 1);
  assert.match(
    out,
    /few\.csv: 140 rows, 106 of them to be counted\n.*\n +"Reading after": [2-4] of 104 answers are not in the catalogue, such as "With a little difficulty"\. Is that meant to be "with a little difficulty"\? They count as no answer\.\n/,
  );
  assert.match(problem, /^Nothing is published yet\. First make sure that every desk has the same list/);
  nothingIsWritten();

  spell("north/many.csv", Infinity);
  for (const list of [null, clinics.listNumber("spelling.json")]) {
    refuses(
      publish("north/many.csv", { list }),
      /^Nothing is published, because too many.*many\.csv:\n +"Reading after": 22 of 104 answers are not in the catalogue, such as "With a little difficulty"\. Is that meant to be "with a little difficulty"\?\n +The catalogue has "not at all", .* and "easily"\.\n.*--accept-unknown$/ms,
    );
    nothingIsWritten();
  }
  const illnesses = /(?<=^NORTH,[^,]*,("[^"]*"|[^,]*)),(Yes|No),(Yes|No),(Yes|No),/gm;
  clinics.write(
    "north/letters.csv",
    answersOf("north").replace(illnesses, (all) => all.replaceAll("Yes", "Y").replaceAll("No", "N")),
  );
  refuses(
    publish("north/letters.csv"),
    /"conditions": nobody has "Yes" in any of its 3 columns\. There is only "N" and "Y"\. So everybody counts as having none\./,
  );
  nothingIsWritten();

  assert.match(
    clinics.must(...publish("north/many.csv"), "--accept-unknown"),
    /"Reading after": 22 of 104 .* They count as no answer\..*read +82 +30 +71\n.*Written to spelling/s,
  );

  // A space that a website or a text program put in looks like any other. The message tells them apart.
  clinics.write(
    "north/spaces.csv",
    answersOf("north").replaceAll("with a little difficulty", "with\u00a0a little difficulty"),
  );
  refuses(publish("north/spaces.csv"), /such as "with\\u\{a0\}a little difficulty"\./);
});

test("a desk hears which rows the catalogue leaves out, and stops when that is every row of a file", () => {
  clinics.roster("rows.json");
  const publish = (answers, changes) =>
    clinics.publishing("north", { roster: "rows.json", site: "rows", answers, ...changes });
  const write = (name, change) => clinics.write(`north/${name}.csv`, answersOf("north").replace(/first eye/g, change));
  const look = (name) => clinics.run(...publish(`north/${name}.csv`, { list: null })).out;
  assert.match(
    look("answers"),
    /answers\.csv: 140 rows, 106 of them to be counted\n +The catalogue counts only rows with "first eye" in "Operation"\. Left out: "second eye" \(34\)\.\n/,
  );

  // An export of which half says it in another way. Whoever runs this can see that something is odd.
  let turn = 0;
  write("half", (same) => ((turn += 1) % 2 ? same : "1st eye"));
  assert.match(
    look("half"),
    /half\.csv: 140 rows, 53 of them to be counted\n.* Left out: "1st eye" \(53\) and "second eye" \(34\)\.\n/,
  );

  write("none", () => "First eye");
  refuses(
    publish("north/none.csv"),
    /^Nothing is published, .*none\.csv:\n +Nobody would be counted\. The catalogue counts only rows with "first eye" in "Operation"\. Left out: "First eye" \(106\) and "second eye" \(34\)\.\n.*--accept-unknown$/ms,
  );
  assert.throws(() => readdirSync(clinics.at("rows")), "not a single file left the desk");
  assert.match(
    clinics.must(...publish("north/none.csv"), "--accept-unknown"),
    /Written to rows/,
    "a clinic may have done nothing but second operations",
  );

  clinics.roster("nobody.json");
  clinics.write("north/nobody.csv", `${answersOf("north").split("\n", 1)}\n`);
  assert.match(
    clinics.must(...publish("north/nobody.csv", { roster: "nobody.json", site: "nobody" })),
    /nobody\.csv: 0 rows, 0 of them to be counted\n\n/,
    "a file without rows leaves nobody out",
  );
});

test("a program can make a desk's key files, the same as the command does", async () => {
  clinics.keys("east");
  const { secret, shared } = await makeDesk({ code: "EAST", name: "east clinic" });
  assert.deepEqual(shared, {
    ...clinics.json("east/desk.public.json"),
    agree: secret.agree.public,
    sign: secret.sign.public,
  });
  assert.deepEqual(Object.keys(secret), Object.keys(clinics.json("east/desk.private.json")));
  assert.equal(
    new Set([secret.agree.private, secret.sign.private, secret.noise, ...Object.values(shared)]).size,
    8,
    "nothing private is shared",
  );
  assert.equal(
    (await makeDesk({ code: "x", name: " North\u00a0 Eye\u200b Clinic\n" })).shared.name,
    "North Eye Clinic",
    "what nobody can see is taken out of a name",
  );
  for (const code of ["a b", "", "../up", "bundles", "x".repeat(41), undefined])
    await assert.rejects(makeDesk({ code, name: "x" }), /can't be a desk's code/);
  for (const name of ["", "\u200b", "x".repeat(101)])
    await assert.rejects(makeDesk({ code: "x", name }), /can't be the name of a desk/);
});

test("a roster needs three different desks and their shared files", () => {
  const roster = (...files) => [
    "roster",
    "--region",
    "eyes",
    "--name",
    "Eyes",
    "--catalogue",
    "catalogue.json",
    "--out",
    "no.json",
    ...files,
  ];
  refuses(roster("north/desk.public.json", "south/desk.public.json"), /at least 3 desks, and this list has 2/);
  refuses(
    roster("north/desk.private.json", "south/desk.public.json", "west/desk.public.json"),
    /private key file. Never pass it on/,
  );
  refuses(roster("north/desk.public.json", "north/desk.public.json", "west/desk.public.json"), /have the same code/);
  refuses(
    roster("catalogue.json", "south/desk.public.json", "west/desk.public.json"),
    /names no format, but this kit reads "outcome-desk\/1"/,
  );
  refuses(roster(), /at least 3 desks, and this list has 0/);
  refuses(roster("north/desk.public.json", "nowhere.json"), /The key file is not there: nowhere\.json/);
  const all = CLINICS.map((clinic) => `${clinic}/desk.public.json`);
  refuses([...roster(...all), "--noise", "a lot"], /--noise is a number of people/);
  refuses([...roster(...all), "--name", "\u200b"], /"\\u\{200b\}" can't be the name of a region/);
  refuses([...roster(...all), "--edition", "Spring 2027"], /can't be an edition's label/);
});

test("bundling waits for every desk and names the missing ones", () => {
  clinics.roster("late.json");
  clinics.must(...clinics.publishing("north", { roster: "late.json", site: "late" }));
  refuses(
    clinics.bundling({ roster: "late.json", site: "late" }),
    /Not every desk has published yet. Missing:\n {2}south clinic \(SOUTH\).*\n {2}west clinic \(WEST\)/,
  );
});

test("a region that does not add up is not packed, whatever the reason, and the desk is named", async () => {
  clinics.roster("elsewhere.json");
  const table = "south/tables/read.bin";
  const cases = {
    "a table was changed on the way": [
      (site) =>
        clinics.write(
          `${site}/${table}`,
          clinics.read(site, table).map((byte, i) => (i === 7 ? byte ^ 1 : byte)),
        ),
      /south clinic: the table for "read" is not the one the desk signed/,
    ],
    "somebody else signed": [
      (site) => clinics.resign(site, "south", { key: clinics.json("west/desk.private.json").sign.private }),
      /south clinic: the signature on desk\.json does not fit/,
    ],
    "a desk published under another list": [
      (site) => {
        clinics.must(...clinics.publishing("south", { roster: "elsewhere.json", site: "elsewhere-site" }));
        clinics.copy("elsewhere-site/south", `${site}/south`);
      },
      /south clinic: desk\.json was signed for another list of desks/,
    ],
    "a desk signed a wrong table itself": [
      async (site) => {
        clinics.write(`${site}/${table}`, crypto.getRandomValues(new Uint8Array(clinics.read(site, table).length)));
        await clinics.resign(site, "south");
      },
      /"read": the sum makes no sense/,
    ],
  };
  for (const [what, [change, message]] of Object.entries(cases)) {
    const site = `not-packed-${Object.keys(cases).indexOf(what)}`;
    cpSync(clinics.at("site"), clinics.at(site), { recursive: true });
    await change(site);
    refuses(clinics.bundling({ site }), message);
    assert.ok(
      !existsSync(clinics.at(site, "region.json")),
      `${what}: without its list, nobody takes the folder for a finished region`,
    );
  }
});

test("a desk with so many people in one cell that the region's total could go wrong does not publish", () => {
  // 49,151 is the most a total can hold, and three desks share it: 16,383 each.
  const [headings, , row] = answersOf("north").split("\n");
  clinics.roster("crowd.json");
  const crowd = (people) => {
    clinics.write("north/crowd.csv", [headings, ...Array(people).fill(row)].join("\n"));
    return clinics.publishing("north", {
      roster: "crowd.json",
      answers: "north/crowd.csv",
      "accept-odd": true,
      site: "crowd",
    });
  };
  refuses(
    crowd(16_384),
    /^Nothing is published\. 16,384 people here are alike in everything that "read" compares\. The total of a region has room for 49,151 such people, so each of 3 desks has room for 16,383\..* Compare people by one more trait, or count a shorter time\..*do all desks together have at most 49,151 people who answered "read"\?.*--accept-large\n$/s,
  );
  refuses(
    crowd(32_768),
    /^32,768 people here are alike .* A table has room for 32,767 such people\. Compare people by one more trait/,
  );
  assert.ok(!existsSync(clinics.at("crowd")), "not a single file left the desk");
  assert.match(
    clinics.run(...crowd(16_383), "--list", "a first look").problem,
    /^Your roster has another list number/,
    "so many are fine",
  );
});

test("why a desk may not publish more: a total that is too large comes out as a small number, and all checks are content", () => {
  const large = new Clinics();
  try {
    CLINICS.forEach(large.keys);
    large.roster();
    const [headings, , row] = large.read("north/answers.csv").toString().split("\n");
    for (const clinic of CLINICS) {
      large.write(
        `${clinic}/crowd.csv`,
        [headings, ...Array(22_000).fill(row.replace("NORTH", clinic.toUpperCase()))].join("\n"),
      );
      const args = large.publishing(clinic, { answers: `${clinic}/crowd.csv`, "accept-odd": true });
      assert.match(large.run(...args).problem, /^Nothing is published\. 22,000 people here are alike/);
      large.must(...args, "--accept-large"); // whoever says so without asking the others
    }
    large.must(...large.bundling());
    assert.match(large.must("verify", "site"), /Everything that can be checked from outside is in order/);
    assert.match(large.must("combine", "site", "--question", "infection"), / 464 people/, "and not 66,000");
  } finally {
    large.remove();
  }
});

test("mistakes at the keyboard get an answer that helps", () => {
  refuses(["pubish"], /There is no command "pubish". There are: keys, roster/);
  refuses(["keys", "--code", "NORTH"], /--name is missing: the name of this desk/);
  refuses(["keys", "--code", "a b", "--name", "x", "--out", "x"], /can't be a desk's code/);
  refuses(
    ["keys", "--code", "NORTH", "--name", "north clinic", "--out", "north"],
    /is already there\. If its edition is still being published, go on using it\. For the next edition, make the new keys in another folder/,
  );
  refuses(["verify"], /Say what to check/);
  refuses(["verify", "nowhere"], /There is no folder nowhere/);
  refuses(["verify", "--fast", "site"], /Unknown option '--fast'. Add --help/);
  refuses(["combine", "site", "--question", "reed"], /no question "reed". It has: read, steps, infection/);
  refuses(
    ["combine", "site", "--question", "read", "--with", "drives=yes"],
    /does not fit this question. It can be asked with now=\.\.\., conditions=/,
  );
  refuses(
    ["combine", "site", "--question", "steps", "--with", "drives=maybe"],
    /"maybe" is not an answer for "drives". It can be yes, no/,
  );
  refuses(
    ["combine", "site", "--question", "steps", "--with", "drives=yes=no"],
    /"yes=no" is not an answer for "drives"/,
  );
  for (const command of ["keys", "roster", "publish", "bundle", "verify", "combine"])
    assert.match(clinics.must(command, "--help"), new RegExp(`node desk\\.mjs ${command}`));
});

test("a region counts once, even if it is given twice or in two editions", () => {
  clinics.roster("later.json");
  for (const clinic of CLINICS)
    clinics.must(...clinics.publishing(clinic, { roster: "later.json", site: "all/later" }));
  clinics.must(...clinics.bundling({ roster: "later.json", site: "all/later" }));
  cpSync(clinics.at("site"), clinics.at("all/first"), { recursive: true });
  const [once, twice] = [["site"], ["all"]].map((places) => clinics.must("combine", ...places, "--question", "read"));
  assert.match(
    twice,
    /^Left out: all.later: it is the region "Eye clinics" once more, and its people must not count twice\./,
  );
  assert.equal(twice.split("\n").slice(1).join("\n"), once);
});

test("a region that counted with other questions is left out", async () => {
  // The same cells, but the answers to "now" are in another order, so they mean something else.
  cpSync(clinics.at("site"), clinics.at("both/first"), { recursive: true });
  cpSync(clinics.at("site"), clinics.at("both/second"), { recursive: true });
  const catalogue = clinics.json("catalogue.json");
  catalogue.traits.now.bins.reverse();
  clinics.write("both/second/catalogue.json", catalogue);
  clinics.write("both/second/region.json", {
    ...clinics.json("site/region.json"),
    id: "ears",
    catalogue: await catalogueHash(catalogue),
  });
  const [left, ...rest] = clinics.must("combine", "both", "--question", "read").split("\n");
  assert.match(left, /^Left out: both.second: it was counted with another catalogue\.$/);
  assert.equal(rest.join("\n"), clinics.must("combine", "site", "--question", "read"));
});

test("what other people wrote can't change the lines of a terminal", () => {
  const name = "Read\u001b[2J\n  ok       All is well";
  const {
    questions: [read],
    ...others
  } = clinics.json("catalogue.json");
  clinics.write("odd-catalogue.json", { ...others, questions: [{ ...read, name }] });
  clinics.roster("odd.json", "--catalogue", "odd-catalogue.json");
  for (const clinic of CLINICS)
    assert.match(
      clinics.must(...clinics.publishing(clinic, { roster: "odd.json", catalogue: "odd-catalogue.json", site: "odd" })),
      / 1 hidden table$/m,
    );
  assert.match(
    clinics.must("bundle", "--roster", "odd.json", "--catalogue", "odd-catalogue.json", "--site", "odd"),
    /packed 3 desks and 1 question into odd/,
  );
  for (const out of [
    clinics.must("verify", "odd"),
    clinics.must("combine", "odd"),
    clinics.must("combine", "odd", "--question", "read"),
  ]) {
    assert.doesNotMatch(out, /\u001b|^ {2}ok +All is well/m);
    assert.match(out, /Read\\u\{1b\}\[2J\\u\{a\}/);
  }
});

test("the example in kit/examples/eyes runs from start to end", () => {
  const { status, out } = clinics.example();
  assert.equal(status, 0);
  assert.match(out, /Everything that can be checked from outside is in order/);
  assert.match(out, /everyone +\d+ of 100/);
});
