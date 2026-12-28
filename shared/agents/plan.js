// What to do in the months around a new hip or knee. The evidence desk and the recovery desk each have a few
// short lines for it in plan.json, written from their cards. Here code chooses those that fit a request of
// one sentence, and puts them into words that the agent of any website can pass on. No AI has a part in it.
//
// A line is { ref, when, for, joint?, tells?, last?, do: { en, es, zh }, from }:
//   ref     the card that it comes from
//   when    one of WHEN
//   for     "everybody", or topics from topics.js. One of them has to be in the request
//   joint   "knee" or "hip", if it is only for that one
//   do      one short instruction, in the languages that our main page speaks
//   from    the words of the card that it was made from. A test finds them on the card
//   tells   true if it says how things are and asks for nothing. Then there is nothing to tick off
//   always  true if it stands there whatever else there is, such as the check-up at the hospital
//   last    true if it only stands there when nothing else needs its place, such as one that is for a few
// In the file the most important lines come first.

import { callFor } from "./for-others.js";
import { topicsIn } from "./topics.js";

/** What a line can be for, in the order in which it comes. */
export const WHEN = ["before", "first 2 weeks", "weeks 2 to 6", "weeks 6 to 12", "3 months"];
const IN_WORDS = {
  before: "Before the operation",
  "first 2 weeks": "In the first 2 weeks",
  "weeks 2 to 6": "In weeks 2 to 6",
  "weeks 6 to 12": "In weeks 6 to 12",
  "3 months": "After 3 months",
};

/** One page has room for so many lines, and one time for so many of them. */
export const MOST = 10,
  AT_ONE_TIME = 3;

/** What a question of the catalogue is about, by what its id says after the joint. For some the topics have other words, for some none. */
const GOALS = {
  kneel: "kneeling",
  pain: "lasting pain",
  sudden: "lasting pain",
  night: "sleeping",
  wash: "shower",
  socks: "shower",
  transport: "passenger",
  stand: "precautions",
  walk: "further",
  limp: "limping",
  giveway: "balance",
  shop: "shopping",
  work: "housework",
  stairs: "stairs",
};

/**
 * The lines that fit a request.
 *
 * :param words: a Words that has learnt the request
 */
export function fittingLines(lines, words, request) {
  const joint = words.jointIn(request);
  const goals = words.readRequest(request, joint ?? undefined).asked.map((id) => GOALS[id.slice(id.indexOf("-") + 1)]);
  const about = new Set([...topicsIn(request), ...goals]);
  return lines.filter(
    (line) =>
      (!line.joint || line.joint === joint) && (line.for === "everybody" || line.for.some((topic) => about.has(topic))),
  );
}

/**
 * As many of these lines as one page has room for. What somebody has told comes before what is for everybody,
 * and within that the order counts. A line for which `isThere` says yes stands there already, and stays. The order in
 * which they come back is the same with it and without it, so that no line has to move.
 */
export function thatFit(lines, { most = MOST, isThere = () => false } = {}) {
  const turnOf = (line) => (line.always ? -1 : line.last ? 2 : line.for === "everybody" ? 1 : 0),
    times = new Map(),
    kept = new Set();
  const inTurn = [...lines].sort((one, other) => turnOf(one) - turnOf(other));
  for (const line of [...inTurn.filter(isThere), ...inTurn.filter((line) => !isThere(line))]) {
    const count = times.get(line.when) ?? 0;
    if (kept.size === most || (count >= AT_ONE_TIME && !line.always)) continue;
    times.set(line.when, count + 1);
    kept.add(line);
  }
  return inTurn.filter((line) => kept.has(line));
}

/** The lines as one text: "Before the operation: Put everyday things where you can reach them (link). In the first 2 weeks: …" */
function inOneText(lines, linkOf) {
  const times = WHEN.filter((when) => lines.some((line) => line.when === when));
  return times
    .map(
      (when) =>
        `${IN_WORDS[when]}: ${lines
          .filter((line) => line.when === when)
          .map((line) => `${line.do.en.replace(/\.$/, "")} ${linkOf(line)}.`)
          .join(" ")}`,
    )
    .join(" ");
}

/**
 * The action on a desk's bridge, open to every website.
 *
 * :param name: what the desk is called
 * :param home: the address of its page, which has the cards
 * :param main: the address of our main page. It knows the cards by their references, and any other website by links
 * :param openPlan, openShelf: load the lines of plan.json, and what card-desk.js has under that name
 */
export function planAction({ name, home, main, openPlan, openShelf }) {
  return {
    name: "plan_months",
    description:
      "Says what to do in the months before and after a new hip or knee, one time after the other, in a finished text with links. Code chooses the lines, no AI.",
    effect: "read",
    availability: "bridge",
    callerOrigins: ["*"],
    inputSchema: {
      type: "object",
      properties: {
        about: {
          type: "string",
          maxLength: 800,
          description:
            'One sentence: which joint, how they live, and what they want to do again. "What should somebody do before and after a new knee? They live alone and want to kneel."',
        },
      },
      required: ["about"],
      additionalProperties: false,
    },
    async execute({ about }, { callerOrigin }) {
      const [plan, words] = await Promise.all([openPlan(), openShelf().then((shelf) => shelf.words())]);
      await words.learn(about);
      const call = await callFor(about);
      if (call) return { report: call, lines: [] };
      const lines = thatFit(fittingLines(plan, words, about))
        .sort((one, other) => WHEN.indexOf(one.when) - WHEN.indexOf(other.when))
        .map(({ when, ref, do: words }) => ({ when, ref, do: words, link: `${home}#${ref}` }));
      if (!lines.length)
        return {
          report: `${name} has nothing for the months around the operation that fits this. All it has: ${home}`,
          lines,
        };
      const linkOf = ({ ref, link }) => (callerOrigin === main ? `[${ref}]` : `(${link})`);
      return {
        report: `${inOneText(lines, linkOf)} Your own hospital's advice comes first. From ${name[0].toLowerCase()}${name.slice(1)} of A Hundred Like You: ${home}`,
        lines,
      };
    },
  };
}
