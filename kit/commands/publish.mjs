import { readdir, rm } from "node:fs/promises";
import path from "node:path";
import { FEW } from "../lib/answer.js";
import { compactJson, fromBase64Url, sha256, toTableFile } from "../lib/bytes.js";
import { catalogueHash, leavesOut, parseCatalogue } from "../lib/catalogue.js";
import { hide, secretsWith } from "../lib/hide.js";
import { checkSecret } from "../lib/key-files.js";
import { signatureFits, signed } from "../lib/keys.js";
import { noiseShare } from "../lib/noise.js";
import { ownFigures } from "../lib/own.js";
import { PlainError } from "../lib/plain-error.js";
import { checkLeftOut, editionOf, folderOf, FORMAT, listNumber } from "../lib/region.js";
import { noRoomFor, roomInTotal, tally } from "../lib/tally.js";
import { cleanName, howMany, inEnglish } from "../lib/text.js";
import { parseWords } from "../lib/words.js";
import { aboutAgain, labelOf } from "./again.mjs";
import { aboutFiles, readAnswers, refuseOdd, refuseUnknown } from "./answers.mjs";
import { deskLines } from "./desks.mjs";
import { alone, isInside, jsonBytes, readKitFile, readRoster, readText, writeWhole } from "./files.mjs";
import { readOptions } from "./options.mjs";

export const HELP = `Turns a desk's answers into hidden tables, ready to upload. Run it at the desk.

  node desk.mjs publish --private north/desk.private.json --roster roster.json
                        --catalogue catalogue.json --answers north/answers.csv --site site
                        --list "5243 d105 ..."

  --private         the desk's private key file. The command also notes in it what was published.
  --roster          the region's list of desks
  --catalogue       the questions to count
  --answers         the desk's own answers, as CSV. Repeat it for several files. If the catalogue's
                    questions name a "joint", say which file is which: --answers knee=knees.csv
  --words           a file with your own words, if your columns or answers have other names than in the
                    catalogue. README.md has an example.
  --site            the folder of the region's site. The desk gets a folder of its own inside.
  --list            the list number, once all desks have told each other that they have the same one.
                    Leave it out for a first look at the counts, the list and its number.
  --accept-unknown  go on when more than 5 of 100 answers in a column are not in the catalogue, or
                    when none of a file's rows is one to count
  --accept-odd      go on when some answers don't look right: best and worst swapped, nearly all of
                    them missing, everybody's the same, or what looks like several rows for one patient
  --accept-large    go on when so many people here are alike that the region's total could go wrong.
                    Only if you have asked the others how many people the whole region has.
  --statement       one or two sentences on who runs this desk and where the answers come from
  --own-figures     also give this desk's own share for each question, for everybody to read. README.md
                    says what can be worked out from it. If the answers are not public, all desks have
                    to agree. A figure is held back if only ${FEW} people or fewer are on one side of it.
  --records-are-public
                    with --own-figures, hold nothing back. Only for answers that anybody can already
                    read one by one, such as the records that NHS England publishes.`;

export async function run(args) {
  const { values } = readOptions(args, {
    private: { needed: "the desk's private key file" },
    roster: { needed: "the region's list of desks" },
    catalogue: { needed: "the file with the questions" },
    answers: { needed: "the CSV with the desk's answers", multiple: true },
    words: {},
    site: { needed: "the folder of the region's site" },
    list: {},
    "accept-unknown": { type: "boolean", default: false },
    "accept-odd": { type: "boolean", default: false },
    "accept-large": { type: "boolean", default: false },
    statement: {},
    "own-figures": { type: "boolean", default: false },
    "records-are-public": { type: "boolean", default: false },
  });
  const secret = await readSecret(values.private);
  const roster = await readRoster(values.roster);
  const catalogue = parseCatalogue(await readText(values.catalogue, "The catalogue"));
  const folder = path.join(values.site, folderOf(secret.code));
  await checkAgreement(secret, roster, catalogue, values);
  await refuseAgain(secret, roster, folder, values);

  const words = values.words ? parseWords(await readText(values.words, "The file with your own words"), catalogue) : null;
  const sheets = await readAnswers(values.answers, catalogue, secret.code, words, { acceptsOdd: values["accept-odd"] });
  if (!values["accept-unknown"]) refuseUnknown(sheets);
  if (!values["accept-odd"]) refuseOdd(sheets);
  const counts = countAll(catalogue, sheets, secret.code);
  const figuresFor = (options) => ownFigures(catalogue, (id) => counts.get(id), secret.code, options);
  const { figures: shares } = figuresFor({ arePublic: true }); // the desk itself sees all of them
  const { figures, heldBack } = values["own-figures"] ? figuresFor({ arePublic: values["records-are-public"] }) : { figures: null, heldBack: {} };
  console.log(aboutCounts({ secret, roster, catalogue, counts, shares, figures, heldBack, sheets }));
  if (!values["accept-large"]) refuseLarge(roster, catalogue, counts);
  const edition = await editionOf(roster), claim = await claimOf(edition, counts);
  await checkList(roster, values.list, () => hasPublished(secret, edition, claim));

  // Up to here nothing was written. The first thing is a note of what is about to be published.
  await claimEdition(values.private, edition, claim);

  const tables = await hideAll(catalogue, counts, secret, roster, edition);
  const hashes = {};
  for (const [id, table] of tables) {
    const bytes = toTableFile(table);
    hashes[id] = await sha256(bytes);
    await writeWhole(path.join(folder, "tables", `${id}.bin`), bytes);
  }
  await removeStrayTables(path.join(folder, "tables"), catalogue);

  const own = jsonBytes({ format: FORMAT, code: secret.code, epoch: roster.epoch, figures, ...(Object.keys(heldBack).length > 0 && { heldBack }) });
  await writeWhole(path.join(folder, "own.json"), own);

  await sign(path.join(folder, "desk.json"), secret, {
    format: FORMAT,
    code: secret.code,
    name: secret.name,
    statement: cleanName(values.statement ?? `${secret.name} counted its own answers and published this desk.`),
    region: roster.id,
    epoch: roster.epoch,
    catalogue: roster.catalogue,
    roster: edition.roster,
    noise: roster.noise,
    agree: secret.agree.public,
    sign: secret.sign.public,
    own: await sha256(own),
    tables: hashes,
  });

  console.log(aboutFolder({ roster, counts, figures, folder, privateFile: values.private }));
}

async function readSecret(file) {
  const secret = await readKitFile(file, "The private key file");
  await checkSecret(secret, file);
  return secret;
}

/** Everything that must fit before a single number leaves the desk. */
async function checkAgreement(secret, roster, catalogue, { private: privateFile, site, "own-figures": givesOwn }) {
  const listed = roster.desks.find((desk) => desk.code === secret.code);
  if (!listed) {
    throw new PlainError(`${secret.name} (${secret.code}) is not in this roster. Send your desk.public.json to whoever makes it, and wait for the new one.`);
  }
  if (listed.agree !== secret.agree.public || listed.sign !== secret.sign.public) {
    throw new PlainError(`The roster holds other keys for ${secret.code} than your private file. Somebody may have swapped them, and could then uncover your tables. Do not publish. Ask for a roster with your real keys.`);
  }
  if ((await catalogueHash(catalogue)) !== roster.catalogue) {
    throw new PlainError("This is not the catalogue the region agreed on. With another one the random numbers would not cancel. Use the file that came with the roster. If the questions changed on purpose, make a new roster with the new catalogue.");
  }
  checkLeftOut(roster, catalogue);
  if (isInside(site, privateFile)) {
    throw new PlainError(`${privateFile} lies inside ${site}, the folder that gets published. Move your private key file somewhere else first.`);
  }
  if (givesOwn && roster.noise > 0) {
    throw new PlainError("This region agreed on noise, and a desk's own figures are exact enough to undo it. Leave --own-figures out.");
  }
}

/**
 * A desk publishes the answers of the same people only once. It can notice another edition by the note in
 * its private file, or by what is still in its folder. A region's id stands for one period, so another
 * edition with the same id is about the same people. With new keys and a new folder there is nothing left
 * to notice, so everybody is asked as well, in checkList.
 */
async function refuseAgain(secret, roster, folder, { private: privateFile }) {
  const noted = Object.keys(secret.published).filter((epoch) => epoch !== roster.epoch);
  const last = await readKitFile(path.join(folder, "desk.json"), "desk.json").catch(() => null); // most often there is none
  const isThere = last?.region === roster.id && last.epoch !== roster.epoch;
  if (noted.length === 0 && !isThere) return;
  const where = noted.length > 0 ? `This is noted in ${privateFile}` : `Its files are still in ${folder}`;
  throw new PlainError(`Nothing is published. ${aboutAgain(`${secret.name} has already published another edition, ${labelOf({ epoch: noted.at(-1) ?? last.epoch })}. ${where}.`, [
    `Are these other people, such as the next year's patients? Then it is safe. Ask for a list with an id
  of its own, such as lakes-2027.`,
    `Was the old edition given up, because a desk never published, and did that desk tell you so itself?
  Then it is safe, too. Nobody can add it up.`])}

Every edition needs new keys, made in a new folder, a new list, and a new folder for --site.`);
}

/**
 * This desk's own keys in the list are right, but the others' keys matter just as much. Whoever
 * makes the list could give one desk false keys for all the others, and then work out the random
 * numbers that hide its tables. If all desks have the same list, and each has found its own keys in
 * it, then all keys are right. Only the people at the desks can find out whether it is the same.
 */
async function checkList(roster, given, isPublished) {
  const number = await listNumber(roster);
  const plain = (text) => text.replace(/\s/g, "").toLowerCase();
  if (given !== undefined && plain(given) === plain(number)) return;
  if (given !== undefined) {
    throw new PlainError(`Your roster has another list number than the one you gave:\n\n  ${number}\n\nLook for a typing mistake first. If the other desks really have a different number, their list is not the same as yours, and somebody may have swapped keys. Do not publish then. Find out where the difference comes from.`);
  }
  if (isPublished()) {
    throw new PlainError(`You have published just these answers already, with this list. Nothing new is written. If you need the files of your desk once more, run this again with\n\n  --list "${number}"`);
  }
  const desks = await deskLines(roster.desks);
  throw new PlainError(`Nothing is published yet. First make sure that every desk has the same list. This is yours:

${desks.join("\n")}

  Region:      ${roster.name}
  Edition:     ${roster.epoch}
  Totals:      ${roster.noise ? `with noise of ${roster.noise} people in each cell` : "exact, without noise"}
  List number: ${number}

Did you ever publish the answers of these same people before? Then stop here. Whoever takes the old
total away from the new one sees what changed, such as a hospital's table or one patient's answers.

Is every name in the list a real clinic, and is the rest what you agreed on? Then compare the list number
with every other desk yourself, for example in a video call. Read it out. Don't share your screen: the
counts above are for nobody but you. Do not leave this to the person who made the list. If all of them
have the same number, run this again with

  --list "${number}"`);
}

function countAll(catalogue, sheets, code) {
  return new Map(catalogue.questions.map((question) => {
    const own = leavesOut(question, code) ? [] : sheets.filter(({ joint }) => joint === question.joint);
    return [question.id, tally(catalogue, question, own)];
  }));
}

/**
 * One edition, one set of answers. The random numbers of an edition are always the same ones. If a
 * desk published two different tables under them, anyone who kept both could subtract one from the
 * other. The random numbers would vanish and leave what changed: often a single person's answers.
 * So the private file notes what was published, and anything else is refused for that edition:
 * other answers, another catalogue, or another list of desks (the roster's hash covers both).
 */
const claimOf = ({ roster }, counts) => sha256(compactJson({ roster, counts: [...counts].map(([id, table]) => [id, [...table]]) }));

/** Whether the desk has published just this. Stops if it was something else, also at a first look, before anybody makes a call. */
function hasPublished({ name, published }, { epoch }, claim) {
  const before = published[epoch];
  if (before && before !== claim) {
    throw new PlainError(`${name} has already published something else under this edition (${epoch}): other answers, or another list of desks. Publishing twice under one edition would show what changed in between. A new edition shows the same, if every desk has published this one: the old total minus the new one. Then let it stand, and say next to the figure what is wrong with it. Ask for a new roster, which starts a new edition, only if some desk has not published yet. After that nobody may publish under this one any more.`);
  }
  return before === claim;
}

/**
 * The note is on the disk before the first table is written, in case the computer stops in between.
 * Another run may have written one while this one was counting, so the file is read again here.
 */
async function claimEdition(privateFile, edition, claim) {
  await alone(`${privateFile}.lock`, async () => {
    const secret = await readSecret(privateFile);
    if (hasPublished(secret, edition, claim)) return;
    secret.published[edition.epoch] = claim;
    await writeWhole(privateFile, jsonBytes(secret), { mode: 0o600, flush: true });
  });
}

/** Stops if the region's total could go past the largest number that it can hold. Nobody could notice that afterwards. */
function refuseLarge(roster, catalogue, counts) {
  for (const question of catalogue.questions) {
    const problem = noRoomFor(question, counts.get(question.id), roster);
    if (!problem) continue;
    throw new PlainError(`Nothing is published. ${problem}

Both need a new list. Two lists, such as one for each half of the year, are two regions, and "combine"
adds them up.

Or do all desks together have at most ${inEnglish(roomInTotal(roster))} people who answered "${question.id}"? Ask the others.
Then there is room for everybody, and you can run this again with --accept-large`);
  }
}

async function hideAll(catalogue, counts, secret, roster, edition) {
  const secrets = await secretsWith({ code: secret.code, private: secret.agree.private }, roster.desks);
  return Promise.all(catalogue.questions.map(async ({ id }) => {
    let table = [...counts.get(id)];
    if (roster.noise > 0) {
      const share = await noiseShare(roster.noise, roster.desks.length, fromBase64Url(secret.noise), edition, id, table.length);
      table = table.map((count, cell) => count + share[cell]);
    }
    return [id, await hide(table, secret.code, secrets, edition, id)];
  }));
}

/**
 * Signs the desk's statement. A signature comes out different every time, and the region's list
 * names the hash of this file. So if the file already says the same, it stays as it is, and
 * publishing the same answers again changes nothing.
 */
async function sign(file, secret, statement) {
  const { signature, ...said } = await readKitFile(file, "desk.json").catch(() => ({}));
  const isSame = JSON.stringify(said) === JSON.stringify(statement) && await signatureFits({ ...said, signature }, secret.sign.public);
  if (!isSame) await writeWhole(file, jsonBytes(await signed(statement, secret.sign.private)));
}

/** Tables of questions that are no longer in the catalogue would only confuse people. */
async function removeStrayTables(folder, catalogue) {
  const wanted = new Set(catalogue.questions.map(({ id }) => `${id}.bin`));
  const strays = (await readdir(folder)).filter((file) => file.endsWith(".bin") && !wanted.has(file));
  await Promise.all(strays.map((file) => rm(path.join(folder, file))));
}

/** What was read and counted. The desk sees it before anything is written, so it can still turn back. */
function aboutCounts({ secret, roster, catalogue, counts, shares, figures, heldBack, sheets }) {
  const { note, sentence } = aboutHeldBack(shares, figures, heldBack);
  const width = Math.max(...catalogue.questions.map(({ id }) => id.length));
  const line = (id, ...numbers) => `  ${id.padEnd(width)}${numbers.map((number) => String(number ?? "").padStart(8)).join("")}`;
  const lines = catalogue.questions.map((question) => {
    const people = counts.get(question.id).reduce((sum, count) => sum + count, 0), { before, of100 } = shares[question.id] ?? {};
    if (leavesOut(question, secret.code)) return `${line(question.id, 0)}  left out, as the catalogue says`;
    if (people === 0) return `${line(question.id, 0)}  nobody. If you expected people here, check the column and its values.`;
    return line(question.id, people, before, of100) + note(question.id);
  });
  return `${secret.name} (${secret.code}), edition ${roster.epoch}

${aboutFiles(sheets)}

How many people answered each question, and how many of 100 gave an answer that counts, before and
after treatment. ${figures ? "With --own-figures, everybody can read them, unless held back." : "Only you see these numbers."} Do they look right?

${line("", "people", "before", "after")}
${lines.join("\n")}${sentence}
`;
}

/**
 * What nobody else can read although the desk gives figures of its own: a note for a question's line, and
 * a sentence below all lines. Both are empty if that is nothing.
 *
 * :param shares: all of the desk's own figures. The other two are what goes into own.json
 */
function aboutHeldBack(shares, figures, heldBack) {
  const whole = Object.keys(heldBack), before = Object.keys(figures ?? {}).filter((id) => figures[id].before !== shares[id].before);
  const all = `of ${Object.keys(shares).length} figures`;
  const what = [
    whole.length > 0 && `${whole.length} ${all}`,
    before.length > 0 && `the share before treatment of ${before.length} ${whole.length > 0 ? "more" : all}`,
  ].filter(Boolean).join(" and ");
  return {
    note: (id) => (whole.includes(id) ? "  held back" : before.includes(id) ? '  "before" held back' : ""),
    sentence: what && `

Held back: ${what}, because only ${FEW} people or fewer
gave an answer that counts, or only ${FEW} or fewer gave another one.`,
  };
}

const aboutFolder = ({ roster, counts, figures, folder, privateFile }) => `Written to ${folder}, all of it safe to publish:
  desk.json  who this desk is and what it published, signed
  own.json   ${figures ? `the desk's own shares, rounded, for ${Object.keys(figures).length} of ${howMany(counts.size, "question")}` : "says that this desk gives no figures of its own"}
  tables/    ${howMany(counts.size, "hidden table")}${roster.noise ? ", with this desk's part of the noise" : ""}

Keep your private key file until the region has been packed and checked. Then delete it, so that
nobody can ever uncover these tables with it. The next edition gets new keys. The file is
${privateFile}`;
