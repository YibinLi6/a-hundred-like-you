import { toHex } from "../lib/bytes.js";
import { catalogueHash, parseCatalogue } from "../lib/catalogue.js";
import { fingerprint } from "../lib/keys.js";
import { PlainError } from "../lib/plain-error.js";
import { checkDesks, FORMAT, listNumber } from "../lib/region.js";
import { jsonBytes, readKitFile, readText, writeWhole } from "./files.mjs";
import { readOptions } from "./options.mjs";

export const HELP = `Joins the shared key files of a region into one list of desks, the roster.

  node desk.mjs roster --region lakes --name "The Lakes" --catalogue catalogue.json
                       --out roster.json north/desk.public.json south/desk.public.json ...

  --region     a short id for the region: small letters, digits and hyphens
  --name       the name people know the region by
  --catalogue  the questions that every desk of the region will count
  --out        the file to write
  --edition    a label for this round, such as 2027-spring. Today's date if you leave it out.
  --noise      how many people the total of each cell may be off, as a standard deviation.
               0 if you leave it out. README.md says what it protects and what it costs.

Every roster starts a new edition. Every desk of the region must publish under the same one.`;

export async function run(args) {
  const { values, positionals } = readOptions(args, {
    region: { needed: "a short id for the region" },
    name: { needed: "the name of the region" },
    catalogue: { needed: "the file with the questions" },
    out: { needed: "the file to write the list to" },
    edition: {},
    noise: {},
  });
  if (!/^[a-z0-9][a-z0-9-]*$/.test(values.region)) {
    throw new PlainError(`"${values.region}" can't be a region's id. Use small letters, digits and hyphens.`);
  }
  const label = values.edition ?? new Date().toISOString().slice(0, 10);
  if (!/^[a-z0-9][a-z0-9-]*$/.test(label)) {
    throw new PlainError(`"${label}" can't be an edition's label. Use small letters, digits and hyphens, such as 2027-spring.`);
  }
  const noise = Number(values.noise ?? 0);
  if (!(noise >= 0 && noise <= 1000)) throw new PlainError(`--noise is a number of people from 0 to 1,000, not "${values.noise}".`);

  const desks = await Promise.all(positionals.map((file) => readKitFile(file, "The key file")));
  desks.forEach((desk, i) => {
    if (typeof desk.agree !== "string") throw new PlainError(`${positionals[i]} is a private key file. Never pass it on: ask the desk for its desk.public.json.`);
  });
  checkDesks(desks);
  const catalogue = parseCatalogue(await readText(values.catalogue, "The catalogue"));
  const roster = {
    format: FORMAT,
    id: values.region,
    name: values.name,
    // The random part makes sure that no two editions share random numbers, whatever their labels.
    epoch: `${label}.${toHex(crypto.getRandomValues(new Uint8Array(16)))}`,
    catalogue: await catalogueHash(catalogue),
    noise,
    desks: desks.map(({ code, name, agree, sign }) => ({ code, name, agree, sign })).sort((a, b) => (a.code < b.code ? -1 : 1)),
  };
  await writeWhole(values.out, jsonBytes(roster));

  const lines = await Promise.all(roster.desks.map(async (desk) => `  ${desk.code.padEnd(8)} ${await fingerprint(desk)}  ${desk.name}`));
  console.log(`${roster.name}: ${roster.desks.length} desks, edition ${label}${noise ? `, with noise of ${noise} people in each cell` : ""}.

${lines.join("\n")}

List number: ${await listNumber(roster)}

Send ${values.out} and the catalogue to every desk. Before they publish, the desks compare the list
number with each other, for example in a video call.`);
}
