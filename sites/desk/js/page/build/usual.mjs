// What is usual for the people of each hospital, and where its own figures lie beside it.
//
// It is counted from the records person by person, while the sites are built. Everybody gets the share
// that the main site would show them: how it went across England for the others who said the same
// before their operation. The average over the people of a hospital is what would be usual there.
// research/hospital_spread.py does the same on its own.

import { answerFrom, FEWEST_PEOPLE } from "../../../../../kit/lib/answer.js";
import { leavesOut } from "../../../../../kit/lib/catalogue.js";
import { cellAt, layoutOf } from "../../../../../kit/lib/layout.js";
import { tally } from "../../../../../kit/lib/tally.js";
import { deskOf, firstOperations, peopleAt } from "../../../../../tools/records.mjs";
import { besideChance } from "./chance.mjs";

/** The nine regions are built one after the other and need the same, so it is counted once for each catalogue. */
const counted = new WeakMap();

/**
 * :param notCompared: the codes of desks whose figures are not compared with anything
 * :return: { desks, all }. `desks` is a map from a code to { people, blanked, answers }: how many were
 *     operated on there, of how many of them NHS England's files leave out the age and sex, and for
 *     each question { people, can, usual }, that is how many answered, how many of them could do it,
 *     and how many would have, had it gone as usual. If at least 30 answered, what besideChance
 *     returns is there as `beside`. `all` counts these figures: { figures, outside, byChance }, the
 *     last being how many chance alone would put outside
 */
export function countUsual(catalogue, notCompared) {
  if (!counted.has(catalogue)) counted.set(catalogue, count(catalogue, notCompared));
  return counted.get(catalogue);
}

async function count(catalogue, notCompared) {
  const sheets = await firstOperations(catalogue),
    codeOf = deskOf(catalogue);
  const desks = new Map([...peopleAt(catalogue, sheets)].map(([code, people]) => [code, { ...people, answers: {} }]));
  const own = new Map([...desks.keys()].map((code) => [code, sheets.map((sheet) => ({ ...sheet, rows: [] }))]));
  sheets.forEach((sheet, i) => sheet.rows.forEach((row) => own.get(codeOf(row, sheet))[i].rows.push(row)));

  const all = { figures: 0, outside: 0, byChance: 0 };
  for (const question of catalogue.questions) {
    const tables = [...own]
      .filter(([code]) => !leavesOut(question, code))
      .map(([code, rows]) => [
        code,
        tally(
          catalogue,
          question,
          rows.filter(({ joint }) => joint === question.joint),
        ),
      ]);
    const layout = layoutOf(catalogue, question),
      shares = sharesShown(
        layout,
        tables.map(([, table]) => table),
      );
    for (const [code, table] of tables) {
      const answer = addUp(layout, table, shares);
      desks.get(code).answers[question.id] = answer;
      if (answer.people < FEWEST_PEOPLE || notCompared.includes(code)) continue;
      answer.beside = besideChance(answer);
      all.figures += 1;
      all.outside += answer.beside.where !== "inside";
      all.byChance += answer.beside.byChance.outside;
    }
  }
  return { desks, all };
}

/**
 * What stands in usual.json in a desk's folder. The desk's page is made from it, and the main page reads
 * it, so that both show the same. It is not the desk's own and not signed by it: no desk knows what is
 * usual elsewhere. So the region's list of desks names its hash, and Count.usual compares it.
 *
 * :param epoch, figures: from the desk's own.json
 * :param answers: what countUsual found for this desk
 * :param formMatters: the ids of questions where a low figure here may come from the form
 * :param notCompared: why this hospital is not compared with anything, in words for people, if it is not
 * :return: for each question with a figure { usual, low, high, where, maybeTheForm? } as `figures`, or
 *     none and the reason as `notCompared`. See besideChance for what they mean
 */
export function usualFile({ epoch, figures, answers, formMatters, notCompared }) {
  const found = notCompared
    ? []
    : Object.entries(figures).map(([id, { of100 }]) => {
        const { usual, low, high, where } = answers[id].beside;
        return [
          id,
          { usual, low, high, where, ...(formMatters.includes(id) && of100 < low && { maybeTheForm: true }) },
        ];
      });
  return { format: "hundred-usual/1", epoch, ...(notCompared && { notCompared }), figures: Object.fromEntries(found) };
}

function addUp({ levels, counted: yes }, table, shares) {
  const sum = (worth) => table.reduce((all, people, cell) => all + people * worth(cell), 0);
  return {
    people: sum(() => 1),
    can: sum((cell) => Number(yes.includes(cell % levels.length))),
    usual: sum((cell) => shares[cell]),
  };
}

/** For each cell of a question's table: the share the main site would show to somebody in it, counted without that person. */
function sharesShown(layout, tables) {
  const england = Array.from({ length: layout.size }, (_, cell) => tables.reduce((sum, table) => sum + table[cell], 0));
  const shares = new Array(layout.size).fill(0);
  for (const bins of everyWay(layout.traits)) {
    const about = Object.fromEntries(layout.traits.map((trait, i) => [trait.name, trait.bins[bins[i]]]));
    for (let level = 0; level < layout.levels.length; level += 1) {
      const cell = cellAt(layout, bins, level);
      if (england[cell] === 0) continue;
      const { everyone, steps, chosen } = answerFrom(layout, england.with(cell, england[cell] - 1), about);
      shares[cell] = (chosen === "everyone" ? everyone : steps[chosen]).share;
    }
  }
  return shares;
}

/** All ways to answer the questions about oneself, as positions in the bins of each trait. */
const everyWay = (traits) =>
  traits.reduce((ways, { bins }) => ways.flatMap((way) => bins.map((_, bin) => [...way, bin])), [[]]);
