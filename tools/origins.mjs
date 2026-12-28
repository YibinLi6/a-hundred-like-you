import { readFileSync } from "node:fs";

const file = readFileSync(new URL("origins.json", import.meta.url), "utf8");
const { account, source, ...sets } = JSON.parse(file);

/**
 * Our twelve web addresses: { main, evidence, recovery, desks: { "north-east": ... } }.
 * `relay` is the address of our free AI allowance, and `source` that of our public repository, without a
 * slash at its end. Each is left out until there is one. `examples` are the websites in examples/ that have
 * an address of their own: { "garden-club": ... }. They are made up, so they are no part of the twelve, and
 * nobody counts them among our websites.
 */
export function originsOf(env) {
  if (!sets[env])
    throw new Error(`There is no set of addresses called "${env}". There are: ${Object.keys(sets).join(", ")}.`);
  return { ...JSON.parse(JSON.stringify(sets[env]).replaceAll("{account}", account)), ...(source && { source }) };
}

/**
 * The web addresses whose guide may use our free AI allowance, and those examples whose assistant may. The
 * hospitals' desks are not among them: there are so many that a program which looks at each one would use it
 * up for everybody.
 */
export const withFreeAi = ({ main, evidence, recovery, examples = {} }) => [
  main,
  evidence,
  recovery,
  ...Object.values(examples),
];

/** The folder that each web address serves, with the address: main, evidence, recovery, desks-north-east ... */
export function sitesOf({ main, evidence, recovery, desks }) {
  const regions = Object.entries(desks).map(([region, origin]) => [`desks-${region}`, origin]);
  return { main, evidence, recovery, ...Object.fromEntries(regions) };
}
