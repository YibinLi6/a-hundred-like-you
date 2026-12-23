import { answerFrom, ofHundred } from "../lib/answer.js";
import { fromTableFile, toText } from "../lib/bytes.js";
import { catalogueHash, parseCatalogue, questionOf } from "../lib/catalogue.js";
import { addUp, toCounts } from "../lib/hide.js";
import { layoutOf } from "../lib/layout.js";
import { PlainError } from "../lib/plain-error.js";
import { parseFile } from "../lib/region.js";
import { readOptions } from "./options.mjs";
import { readPinned, regionsAt } from "./places.mjs";

export const HELP = `Adds up regions and prints the answer to one question.

  node desk.mjs combine site                       lists the questions
  node desk.mjs combine site --question kneel
  node desk.mjs combine site --question kneel --with now=0 --with disability=yes

  --question   the id of a question
  --with       something about you, as trait=answer. Repeat it for more.

Give one or more folders or web addresses. A region that can't be read is left out and named.`;

export async function run(args) {
  const { values, positionals } = readOptions(args, { question: {}, with: { multiple: true, default: [] } });
  if (positionals.length === 0) throw new PlainError("Say what to add up: one or more folders or web addresses.");
  const places = (await Promise.all(positionals.map(regionsAt))).flat();
  const catalogue = await firstCatalogue(places);
  if (values.question === undefined) {
    console.log(catalogue.questions.map(({ id, name }) => `  ${id.padEnd(18)} ${name ?? ""}`).join("\n"));
    return;
  }
  const question = questionOf(catalogue, values.question);
  const layout = layoutOf(catalogue, question);
  const about = readTraits(question, values.with);

  const agreed = await catalogueHash(catalogue);
  const regions = await Promise.all(places.map((place) => readTotal(place, question.id, layout.size, agreed)));
  const counted = regions.filter(({ counts }) => counts);
  for (const { problem } of regions) if (problem) console.log(`Left out: ${problem}`);
  if (counted.length === 0) throw new PlainError("No region could be read, so there is nothing to add up.");

  const nothing = new Array(layout.size).fill(0);
  const total = counted.reduce((sum, { counts }) => sum.map((people, cell) => people + counts[cell]), nothing);
  const noise = Math.sqrt(counted.reduce((sum, region) => sum + region.noise ** 2, 0));
  const desks = counted.reduce((sum, region) => sum + region.desks, 0);
  const { everyone, steps } = answerFrom(layout, total, about, noise);
  const groups = steps.map((step) => [Object.entries(step.match).map(([name, value]) => `${name}=${value}`).join(", "), step]);
  console.log(`${question.name ?? question.id}
Counted: people who ${question.can ?? `answered ${question.counted.join(" or ")}`}
Added up from ${desks} desks in ${counted.length} ${counted.length === 1 ? "region" : "regions"}${noise ? ", with noise" : ""}
`);
  const width = Math.max(...groups.map(([name]) => name.length), "everyone".length);
  for (const [name, step] of [["everyone", everyone], ...groups]) console.log(`  ${name.padEnd(width)}  ${inFigures(step)}`);
}

function readTraits(question, pairs) {
  return Object.fromEntries(pairs.map((pair) => {
    const [name, value] = pair.split("=");
    if (value !== undefined && question.traits.includes(name)) return [name, value];
    const possible = question.traits.map((trait) => `${trait}=...`).join(", ");
    throw new PlainError(`"${pair}" does not fit this question. ${possible ? `It can be asked with ${possible}` : "It has no traits, so leave --with out."}`);
  }));
}

/** All regions of one answer must share a catalogue. The first one that can be read sets it. */
async function firstCatalogue(places) {
  let problem;
  for (const { read } of places) {
    try {
      return parseCatalogue(toText(await read("catalogue.json")));
    } catch (error) {
      problem ??= error;
    }
  }
  throw problem;
}

/** One region's total for a question, or the reason why it can't be counted. */
async function readTotal({ place, read, pinned }, question, size, agreed) {
  try {
    const region = parseFile(toText(await readPinned(read, "region.json", pinned)), "region.json");
    if (region.catalogue !== agreed) throw new PlainError("it was counted with another catalogue.");
    const bundle = await readPinned(read, `bundles/${question}.bin`, region.bundles[question].bin);
    const tables = region.desks.map((_, i) => fromTableFile(bundle.subarray(i * size * 2, (i + 1) * size * 2)));
    return { counts: toCounts(addUp(tables)), desks: region.desks.length, noise: region.noise };
  } catch (error) {
    return { problem: `${place}: ${error.message}` };
  }
}

function inFigures({ people, can, share, low, high }) {
  if (people === 0) return "nobody";
  const number = (value) => value.toLocaleString("en-GB");
  const counts = `${number(can)} of ${number(people)}`;
  return `${String(ofHundred(share)).padStart(3)} of 100   ${counts.padStart(16)} people   likely range ${Math.floor(low * 100)} to ${Math.ceil(high * 100)}`;
}
