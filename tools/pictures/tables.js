// What desks publish, as patches of colour, the way our pages show them. These are the real tables of the
// built sites, each hidden behind random numbers: 16 bits a square, and the first three choose its colour.

const COLOURS = ["#14204A", "#1F5FA8", "#4C8FD0", "#D7301F", "#E5572E", "#F9C22E", "#FFE9B0", "#FFF6E0"];
const COLUMNS = 18,
  ROWS = 11,
  SQUARES = COLUMNS * ROWS;

/**
 * :param regions: the folders of one or more regions, such as "desks-london"
 * :return: { count, paint(pen, n, { x, y, width, height, ground }), sum(square) }. `paint` puts the table of
 *   desk number `n` into a box, with a thin edge in the colour of the ground. `sum` adds up one square of all
 *   tables, as a visitor's browser does. Then the random numbers cancel out
 */
export async function tables(...regions) {
  const each = await Promise.all(
    regions.map(async (region) => {
      const { desks } = await (await fetch(`/built/${region}/region.json`)).json();
      const numbers = new Uint16Array(await (await fetch(`/built/${region}/bundles/knee-kneel.bin`)).arrayBuffer());
      const cells = numbers.length / desks.length;
      return desks.map((_, i) => numbers.subarray(i * cells, i * cells + SQUARES));
    }),
  );
  const all = each.flat();
  return {
    count: all.length,
    sum: (square) => all.reduce((sum, numbers) => (sum + numbers[square]) % 65536, 0),
    paint(pen, n, { x, y, width, height, ground, edge = width * 0.03 }) {
      const numbers = all[n % all.length],
        wide = width / COLUMNS,
        tall = height / ROWS;
      pen.fillStyle = ground;
      pen.fillRect(x - edge, y - edge, width + 2 * edge, height + 2 * edge);
      numbers.forEach((number, i) => {
        pen.fillStyle = COLOURS[number >> 13];
        pen.fillRect(x + (i % COLUMNS) * wide, y + Math.floor(i / COLUMNS) * tall, wide + 0.3, tall + 0.3);
      });
    },
  };
}
