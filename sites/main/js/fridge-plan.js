// The page for the fridge, as far as it needs no screen: the words that go out to the desks, what may be
// sown, and which line stands in which month. No AI has a part in any of it. page/fridge-page.js shows it.

import { MOST, thatFit } from "../agents/plan.js";
import { topicsIn } from "../agents/topics.js";
import { NEW_JOINT } from "../count/sentences.js";
import { list, t, together } from "../ui/translate.js";
import { lifeIn, ruledOut } from "./life.js";
import { monthAfter } from "./months.js";
import { isBeforeFrost, namesOf, sownIn, untilSowing } from "./sow-clock.js";

/** What somebody told about their life, for whoever hasn't heard their words. life.js finds it. */
const LIFE = {
  alone: t`live alone`,
  caring: t`look after somebody`,
  upstairs: t`have to use stairs`,
  tablets: t`can't take some painkillers`,
  helped: t`have help at home`,
  drives: t`have to drive`,
  works: t`have to go back to work`,
};
/** What a yes to our recovery desk says about their life, by its questions in ../agents/asks-back.js. */
const SAID_YES = { home: "helped", stairs: "upstairs", job: "works", driving: "drives" };
/** What they want to do again, by what the id of a question says after the joint. */
const GOALS = {
  kneel: t`to kneel`,
  pain: t`to have less pain`,
  sudden: t`to have no sudden pain`,
  night: t`to sleep at night`,
  wash: t`to wash and dry themselves`,
  transport: t`to get in and out of a car`,
  walk: t`to walk further`,
  stand: t`to stand up from a chair`,
  limp: t`to walk without a limp`,
  work: t`to do their usual work`,
  giveway: t`to trust the knee`,
  shop: t`to do the shopping`,
  stairs: t`to use the stairs`,
  socks: t`to put on socks`,
};
export const suffixOf = (id) => id.slice(id.indexOf("-") + 1);

/**
 * The words for our two desks. They are made of the joint, of what the visitor told about their life and of
 * the goals they kept. Of their taps only a yes to what our recovery desk has asked back is in them. What they tapped about
 * themselves on our page is not, and nothing stands there in their own words. They read all of it before it goes out.
 *
 * :param life: the kinds of things they told, as knownOf() has them
 * :param goals: the ids of questions
 */
export function requestFor({ joint, life = [], goals = [] }) {
  const wanted = goals.map((id) => GOALS[suffixOf(id)]).filter(Boolean),
    wantsStairs = goals.some((id) => suffixOf(id) === "stairs");
  const told = life
    .filter((kind) => !(kind === "upstairs" && wantsStairs))
    .map((kind) => LIFE[kind])
    .filter(Boolean);
  return together(
    t`What should somebody do before and after ${NEW_JOINT[joint]}, month by month?`,
    told.length > 0 && t`They ${list(told)}.`,
    wanted.length > 0 && t`They want ${list(wanted)}.`,
  );
}

/**
 * What a request may say of a visitor: { life, goals }, for requestFor().
 *
 * Whoever writes of stairs may have some at home. Once they have said that there are none, in their words or with a No to
 * the desk's question, stairs only count if they tell of some or want to climb them. A question says neither: "My mum is
 * 82. Can she still climb stairs?" Nor does the goal that the page adds for it, so that it can show the number. A Yes to
 * one of the desk's questions counts like their words.
 *
 * :param goals: the goals they have kept
 * :param asks: what our recovery desk has asked them back, as in asked-back.js, if it has
 */
export function knownOf({ finder, text }, goals, asks = null) {
  const life = new Set(lifeIn(finder, text).keys()),
    told = asks?.state === "yes" ? SAID_YES[asks.question] : null;
  const hasNone =
    told !== "upstairs" &&
    ((asks?.question === "stairs" && asks.state === "no") || ruledOut(finder, text, "upstairs") !== null);
  if (told) life.add(told);
  if (!hasNone && topicsIn(text).includes("stairs")) life.add("upstairs");
  const isTheirs = ({ question, quote, by }) =>
    !hasNone || suffixOf(question) !== "stairs" || Boolean(quote) || by !== "agent";
  return { life: [...life], goals: goals.filter(isTheirs).map(({ question }) => question) };
}

/** So many plants there is room for in a line. */
const SOME = 3;
/** So many months after the operation people can try to kneel at the earliest: see card H21. */
export const KNEELING = 3;
/** Not everybody can kneel by then: six months after a new knee it was 12 of 100 who were like her, easily or nearly. */
const IN_CASE = t`Have somebody there who can do it if you can't kneel yet.`;
/** What has to wait for the last frost goes in in May, what does not in April: sow-clock.js. */
const BEFORE_FROST = 4,
  AFTER_FROST = 5;

/** How many months after an operation in this month somebody can sow: in the first month for which there is something and in which they may kneel again. */
export const sowingAfter = (month) => KNEELING + untilSowing(monthAfter(month, KNEELING));

/**
 * What can be sown then: { text, ours, after, isForOthers }, or null. `text` is what Sow Clock's list says. `ours` is what
 * this page has to say to that: another team's website never spoke of knees, so that is a line of its own. `after` is how
 * many months after the operation both stand. `isForOthers` says that it is too early for them, so that somebody else sows.
 * If they asked about certain plants, it names these, in the next month in which they go in, whether they may kneel
 * again by then or not. Otherwise it names the best known ones, three at most, in the first month in which they may.
 *
 * :param plants: Sow Clock's list, as readList() has read it
 * :param month: the month of the operation. Without it the line has to say when
 * :param asked: the ids of the plants that they asked about, as plantsIn() of sow-clock.js finds them
 */
export function sayPlants(plants, month, asked = new Set()) {
  const theirsIn = (when) => sownIn(plants, when).filter(({ id }) => asked.has(id));
  const until = (when) => (when - month + 12) % 12;
  // Without the month of the operation May comes first: most of what they can ask about waits for the frost.
  const [sowing] = [AFTER_FROST, BEFORE_FROST]
    .filter((when) => theirsIn(when).length > 0)
    .sort((one, other) => (month ? until(one) - until(other) : 0));
  if (sowing) {
    const theirs = plants.filter((plant) => theirsIn(sowing).some(({ id }) => id === plant.id)).slice(0, SOME);
    const names = namesOf(theirs),
      weeks = Math.min(...theirs.map(({ weeks }) => weeks[1]));
    const after = month ? until(sowing) : KNEELING;
    const text = !month
      ? isBeforeFrost(sowing)
        ? t`In April, before the last frost, sow ${names}.`
        : weeks > 1
          ? t`In May, within ${weeks} weeks after the last frost, sow ${names}.`
          : t`In May, after the last frost, sow ${names}.`
      : isBeforeFrost(sowing)
        ? t`Before the last frost, sow ${names}.`
        : weeks > 1
          ? t`Within ${weeks} weeks after the last frost, sow ${names}.`
          : t`After the last frost, sow ${names}.`;
    const ours = !month
      ? t`In the first 3 months after the operation, let somebody else do it.`
      : after < KNEELING
        ? t`It's too early for you to kneel, so let somebody else do it.`
        : IN_CASE;
    return { text, ours, after, isForOthers: Boolean(month) && after < KNEELING };
  }
  const after = month ? sowingAfter(month) : KNEELING,
    when = month ? monthAfter(month, after) : AFTER_FROST,
    fitting = sownIn(plants, when).map(({ id }) => id),
    names = namesOf(plants.filter(({ id }) => fitting.includes(id)).slice(0, SOME));
  if (fitting.length === 0) return null;
  const text = !month
    ? t`In May, sow ${names}.`
    : isBeforeFrost(when)
      ? t`Before the last frost, sow ${names}.`
      : t`After the last frost, sow ${names}.`;
  return { text, ours: IN_CASE, after, isForOthers: false };
}

/** Whether the month before an operation is over. Then what there is to do before it is for now. */
export const isForNow = ({ year, month }, today) => year * 12 + month - 2 < today.getFullYear() * 12 + today.getMonth();

/** The rows of the page, with how many months after the operation each of them is. */
export const ROWS = [
  ["before", -1],
  ["first 2 weeks", 0],
  ["weeks 2 to 6", 1],
  ["weeks 6 to 12", 2],
  ["3 months", 3],
  ["6 months", 6],
];
const LAST = "6 months";

/**
 * The rows in the order of the calendar: [{ when, after, month, lines }]. `after` is how many months after the
 * operation it is, and `month` the month of the year, or null. A row can be empty.
 *
 * :param month: the month of the operation, 1 to 12, or null
 * :param lines: what the two desks say, as in their plan.json, each with an `id`, `who` says it and anything else
 * :param garden: the line about sowing, or null. It stands `after` months after the operation, as sayPlants() says,
 *   in a row of its own if need be. If it has `ours`, that is our own line about it, which always stands right below and
 *   takes the place of none
 * :param count: the line about people like them, or null. It is the last thing to go
 * :param late: who has been asked and has not answered yet: "recovery", "evidence", "garden", "hospitals". A place is kept
 *   for each of them, and what is only there for free room waits until both desks have answered
 * :param there: the ids of the lines that stand on the page already. Whoever comes later pushes none of them off
 */
export function rowsOf({ month, lines, garden = null, count = null, late = new Set(), there = new Set() }) {
  const isSown = garden !== null || late.has("garden"),
    sowing = isSown && (garden?.after ?? (month ? sowingAfter(month) : KNEELING));
  const known = ROWS.find(([, after]) => after === sowing)?.[0] ?? "sowing";
  // The first line of each website comes before the others: whoever has something for them has a place on the page.
  const isFirst = (line) => lines.find(({ who }) => who === line.who) === line;
  const sown = { ...garden, when: known, for: [] };
  const desks = ["recovery", "evidence"].filter((desk) => late.has(desk)).length;
  const sure = lines.filter(({ last }) => !last || desks === 0);
  const theirs = [...(isSown ? [sown] : []), ...sure.sort((one, other) => isFirst(other) - isFirst(one))];
  const others = desks + (count || late.has("hospitals") ? 1 : 0);
  const kept = thatFit(theirs, { most: MOST - others, isThere: ({ id }) => there.has(id) }).filter(
    (line) => garden || line !== sown,
  );
  const rows = ROWS.map(([when, after]) => ({ when, after }));
  if (known === "sowing" && garden) rows.push({ when: known, after: sowing });
  const isSowing = ({ id }) => id === garden?.id;
  return rows
    .sort((one, other) => one.after - other.after)
    .map((row) => ({
      ...row,
      month: month ? monthAfter(month, row.after + 12) : null,
      lines: [
        ...kept
          .filter(({ when }) => when === row.when)
          .sort((one, other) => isSowing(one) - isSowing(other))
          .flatMap((line) => (line.ours ? [line, line.ours] : line)),
        ...(count && row.when === LAST ? [count] : []),
      ],
    }));
}
