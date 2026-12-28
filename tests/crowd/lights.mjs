// Counts the people of a picture by the light they stand in. Each of them begins with the thin edge around them.

/** :return: { own, half, shade }: how many are in their own colours, in half light, and in the shade of `scene` */
export function lights(svg, { ground, pale, shade }) {
  const people = svg.split(`paint-order="stroke" fill="${ground}"`).slice(1),
    shows = (colours) => people.filter((one) => colours.some((colour) => one.includes(`fill="${colour}"`))).length;
  const dark = shows([shade[0], shade[3], shade[6]]),
    half = shows([pale]);
  return { own: people.length - half - dark, half, shade: dark };
}
