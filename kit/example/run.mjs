// Runs the whole kit on three made-up eye clinics, one command after another, and shows each one.
//
//   node example/run.mjs [folder]     the folder for the results, or a new temporary one

import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { listNumber } from "../lib/region.js";

const kit = fileURLToPath(new URL("../desk.mjs", import.meta.url));
const given = (file) => fileURLToPath(new URL(file, import.meta.url));
const out = path.resolve(process.argv[2] ?? mkdtempSync(path.join(tmpdir(), "outcome-desks-")));

function desk(...args) {
  const shown = args.map((arg) => (/[\s()=]/.test(arg) ? `"${arg}"` : arg)).join(" ");
  console.log(`\n$ node desk.mjs ${shown}\n`);
  const { status } = spawnSync(process.execPath, [kit, ...args], { stdio: "inherit", cwd: out });
  if (status !== 0) process.exit(status ?? 1);
}

console.log(`Three clinics that do not exist, and people who never had an operation. Working in ${out}`);

// Each folder stands for a computer at one clinic. In real life nobody has all three.
const clinics = ["north", "south", "west"];
for (const clinic of clinics) {
  mkdirSync(path.join(out, clinic), { recursive: true });
  copyFileSync(given(`made-up-${clinic}.csv`), path.join(out, clinic, "answers.csv"));
}
copyFileSync(given("catalogue.json"), path.join(out, "catalogue.json"));

for (const clinic of clinics) {
  desk("keys", "--code", clinic.toUpperCase(), "--name", `${clinic[0].toUpperCase()}${clinic.slice(1)} Eye Clinic (made up)`, "--out", clinic);
}
desk("roster", "--region", "example", "--name", "Example clinics (made up)", "--catalogue", "catalogue.json",
  "--out", "roster.json", ...clinics.map((clinic) => `${clinic}/desk.public.json`));
// In real life the three clinics would now read this number to each other.
const list = await listNumber(JSON.parse(readFileSync(path.join(out, "roster.json"), "utf8")));
for (const clinic of clinics) {
  desk("publish", "--private", `${clinic}/desk.private.json`, "--roster", "roster.json", "--catalogue", "catalogue.json",
    "--answers", `${clinic}/answers.csv`, "--site", "site", "--list", list, "--statement", "An example with made-up answers. This clinic does not exist.");
}
desk("bundle", "--roster", "roster.json", "--catalogue", "catalogue.json", "--site", "site");
desk("verify", "site");
desk("combine", "site", "--question", "read", "--with", "now=not at all");
