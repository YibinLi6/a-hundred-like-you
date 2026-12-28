// Runs the commands of the kit's README, one after the other, and keeps what they print. The page shows
// it word for word.

import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { quiet } from "../programs.mjs";

const KIT = fileURLToPath(new URL("../../kit/", import.meta.url));

/** What the page shows: a name for each step, and how to tell its command. */
const STEPS = {
  keys: (command) => command.includes(" keys "),
  roster: (command) => command.includes(" roster "),
  compare: (command) => command.includes(" publish ") && !command.includes("--list"),
  publish: (command) => command.includes(" publish ") && command.includes("--list"),
  bundle: (command) => command.includes(" bundle "),
  verify: (command) => command.includes(" verify "),
  combine: (command) => command.includes(" combine "),
};

/** Runs everything in a copy of the kit, and returns { step: { command, output, seconds } }. */
export function record() {
  const home = mkdtempSync(path.join(tmpdir(), "kit-page-"));
  try {
    cpSync(KIT, home, { recursive: true, filter: (file) => !file.startsWith(path.join(KIT, "try")) });
    const steps = {};
    let list = "";
    for (const command of commands()) {
      const started = performance.now();
      const { stdout, stderr } = spawnSync(process.execPath, words(command.replace("LIST NUMBER", list)).slice(1), {
        cwd: home,
        env: quiet(),
        encoding: "utf8",
      });
      const seconds = (performance.now() - started) / 1000;
      list = stdout.match(/^List number: (.+)$/m)?.[1].trim() ?? list;
      const step = Object.keys(STEPS).find((name) => STEPS[name](command));
      steps[step] ??= {
        command: command.replace("LIST NUMBER", list),
        output: tidy(stdout + stderr),
        seconds: Number(seconds.toFixed(2)),
      };
    }
    return Object.fromEntries(Object.keys(STEPS).map((name) => [name, steps[name]]));
  } finally {
    rmSync(home, { recursive: true });
  }
}

/** The README's commands, and the one that its third step describes in words: publish without --list. */
function commands() {
  const readme = readFileSync(path.join(KIT, "README.md"), "utf8");
  const all = [...readme.matchAll(/^```sh\n([\s\S]*?)^```/gm)]
    .flatMap(([, block]) => block.trim().split("\n"))
    .filter((command) => command.includes("desk.mjs"));
  const first = all.findIndex((command) => command.includes(" publish "));
  return all.toSpliced(first, 0, all[first].replace(/ --list ".*"/, ""));
}

const words = (command) => [...command.matchAll(/"([^"]*)"|(\S+)/g)].map(([, quoted, plain]) => quoted ?? plain);

/** Windows writes paths with backslashes. The page shows them the way the commands are written. */
const tidy = (output) => output.replaceAll("\r", "").replaceAll("\\", "/").trimEnd();
