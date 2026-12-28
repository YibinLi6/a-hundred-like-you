// What the page for the fridge says beside its lines: the names of the months, the signs that can't wait and
// who filled it in. fridge-page.js draws it, and take.js copies it as plain text.

import { beside, capital, list, moment, t, together } from "../../ui/translate.js";

/** What a row is called while nobody knows the month, in one or two lines, and what stands below the month when it is known. */
const TIMES = {
  before: { title: t`Before it`, below: t`before it` },
  "first 2 weeks": { title: t`At first`, more: t`2 weeks`, below: t`first 2 weeks` },
  "weeks 2 to 6": { title: t`Weeks 2 to 6`, below: t`weeks 2 to 6` },
  "weeks 6 to 12": { title: t`Weeks 6 to 12`, below: t`weeks 6 to 12` },
  "3 months": { title: t`3 months`, below: t`after 3 months` },
  "6 months": { title: t`6 months`, below: t`after 6 months` },
};
const nameOf = (month) => capital(moment(new Date(Date.UTC(2026, month - 1, 15)), { month: "long", timeZone: "UTC" }));

/** The name of a row: { title, below }. `isNow` says that its month is over, and there is still something to do. */
export function timeOf({ when, after, month }, isNow = false) {
  const { title, more = null, below = t`after ${after} months` } = TIMES[when] ?? {};
  return month ? { title: isNow ? t`Now` : nameOf(month), below } : { title, below: more };
}

const NEW = { knee: t`A new knee`, hip: t`A new hip` };
const NEW_IN = { knee: (month) => t`A new knee in ${month}`, hip: (month) => t`A new hip in ${month}` };
export const dateOf = ({ year, month }) =>
  moment(new Date(Date.UTC(year, month - 1, 15)), { month: "long", year: "numeric", timeZone: "UTC" });

/** "A new knee in March 2027". `planned` is { year, month }, or null. */
export const aboutOf = (joint, planned) => (planned ? NEW_IN[joint](dateOf(planned)) : NEW[joint]);

/**
 * Whom to call, and when. In short what the cards H01 and H02 of the recovery desk say, in the words of the first
 * screen (URGENT in language.js). It is there before anybody has been asked.
 */
export const CALLS = {
  knee: [
    ["999", t`Chest pain, trouble breathing, a bad fall, can't stop shivering, or something feels seriously wrong`],
    [
      "111",
      t`Leg throbs or swells more, more pain, wound leaks, fever, the knee gives way, or anything else that can't wait`,
    ],
  ],
  hip: [
    [
      "999",
      t`Chest pain, trouble breathing, a bad fall, can't stop shivering, sudden very bad hip pain, can't stand on that leg, or it looks shorter or turned`,
    ],
    ["111", t`Hip or leg throbs or swells more, more pain, wound leaks, fever, or anything else that can't wait`],
  ],
  either: [
    ["999", t`Chest pain, trouble breathing, a bad fall, can't stop shivering, or something feels seriously wrong`],
    ["111", t`Leg throbs or swells more, more pain, wound leaks, fever, or anything else that can't wait`],
  ],
};

/** Who says a line, as it stands at its end. */
export const SOURCE = { recovery: t`Recovery desk`, evidence: t`Evidence desk` };
export const OTHER_TEAM = t`another team's website`;
export const desksOf = (count) => t`Desks of ${count} hospitals`;
/** The same in a sentence. */
const IN_SENTENCE = { recovery: t`our recovery desk`, evidence: t`our evidence desk` };

const FILLED = [null, t`One website filled it in.`, t`Two websites filled it in.`, t`Three websites filled it in.`];
const WITH_DESKS = [
  (desks) => t`${desks} hospital desks filled it in.`,
  (desks) => t`One website and ${desks} hospital desks filled it in.`,
  (desks) => t`Two websites and ${desks} hospital desks filled it in.`,
  (desks) => t`Three websites and ${desks} hospital desks filled it in.`,
];

/** "Three websites and 256 hospital desks filled it in." `from` are the kinds of websites with a line on the page, "hospitals" for all their desks together. */
export function sayFilled({ from, desks }, clock) {
  const sites = from.filter((kind) => kind !== "hospitals").length;
  return together(
    from.includes("hospitals") ? WITH_DESKS[sites](desks) : FILLED[sites],
    from.includes("garden") && t`${clock} is another team's.`,
  );
}

/** The small type at the foot: who filled it in, that the hospital's own advice comes first, and the date. */
export function smallType({ from, clock, desks }) {
  const names = from.map((kind) =>
    kind === "garden" ? t`${clock}` : kind === "hospitals" ? t`the desks of ${desks} hospitals` : IN_SENTENCE[kind],
  );
  return together(
    names.length > 0 && t`This page was filled in by ${list(names)}.`,
    from.includes("garden") && t`${clock} is another team's website. We don't run it and haven't checked it.`,
    t`Your hospital's own advice comes first.`,
    t`Made on ${moment(new Date(), { day: "numeric", month: "long", year: "numeric" })} at ${{ text: location.host }}.`,
  );
}

const inLines = (parts, gap) => beside(...parts.filter(Boolean).flatMap((one, i) => (i > 0 ? [gap, one] : one)));
/** The page as plain text, in the order in which it is read. `says` is what the paper shows, see fridge-page.js. */
export const asText = ({ title, about, rows, calls, small }) =>
  inLines(
    [
      inLines([title, about], "\n"),
      ...rows.map(({ time, lines }) =>
        inLines(
          [
            time.below ? t`${time.title}, ${time.below}` : time.title,
            ...lines.map(({ text, by }) => beside("- ", text, " (", by, ")")),
          ],
          "\n",
        ),
      ),
      inLines(
        calls.map(([number, signs]) => t`${number}: ${signs}`),
        "\n",
      ),
      small,
    ],
    "\n\n",
  );
