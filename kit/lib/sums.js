// Lines that are no person. Many exports end with the sums or the averages of the columns above. A number
// in such a line could pass for somebody's answer.

const WORDS = [
  "(grand |sub-?)?totals?",
  "sums?",
  "count",
  "average",
  "mean",
  "median",
  "(gesamt|zwischen)?summen?",
  "gesamt",
  "insgesamt",
  "(gesamt|teil)?ergebnis",
  "anzahl",
  "mittelwert",
  "durchschnitt",
  "total g[eé]n[eé]ral",
  "somme",
  "moyenne",
  "suma",
  "promedio",
  "recuento",
  "totaal",
  "gemiddelde",
  "totale",
  "media",
  "合计",
  "总计",
  "平均",
];
/** Such a word alone, or with a number behind it, as in "Total: 700". */
const SUMS = new RegExp(`^(${WORDS.join("|")})\\s*[:=]?\\s*[\\d.,]*$`, "i");
const NUMBER = /^[-+]?[\d.,\s]*\d[\d.,\s]*%?$/;

const isBlank = (cell) => cell.trim() === "";

/**
 * Finds lines with sums. "Total" can also be an answer, such as the kind of a new knee. So it has to stand
 * at the beginning, only once in its column, and with nothing but numbers behind it.
 *
 * :param rows: the lines below the names of the columns, each a list of values
 * :return: a list of { at, word }: which line it is, and what it begins with
 */
export function sumsIn(rows) {
  const found = rows.flatMap((cells, at) => {
    const first = cells.findIndex((cell) => !isBlank(cell)),
      word = cells[first]?.trim();
    return word && SUMS.test(word) && cells.every((cell, i) => i === first || isBlank(cell) || NUMBER.test(cell.trim()))
      ? [{ at, word, column: first }]
      : [];
  });
  if (found.length === 0) return found;
  return found
    .filter(({ word, column }) => rows.filter((cells) => cells[column]?.trim() === word).length === 1)
    .map(({ at, word }) => ({ at, word }));
}
