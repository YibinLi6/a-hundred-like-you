// The years that are long past, for the line `years` of every language: "my father had a stroke in 2015". This year is
// not one of them, and neither is the last: in January it was last month.

const LAST = new Date().getFullYear() - 2;
const from = (first, last) => Array.from({ length: last - first + 1 }, (_, i) => first + i);
const DECADE = Math.floor(LAST / 10);

export const PAST_YEARS = [...from(194, DECADE - 1).map((decade) => `${decade}*`), ...from(DECADE * 10, LAST)].join("/");
