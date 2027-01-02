#!/usr/bin/env node
// The outcome desk kit on the command line. Run it without arguments to see what it can do.

import { PlainError } from "./lib/plain-error.js";

/** The commands in the order you use them. Each lives in its own file in commands/. */
const COMMANDS = {
  keys: "make a desk's keys: one file to keep, one to share",
  roster: "join the shared key files of a region into one list of desks",
  publish: "turn a desk's answers into hidden tables",
  bundle: "pack the published desks of a region into one site",
  verify: "check a published region, as any stranger can",
  combine: "add up regions and print the answer to one question",
  site: "make a website with an agent from a table of answers",
};

const HELP = `The outcome desk kit

  node desk.mjs <command> [options]

${Object.entries(COMMANDS)
  .map(([name, does]) => `  ${name.padEnd(9)} ${does}`)
  .join("\n")}

Add --help to a command to see its options. README.md walks through all of them.`;

const [name, ...args] = process.argv.slice(2);

try {
  if (name === undefined || name === "help" || name === "--help" || name === "-h") {
    console.log(HELP);
  } else if (!Object.hasOwn(COMMANDS, name)) {
    throw new PlainError(`There is no command "${name}". There are: ${Object.keys(COMMANDS).join(", ")}.`);
  } else {
    const command = await import(`./commands/${name}.mjs`);
    if (args.includes("--help") || args.includes("-h")) console.log(command.HELP);
    else process.exitCode = (await command.run(args)) ?? 0;
  }
} catch (error) {
  // A plain error is meant for the person at the keyboard. Anything else is a fault in the kit.
  console.error(error instanceof PlainError ? error.message : error);
  process.exitCode = 1;
}
