// Which month somebody means. What can be sown depends on it, and when they can kneel again depends on the
// month of the operation. The words for it are in life/.

const AFTER_FIRST = new Set(["tr", "zh"]); // in these languages a month stands before what it belongs to

/** The month so many months later: 11 and 3 make 2. */
export const monthAfter = (month, count) => ((month - 1 + count) % 12) + 1;

// "… after 3 months", as the cards of the recovery desk say it.
const AFTER = /\bafter (?:about |at least )?(?:\d+ to )?(\d+) (week|month)s?\b/i;
const ABOUT_KNEELING = /kneel|garden/i;

/**
 * The month from which on people can try kneeling, 1 to 12, or null when the card doesn't say it.
 *
 * :param card: { says, topics }, a card of the recovery desk
 * :param planned: the month of the operation
 */
export function kneelingFrom({ says = "", topics = [] }, planned) {
  const [, count, unit] = (topics.some((topic) => ABOUT_KNEELING.test(topic)) && AFTER.exec(says)) || [];
  return count ? monthAfter(planned, /month/i.test(unit) ? Number(count) : Math.ceil(Number(count) / 4)) : null;
}

/** "June", "junio", "czerwiec". Turkish has a capital only in a date, so here "haziran". */
export function monthName(month, code) {
  const name = new Intl.DateTimeFormat(code, { month: "long", timeZone: "UTC" }).format(Date.UTC(2026, month - 1, 15));
  return code === "tr" ? name.toLocaleLowerCase("tr") : name;
}

const isWithin = (one, other) => one.from >= other.from && one.to <= other.to;

// What a month belongs to: "What can I sow in June after my operation in March?" That is what stands before
// it, or else what stands after it.
function nearest({ from, to }, things, code) {
  const closest = (some) => some.sort((one, other) => one.gap - other.gap)[0];
  const before = closest(
    things
      .filter((one) => one.from < from)
      .map((one) => ({ ...one, gap: from - (one.to <= from ? one.to : one.from) })),
  );
  const after = closest(things.filter((one) => one.from >= to).map((one) => ({ ...one, gap: one.from - to })));
  return AFTER_FIRST.has(code) ? (after ?? before) : (before ?? after);
}

/**
 * The months a sentence names, in its order: [{ month, isOperation }]. "Now" is one, too.
 *
 * :param reading: a Reading of it with the lines of life/, and with `asks` for what else a month can belong to
 * :param code: its language
 * :param today: a Date
 */
export function monthsIn(reading, code, today) {
  const now = today.getMonth() + 1;
  const months = [
    ...reading.places("month").map((place) => ({ ...place, month: place.index + 1 })),
    ...reading.places("now").map((place) => ({ ...place, month: now })),
    ...reading.places("nextMonth").map((place) => ({ ...place, month: monthAfter(now, 1) })),
  ].sort((one, other) => one.from - other.from);
  const things = [
    ...reading.places("asks"),
    ...["operation", "joint"].flatMap((line) => reading.places(line)).map((place) => ({ ...place, isOperation: true })),
  ];
  return months.map((place) => {
    const others = things.filter((one) => !isWithin(one, place)); // "before my operation" is now
    return { month: place.month, isOperation: nearest(place, others, code)?.isOperation === true };
  });
}
