/**
 * How likely truly random numbers are to be spread at least as unevenly as these (a chi-square test
 * over the range 0 to 65,535). Hidden tables give any value between 0 and 1. Tables that somebody
 * forgot to hide, or hid badly, give practically 0.
 */
export function chanceIfRandom(numbers) {
  const classes = 17; // 16 degrees of freedom: for an even number the exact formula is a short sum
  const filled = new Array(classes).fill(0);
  for (const number of numbers) filled[Math.floor((number * classes) / 65_536)] += 1;
  const expected = numbers.length / classes;
  const half = filled.reduce((sum, count) => sum + (count - expected) ** 2 / expected, 0) / 2;
  let term = Math.exp(-half);
  let chance = term;
  for (let i = 1; i < (classes - 1) / 2; i += 1) {
    term *= half / i;
    chance += term;
  }
  return chance;
}
