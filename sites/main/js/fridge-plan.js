// The page for the fridge, as far as it needs no screen: the words that go out to the desks, what may be
// sown, and which line stands in which month. No AI has a part in any of it. page/fridge-page.js shows it.

import { MOST, thatFit } from "../agents/plan.js";
import { topicsIn } from "../agents/topics.js";
import { NEW_JOINT } from "../count/sentences.js";
import { inEnglish, list, t, together } from "../ui/translate.js";
import { lifeIn, ruledOut } from "./life.js";
import { monthAfter } from "./months.js";

/** What somebody told about their life, for whoever hasn't heard their words. life.js finds it. */
const LIFE = {
  alone: t`live alone`, caring: t`look after somebody`, upstairs: t`have to use stairs`, tablets: t`can't take some painkillers`,
  helped: t`have help at home`, drives: t`have to drive`, works: t`have to go back to work`,
};
/** What they want to do again, by what the id of a question says after the joint. */
const GOALS = {
  kneel: t`to kneel`, pain: t`to have less pain`, sudden: t`to have no sudden pain`, night: t`to sleep at night`, wash: t`to wash and dry themselves`,
  transport: t`to get in and out of a car`, walk: t`to walk further`, stand: t`to stand up from a chair`, limp: t`to walk without a limp`,
  work: t`to do their usual work`, giveway: t`to trust the knee`, shop: t`to do the shopping`, stairs: t`to use the stairs`, socks: t`to put on socks`,
};
export const suffixOf = (id) => id.slice(id.indexOf("-") + 1);

/**
 * The words for our two desks. They are made of the joint, of what the visitor wrote about their life and of
 * the goals they kept. No tap is in them, and nothing in the visitor's own words.
 *
 * :param life: the kinds of things they told, as lifeIn() in life.js has them
 * :param goals: the ids of questions
 */
export function requestFor({ joint, life = [], goals = [] }) {
  const wanted = goals.map((id) => GOALS[suffixOf(id)]).filter(Boolean), wantsStairs = goals.some((id) => suffixOf(id) === "stairs");
  const told = life.filter((kind) => !(kind === "upstairs" && wantsStairs)).map((kind) => LIFE[kind]).filter(Boolean);
  return together(t`What should somebody do before and after ${NEW_JOINT[joint]}, month by month?`, told.length > 0 && t`They ${list(told)}.`, wanted.length > 0 && t`They want ${list(wanted)}.`);
}

/**
 * What a request may say of a visitor: { life, goals }, for requestFor().
 *
 * Whoever writes of stairs may have some at home. Once they have said that there are none, in their words or with a No to
 * the desk's question, stairs only count if they tell of some or want to climb them. A question says neither: "My mum is
 * 82. Can she still climb stairs?" Nor does the goal that the page adds for it, so that it can show the number.
 *
 * :param goals: the goals they have kept
 * :param asks: what our recovery desk has asked them back, as in asked-back.js, if it has
 */
export function knownOf({ finder, text }, goals, asks = null) {
  const life = [...lifeIn(finder, text).keys()], hasNone = (asks?.question === "stairs" && asks.state === "no") || ruledOut(finder, text, "upstairs") !== null;
  if (!hasNone && !life.includes("upstairs") && topicsIn(text).includes("stairs")) life.push("upstairs");
  const isTheirs = ({ question, quote, by }) => !hasNone || suffixOf(question) !== "stairs" || Boolean(quote) || by !== "agent";
  return { life, goals: goals.filter(isTheirs).map(({ question }) => question) };
}

/** Of what a gardener kneels for, the best known first. By their names in Sow Clock's catalogue. */
const PLANTS = {
  "bush-bean": t`beans`, sunflower: t`sunflowers`, basil: t`basil`, zucchini: t`courgettes`, cucumber: t`cucumbers`, pumpkin: t`pumpkins`, "sweet-corn": t`sweetcorn`,
};
const SOME = 3;

/**
 * What can be sown outdoors after the last frost, by the names in the catalogue, three at most.
 *
 * :param reply: what Sow Clock's bridge gives back. It is somebody else's website, so it can be anything
 */
export function plantsIn(reply) {
  const all = Array.isArray(reply?.catalog) ? reply.catalog : [];
  const isAfterFrost = ({ directWeeksAfter: weeks }) => Array.isArray(weeks) && typeof weeks[0] === "number" && weeks[0] >= 0;
  const now = new Set(all.filter((plant) => plant && isAfterFrost(plant)).map(({ id }) => id));
  return Object.keys(PLANTS).filter((id) => now.has(id)).slice(0, SOME);
}

/** The months in which the last frost is over nearly everywhere in England, and there is time until the harvest. */
const SOWING = [5, 6];
/** So many months after the operation people can try to kneel at the earliest: see card H21. */
const KNEELING = 3;

/** How many months after an operation in this month somebody can sow: in the first May or June in which they may kneel again. */
export function sowingAfter(month) {
  let count = KNEELING;
  while (!SOWING.includes(monthAfter(month, count))) count += 1;
  return count;
}

/** What to do with these plants. Without the month of the operation it has to say when. */
export const sayPlants = (plants, month) => (month ? t`After the last frost, sow ${list(plants.map((id) => PLANTS[id]))}.` : t`In May or June, sow ${list(plants.map((id) => PLANTS[id]))}.`);

/** The same plants for the list of who was asked, by our names for them. Whatever else came is somebody else's words, and can be anything. */
export const namesOf = (plants) => [plants.map((id) => inEnglish(PLANTS[id])).join(", "), "[…]"].filter(Boolean).join(" ");

/** Whether the month before an operation is over. Then what there is to do before it is for now. */
export const isForNow = ({ year, month }, today) => year * 12 + month - 2 < today.getFullYear() * 12 + today.getMonth();

/** The rows of the page, with how many months after the operation each of them is. */
export const ROWS = [["before", -1], ["first 2 weeks", 0], ["weeks 2 to 6", 1], ["weeks 6 to 12", 2], ["3 months", 3], ["6 months", 6]];
const LAST = "6 months";

/**
 * The rows in the order of the calendar: [{ when, after, month, lines }]. `after` is how many months after the
 * operation it is, and `month` the month of the year, or null. A row can be empty.
 *
 * :param month: the month of the operation, 1 to 12, or null
 * :param lines: what the two desks say, as in their plan.json, each with an `id`, `who` says it and anything else
 * :param garden: the line about sowing, or null. It stands where they may kneel again, in a row of its own if need be
 * :param count: the line about people like them, or null. It is the last thing to go
 * :param late: who has been asked and has not answered yet: "recovery", "evidence", "garden", "hospitals". A place is kept
 *   for each of them, and what is only there for free room waits until both desks have answered
 * :param there: the ids of the lines that stand on the page already. Whoever comes later pushes none of them off
 */
export function rowsOf({ month, lines, garden = null, count = null, late = new Set(), there = new Set() }) {
  const isSown = garden !== null || late.has("garden"), sowing = isSown && (month ? sowingAfter(month) : KNEELING);
  const known = ROWS.find(([, after]) => after === sowing)?.[0] ?? "sowing";
  // The first line of each website comes before the others: whoever has something for them has a place on the page.
  const isFirst = (line) => lines.find(({ who }) => who === line.who) === line;
  const sown = { ...garden, when: known, for: [] };
  const desks = ["recovery", "evidence"].filter((desk) => late.has(desk)).length;
  const sure = lines.filter(({ last }) => !last || desks === 0);
  const theirs = [...(isSown ? [sown] : []), ...sure.sort((one, other) => isFirst(other) - isFirst(one))];
  const others = desks + (count || late.has("hospitals") ? 1 : 0);
  const kept = thatFit(theirs, { most: MOST - others, isThere: ({ id }) => there.has(id) }).filter((line) => garden || line !== sown);
  const rows = ROWS.map(([when, after]) => ({ when, after }));
  if (known === "sowing" && garden) rows.push({ when: known, after: sowing });
  const isSowing = ({ id }) => id === garden?.id;
  return rows.sort((one, other) => one.after - other.after).map((row) => ({
    ...row,
    month: month ? monthAfter(month, row.after + 12) : null,
    lines: [...kept.filter(({ when }) => when === row.when).sort((one, other) => isSowing(one) - isSowing(other)), ...(count && row.when === LAST ? [count] : [])],
  }));
}
