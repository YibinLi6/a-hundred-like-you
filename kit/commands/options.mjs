import { parseArgs } from "node:util";
import { PlainError } from "../lib/plain-error.js";

/**
 * Reads a command's options.
 *
 * :param spec: for each option its settings for node's parseArgs, plus `needed: "what it is"` for
 *   those the command can't do without
 * :return: { values, positionals }
 */
export function readOptions(args, spec) {
  const options = Object.fromEntries(
    Object.entries(spec).map(([name, { needed, ...rest }]) => [name, { type: "string", ...rest }]),
  );
  let parsed;
  try {
    parsed = parseArgs({ args, options, allowPositionals: true });
  } catch (error) {
    throw new PlainError(`${error.message.split(". ")[0]}. Add --help to see the options.`);
  }
  for (const [name, { needed }] of Object.entries(spec)) {
    if (needed && parsed.values[name] === undefined)
      throw new PlainError(`--${name} is missing: ${needed}. Add --help to see an example.`);
  }
  return parsed;
}
