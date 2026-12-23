import { readFileSync } from "node:fs";

const file = readFileSync(new URL("origins.json", import.meta.url), "utf8");
const { account, ...sets } = JSON.parse(file);

/**
 * The addresses of all twelve sites: { main, evidence, recovery, desks: { "north-east": ... } }.
 * `relay` is the address of our free AI allowance, where there is one.
 */
export function originsOf(env) {
  if (!sets[env]) throw new Error(`There is no set of addresses called "${env}". There are: ${Object.keys(sets).join(", ")}.`);
  return JSON.parse(JSON.stringify(sets[env]).replaceAll("{account}", account));
}

/** The folder each site is built into, with its address: main, evidence, recovery, desks-north-east ... */
export function sitesOf({ main, evidence, recovery, desks }) {
  const regions = Object.entries(desks).map(([region, origin]) => [`desks-${region}`, origin]);
  return { main, evidence, recovery, ...Object.fromEntries(regions) };
}
