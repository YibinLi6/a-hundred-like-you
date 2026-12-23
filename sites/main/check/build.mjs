// What "Check our work" shows from files that are not part of the site: the results of our research,
// the addresses and sizes of the four files from NHS England, and a way to count our example without
// any of our code. If one of them is missing, the build ends with an error.

import { access, cp, mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { countAnswers, readRecords } from "./js/records.js";
import { LINKED, RESULTS } from "./js/results.js";

/** The tests of the AI models. As long as they are not there, the page does without them. */
const MODELS = "models";
/** Our example: a woman with a disability who can't kneel. */
const EXAMPLE = { question: "knee-kneel", now: "0", disability: "yes", sex: "woman" };

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const result = (name) => `research/results/${name}.json`;
const isThere = (file) => access(file).then(() => true, () => false);

/**
 * Adds these files to the built page.
 *
 * :param out: the folder check/ of the built site
 * :param root: the project's folder
 */
export default async function buildCheck({ out, root = ROOT }) {
  const numbers = await publicNumbers({ root });
  const names = [...RESULTS, ...LINKED, ...(numbers.models ? [MODELS] : [])];
  const missing = [];
  for (const name of names) if (!(await isThere(path.join(root, result(name))))) missing.push(result(name));
  if (missing.length > 0) throw new Error(`"Check our work" needs ${missing.join(" and ")}. research/README.md says how to make the results.`);
  await mkdir(path.join(out, "results"), { recursive: true });
  for (const name of names) await cp(path.join(root, result(name)), path.join(out, "results", `${name}.json`));
  await writeFile(path.join(out, "numbers.json"), JSON.stringify(numbers));
}

/** Everything the page reads from numbers.json. */
export async function publicNumbers({ root = ROOT } = {}) {
  const read = async (file) => JSON.parse(await readFile(path.join(root, file), "utf8"));
  const [sources, catalogue] = await Promise.all([read("tools/sources.json"), read("shared/catalogue/catalogue.json")]);
  const raw = (file) => path.join(root, "data", "raw", file);
  // In the order of the questions: first the knee, then the hip, and each year by year.
  const inOrder = sources.files.toSorted((a, b) => b.joint.localeCompare(a.joint) || a.year.localeCompare(b.year));
  const files = await Promise.all(inOrder.map(async ({ file, joint, year, url, sha256 }) => ({
    joint,
    year: year.replace("-", "/"), // as it stands in the file itself
    url,
    sha256,
    bytes: (await stat(raw(file))).size,
  })));
  return {
    sources: { publisher: sources.publisher, licence: sources.licence, releasePage: sources.releasePage, files },
    recipe: await recipe({ files: inOrder, catalogue, raw }),
    models: await isThere(path.join(root, result(MODELS))),
  };
}

/**
 * Two formulas for Excel that count our example in one of its files, and what they give for each.
 *
 * :return: { people, can, files: [{ year, people, can }] }, the first two being the formulas
 */
async function recipe({ files, catalogue, raw }) {
  const question = catalogue.questions.find(({ id }) => id === EXAMPLE.question);
  const { disability, sex } = catalogue.traits;
  const own = files.filter(({ joint }) => joint === question.joint);
  const texts = await Promise.all(own.map(({ file }) => readFile(raw(file), "utf8")));
  const headings = texts.map((text) => text.slice(0, text.indexOf("\r\n")).split(","));
  const wanted = [
    [catalogue.rows.column, catalogue.rows.keep[0]],
    [sex.column, sex.map[EXAMPLE.sex][0]],
    [disability.column, disability.map[EXAMPLE.disability][0]],
    [question.before, EXAMPLE.now],
    [question.after, `"<=${question.levels.at(-1)}"`], // 9 means no answer
  ];
  const [letters, others] = headings.map((names) => wanted.map(([name]) => letterOf(names.indexOf(name))));
  if (letters.join() !== others.join()) throw new Error("The knee files have their columns in different places, so one formula doesn't fit both.");
  const parts = wanted.map(([, value], i) => `${letters[i]}:${letters[i]},${value}`);
  const after = letters.at(-1);

  const size = question.levels.length;
  const group = question.traits.reduce((sum, name) => sum * catalogue.traits[name].bins.length + catalogue.traits[name].bins.indexOf(EXAMPLE[name]), 0);
  const counted = texts.map((text, i) => {
    const records = readRecords(text, own[i].file);
    const { england } = countAnswers(question, catalogue, [records], Object.fromEntries(records.records.map((record) => [record[0], "england"])));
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
const letterOf = (place) => (place < 26 ? "" : letterOf(Math.floor(place / 26) - 1)) + String.fromCharCode(65 + (place % 26));
