import { readFileSync } from "node:fs";
import { addressFor } from "../shared/count/websites.js";

const file = readFileSync(new URL("origins.json", import.meta.url), "utf8");
const { account, source, ...sets } = JSON.parse(file);

/**
 * Our web addresses: { main, evidence, recovery, hospital, desks: { "north-east": ... } }.
 * `hospital` says how the address of each hospital's website is made from its code. Without it, as on this computer,
 * each of them is a folder at the address of its region. `desks` are the addresses of the regions. With `hospital` they
 * hold the code that all these websites share, and a second copy of each.
 * `relay` is the address of our free AI allowance, and `source` that of our public repository, without a
 * slash at its end. Each is left out until there is one. `examples` are the websites in examples/ that have
 * an address of their own: { "garden-club": ... }. They are made up, so nobody counts them among our websites.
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

/**
 * The websites of hospitals that have addresses of their own, or none of them.
 *
 * :param desks: data/desks.json
 * :return: a list of { name, origin, folder, behind, region }. `name` is the folder that the address serves, such as
 *   desk-rrf. The other three say where the shared code and the second copy are: in `folder` of the web address
 *   `behind`, desks-north-west, whose origin is `region`
 */
export const hospitalsOf = ({ hospital, desks: regions }, desks) =>
  hospital
    ? desks.map(({ code, region }) => ({
        name: `desk-${code.toLowerCase()}`,
        origin: addressFor(hospital, code),
        folder: code.toLowerCase(),
        behind: `desks-${region}`,
        region: regions[region],
      }))
    : [];

/** Of the names of our web addresses those that are websites. Beside those of the hospitals the regions hold only copies. */
export const withoutCopies = (names) =>
  names.some((name) => name.startsWith("desk-")) ? names.filter((name) => !name.startsWith("desks-")) : names;

/** All origins where the desks of a region are, by the id of the region: its own address first, then those of its hospitals. */
export const originsByRegion = (origins, desks) =>
  Object.fromEntries(
    Object.entries(origins.desks).map(([id, origin]) => [
      id,
      [
        origin,
        ...hospitalsOf(
          origins,
          desks.filter(({ region }) => region === id),
        ).map((hospital) => hospital.origin),
      ],
    ]),
  );

/** The folder that each of the other web addresses serves, with the address: main, evidence, recovery, desks-north-east ... */
export function sitesOf({ main, evidence, recovery, desks }) {
  const regions = Object.entries(desks).map(([region, origin]) => [`desks-${region}`, origin]);
  return { main, evidence, recovery, ...Object.fromEntries(regions) };
}
