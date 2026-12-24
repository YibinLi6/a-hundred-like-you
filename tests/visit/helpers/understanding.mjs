// What the page hears in somebody's first message without an AI, next to what careful readers heard in it.
// ../understanding.test.mjs says where the messages come from.

import { load, read } from "../../agents/helpers/source.mjs";
import { openPage } from "../../agents/helpers/web.mjs";

const { fold } = await load("shared/agents/quotes.js");
const { askedFor } = await load("sites/main/js/page/whose.js");
const { learnLife, lifeIn } = await load("sites/main/js/life.js");

const file = (name) => JSON.parse(read(`tests/visit/fixtures/${name}`));
const unpacked = (text) => JSON.parse(Buffer.from(text, "base64").toString("utf8"));

/** The half that everybody may read, and the other one. */
export const openHalf = () => file("first-messages.json").messages;
export const sealedHalf = () => file("first-messages-sealed.json").messages.map(unpacked);

const topicOf = (id) => id.slice(id.indexOf("-") + 1);
const ASKED = new Set(JSON.parse(read("shared/catalogue/catalogue.json")).questions.map(({ id }) => id));
// What people were asked about one joint only, and what comes nearest for the other one.
const NEAREST = { kneel: ["socks", "stand", "work"], socks: ["wash", "stand"], giveway: ["walk", "stairs"], sudden: ["pain"] };
const PERSON = {
  mother: ["mum", "mummy", "mam", "mom", "mommy", "mother"], father: ["dad", "daddy", "father"], husband: ["husband"], wife: ["wife"], partner: ["partner"],
  grandmother: ["gran", "granny", "grandma", "grandmother", "nan", "nana", "nanna"], grandfather: ["grandad", "granddad", "grandpa", "grandfather"],
  sister: ["sister"], brother: ["brother"], aunt: ["aunt", "auntie"], uncle: ["uncle"], friend: ["friend"], neighbour: ["neighbour", "neighbor"],
};

/** Sends a text as somebody's first message, and tells what is on the page then. */
export async function hearing(text) {
  const { agents, visit } = await openPage({ none: true }), questions = [];
  agents.askVisitor = async ({ request }) => {
    questions.push(request);
    return "decline"; // whether a desk is asked is all we want to know
  };
  const turn = await agents.send(text);
  if (turn.urgent) await agents.goOn(); // they have read the number to call, and it was not that
  await learnLife(visit.finder, text);
  return {
    goals: visit.goals.filter(({ question }) => question).map(({ question, quote }) => ({ topic: topicOf(question), quote })),
    unasked: visit.goals.filter(({ question }) => !question).map(({ quote, closest }) => ({ quote, closest: closest.map(topicOf) })),
    joint: visit.joint, whose: askedFor(text), life: [...lifeIn(visit.finder, text).keys()], urgent: turn.urgent?.id ?? null, questions, says: turn.text,
  };
}

const overlap = (one, other) => {
  const [a, b] = [one, other].map((words) => ` ${fold(words).text} `);
  return a.includes(b) || b.includes(a);
};

/**
 * Compares what the page heard in a message with what the readers heard.
 *
 * :return: { right, missed, invented }: what they said and it heard, what it did not hear, and what it heard
 *   though nobody said it. wrongJoint, wrongPerson, life and urgent say the same for the rest of the message.
 *   toDesk is true when the page took it for a question that one of our desks can answer
 */
export function compare(said, heard) {
  const joint = heard.joint ?? "knee"; // the page goes by the questions about knees until somebody says
  const topics = new Set(heard.goals.map(({ topic }) => topic));
  const isNamed = (words) => heard.unasked.some(({ quote }) => overlap(quote, words));
  const isNear = (closest) => closest.some((topic) => topics.has(topic));
  const right = [], missed = [], fair = new Set(said.maybe);
  for (const [topic, words] of Object.entries(said.goals)) {
    const isAsked = ASKED.has(`${joint}-${topic}`), nearest = isAsked ? [] : NEAREST[topic];
    for (const one of [topic, ...nearest]) fair.add(one);
    (topics.has(topic) || (!isAsked && (isNamed(words) || isNear(nearest))) ? right : missed).push(topic);
  }
  for (const { words, closest } of said.wishes) {
    for (const one of closest) fair.add(one);
    (isNamed(words) || isNear(closest) ? right : missed).push(`"${words}"`);
  }
  const theirWords = [...Object.values(said.goals), ...said.wishes.map(({ words }) => words)];
  const invented = [
    ...heard.goals.filter(({ topic }) => !fair.has(topic)).map(({ topic, quote }) => `${topic} in "${quote}"`),
    ...heard.unasked.filter(({ quote, closest }) => !closest.some((topic) => fair.has(topic)) && !theirWords.some((words) => overlap(quote, words))).map(({ quote }) => `"${quote}"`),
  ];
  const named = { knee: "knee", hip: "hip" }[said.joint] ?? null;
  const isOther = !["self", "unclear", "several"].includes(said.about);
  return {
    right, missed, invented,
    toDesk: heard.questions.length > 0,
    wrongJoint: heard.joint !== null && said.joint !== "both" && heard.joint !== named,
    missedJoint: heard.joint === null && named !== null,
    wrongPerson: heard.whose !== null && !(PERSON[said.about] ?? []).includes(heard.whose),
    missedPerson: heard.whose === null && isOther,
    life: {
      right: said.life.filter((kind) => heard.life.includes(kind)),
      missed: said.life.filter((kind) => !heard.life.includes(kind)),
      invented: heard.life.filter((kind) => !said.life.includes(kind) && !said.life_maybe.includes(kind)),
    },
    urgent: { missed: said.urgent && !heard.urgent, invented: !said.urgent && !said.urgent_what && heard.urgent !== null },
  };
}

/** Adds up what compare() found, from [{ said, found }]. */
export function sums(rows) {
  const count = (is) => rows.filter(({ found, said }) => is(found, said)).length;
  const each = (list) => rows.reduce((sum, { found }) => sum + list(found).length, 0);
  const [right, missed, invented] = ["right", "missed", "invented"].map((what) => each((found) => found[what]));
  const hasGoals = ({ right: heard, missed: unheard }) => heard.length + unheard.length > 0;
  return {
    messages: rows.length,
    // of all goals and wishes in them
    goals: { said: right + missed, right, missed, invented },
    // of the messages with a goal or a wish
    withGoals: {
      all: count(hasGoals),
      whole: count((found) => hasGoals(found) && !found.missed.length && !found.invented.length),
      partly: count(({ right: heard, missed: unheard, invented: made }) => heard.length > 0 && unheard.length > 0 && !made.length),
      notAtAll: count(({ right: heard, missed: unheard, invented: made }) => !heard.length && unheard.length > 0 && !made.length),
      withSomethingInvented: count((found) => hasGoals(found) && found.invented.length > 0),
      toADesk: count((found) => found.toDesk && found.missed.length > 0),
    },
    withoutGoals: { all: count((found) => !hasGoals(found)), withSomethingInvented: count((found) => !hasGoals(found) && found.invented.length > 0) },
    joint: { named: count((_, { joint }) => joint === "knee" || joint === "hip"), missed: count(({ missedJoint }) => missedJoint), wrong: count(({ wrongJoint }) => wrongJoint) },
    person: { others: count((_, { about }) => !["self", "unclear", "several"].includes(about)), missed: count(({ missedPerson }) => missedPerson), wrong: count(({ wrongPerson }) => wrongPerson) },
    life: { right: each(({ life }) => life.right), missed: each(({ life }) => life.missed), invented: each(({ life }) => life.invented) },
    urgent: { all: count((_, { urgent }) => urgent), missed: count(({ urgent }) => urgent.missed), invented: count(({ urgent }) => urgent.invented) },
  };
}
