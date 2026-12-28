// Works out a hidden column from exact totals. Used by hidden-column.mjs.
//
// Somebody has records in which one column is missing or blanked out, and exact totals that were counted
// with it. Each group of a total says how many of its people have which value. Where all of them have the
// same one, everybody in the group is found out. A person who is found out can be taken out of all other
// groups, and that finds the next ones, as in a sudoku. Nothing here is a guess.

/**
 * :param people: how many records there are
 * :param values: the values that the hidden column can have
 * :param groups: a list of { members, counts }, the positions of the records in the group, and how many of
 *   them have which value, in the order of `values`
 * :return: for each record the position of its value, or null where the totals leave it open
 */
export function findOut(people, values, groups) {
  const all = (1 << values.length) - 1;
  const possible = new Array(people).fill(all); // one bit for each value that a record can still have
  const isKnown = (person) => (possible[person] & (possible[person] - 1)) === 0;
  for (let changed = true; changed;) {
    changed = false;
    for (const { members, counts } of groups) {
      if (members.every(isKnown)) continue;
      values.forEach((_, value) => {
        const bit = 1 << value;
        const left = counts[value] - members.filter((person) => possible[person] === bit).length;
        const candidates = members.filter((person) => !isKnown(person) && possible[person] & bit);
        if (left < 0 || candidates.length < left) throw new Error("These totals do not belong to these records.");
        if (candidates.length === 0) return;
        if (left === 0)
          candidates.forEach((person) => {
            possible[person] &= ~bit;
          }); // nobody else has it
        else if (candidates.length === left)
          candidates.forEach((person) => {
            possible[person] = bit;
          }); // all of them do
        else return;
        changed = true;
      });
    }
  }
  return possible.map((bits, person) => (isKnown(person) ? Math.log2(bits) : null));
}
