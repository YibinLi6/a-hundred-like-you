// What stands on the page for the fridge, row by row: the lines of whoever has answered, who does what in the picture
// beside them, and the small type below.

import { t } from "../../ui/translate.js";
import { isForNow, rowsOf, suffixOf } from "../fridge-plan.js";
import { aboutOf, CALLS, smallType, timeOf } from "./fridge-words.js";

/** So many empty lines a row has before anything stands in it. */
const EMPTY = { before: 2, "first 2 weeks": 3, "weeks 2 to 6": 2, "weeks 6 to 12": 1, "3 months": 1, "6 months": 1 };
/** What somebody does in these months, and in the last ones, when their first goal is about it. */
const POSES = {
  before: "bag",
  "first 2 weeks": "walkFrame",
  "weeks 2 to 6": "walkStick",
  "weeks 6 to 12": "walk",
  "3 months": "stroll",
  sowing: "kneelOne",
  "6 months": "danceAlone",
};
const AT_GOAL = {
  wash: "bath",
  transport: "ride",
  walk: "stroll",
  stand: "rise",
  work: "sweep",
  shop: "carry",
  stairs: "climb",
  socks: "pullSock",
};

const wants = (page, goal) => page.goals.some(({ question }) => suffixOf(question) === goal);
function poseOf(page, when) {
  if (when === "3 months" && wants(page, "kneel")) return POSES.sowing;
  if (when === "weeks 2 to 6" && wants(page, "night")) return "sleep";
  return (when === "6 months" && page.goals.length > 0 && AT_GOAL[suffixOf(page.goals[0].question)]) || POSES[when];
}

/**
 * The page as it is now: { title, about, rows, calls, from, small, desks, note }. A line of a website that has not had its
 * turn is there, too.
 *
 * :param asks: what fridgeAsks() returned
 * :param when: the month of the operation: { year, month }, or null
 * :param waiting: who has been asked and has not answered
 * :param late: whose place is kept until they answer, or null
 * :param there: the ids of the lines that are on the paper already
 */
export function contentOf(page, asks, { when, waiting, late, there }) {
  const { joint } = page.visit,
    { clock } = asks,
    count = waiting.has("hospitals") ? null : asks.countLine();
  const all = rowsOf({
    month: when?.month ?? null,
    lines: ["recovery", "evidence"].flatMap(asks.linesFrom),
    garden: asks.gardenLine(when),
    count,
    late: late ?? undefined,
    there,
  });
  // When nobody has answered, the empty lines stay. They can be written on.
  const isFull = asks.isAsked() && waiting.size === 0 && all.some((row) => row.lines.some((line) => line !== count));
  const isLate = when !== null && isForNow(when, new Date());
  const some = all
    .map((row) => ({
      ...row,
      time: timeOf(row, isLate && row.when === "before"),
      pose: poseOf(page, row.when),
      empty: isFull ? 0 : Math.max(0, (EMPTY[row.when] ?? 0) - row.lines.length),
    }))
    .filter((row) => row.lines.length + row.empty > 0);
  const from = ["recovery", "evidence", "garden", "hospitals"].filter((who) =>
    some.some((row) => row.lines.some((line) => line.who === who)),
  );
  return {
    title: page.whose ? t`For the fridge` : t`For my fridge`,
    about: joint ? aboutOf(joint, when) : "",
    rows: some,
    calls: CALLS[joint ?? "either"],
    from,
    desks: count?.desks,
    small: smallType({ from, clock: clock?.name, desks: count?.desks }),
    note: page.example?.note,
  };
}
