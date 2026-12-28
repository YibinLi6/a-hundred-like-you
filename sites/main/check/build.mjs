// What "Check our work" needs from files that are not part of the site: the results of our research,
// our copies of the files from NHS England with the addresses of the originals, and a way to count
// our example without any of our code. If one of them is missing, the build ends with an error.

import { access, cp, mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { gzip } from "node:zlib";
import { GOAL, VISITOR } from "./js/example.js";
import { countAnswers, readRecords } from "./js/records.js";
import { RESULTS } from "./js/results.js";

/** What we wrote down before the test on a year that nobody here had looked at, and before the one that comes next. */
const PLANS = { "unseen-year": "research/unseen-year.md", "next-year": "research/NEXT-YEAR.md" };
/** The tests of the AI models. As long as they are not there, the page does without them. */
const MODELS = "models";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const result = (name) => `research/results/${name}.json`;
const isThere = (file) =>
  access(file).then(
    () => true,
    () => false,
  );
/** Packs a file into the same bytes on every computer. Only the tenth byte would differ: it names the system. */
async function pack(bytes, options) {
  const WINDOWS = 10,
    packed = await promisify(gzip)(bytes, options);
  packed[9] = WINDOWS;
  return packed;
}
/** The folder of our copies, and the name one of them has there. */
const COPIES = "files";
const copyOf = (file) => `${COPIES}/${file}.gz`;

/**
 * Adds these files to the built page.
 *
 * :param out: the folder check/ of the built site
 * :param root: the project's folder
 */
export default async function buildCheck({ out, root = ROOT }) {
  const missing = [];
  for (const file of [...RESULTS.map(result), ...Object.values(PLANS)])
    if (!(await isThere(path.join(root, file)))) missing.push(file);
  if (missing.length > 0)
    throw new Error(
      `"Check our work" needs ${missing.join(" and ")}. research/README.md says how to make the results.`,
    );
  const copies = await packFiles({ root });
  const numbers = await publicNumbers({ root, copies });
  await mkdir(path.join(out, "results"), { recursive: true });
  for (const name of [...RESULTS, ...(numbers.models ? [MODELS] : [])])
    await cp(path.join(root, result(name)), path.join(out, "results", `${name}.json`));
  for (const [name, file] of Object.entries(PLANS))
    await cp(path.join(root, file), path.join(out, "results", `${name}.txt`)); // as text, which every browser shows
  await mkdir(path.join(out, COPIES), { recursive: true });
  for (const [name, bytes] of copies) await writeFile(path.join(out, name), bytes);
  await writeFile(path.join(out, "numbers.json"), JSON.stringify(numbers));
}

/** NHS England's files as they are, only packed: a map from "files/knee2223.csv.gz" to its bytes. */
export async function packFiles({ root = ROOT, level = 9 } = {}) {
  const { files } = JSON.parse(await readFile(path.join(root, "tools", "sources.json"), "utf8"));
  return new Map(
    await Promise.all(
      files.map(async ({ file }) => [
        copyOf(file),
        await pack(await readFile(path.join(root, "data", "raw", file)), { level }),
      ]),
    ),
  );
}

/**
 * Everything the page reads from numbers.json.
 *
 * :param copies: what packFiles returned
 */
export async function publicNumbers({ root = ROOT, copies }) {
  const read = async (file) => JSON.parse(await readFile(path.join(root, file), "utf8"));
  const [sources, catalogue, { repeated_rows: repeated }] = await Promise.all(
    ["tools/sources.json", "shared/catalogue/catalogue.json", result("quality")].map(read),
  );
  const raw = (file) => path.join(root, "data", "raw", file);
  // In the order of the questions: first the knee, then the hip, and each year by year.
  const inOrder = sources.files.toSorted((a, b) => b.joint.localeCompare(a.joint) || a.year.localeCompare(b.year));
  const files = await Promise.all(
    inOrder.map(async ({ file, joint, year, url, sha256 }) => ({
      joint,
      year: year.replace("-", "/"), // as it stands in the file itself
      url,
      sha256,
      bytes: (await stat(raw(file))).size,
      copy: { path: copyOf(file), bytes: copies.get(copyOf(file)).length },
    })),
  );
  return {
    sources: { publisher: sources.publisher, licence: sources.licence, releasePage: sources.releasePage, files },
    recipe: {
      ...(await recipe({ files: inOrder, catalogue, raw })),
      twice: ["knee", "hip"].reduce((sum, joint) => sum + repeated[joint].in_the_files_of_two_years, 0),
    },
    models: await isThere(path.join(root, result(MODELS))),
  };
}

/**
 * Two formulas for Excel that count our example in one of its files, and what they give for each.
 *
 * :return: { people, can, files: [{ year, people, can }] }, the first two being the formulas
 */
async function recipe({ files, catalogue, raw }) {
  const question = catalogue.questions.find(({ id }) => id === GOAL);
  const { disability, sex } = catalogue.traits;
  const own = files.filter(({ joint }) => joint === question.joint);
  const texts = await Promise.all(own.map(({ file }) => readFile(raw(file), "utf8")));
  const headings = texts.map((text) => text.slice(0, text.indexOf("\r\n")).split(","));
  const wanted = [
    [catalogue.rows.column, catalogue.rows.keep[0]],
    [sex.column, sex.map[VISITOR.sex][0]],
    [disability.column, disability.map[VISITOR.disability][0]],
    [question.before, VISITOR.now],
    [question.after, `"<=${question.levels.at(-1)}"`], // 9 means no answer
  ];
  const [letters, ...others] = headings.map((names) => wanted.map(([name]) => letterOf(names.indexOf(name))));
  if (others.some((other) => other.join() !== letters.join()))
    throw new Error("The knee files have their columns in different places, so one formula doesn't fit all of them.");
  const parts = wanted.map(([, value], i) => `${letters[i]}:${letters[i]},${value}`);
  const after = letters.at(-1);

  const size = question.levels.length;
  const group = question.traits.reduce(
    (sum, name) => sum * catalogue.traits[name].bins.length + catalogue.traits[name].bins.indexOf(VISITOR[name]),
    0,
  );
  const counted = texts.map((text, i) => {
    const records = readRecords(text, own[i].file);
    const { england } = countAnswers(
      question,
      catalogue,
      [records],
      Object.fromEntries(records.records.map((record) => [record[0], "england"])),
    );
    const answers = england.slice(group * size, (group + 1) * size);
    return {
      year: own[i].year.replace("-", "/"),
      people: answers.reduce((sum, people) => sum + people, 0),
      can: question.counted.reduce((sum, level) => sum + answers[question.levels.indexOf(level)], 0),
    };
  });
  return {
    people: `=COUNTIFS(${parts.join(",")})`,
    can: `=COUNTIFS(${parts.join(",")},${after}:${after},">=${question.counted[0]}")`,
    files: counted,
  };
}

/** The name of a spreadsheet's column: A for 0, Z for 25, AA for 26. */
const letterOf = (place) =>
  (place < 26 ? "" : letterOf(Math.floor(place / 26) - 1)) + String.fromCharCode(65 + (place % 26));
