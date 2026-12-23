// Forgives typing mistakes in the name of a hospital or a town.

const plain = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/['’.]/g, "").split(/[^a-z0-9]+/).filter(Boolean);

/** How many letters are wrong, missing, extra or swapped between two words. */
export function mistakes(one, other) {
  const rows = [Array.from({ length: other.length + 1 }, (_, i) => i)];
  for (let i = 1; i <= one.length; i++) {
    rows[i] = [i];
    for (let j = 1; j <= other.length; j++) {
      const same = one[i - 1] === other[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + same);
      if (i > 1 && j > 1 && one[i - 1] === other[j - 2] && one[i - 2] === other[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
    }
  }
  return rows[one.length][other.length];
}

const allowed = (word) => (word.length < 4 ? 0 : word.length < 7 ? 1 : 2);

/** The hospitals whose name or town comes near what was typed, nearest first. */
export function nearMisses(typed, hospitals) {
  const wanted = plain(typed);
  const distance = (hospital) => {
    const words = plain(`${hospital.name} ${hospital.town}`);
    let sum = 0;
    for (const word of wanted) {
      // While somebody is still typing, a word may only be begun.
      const nearest = Math.min(...words.map((other) => Math.min(mistakes(word, other), mistakes(word, other.slice(0, word.length)))));
      if (nearest > allowed(word)) return Infinity;
      sum += nearest;
    }
    return sum;
  };
  return hospitals.map((hospital) => ({ hospital, far: distance(hospital) }))
    .filter(({ far }) => Number.isFinite(far))
    .sort((one, other) => one.far - other.far)
    .map(({ hospital }) => hospital);
}
