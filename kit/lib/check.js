// Checks a region the way a stranger would: with its public files and nothing else.

import { fromTableFile, partsOf, sha256, toText } from "./bytes.js";
import { leavesOut } from "./catalogue.js";
import { addUp, canBeCounts, MOST_IN_TOTAL, toCounts } from "./hide.js";
import { signatureFits } from "./keys.js";
import { layoutOf } from "./layout.js";
import { openRegion } from "./open.js";
import { checkFigures, countedBehind, peopleBehind, roomForNoise } from "./own-check.js";
import { inParallel } from "./parallel.js";
import { PlainError } from "./plain-error.js";
import { chanceIfRandom } from "./random.js";
import { checkStatement, extraFiles, folderOf, isSignedFor, parseFile, rosterHash } from "./region.js";

const AT_ONCE = 16;
/** Random numbers look this uneven once in a billion times, so a failure means something. */
const NEVER = 1e-9;
/** Random numbers that did not cancel may look like counts by luck. This is how much luck is too much. */
const HARDLY = 1e-3;

/**
 * :param read: a function that takes a path inside the region, such as "region.json", and returns
 *   its bytes. When it can't, it throws an error with a plain message.
 * :param options: { everyTable, pinned, named }. `everyTable` says whether to read the desks' separate table
 *   files as well, not only the bundles. `pinned` is the SHA-256 that region.json must have, if
 *   somebody else vouches for it. `named` is what a site's epoch.json says about this region besides
 * :return: { region, findings }, each finding { ok, text } in plain words. A finding with `note: true`
 *   is nothing wrong, but good to know
 */
export async function checkRegion(read, { everyTable = true, named, ...options } = {}) {
  const findings = new Findings();
  let opened;
  try {
    opened = await openRegion(read, options);
  } catch (error) {
    findings.add(false, error.message); // without the list of desks and the catalogue there is nothing to check
    return { region: null, findings: findings.list };
  }
  const { region, catalogue } = opened;
  findings.add(true, `The region's list names ${region.desks.length} desks, each with two public keys.`);
  if (named) checkNamed(region, named, findings);
  const statements = await checkStatements(read, region, findings);
  const { totals, numbers } = await checkBundles(read, region, catalogue, statements, findings);
  if (everyTable) await checkCopies(read, region, catalogue, statements, findings);
  await checkExtras(read, region, findings);
  checkHiding(region, numbers, findings);
  checkSums(region, catalogue, totals, statements, findings);
  if (region.noise > 0) findings.note(aboutNoise(region, statements));
  return { region, findings: findings.list };
}

class Findings {
  list = [];

  add(ok, text) {
    this.list.push({ ok, text });
  }

  note(text) {
    this.list.push({ ok: true, note: true, text });
  }

  /** One good finding when there are no problems, or else the first few of them by name. */
  report(problems, good) {
    if (problems.length === 0) this.add(true, good);
    for (const problem of problems.slice(0, 5)) this.add(false, problem);
    if (problems.length > 5) this.add(false, `And ${problems.length - 5} more like this.`);
  }
}

/** What a site's epoch.json says about a region. Its page counts with that, and never sees the region's own list. */
function checkNamed(region, named, findings) {
  const bundles = Object.fromEntries(Object.entries(region.bundles).map(([id, { bin }]) => [id, bin])),
    has = { ...region, desks: region.desks.length };
  const wrong = [
    ...["id", "name", "epoch", "catalogue", "noise", "desks"].filter(
      (field) => named[field] !== undefined && named[field] !== has[field],
    ),
    ...Object.keys(named.bundles ?? {}).filter((id) => named.bundles[id] !== bundles[id]),
  ];
  findings.report(
    wrong.map((what) => `The site's epoch.json says something else about this region than its own list: "${what}".`),
    "The site's epoch.json says the same about this region as its own list.",
  );
}

/** Each desk's statement: the right file, signed with the right key, for the right agreement. */
async function checkStatements(read, region, findings) {
  const problems = [];
  const { noise } = region,
    roster = await rosterHash(region);
  const statements = await inParallel(region.desks, AT_ONCE, async (desk) => {
    const { code, name, sign, sha256: pinned } = desk;
    const wrong = (what) => problems.push(`${name}: ${what}`);
    try {
      const bytes = await read(`${folderOf(code)}/desk.json`);
      const statement = parseFile(toText(bytes), "desk.json");
      if ((await sha256(bytes)) !== pinned) wrong("desk.json is not the one the region's list names.");
      if (!(await signatureFits(statement, sign)))
        wrong("the signature on desk.json does not fit. Somebody changed the file, or signed it with another key.");
      await checkStatement(statement);
      if (!isSignedFor(statement, region, desk, roster)) wrong("desk.json was signed for another list of desks.");
      return { ...statement, figures: await readOwn(read, code, { own: statement.own, noise }, wrong) };
    } catch (error) {
      wrong(error.message);
      return null;
    }
  });
  findings.report(
    problems,
    `All ${region.desks.length} desks signed what they published, for the same list of desks and the same edition.`,
  );
  return statements;
}

/**
 * A desk's own figures, and what it holds back. It is null if the desk gives none, or if nobody may use them. Then its
 * tables can still be sound.
 *
 * :param own: the hash of own.json that the desk signed, and :param noise: the one of the region
 */
async function readOwn(read, code, { own: hash, noise }, wrong) {
  try {
    const bytes = await read(`${folderOf(code)}/own.json`),
      isSigned = (await sha256(bytes)) === hash;
    if (!isSigned) wrong("own.json is not the one the desk signed.");
    const own = parseFile(toText(bytes), "own.json");
    checkFigures(own, noise);
    return isSigned && own.figures ? { ...own.heldBack, ...own.figures } : null; // what the desk didn't sign is not its word
  } catch (error) {
    wrong(error.message);
    return null;
  }
}

/** The bundles: every slice is the table its desk signed. Returns the sums of the sound ones. */
async function checkBundles(read, region, catalogue, statements, findings) {
  const problems = [];
  const totals = new Map();
  const numbers = region.desks.map(() => []);
  await inParallel(catalogue.questions, AT_ONCE, async (question) => {
    const { id } = question,
      { bin, json } = region.bundles[id] ?? {};
    try {
      const bundle = await read(`bundles/${id}.bin`);
      const list = await read(`bundles/${id}.json`);
      const parts = partsOf(bundle, region.desks.length, layoutOf(catalogue, question).size);
      if ((await sha256(bundle)) !== bin) problems.push(`"${id}": the bundle is not the one the region's list names.`);
      if ((await sha256(list)) !== json)
        problems.push(`"${id}": the list of the bundle's parts is not the one the region's list names.`);
      const hashes = await Promise.all(parts.map(sha256));
      const changed = region.desks.filter((_, i) => hashes[i] !== statements[i]?.tables[id]);
      changed.forEach((desk) => problems.push(`${desk.name}: the table for "${id}" is not the one the desk signed.`));
      parts.forEach((part, i) => numbers[i].push(...fromTableFile(part)));
      if (changed.length === 0) totals.set(id, toCounts(addUp(parts.map(fromTableFile))));
      problems.push(...falseNames(id, list, region, statements));
    } catch (error) {
      problems.push(`"${id}": ${error.message}`);
    }
  });
  findings.report(
    problems,
    `The bundles hold ${region.desks.length * catalogue.questions.length} hidden tables, all of them as the desks signed them.`,
  );
  return { totals, numbers };
}

/**
 * The list next to a bundle names the hash of each desk's part. Pages use it to tell which desk's part
 * was changed on the way, so a false hash in there would put the blame on the wrong desk.
 */
function falseNames(id, list, region, statements) {
  const file = `bundles/${id}.json`;
  let named;
  try {
    named = JSON.parse(toText(list));
  } catch {
    throw new PlainError(`${file} is not valid JSON.`);
  }
  const strangers = Object.keys(named ?? {}).length - region.desks.length;
  return [
    ...region.desks
      .filter(({ code }, i) => statements[i] && named?.[code] !== statements[i].tables[id])
      .map(({ name }) => `${name}: ${file} names another hash for its table than the desk signed.`),
    ...(strangers > 0 ? [`"${id}": ${file} names desks that are not in the region.`] : []),
  ];
}

/** The separate table files in the desks' own folders. */
async function checkCopies(read, region, catalogue, statements, findings) {
  const files = region.desks.flatMap((desk, i) =>
    catalogue.questions.map(({ id }) => ({ desk, file: `tables/${id}.bin`, hash: statements[i]?.tables[id] })),
  );
  findings.report(
    await otherFiles(read, files, "the desk signed"),
    "The tables in the desks' own folders are the same ones.",
  );
}

/** What somebody else put into the desks' folders, if there is anything. */
async function checkExtras(read, region, findings) {
  const files = extraFiles(region);
  if (files.length === 0) return;
  findings.report(
    await otherFiles(read, files, "the region's list names"),
    `${files.length} more files in the desks' folders are the ones the region's list names. No desk signed them.`,
  );
}

/** Which of these files in the desks' folders, each { desk, file, hash }, are missing or have another hash, in words. */
async function otherFiles(read, files, right) {
  const problems = await inParallel(files, AT_ONCE, async ({ desk, file, hash }) => {
    try {
      return (await sha256(await read(`${folderOf(desk.code)}/${file}`))) === hash
        ? null
        : `${desk.name}: ${file} is not the one ${right}.`;
    } catch (error) {
      return `${desk.name}: ${error.message}`;
    }
  });
  return problems.filter(Boolean);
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
 * are more or fewer people than the desks' own figures allow. The same figures say how many of these
 * people can have given an answer that counts, so a desk can't make up a headline unless it says so.
 */
function checkSums(region, catalogue, totals, statements, findings) {
  const problems = [];
  const unsure = [];
  let best = { people: 0 };
  for (const question of catalogue.questions) {
    const counts = totals.get(question.id);
    if (!counts) continue;
    const people = counts.reduce((sum, count) => sum + count, 0);
    const { levels, counted } = layoutOf(catalogue, question);
    const can = counts.reduce((sum, count, cell) => sum + (counted.includes(cell % levels.length) ? count : 0), 0);
    const limits = (behind) =>
      together(
        region.desks.map((desk, i) =>
          leavesOut(question, desk.code)
            ? { least: 0, most: 0 }
            : behind(statements[i].figures, question.id, region.noise),
        ),
      );
    const { least, most } = limits(peopleBehind),
      able = limits(countedBehind);
    const slack = roomForNoise(region.noise, counts.length, givingFigures(statements).length);
    if (!canBeCounts(counts, region.noise) || people < least - slack || people > most + slack) {
      problems.push(
        `"${question.id}": the sum makes no sense, so the random numbers did not cancel. At least one desk published something else than it should have. Or more than ${MOST_IN_TOTAL.toLocaleString("en-GB")} people fell into one cell, which is more than a region's total can hold.`,
      );
    } else if (can < able.least - slack || can > able.most + slack) {
      problems.push(
        `"${question.id}": added up, ${can} of ${people} people gave an answer that counts. By the desks' own figures it can only be ${Math.max(0, Math.ceil(able.least - slack))} to ${Math.floor(able.most + slack)}. At least one desk's hidden table holds something else than it says in the open.`,
      );
    } else if (most === Infinity && luckNeeded(counts) > HARDLY) unsure.push(`"${question.id}"`);
    if (people > best.people) best = { people, question };
  }
  if (totals.size === 0) return;
  const example = best.question
    ? ` For example, ${best.people.toLocaleString("en-GB")} people answered "${best.question.name ?? best.question.id}".`
    : "";
  findings.report(problems, `Added up, the random numbers are gone and people are left.${example}`);
  if (unsure.length > 0)
    findings.note(
      `${unsure.join(", ")}: with so few cells and such large counts, nobody can tell for sure that no random numbers are left.`,
    );
}

/** Noise is nothing wrong, but whoever reads these numbers has to know of it. */
function aboutNoise({ noise }, statements) {
  const desks = givingFigures(statements).length;
  const own =
    desks === 0
      ? ""
      : ` So does each figure that ${desks === 1 ? "1 desk gives of its" : `${desks} desks give of their`} own.`;
  return `By agreement every total carries noise, about ${noise} ${noise === 1 ? "person" : "people"} in each cell.${own}`;
}

const givingFigures = (statements) => statements.filter((statement) => statement?.figures);

const together = (limits) => ({
  least: limits.reduce((sum, { least }) => sum + least, 0),
  most: limits.reduce((sum, { most }) => sum + most, 0),
});

/** How likely it is that random numbers are all as small as these counts. In a table of a few cells, it can happen. */
const luckNeeded = (counts) => ((Math.max(...counts) + 1) / 65_536) ** counts.length;
