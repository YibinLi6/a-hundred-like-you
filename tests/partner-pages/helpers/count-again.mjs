// What is usual for the people of each hospital, counted once more and in another way than the pages
// do it: here from person to person, with the matching rule written out a second time. If the two
// ways agree, a mistake would have to be made twice.

import { readFile } from "node:fs/promises";
import { inRoot } from "../../../tools/files.mjs";
import { firstOperations, sources } from "../../../tools/records.mjs";

/** How many new hips and knees NHS England counted at each hospital in these years: the third column of its own tables. */
export async function operatedAgain() {
  const operated = new Map();
  for (const year of (await sources()).years) {
    const [head, ...rows] = (await readFile(inRoot("research", "data", `participation-${year}.csv`), "utf8"))
      .trim()
      .split("\r\n")
      .map((line) => line.replace(/"[^"]*"/g, "").split(","));
    if (head[2] !== "All Procedures - Total HES Procedures")
      throw new Error(`Another column stands third in ${year}: ${head[2]}`);
    for (const [code, , count] of rows) operated.set(code, (operated.get(code) ?? 0) + Number(count));
  }
  return operated;
}

/** A group needs this many people besides oneself. If it has fewer, the last thing one said no longer counts. */
const ENOUGH = 100;

/**
 * :return: a map from a hospital's code to { people, blanked, answers }: how many people it has in the
 *     records, of how many of them both the age and the sex are a star in the files, and for each
 *     question { people, can, usual }
 */
export async function countAgain(catalogue) {
  const sheets = await firstOperations(catalogue),
    desks = new Map();
  const read = sheets.map(({ joint, rows, columns }) => ({
    joint,
    rows,
    of: (row, column) => row[columns.get(column)],
  }));
  for (const { rows, of } of read) {
    for (const row of rows) {
      const code = of(row, "Provider Code"),
        desk = desks.get(code) ?? { people: 0, blanked: 0, answers: {} };
      desk.people += 1;
      desk.blanked += of(row, "Age Band") === "*" && of(row, "Gender") === "*";
      desks.set(code, desk);
    }
  }
  for (const question of catalogue.questions) {
    const kinds = new Map(); // everybody who said the same about themselves
    const people = read
      .filter(({ joint }) => joint === question.joint)
      .flatMap(({ rows, of }) =>
        rows.flatMap((row) => {
          const code = of(row, "Provider Code"),
            answer = of(row, question.after);
          if (!question.levels.includes(answer) || question.leaveOut.some((start) => code.startsWith(start))) return [];
          const known = question.traits
            .map((name) => `${name}: ${said(catalogue.traits[name], question, (column) => of(row, column))}`)
            .filter((one) => !one.endsWith("?"));
          const key = known.join(", "),
            kind = kinds.get(key) ?? { known, people: 0, can: 0, shares: new Map() },
            can = Number(question.counted.includes(answer));
          kind.people += 1;
          kind.can += can;
          kinds.set(key, kind);
          return [{ code, kind, can }];
        }),
      );
    const everybodyWith = (known) =>
      [...kinds.values()]
        .filter((kind) => known.every((one) => kind.known.includes(one)))
        .reduce((sum, kind) => ({ people: sum.people + kind.people, can: sum.can + kind.can }), { people: 0, can: 0 });
    const shareOfTheOthers = ({ kind: { known, shares }, can }) => {
      if (!shares.has(can)) {
        const groups = known
          .map((_, i) => everybodyWith(known.slice(0, i + 1)))
          .filter((group) => group.people - 1 >= ENOUGH);
        const group = groups.at(-1) ?? everybodyWith([]);
        shares.set(can, (group.can - can) / (group.people - 1));
      }
      return shares.get(can);
    };
    for (const person of people) {
      const { answers } = desks.get(person.code),
        sum = (answers[question.id] ??= { people: 0, can: 0, usual: 0 });
      sum.people += 1;
      sum.can += person.can;
      sum.usual += shareOfTheOthers(person);
    }
  }
  return desks;
}

/** What somebody said about themselves before the operation, or "?". */
function said({ bins, column, map, countOf }, question, answerTo) {
  if (countOf) {
    const count = countOf.filter((one) => answerTo(one) === "1").length;
    return count < 2 ? String(count) : "2+";
  }
  const answer = answerTo(column ?? question.before);
  if (map) return Object.keys(map).find((bin) => map[bin].includes(answer)) ?? "?";
  return bins.includes(answer) ? answer : "?";
}
