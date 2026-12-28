// What the page hears in somebody's first message without an AI, next to what careful readers heard in it.
// ../understanding.test.mjs says where the messages come from.

import { load, read } from "../../agents/helpers/source.mjs";
import { openPage } from "../../agents/helpers/web.mjs";

const { contentWords, fold } = await load("shared/agents/quotes.js");
const { mayBeFor, THEM, whose } = await load("sites/main/js/page/whose.js");
const { learnEnglish, learnLife, lifeIn } = await load("sites/main/js/life.js");

const file = (name) => JSON.parse(read(`tests/visit/fixtures/${name}`));
const unpacked = (text) => JSON.parse(Buffer.from(text, "base64").toString("utf8"));

/** The half that everybody may read, and the other one. */
export const openHalf = () => file("first-messages.json").messages;
export const sealedHalf = () => file("first-messages-sealed.json").messages.map(unpacked);

const topicOf = (id) => id.slice(id.indexOf("-") + 1);
const ASKED = new Set(JSON.parse(read("shared/catalogue/catalogue.json")).questions.map(({ id }) => id));
// What people were asked about one joint only, and what comes nearest for the other one.
const NEAREST = {
  kneel: ["socks", "stand", "work"],
  socks: ["wash", "stand"],
  giveway: ["walk", "stairs"],
  sudden: ["pain"],
};
const PERSON = {
  mother: ["mum", "mummy", "mam", "mom", "mommy", "mother"],
  father: ["dad", "daddy", "father"],
  husband: ["husband"],
  wife: ["wife"],
  partner: ["partner"],
  grandmother: ["gran", "granny", "grandma", "grandmother", "nan", "nana", "nanna"],
  grandfather: ["grandad", "granddad", "grandpa", "grandfather"],
  sister: ["sister"],
  brother: ["brother"],
  aunt: ["aunt", "auntie"],
  uncle: ["uncle"],
  friend: ["friend"],
  neighbour: ["neighbour", "neighbor"],
  other: ["mother", "mum", "mam", "mom", "father", "dad", "sister", "brother"].map((one) => `${one}-in-law`),
};

/**
 * Sends a text as somebody's first message, and tells what is on the page then.
 *
 * :param withAi: true for a page that has the AI of our free allowance. `error` names what went wrong with it
 */
export async function hearing(text, { withAi = false } = {}) {
  const { agents, visit } = await openPage({ none: !withAi }),
    questions = [];
  await learnEnglish(visit.finder); // as the page does when somebody begins to write
  agents.askVisitor = async ({ request }) => {
    questions.push(request);
    return "decline"; // whether a desk is asked is all we want to know
  };
  const turn = await agents.send(text);
  const { error } = turn.urgent ? await agents.goOn() : turn; // they have read the number to call, and it was not that
  await learnLife(visit.finder, text);
  return {
    goals: visit.goals
      .filter(({ question }) => question)
      .map(({ question, quote }) => ({ topic: topicOf(question), quote })),
    unasked: visit.goals
      .filter(({ question }) => !question)
      .map(({ quote, closest }) => ({ quote, closest: closest.map(topicOf) })),
    joint: visit.joint,
    whose: whose({ visit }),
    mayBeFor: mayBeFor({ visit }),
    life: [...lifeIn(visit.finder, text).keys()],
    urgent: turn.urgent?.id ?? null,
    questions,
    says: turn.text,
    error: error?.code ?? null,
  };
}

// Whether two stretches of a message name the same thing: one is in the other, or they share a word that says what
// it is about, or three words in a row.
const overlap = (one, other) => {
  const [a, b] = [one, other].map((words) => ` ${fold(words).text} `),
    words = a.trim().split(" "),
    theirs = contentWords(other);
  if (
    a.includes(b) ||
    b.includes(a) ||
    words.some((_, i) => i + 3 <= words.length && b.includes(` ${words.slice(i, i + 3).join(" ")} `))
  )
    return true;
  return contentWords(one).some((word) => !/^(?:knees?|hips?)$/.test(word) && theirs.includes(word));
};

/**
 * Compares what the page heard in a message with what the readers heard.
 *
 * :return: { right, asked, missed, invented }: what they said and the page heard, what it wants to ask one of our
 *   desks in their own words, what it did not hear, and what it heard though none of the readers did, not even as
 *   a maybe. joint, person, life and urgent say the same for the rest of the message
 */
export function compare(said, heard) {
  const joint = heard.joint ?? "knee"; // the page goes by the questions about knees until somebody says
  const topics = new Set(heard.goals.map(({ topic }) => topic)),
    questions = heard.questions.join(" ");
  const isNamed = (words) => heard.unasked.some(({ quote }) => overlap(quote, words));
  const isNear = (closest) => closest.some((topic) => topics.has(topic));
  const found = { right: [], asked: [], missed: [] },
    fair = new Set(said.maybe);
  const add = (isHeard, words, name) =>
    found[isHeard ? "right" : overlap(questions, words) ? "asked" : "missed"].push(name);
  for (const [topic, words] of Object.entries(said.goals)) {
    const isAsked = ASKED.has(`${joint}-${topic}`),
      nearest = isAsked ? [] : NEAREST[topic];
    for (const one of [topic, ...nearest]) fair.add(one);
    add(topics.has(topic) || (!isAsked && (isNamed(words) || isNear(nearest))), words, topic);
  }
  for (const { words, closest } of said.wishes) {
    for (const one of closest) fair.add(one);
    add(isNamed(words) || isNear(closest), words, `"${words}"`);
  }
  // What nobody was asked about has to be in the readers' words, or lead to a question that a reader named.
  const theirWords = [...Object.values(said.goals), ...said.wishes.map(({ words }) => words)],
    named = [...Object.keys(said.goals), ...said.maybe];
  const isFair = ({ quote, closest: [nearest] }) =>
    named.includes(nearest) || theirWords.some((words) => overlap(quote, words));
  const invented = [
    ...heard.goals.filter(({ topic }) => !fair.has(topic)).map(({ topic, quote }) => `${topic} in "${quote}"`),
    ...heard.unasked.filter((one) => !isFair(one)).map(({ quote }) => `"${quote}"`),
  ];
  const theirs = { knee: "knee", hip: "hip" }[said.joint] ?? null;
  const isOther = !["self", "unclear", "several"].includes(said.about),
    isTheirs = isOther && [THEM, ...PERSON[said.about]].includes(heard.whose);
  return {
    ...found,
    invented,
    joint: {
      wrong: heard.joint !== null && said.joint !== "both" && heard.joint !== theirs,
      missed: heard.joint === null && theirs !== null,
    },
    // The page speaks of them, or asks in one tap whether it is about somebody else. For whoever writes of themselves that tap is needless.
    person: {
      right: isTheirs,
      wrong: heard.whose !== null && !isTheirs,
      asked: isOther && heard.mayBeFor !== null,
      missed: isOther && heard.whose === null && heard.mayBeFor === null,
      needless: said.about === "self" && heard.mayBeFor !== null,
    },
    life: {
      right: said.life.filter((kind) => heard.life.includes(kind)),
      missed: said.life.filter((kind) => !heard.life.includes(kind)),
      invented: heard.life.filter((kind) => !said.life.includes(kind) && !said.life_maybe.includes(kind)),
    },
    urgent: {
      missed: said.urgent && !heard.urgent,
      invented: !said.urgent && !said.urgent_what && heard.urgent !== null,
    },
  };
}

/** Adds up what compare() found, from [{ said, found }]. */
export function sums(rows) {
  const count = (is) => rows.filter(({ found, said }) => is(found, said)).length;
  const each = (list) => rows.reduce((sum, { found }) => sum + list(found).length, 0);
  const [right, asked, missed, invented] = ["right", "asked", "missed", "invented"].map((what) =>
    each((found) => found[what]),
  );
  const says = (found) => found.right.length + found.asked.length + found.missed.length > 0;
  return {
    messages: rows.length,
    goals: { said: right + asked + missed, right, asked, missed, invented },
    // messages: with nothing missed and nothing invented, with something missed, and with something invented
    whole: count((found) => !found.missed.length && !found.invented.length),
    lacking: count((found) => found.missed.length > 0 && !found.invented.length),
    mistaken: count((found) => found.invented.length > 0),
    nothing: {
      said: count((found) => !says(found)),
      mistaken: count((found) => !says(found) && found.invented.length > 0),
    },
    joint: {
      named: count((_, { joint }) => joint === "knee" || joint === "hip"),
      missed: count(({ joint }) => joint.missed),
      wrong: count(({ joint }) => joint.wrong),
    },
    person: {
      others: count((_, { about }) => !["self", "unclear", "several"].includes(about)),
      ...Object.fromEntries(
        ["right", "asked", "missed", "wrong", "needless"].map((what) => [what, count(({ person }) => person[what])]),
      ),
    },
    life: {
      told: each(({ life }) => [...life.right, ...life.missed]),
      right: each(({ life }) => life.right),
      missed: each(({ life }) => life.missed),
      invented: each(({ life }) => life.invented),
    },
    urgent: {
      all: count((_, { urgent }) => urgent),
      missed: count(({ urgent }) => urgent.missed),
      invented: count(({ urgent }) => urgent.invented),
    },
  };
}
