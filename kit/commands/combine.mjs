import { answerFrom, ofHundred } from "../lib/answer.js";
import { questionOf } from "../lib/catalogue.js";
import { layoutOf } from "../lib/layout.js";
import { openRegion } from "../lib/open.js";
import { PlainError } from "../lib/plain-error.js";
import { howMany, printable } from "../lib/text.js";
import { readOptions } from "./options.mjs";
import { regionsAt } from "./places.mjs";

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
  const opened = await openAll(places);
  const { catalogue } = opened[0];
  if (values.question === undefined) {
    print(catalogue.questions.map(({ id, name }) => `  ${id.padEnd(18)} ${name ?? ""}`));
    return;
  }
  const question = questionOf(catalogue, values.question);
  const layout = layoutOf(catalogue, question);
  const about = readTraits(question, values.with);

  const counted = await eachOrLeftOut(opened, async ({ region, total }) => ({ region, ...(await total(question.id)) }));

  const nothing = new Array(layout.size).fill(0);
  const total = counted.reduce((sum, { counts }) => sum.map((people, cell) => people + counts[cell]), nothing);
  const noise = Math.sqrt(counted.reduce((sum, { region }) => sum + region.noise ** 2, 0));
  const desks = counted.reduce((sum, { region }) => sum + region.desks.length, 0);
  const { everyone, steps } = answerFrom(layout, total, about, noise);
  const groups = steps.map((step) => [
    Object.entries(step.match)
      .map(([name, value]) => `${name}=${value}`)
      .join(", "),
    step,
  ]);
  const width = Math.max(...groups.map(([name]) => name.length), "everyone".length);
  print([
    question.name ?? question.id,
    `Counted: people who ${question.can ?? `answered ${question.counted.join(" or ")}`}`,
    `Added up from ${desks} desks in ${howMany(counted.length, "region")}${noise ? ", with noise" : ""}`,
    "",
    ...[["everyone", everyone], ...groups].map(([name, step]) => `  ${name.padEnd(width)}  ${inFigures(step)}`),
    "",
    counted.length === 1
      ? "From one region nobody can see whether a desk made its numbers up."
      : "These regions are added up, but not compared. If a desk made its numbers up, it doesn't show here.",
  ]);
}

/** Much of this comes from other people's files. */
const print = (lines) => console.log(lines.map(printable).join("\n"));

function readTraits(question, pairs) {
  return Object.fromEntries(
    pairs.map((pair) => {
      const [, name, value] = pair.match(/^(.*?)=(.*)$/s) ?? [];
      if (question.traits.includes(name)) return [name, value];
      const possible = question.traits.map((trait) => `${trait}=...`).join(", ");
      throw new PlainError(
        `"${pair}" does not fit this question. ${possible ? `It can be asked with ${possible}` : "It has no traits, so leave --with out."}`,
      );
    }),
  );
}

/**
 * Opens the regions. All of one answer must share a catalogue, and the first one that can be read sets
 * it. A region that is there twice, perhaps in two editions, would count its people twice.
 */
async function openAll(places) {
  const opened = await eachOrLeftOut(places, async ({ place, read, options }) => ({
    place,
    ...(await openRegion(read, options)),
  }));
  const [{ region: first }] = opened;
  const ids = new Set();
  return eachOrLeftOut(opened, async (entry) => {
    const { id, name, catalogue } = entry.region;
    if (catalogue !== first.catalogue) throw new PlainError("it was counted with another catalogue.");
    if (ids.has(id)) throw new PlainError(`it is the region "${name}" once more, and its people must not count twice.`);
    ids.add(id);
    return entry;
  });
}

/** Does something with each region. One that this fails for is left out, and named with the reason. */
async function eachOrLeftOut(regions, work) {
  const results = await Promise.all(
    regions.map((region) =>
      work(region).catch((error) => {
        print([`Left out: ${region.place}: ${error.message}`]);
        return null;
      }),
    ),
  );
  if (results.some(Boolean)) return results.filter(Boolean);
  throw new PlainError("No region could be read, so there is nothing to add up.");
}

function inFigures({ people, can, share, low, high }) {
  if (people === 0) return "nobody";
  const number = (value) => value.toLocaleString("en-GB");
  const counts = `${number(can)} of ${number(people)}`;
  return `${String(ofHundred(share)).padStart(3)} of 100   ${counts.padStart(16)} people   likely range ${Math.floor(low * 100)} to ${Math.ceil(high * 100)}`;
}
