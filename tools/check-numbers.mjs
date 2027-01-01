// Looks for statistics in our public texts that nobody can account for. Every number people read
// must be a fact in shared/catalogue/facts.json, or stand in tools/other-numbers.json with the
// place it comes from. An entry there can be meant for some texts only, or for all in a folder such as
// "docs/", which it names under "in".
// The numbers on the cards in a cards.json come from research. They must stand in the SOURCES.md
// next to it, in the part about the same card.
//
//   node tools/check-numbers.mjs [file ...]     our public texts, if you name none

import { readFile } from "node:fs/promises";
import path from "node:path";
import { exists, filesIn, inRoot, isStarted, readJson, ROOT } from "./files.mjs";

export const WHAT_TO_DO =
  "Use a fact from shared/catalogue/facts.json, or add the number to tools/other-numbers.json with its source. For a card, say where the number comes from in the SOURCES.md next to it.";

/** Things we count. A bare number in front of one of them is a statistic. */
const COUNTED =
  "people|women|men|patients|operations|hospitals|trusts|providers|desks|regions|questions|goals|worries|answers|tables|cells|files|rows|records|KB|MB";
const NUMBER = String.raw`\d+(?:[.,]\d+)*`;
const ADDRESS = /https?:\/\/[^\s"'<>]+/g; // "%20" in an address is no percentage

const SHARES = [
  new RegExp(`(?<number>${NUMBER}) (?:of|out of|in) (?:every )?100\\b`, "gi"),
  new RegExp(`(?<number>${NUMBER}) ?(?:%|percent\\b|per cent\\b)`, "gi"),
];
const COUNTS = [
  /(?<![\d.,])(?<number>[1-9]\d{0,2}(?:,\d{3})+)(?![\d,])/g,
  new RegExp(`(?<![\\d.,])(?<number>${NUMBER}) (?:\\w+ ){0,2}?(?:${COUNTED})\\b`, "g"),
];

/** Two ways to take a part out of a text and leave every line where it was: with and without a gap. */
const blank = (part) => part.replace(/[^\n]/g, " ");
const lineBreaks = (part) => part.replace(/[^\n]/g, "");

/** Every statistic in a text: { number, share, line, words }. `share` tells "13 of 100" from "13 desks". */
export function statisticsIn(written) {
  const text = written.replace(ADDRESS, blank);
  const found = new Map();
  const look = (patterns, share) => {
    for (const pattern of patterns) {
      for (const match of text.matchAll(pattern)) {
        const at = match.index + match[0].indexOf(match.groups.number);
        if (found.has(at)) continue;
        const line = text.slice(0, at).split("\n").length;
        const words = text
          .slice(Math.max(0, at - 40), at + match[0].length + 30)
          .replace(/\s+/g, " ")
          .trim();
        found.set(at, { number: match.groups.number.replaceAll(",", ""), share, line, words });
      }
    }
  };
  look(SHARES, true);
  look(COUNTS, false);
  return [...found.values()].sort((a, b) => a.line - b.line);
}

/** Tags inside a sentence. All others end one, such as the tags of two cells next to each other. */
const IN_A_SENTENCE =
  /<\/?(?:a|abbr|b|bdi|cite|code|data|em|i|mark|q|s|small|span|strong|sub|sup|time|u|wbr)\b[^>]*>/gi;

/** What a reader sees of a page. Line numbers stay as they are. */
export function visibleText(html) {
  return html
    .replace(/<!--[\s\S]*?-->|<(script|style|svg)\b[\s\S]*?<\/\1>/gi, blank)
    .replace(IN_A_SENTENCE, lineBreaks)
    .replace(/<[^>]*>/g, (tag) => `|${lineBreaks(tag)}`)
    .replaceAll("&nbsp;", " ")
    .replaceAll("&#160;", " ")
    .replaceAll("&amp;", "&");
}

/**
 * What a script may show: the text between its quotes. "100%" is nearly always a width there, so
 * percentages are dropped.
 */
export function stringsIn(script) {
  let end = 0;
  let text = "";
  for (const { 0: string, index } of script.matchAll(
    /\/\*[\s\S]*?\*\/|(?<=^|\s)\/\/[^\n]*|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`/gm,
  )) {
    const isComment = string.startsWith("/");
    text +=
      blank(script.slice(end, index)) +
      (isComment ? blank(string) : string.replace(/\$\{[^}]*\}/g, blank).replace(/\d+(\.\d+)?%/g, blank));
    end = index + string.length;
  }
  return text;
}

/** Numbers a page marks with data-fact="id" must be that very fact. An empty one gets filled in by the page. */
export function wrongFactsIn(html, facts) {
  return [...html.matchAll(/data-fact="([^"]+)"[^>]*>([^<]*)</g)]
    .filter(([, id, shown]) => !facts[id] || (shown.trim() !== "" && shown.trim() !== facts[id].text))
    .map(([, id, shown]) =>
      facts[id]
        ? `data-fact="${id}" shows "${shown.trim()}", but the fact is "${facts[id].text}"`
        : `data-fact="${id}" names a fact that does not exist`,
    );
}

/**
 * The numbers we can account for, once for shares of 100 and once for everything else.
 *
 * :param file: the text they are for, such as "kit/README.md"
 * :return: a function that tells whether a statistic is one of them
 */
export function accountedFor(facts, others, file) {
  const known = { shares: new Set(), counts: new Set() };
  const add = (text) => {
    const share = /of 100$/.test(text);
    for (const [number] of text.replace(/ of 100$/, "").matchAll(new RegExp(NUMBER, "g")))
      known[share ? "shares" : "counts"].add(number.replaceAll(",", ""));
  };
  for (const { text } of Object.values(facts)) add(text);
  const isIn = (text) => text === file || (text.endsWith("/") && file.startsWith(text));
  for (const { number, in: texts } of others) if (!texts || texts.some(isIn)) add(number);
  return ({ number, share }) => known[share ? "shares" : "counts"].has(number);
}

/** What can be read on a card, one line for each field: "60 people", "one small trial". No people means not tested yet. */
function onCard(value, name) {
  if (value !== null && typeof value === "object")
    return Object.entries(value)
      .map(([inner, part]) => onCard(part, Array.isArray(value) ? name : inner))
      .join("\n");
  if (typeof value === "number") return value === 0 ? "" : `${value} ${name}`;
  return String(value);
}

/**
 * The statistics on cards that the list of sources doesn't have in its part about the same card,
 * "## E07 ...". Cards round to whole people out of 100, so "14 of 100" may stand there as 13.8%.
 */
export function straysOnCards(cards, sources) {
  const parts = new Map(
    sources
      .split(/^## /m)
      .slice(1)
      .map((part) => [part.split(/\s/, 1)[0], part.replace(ADDRESS, "")]),
  );
  return cards.flatMap((card) => {
    const listed =
      (parts.get(card.ref) ?? "").match(new RegExp(NUMBER, "g"))?.map((number) => Number(number.replaceAll(",", ""))) ??
      [];
    const isListed = ({ number, share }) =>
      listed.some((other) => (share ? Math.round(other) === Math.round(number) : other === Number(number)));
    return statisticsIn(onCard(card))
      .filter((statistic) => !isListed(statistic))
      .map(({ number, words }) => ({ ref: card.ref, number, words }));
  });
}

/** Scripts write these from research/results, like research/README.md and research/faults.md, so none of their numbers is typed by hand. */
const WRITTEN_BY_A_SCRIPT = ["docs/WITHOUT-US.md", "docs/WHY-PEOPLE-LIKE-YOU.md"];

/**
 * The texts that people read, without those that scripts write from research/results. A SOURCES.md is
 * left out, too. It is itself the list of where numbers come from.
 */
export async function publicTexts() {
  const listed = ["README.md", "kit/README.md", "kit/PROTOCOL.md"],
    there = await Promise.all(listed.map((file) => exists(inRoot(file))));
  const isText = (file) =>
    /\.(html|js|mjs|md)$|(^|\/)(cards|catalogue)\.json$/.test(file) && !/(^|\/)SOURCES\.md$/.test(file);
  const inFolder = async (folder) => (await filesIn(inRoot(folder))).filter(isText).map((file) => `${folder}/${file}`);
  const texts = await Promise.all(["docs", "examples", "shared", "sites"].map(inFolder));
  return [...listed.filter((_, i) => there[i]), ...texts.flat()]
    .filter((file) => !WRITTEN_BY_A_SCRIPT.includes(file))
    .map((file) => inRoot(file));
}

/** The numbers in these files that nobody can account for, one line of words for each. */
export async function straysIn(files) {
  const facts = await readJson(inRoot("shared", "catalogue", "facts.json")).catch(() => {
    throw new Error('shared/catalogue/facts.json is not there. Run "npm run facts" first.');
  });
  const others = await readJson(inRoot("tools", "other-numbers.json"));
  const strays = await Promise.all(
    files.map(async (file) => {
      const name = path.relative(ROOT, path.resolve(file)).replaceAll("\\", "/");
      const text = await readFile(file, "utf8");
      if (path.basename(file) === "cards.json") {
        const sources = await readFile(path.join(path.dirname(file), "SOURCES.md"), "utf8").catch(() => "");
        return straysOnCards(JSON.parse(text), sources).map(
          ({ ref, number, words }) => `${name}, card ${ref}: ${number}   ... ${words} ...`,
        );
      }
      const isKnown = accountedFor(facts, others, name);
      const isPage = file.endsWith(".html");
      const readable = isPage ? visibleText(text) : /\.m?js$/.test(file) ? stringsIn(text) : text;
      const unknown = statisticsIn(readable)
        .filter((statistic) => !isKnown(statistic))
        .map(({ line, number, words }) => `${name}, line ${line}: ${number}   ... ${words} ...`);
      return isPage ? [...unknown, ...wrongFactsIn(text, facts).map((wrong) => `${name}: ${wrong}`)] : unknown;
    }),
  );
  return strays.flat();
}

async function main() {
  const files = process.argv.length > 2 ? process.argv.slice(2) : await publicTexts();
  const missing = (await Promise.all(files.map(async (file) => ((await exists(file)) ? [] : [file])))).flat();
  if (missing.length > 0) throw new Error(`There is no file ${missing.join(" and no file ")}. Check the name.`);
  const strays = await straysIn(files);
  if (strays.length > 0)
    throw new Error(`${strays.join("\n")}\n\n${strays.length} numbers can't be accounted for. ${WHAT_TO_DO}`);
  console.log(`Every statistic in ${files.length === 1 ? files[0] : `${files.length} texts`} is accounted for.`);
}

if (isStarted(import.meta)) {
  await main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
