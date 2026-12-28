// One hospital's whole table, without any key: the total of the first round minus the total of the
// second one.
//
//   node review/attacks/late-desk.mjs
//
// The kit used to say what to do when a desk is missing on the closing day: the others make new keys and a
// new list without it, and publish again. But if that desk had published in time, and its folder only came
// late or somebody kept it back, all tables of the first round are there. Whoever has them adds them up,
// takes the new total away, and holds the missing hospital's table. The person who packs the region has
// them, and it is also the person who says that a folder is missing.
//
// The other way round, a hospital that never published still has its private key. With that it can open what
// the nine others have together in the first round, whether or not there ever is a second one.

import { isSame, minus, Region, sum, tenHospitals, truth, veinCatalogue } from "./region.mjs";

const NOISE = 5;
const catalogue = veinCatalogue(),
  ids = catalogue.questions.map(({ id }) => id);
const ten = tenHospitals(),
  late = ten[3],
  others = ten.filter((hospital) => hospital !== late);
const together = (hospitals, id) =>
  hospitals
    .map((hospital) => truth(catalogue, hospital, id))
    .reduce((all, one) => all.map((people, cell) => people + one[cell]));

/** How near these tables are to what a count of the records gives. */
function nearness(found, hospitals) {
  const off = ids.flatMap((id, i) => minus(found[i], together(hospitals, id)));
  return `${off.filter((difference) => difference === 0).length} of ${off.length} cells are exactly what a count of the records gives. On average a cell is off by ${Math.sqrt(sum(off.map((difference) => difference ** 2)) / off.length).toFixed(1)} people.`;
}

for (const noise of [0, NOISE]) {
  const region = new Region(catalogue);
  await region.publish("first", ten, { noise });
  await region.publish("second", others, { noise });
  const packed = region.bundle("second");
  if (packed.status !== 0) throw new Error(packed.said);

  const first = ids.map((id) => region.addUp("first", id)),
    second = ids.map((id) => region.addUp("second", id));
  const missing = first.map((total, i) => minus(total, second[i]));
  console.log(`${noise ? `\nWith noise of ${noise}` : "Exact totals"}, ten hospitals, three questions.
  First round minus second round, without any key: the table of ${late.code}, ${late.lines.length} patients.
    ${nearness(missing, [late])}`);
  const [table] = missing,
    alone = table.findIndex((people, cell) => people === 1 && region.cell(ids[0], cell).after === "4");
  if (isSame(table, truth(catalogue, late, ids[0])))
    console.log(
      `    One of them, from "${ids[0]}": ${JSON.stringify(region.cell(ids[0], alone))} is one single person there.`,
    );

  const opened = await Promise.all(ids.map((id) => region.others("first", late.code, id)));
  console.log(`  The other way round, ${late.code} opens the first round of the nine others with its own key:
    ${nearness(opened, others)}`);
  if (noise)
    console.log(`  With the second round it has two totals of the same people, and the noise in the middle of both is smaller:
    ${nearness(
      opened.map((total, i) => total.map((people, cell) => (people + second[i][cell]) / 2)),
      others,
    )}`);
}
