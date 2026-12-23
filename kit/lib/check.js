// Checks a region the way a stranger would: with its public files and nothing else.

import { fromTableFile, sha256, toText } from "./bytes.js";
import { catalogueHash, leavesOut, parseCatalogue } from "./catalogue.js";
import { addUp, MOST_IN_TOTAL, toCounts } from "./hide.js";
import { signatureFits } from "./keys.js";
import { layoutOf } from "./layout.js";
import { peopleBehind } from "./own.js";
import { inParallel } from "./parallel.js";
import { PlainError } from "./plain-error.js";
import { chanceIfRandom } from "./random.js";
import { checkDesks, folderOf, parseFile, rosterHash } from "./region.js";

const AT_ONCE = 16;
/** Random numbers look this uneven once in a billion times, so a failure means something. */
const NEVER = 1e-9;

/**
 * :param read: a function that takes a path inside the region, such as "region.json", and returns
 *   its bytes. When it can't, it throws an error with a plain message.
 * :param everyTable: also read the desks' separate table files, not only the bundles
 * :param pinned: the SHA-256 that region.json must have, if somebody else vouches for it
 * :return: { region, findings }, each finding { ok, text } in plain words
 */
export async function checkRegion(read, { everyTable = true, pinned } = {}) {
  const findings = new Findings();
  const opened = await openRegion(read, pinned, findings);
  if (!opened) return { region: null, findings: findings.list };
  const { region, catalogue } = opened;
  const statements = await checkStatements(read, region, findings);
  const { totals, numbers } = await checkBundles(read, region, catalogue, statements, findings);
  if (everyTable) await checkCopies(read, region, catalogue, statements, findings);
  checkHiding(region, numbers, findings);
  checkSums(region, catalogue, totals, statements, findings);
  return { region, findings: findings.list };
}

class Findings {
  list = [];

  add(ok, text) {
    this.list.push({ ok, text });
  }

  /** One good finding when there are no problems, or else the first few of them by name. */
  report(problems, good) {
    if (problems.length === 0) this.add(true, good);
    for (const problem of problems.slice(0, 5)) this.add(false, problem);
    if (problems.length > 5) this.add(false, `And ${problems.length - 5} more like this.`);
  }
}

/** Reads the list of desks and the catalogue. Without them there is nothing to check. */
async function openRegion(read, pinned, findings) {
  try {
    const bytes = await read("region.json");
    const region = parseFile(toText(bytes), "region.json");
    if (!Array.isArray(region.desks) || !region.bundles) throw new PlainError("region.json has no list of desks, or no list of bundles. Pack the region again.");
    checkDesks(region.desks);
    if (pinned && (await sha256(bytes)) !== pinned) findings.add(false, "region.json is not the one that epoch.json names.");
    findings.add(true, `The region's list names ${region.desks.length} desks, each with two public keys.`);
    const catalogue = parseCatalogue(toText(await read("catalogue.json")));
    if ((await catalogueHash(catalogue)) === region.catalogue) return { region, catalogue };
    findings.add(false, "catalogue.json is not the one the desks agreed on, so their tables can't be read with it.");
  } catch (error) {
    findings.add(false, error.message);
  }
  return null;
}

/** Each desk's statement: the right file, signed with the right key, for the right agreement. */
async function checkStatements(read, region, findings) {
  const problems = [];
  const roster = await rosterHash(region);
  const statements = await inParallel(region.desks, AT_ONCE, async (desk) => {
    const wrong = (what) => problems.push(`${desk.name}: ${what}`);
    try {
      const bytes = await read(`${folderOf(desk.code)}/desk.json`);
      const statement = parseFile(toText(bytes), "desk.json");
      if ((await sha256(bytes)) !== desk.sha256) wrong("desk.json is not the one the region's list names.");
      if (!(await signatureFits(statement, desk.sign))) wrong("the signature on desk.json does not fit. Somebody changed the file, or signed it with another key.");
      if (statement.code !== desk.code || statement.roster !== roster) wrong("desk.json was signed for another list of desks.");
      const ownBytes = await read(`${folderOf(desk.code)}/own.json`);
      if ((await sha256(ownBytes)) !== statement.own) wrong("own.json is not the one the desk signed.");
      return { ...statement, figures: parseFile(toText(ownBytes), "own.json").figures };
    } catch (error) {
      wrong(error.message);
      return null;
    }
  });
  findings.report(problems, `All ${region.desks.length} desks signed what they published, for the same list of desks and the same edition.`);
  return statements;
}

/** The bundles: every slice is the table its desk signed. Returns the sums of the sound ones. */
async function checkBundles(read, region, catalogue, statements, findings) {
  const problems = [];
  const totals = new Map();
  const numbers = region.desks.map(() => []);
  await inParallel(catalogue.questions, AT_ONCE, async (question) => {
    const { size } = layoutOf(catalogue, question);
    const pins = region.bundles[question.id] ?? {};
    try {
      const bundle = await read(`bundles/${question.id}.bin`);
      const slices = await read(`bundles/${question.id}.json`);
      if (bundle.length !== region.desks.length * size * 2) throw new PlainError("the bundle has the wrong length.");
      if ((await sha256(bundle)) !== pins.bin) problems.push(`"${question.id}": the bundle is not the one the region's list names.`);
      if ((await sha256(slices)) !== pins.json) problems.push(`"${question.id}": the list of the bundle's parts is not the one the region's list names.`);
      const tables = region.desks.map((_, i) => bundle.subarray(i * size * 2, (i + 1) * size * 2));
      const hashes = await Promise.all(tables.map(sha256));
      const changed = region.desks.filter((_, i) => hashes[i] !== statements[i]?.tables[question.id]);
      changed.forEach((desk) => problems.push(`${desk.name}: the table for "${question.id}" is not the one the desk signed.`));
      tables.forEach((table, i) => numbers[i].push(...fromTableFile(table)));
      if (changed.length === 0) totals.set(question.id, toCounts(addUp(tables.map(fromTableFile))));
    } catch (error) {
      problems.push(`"${question.id}": ${error.message}`);
    }
  });
  findings.report(problems, `The bundles hold ${region.desks.length * catalogue.questions.length} hidden tables, all of them as the desks signed them.`);
  return { totals, numbers };
}

/** The separate table files in the desks' own folders. */
async function checkCopies(read, region, catalogue, statements, findings) {
  const files = region.desks.flatMap((desk, i) => catalogue.questions.map(({ id }) => ({ desk, id, signed: statements[i]?.tables[id] })));
  const problems = await inParallel(files, AT_ONCE, async ({ desk, id, signed }) => {
    try {
      const hash = await sha256(await read(`${folderOf(desk.code)}/tables/${id}.bin`));
      return hash === signed ? null : `${desk.name}: tables/${id}.bin is not the one the desk signed.`;
    } catch (error) {
      return `${desk.name}: ${error.message}`;
    }
  });
  findings.report(problems.filter(Boolean), "The tables in the desks' own folders are the same ones.");
}

/** A desk that published its counts in the open would show up here. */
function checkHiding(region, numbers, findings) {
  const bare = region.desks.filter((_, i) => numbers[i].length > 0 && chanceIfRandom(numbers[i]) < NEVER);
  findings.report(
    bare.map(({ name }) => `${name}: its numbers do not look random, so its counts may be readable.`),
    "Each desk's tables look like random numbers on their own.",
  );
}

/**
 * Added up, the random numbers must be gone. If they are not, cells fall far below zero, or there
 * are more or fewer people than the desks' own figures allow.
 */
function checkSums(region, catalogue, totals, statements, findings) {
  const problems = [];
  let best = { people: 0 };
  for (const question of catalogue.questions) {
    const counts = totals.get(question.id);
    if (!counts) continue;
    const people = counts.reduce((sum, count) => sum + count, 0);
    const limits = region.desks.map((desk, i) => (leavesOut(question, desk.code) ? { least: 0, most: 0 } : peopleBehind(statements[i].figures, question.id)));
    const least = limits.reduce((sum, limit) => sum + limit.least, 0);
    const most = limits.reduce((sum, limit) => sum + limit.most, 0);
    const lowestCell = region.noise === 0 ? 0 : -10 * region.noise - 10;
    const slack = 6 * region.noise * Math.sqrt(counts.length);
    if (Math.min(...counts) < lowestCell || people < least - slack || people > most + slack) {
      problems.push(`"${question.id}": the sum makes no sense, so the random numbers did not cancel. At least one desk published something else than it should have. Or more than ${MOST_IN_TOTAL.toLocaleString("en-GB")} people fell into one cell, which is more than a region's total can hold.`);
    }
    if (people > best.people) best = { people, question };
  }
  if (totals.size === 0) return;
  const example = best.question ? ` For example, ${best.people.toLocaleString("en-GB")} people answered "${best.question.name ?? best.question.id}".` : "";
  findings.report(problems, `Added up, the random numbers are gone and people are left.${example}`);
}
