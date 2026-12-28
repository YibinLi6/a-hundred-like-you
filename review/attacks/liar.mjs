// The desk that publishes last decides what the whole region says.
//
//   node review/attacks/liar.mjs
//
// A hidden table may hold any numbers, also negative ones, and nobody can look. The last desk to publish
// can even add up what all the others have, because it knows its own random numbers. So it can choose a
// table that makes the total whatever it likes. Here the smallest of our ten hospitals makes varicose vein
// operations look perfect. The number of people in each group stays what it was, so nothing looks odd.
//
// If all desks also give figures of their own, "verify" compares them with the total now, and finds this.
// So the third lie leaves the figure for everyone as it is. It only moves the good results: everybody who was
// worst off before gets one, and people who were better off before lose theirs.

import { layoutOf } from "../../kit/lib/layout.js";
import { minus, Region, sum, tenHospitals } from "./region.mjs";

const ten = tenHospitals(),
  liar = ten.at(-1),
  WORST_OFF = "4";

/** The same people, all with the best answer. */
function perfect(total, { levels, counted: [best] }) {
  return total.map((_, cell) => {
    const start = cell - (cell % levels.length);
    return cell - start === best ? sum(total.slice(start, start + levels.length)) : 0;
  });
}

/** Everybody who was worst off before has the best answer, and just as many others have the worst one instead. */
function moved(total, layout, isWorstOff) {
  const {
      levels,
      counted: [best],
    } = layout,
    worst = levels.length - 1,
    all = perfect(total, layout);
  const wanted = total.map((people, cell) => (isWorstOff(cell) ? all[cell] : people));
  let owed =
    sum(wanted.filter((_, cell) => cell % levels.length === best)) -
    sum(total.filter((_, cell) => cell % levels.length === best));
  for (let cell = best; cell < wanted.length; cell += levels.length) {
    const taken = isWorstOff(cell) ? 0 : Math.min(owed, wanted[cell]);
    wanted[cell] -= taken;
    wanted[cell - best + worst] += taken;
    owed -= taken;
  }
  return wanted;
}

for (const [what, lie, more] of [
  ["1. No desk gives figures of its own, as the kit advises. The last one makes everything perfect.", perfect, []],
  ["2. The same, but all desks also give figures of their own.", perfect, ["--own-figures", "--records-are-public"]],
  [
    "3. All desks give figures of their own. The last one only moves the good results.",
    moved,
    ["--own-figures", "--records-are-public"],
  ],
]) {
  const region = new Region();
  await region.publish("only", ten, { more });
  region.bundle("only");
  const answers = () =>
    region
      .must("combine", "site-only", "--question", "leisure", "--with", `now=${WORST_OFF}`)
      .trim()
      .split("\n")
      .slice(-2)
      .map((line) => line.trim())
      .join("\n            ");
  const honest = answers(),
    tables = {};
  for (const question of region.catalogue.questions) {
    // What the nine others have together, before anybody else can know it, and what is missing to the lie.
    const others = await region.others("only", liar.code, question.id),
      total = region.addUp("only", question.id);
    const wanted = lie(
      total,
      layoutOf(region.catalogue, question),
      (cell) => region.cell(question.id, cell).now === WORST_OFF,
    );
    tables[question.id] = await region.hide("only", liar.code, question.id, minus(wanted, others));
  }
  await region.sign("only", liar.code, tables);
  const packed = region.bundle("only");
  console.log(`${what}\n  honest:   ${honest}`);
  if (packed.status === 0) console.log(`  lied:     ${answers()}\n  verify:   ${region.verdict("site-only")}\n`);
  else console.log(`  "bundle" refuses:\n${packed.said.trim().split("\n").slice(1, -1).join("\n")}\n`);
}
console.log(
  `The liar, ${liar.code}, has ${liar.lines.length} of ${sum(ten.map(({ lines }) => lines.length)).toLocaleString("en-GB")} patients.`,
);
