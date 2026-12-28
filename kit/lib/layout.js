// The shape of a question's table.
//
// A table has one cell for each combination of the question's traits and its answer levels. Cells
// are numbered like the digits of a clock: the first trait turns slowest, the answer level fastest.
// Kneeling has traits now (6 bins), disability (3) and sex (3), and 5 answer levels: 270 cells.

export function layoutOf(catalogue, question) {
  const traits = question.traits.map((name) => ({ name, bins: catalogue.traits[name].bins }));
  const levels = question.levels;
  const size = traits.reduce((cells, trait) => cells * trait.bins.length, levels.length);
  const positions = (list) => list.map((level) => levels.indexOf(level));
  return {
    traits,
    levels,
    counted: positions(question.counted),
    others: othersOf(question).map((group) => positions(group.levels)),
    size,
  };
}

/**
 * The levels that the headline does not count, in groups: the catalogue's own "others", each
 * { levels, text }. Without them every level is a group, and the nearest to the counted ones comes first.
 */
export function othersOf({ levels, counted, others }) {
  if (others) return others;
  const distance = (level) => Math.min(...counted.map((one) => Math.abs(levels.indexOf(one) - levels.indexOf(level))));
  const left = levels.filter((level) => !counted.includes(level));
  return left.sort((one, other) => distance(one) - distance(other)).map((level) => ({ levels: [level] }));
}

/** The cell for one bin of each trait and one level, all given as positions in their lists. */
export function cellAt(layout, bins, level) {
  const group = layout.traits.reduce((sum, trait, i) => sum * trait.bins.length + bins[i], 0);
  return group * layout.levels.length + level;
}

/**
 * Adds up the cells of everyone who matches, separately for each answer level.
 * `match` holds the bins that must fit, such as { now: "0", sex: "woman" }. Traits it does not
 * mention may be anything.
 */
export function levelsOf(layout, counts, match = {}) {
  const levels = new Array(layout.levels.length).fill(0);
  for (let cell = 0; cell < layout.size; cell += 1) {
    let rest = Math.floor(cell / levels.length);
    let fits = true;
    for (let i = layout.traits.length - 1; i >= 0; i -= 1) {
      const { name, bins } = layout.traits[i];
      if (match[name] !== undefined && match[name] !== bins[rest % bins.length]) fits = false;
      rest = Math.floor(rest / bins.length);
    }
    if (fits) levels[cell % levels.length] += counts[cell];
  }
  return levels;
}

/** How many people there are in each bin of one trait, whatever they answered. */
export function binsOf(layout, counts, name) {
  const { bins } = layout.traits.find((trait) => trait.name === name);
  return bins.map((bin) => levelsOf(layout, counts, { [name]: bin }).reduce((sum, people) => sum + people, 0));
}
