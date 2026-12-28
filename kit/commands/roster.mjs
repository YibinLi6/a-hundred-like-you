import { catalogueHash, parseCatalogue } from "../lib/catalogue.js";
import { isId, isNoise, MOST_NOISE } from "../lib/fields.js";
import { checkShared } from "../lib/key-files.js";
import { PlainError } from "../lib/plain-error.js";
import { checkLeftOut, listNumber, makeRoster, parseFile } from "../lib/region.js";
import { nameFrom, shown } from "../lib/text.js";
import { aboutAgain, aboutDesks, changedDesks, labelOf } from "./again.mjs";
import { deskLines } from "./desks.mjs";
import { jsonBytes, readRoster, readText, writeWhole } from "./files.mjs";
import { readOptions } from "./options.mjs";

export const HELP = `Joins the shared key files of a region into one list of desks, the roster.

  node desk.mjs roster --region lakes-2027 --name "The Lakes" --catalogue catalogue.json
                       --out roster.json north/desk.public.json south/desk.public.json ...

  --region     a short id for the region and the period, such as lakes-2027: small letters, digits and
               hyphens. Every period gets one of its own.
  --name       the name people know the region by
  --catalogue  the questions that every desk of the region will count
  --out        the file to write
  --edition    a label for this list, such as 2027-spring. Today's date if you leave it out.
  --noise      how many people the total of each cell may be off, as a standard deviation: up to 100.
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
  if (!isId(values.region))
    throw new PlainError(
      `${shown(values.region)} can't be a region's id. Use at most 60 small letters, digits and hyphens.`,
    );
  const name = nameFrom(values.name, "a region");
  const label = values.edition ?? new Date().toISOString().slice(0, 10);
  if (!isId(label))
    throw new PlainError(
      `${shown(label)} can't be an edition's label. Use at most 60 small letters, digits and hyphens, such as 2027-spring.`,
    );
  const noise = values.noise === undefined ? 0 : numberIn(values.noise);
  if (!isNoise(noise))
    throw new PlainError(`--noise is a number of people from 0 to ${MOST_NOISE}, not ${shown(values.noise)}.`);

  const desks = await Promise.all(
    positionals.map(async (file) => {
      const desk = parseFile(await readText(file, "The key file"), file);
      await checkShared(desk, file);
      return desk;
    }),
  );
  const catalogue = parseCatalogue(await readText(values.catalogue, "The catalogue"));
  const roster = await makeRoster({
    id: values.region,
    name,
    label,
    catalogue: await catalogueHash(catalogue),
    noise,
    desks,
  });
  checkLeftOut(roster, catalogue);
  await refuseAgain(values.out, roster);
  await writeWhole(values.out, jsonBytes(roster));

  const lines = await deskLines(roster.desks);
  console.log(`${roster.name}: ${roster.desks.length} desks, edition ${label}${noise ? `, with noise of ${noise} people in each cell` : ""}.

${lines.join("\n")}

List number: ${await listNumber(roster)}

Send ${values.out} and the catalogue to every desk. Before they publish, every desk compares the list
number with every other desk itself, for example in a video call.`);
}

/** A region's id stands for one period. So a second list for it is most likely about the same people. */
async function refuseAgain(file, roster) {
  const last = await readRoster(file).catch(() => null); // most often there is none
  if (last?.id !== roster.id) return;
  const desks = aboutDesks(changedDesks(last, roster)) || "The desks are the same ones.";
  throw new PlainError(
    `No new list is made. ${aboutAgain(
      `${file} already holds one for "${roster.id}", the edition ${labelOf(last)}. ${desks}`,
      [
        `Are these other people, such as the next year's patients? Then it is safe. Give the new list an id of
  its own, such as --region lakes-2027, and a file of its own.`,
        `Has nobody published with the old list yet? Then delete ${file} and run this again.`,
        `Was the old edition given up, because a desk never published, and did that desk tell you so itself?
  Then do the same, with new keys for every desk.`,
      ],
    )}`,
  );
}

/** An empty text would count as 0, and "1e2" as 100. Both are more likely a slip than what was meant. */
const numberIn = (text) => (/^\d+(\.\d+)?$/.test(text) ? Number(text) : NaN);
