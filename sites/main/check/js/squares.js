// Where the squares of a table lie on the screen. Sizes are CSS pixels, and the edges of squares lie
// on whole pixels of the screen, so they are sharp.

/** 1 at the normal text size, more on larger screens and for people who set larger letters. */
export const unitNow = () => parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;

/**
 * Below this width a table is shown in two decks, one half of its blocks under the other. It grows with
 * the letters, as the widths in the CSS do: wherever the page has its form for phones, a table is narrow.
 */
const NARROW = 660;
export const isNarrow = (width, unit) => width < NARROW * unit;

export const snapTo = (dpr) => (value) => Math.round(value * dpr) / dpr;

/**
 * :param cells: how the table is laid out, a Cells
 * :param width: the whole width
 * :param pitchY: how high a row is, with its gap
 * :param strip: the height kept free above each deck, for the words over the blocks
 * :param lift: what stands above all of it
 * :param unit: 1 at the normal text size, more on larger screens
 * :param dpr: pixels of the screen for one CSS pixel
 * :return: { places, heads, gap, deep, field, figures }: a place for each cell, one for the words over
 *   each block, how high one deck is, all squares together, and the size of the figures in them
 */
export function squares({ cells, width, pitchY, strip, lift = 0, unit, dpr }) {
  const snap = snapTo(dpr);
  const pitchX = width / cells.columns;
  const gap = Math.max(1 / dpr, snap(Math.min(2.5 * unit, pitchX * 0.07)));
  const columns = Array.from({ length: cells.columns + 1 }, (_, i) => snap(i * pitchX));
  const rowTop = (row) => snap(lift + strip * (Math.floor(row / cells.groups) + 1) + row * pitchY);
  const places = Array.from({ length: cells.layout.size }, (_, cell) => {
    const { column, row } = cells.place(cell);
    const y = rowTop(row);
    return { x: columns[column], y, w: columns[column + 1] - columns[column] - gap, h: snap(y + pitchY) - y - gap };
  });
  const heads = cells.heads.map(({ text, column, span, row }) => ({
    text,
    x: columns[column],
    y: rowTop(row) - strip,
    w: columns[column + span] - columns[column],
    h: strip,
  }));
  return {
    places,
    heads,
    gap,
    deep: snap(cells.groups * pitchY) - gap,
    field: { x: 0, y: rowTop(0), w: width, h: rowTop(cells.rows - 1) + pitchY - rowTop(0) },
    figures: Math.min(84 * unit, pitchX * (isNarrow(width, unit) ? 0.52 : 0.45), pitchY * 0.66),
  };
}
