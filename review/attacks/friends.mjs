// Hospitals that work together, one more each time.
//
//   node review/attacks/friends.mjs
//
// A hospital takes its own table away from the total, and its friends do the same. What is left belongs to
// the others together. The fewer others there are, the more of their patients stand alone in a cell. Then
// whoever knows how such a patient managed before and after can read whether they were anxious or depressed.
// One company that handles the questionnaires of several hospitals is as good as that many friends.
// We play ten hospitals, and the largest ones become friends first.

import { minus, Region, sum, tenHospitals, truth } from "./region.mjs";

const region = new Region(),
  ten = tenHospitals();
await region.publish("only", ten);
region.bundle("only");
const { questions } = region.catalogue,
  ids = questions.map(({ id }) => id);
const totals = new Map(ids.map((id) => [id, region.addUp("only", id)]));

console.log(
  "friends  others  their patients  alone in a cell  found out: anxious  not anxious   (for the question with the most)",
);
for (let friends = 0; friends < ten.length; friends += 1) {
  const others = ten.slice(friends);
  const left = ids.map((id) =>
    ten.slice(0, friends).reduce((rest, friend) => minus(rest, truth(region.catalogue, friend, id)), totals.get(id)),
  );
  const most = (measure) => Math.max(...left.map((counts, i) => measure(counts, ids[i])));
  const foundOut = (value) =>
    most((counts, id) => {
      const groups = Map.groupBy(counts.keys(), (cell) => {
        const { now, after } = region.cell(id, cell);
        return `${now} ${after}`;
      });
      return sum(
        [...groups.values()].map((cells) => {
          const filled = cells.filter((cell) => counts[cell] > 0);
          return filled.length === 1 && region.cell(id, filled[0]).anxious === value ? counts[filled[0]] : 0;
        }),
      );
    });
  const row = [
    friends,
    others.length,
    most((counts) => sum(counts)),
    most((counts) => counts.filter((people) => people === 1).length),
    foundOut("yes"),
    foundOut("no"),
  ];
  console.log(row.map((number, i) => String(number).padStart([7, 8, 16, 17, 20, 13][i])).join(""));
}
console.log("\nWith nine friends the last hospital's table is there, cell by cell.");
