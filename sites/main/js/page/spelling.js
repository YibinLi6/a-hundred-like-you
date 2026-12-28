// Finds a hospital by what people call it. The list has the official names, and people make typing mistakes.

/** These words tell no hospital from another. */
const KIND = new Set(
  "the and of in at nhs trust foundation hospital hospitals infirmary clinic general university royal st saint".split(
    " ",
  ),
);

const plain = (text) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/['’.]/g, "")
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

/** The way the list writes it: "St Thomas". */
export const asListed = (typed) => typed.replace(/\bsaint\b/gi, "St");

/** How many letters are wrong, missing, extra or swapped between two words. */
export function mistakes(one, other) {
  const rows = [Array.from({ length: other.length + 1 }, (_, i) => i)];
  for (let i = 1; i <= one.length; i++) {
    rows[i] = [i];
    for (let j = 1; j <= other.length; j++) {
      const same = one[i - 1] === other[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + same);
      if (i > 1 && j > 1 && one[i - 1] === other[j - 2] && one[i - 2] === other[j - 1])
        rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
    }
  }
  return rows[one.length][other.length];
}

const allowed = (word) => (word.length < 4 ? 0 : word.length < 7 ? 1 : 2);

/** How far a word is from the nearest of these. While somebody is still typing, a long one may only be begun. */
const distance = (word, words) =>
  Math.min(
    ...words.map((other) =>
      Math.min(mistakes(word, other), word.length < 5 ? Infinity : mistakes(word, other.slice(0, word.length))),
    ),
  );

/**
 * The hospitals whose name or town comes near what was typed, nearest first. One word that fits is
 * enough: "Leeds General Infirmary" is a building of a trust with another name. Trusts come first,
 * because private hospitals are listed under the names people know them by.
 */
export function nearMisses(typed, hospitals) {
  const wanted = plain(typed).filter((word) => !KIND.has(word));
  return hospitals
    .map((hospital) => {
      const words = plain(`${hospital.name} ${hospital.town}`),
        town = plain(hospital.town);
      const fits = wanted
        .map((word) => ({ word, far: distance(word, words) }))
        .filter(({ word, far }) => far <= allowed(word));
      const inTown = fits.some(({ word }) => distance(word, town) === 0);
      return {
        hospital,
        fits: fits.length,
        inTown: Number(inTown),
        trust: Number(/\bNHS\b/.test(hospital.name)),
        far: fits.reduce((sum, { far }) => sum + far, 0),
      };
    })
    .filter(({ fits }) => fits > 0)
    .sort(
      (one, other) =>
        other.fits - one.fits || other.inTown - one.inTown || other.trust - one.trust || one.far - other.far,
    )
    .map(({ hospital }) => hospital);
}
