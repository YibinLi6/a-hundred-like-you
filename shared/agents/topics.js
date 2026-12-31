// What a request is about, in ten languages, before any AI is asked: "wee" is about "pass water", and "merdiven"
// is about "stairs". Every topic stands on a card of one of the desks, and there is no other way to a card
// than a topic or a goal, so a stray word such as "England" or "weeks" brings none.
//
// topics/ has one file per language. On the left is a topic as the cards have it, in English in every
// file, and on the right how people say it. A line whose name ends in "not" has what only sounds like its
// topic: "washing up" is no shower. Some lines are no topics, and those two about the operation have a "not", too:
//
//   quiet       sounds like one topic or another and is none: "in the long run"
//   none        what no card tells, though its topic has one: "how much sick pay", "cream on the scar"
//   elsewhere   an operation on another part of the body, which no card is about either
//   ahead       the operation is still to come
//   done        it has been done, or something has just happened, whatever else they tell: "my new hip", "suddenly"
//   us, joint   parts of the others: the words that may stand around "a new knee" in "How long …joint last?"
//
// phrases.js explains how the phrases are written.

import { languageOf, languagesOf } from "./language.js";
import { breathe, LanguageFiles } from "./language-files.js";
import { Line, plain } from "./phrases.js";
import { remembering } from "./remember.js";

const SAID = new LanguageFiles(
  undefined,
  (code) => import(`./topics/${code}.js`),
  (code) =>
    `The words for the desks' topics in "${code}" did not load, so only an AI can tell what a message is about.`,
);
/** The lines that are no topics. */
export const HELPERS = new Set(["quiet", "none", "elsewhere", "ahead", "done", "us", "joint"]);
const NOT = " not";
const isTopic = (line) => !HELPERS.has(line) && !line.endsWith(NOT);

// Next to another topic these often only tell when, where or with what. "Can I sleep upstairs?" is about the
// stairs, and "How do I carry things with crutches?" about carrying. So they come after the others, the most
// telling one first.
const ASIDE = [
  "looking after",
  "living alone",
  "more help",
  "lasting pain",
  "painkillers",
  "pain",
  "stick",
  "further",
  "strength",
  "physiotherapy",
  "weight on the leg",
  "first steps",
  "crutches",
  "insomnia",
  "sleeping",
  "how long in hospital",
  "recovery",
];
// The desks that have a card on one of these topics, the one that knows more about it first. On any other topic it is
// the recovery desk: the evidence desk knows of pain only what helps when it stays.
const EVIDENCE = ["evidence"],
  RECOVERY = ["recovery"],
  EITHER = ["recovery", "evidence"],
  ALSO_RECOVERY = ["evidence", "recovery"];
const DESKS = {
  "told not to": EVIDENCE,
  "exercise before the operation": EVIDENCE,
  "without the operation": EVIDENCE,
  "which hospital": EVIDENCE,
  "public transport": EVIDENCE,
  expectations: EVIDENCE,
  approach: EVIDENCE,
  groin: EVIDENCE,
  strength: EVIDENCE,
  balance: EVIDENCE,
  goals: EVIDENCE,
  "how long it lasts": EVIDENCE,
  physiotherapy: ALSO_RECOVERY,
  insomnia: ALSO_RECOVERY,
  limping: ALSO_RECOVERY,
  "lasting pain": ALSO_RECOVERY,
  "more help": ALSO_RECOVERY,
  stairs: EITHER,
  kneeling: EITHER,
  driving: EITHER,
  "back to work": EITHER,
  shopping: EITHER,
  shower: EITHER,
  "a bath": EITHER,
  "getting dressed": EITHER,
  aids: EITHER,
  precautions: EITHER,
  further: EITHER,
  sleeping: EITHER,
  "a fall": EITHER,
  "giving way": EITHER,
};

// Of what both desks know, the recovery desk has a card on how to do it.
const STEPS = new Set(
  "stairs/kneeling/driving/back to work/shopping/shower/a bath/getting dressed/aids/precautions/further/limping/sleeping/insomnia".split(
    "/",
  ),
);
// On these the evidence desk knows more, whatever else is said.
const TESTED = ["lasting pain", "a fall", "balance", "strength"];
/** Whether the recovery desk can tell how to get through one of these topics that the evidence desk has a card on, too. */
export const hasStepsFor = (topics) =>
  topics.some((topic) => STEPS.has(topic)) && !topics.some((topic) => TESTED.includes(topic));

/** Whether a topic often only tells when, where or with what: "The tablets make me dizzy". */
export const isAside = (topic) => ASIDE.includes(topic);

/** Whoever tells one of these after the operation wants to know what to do, without a question: "My leg is swollen." */
export const TROUBLES = [
  "swelling",
  "bruising",
  "wound",
  "bleeding",
  "constipation",
  "pass water",
  "feeling sick",
  "allergy",
  "numb skin",
  "clicking",
  "a warm joint",
];

/** These only say with which kind of joint it is, which is no question yet. */
export const SETTINGS = ["partial knee", "full knee"];
const LATER = [...ASIDE, ...SETTINGS];
/** What always counts, whatever somebody asks and whether they have had the operation or not. */
export const CANT_WAIT = "signs of danger";
/**
 * What may be a blood clot, or something else that can't wait: "Should my calf be sore as well?" Each of these stands only
 * on cards that say whom to call, in this order: 999 comes before 111. Whoever only tells the main page one of them next to a
 * wish is asked nothing about it, because a calf aches before an operation, too.
 */
export const DANGERS = [CANT_WAIT, "signs after the operation", "leg cramps", "a sore calf"];
// A pain that gets worse, or a leg that takes no weight, is why many have the operation. It is a sign once that has been done.
const ONCE_DONE = "signs after the operation";
// Whoever asks about signs of something wants to know when to call, wherever that stands: "髋关节脱位有什么征兆？"
const FIRST = ["warning signs"],
  TOLD = "told not to";
// -1 is for all in between. For the choice of a card, cards.js puts what can't wait before them all.
const rankOf = (topic) => (FIRST.includes(topic) ? -2 : DANGERS.includes(topic) ? -0.5 : LATER.indexOf(topic));

/**
 * The desks that have a card on the first of these topics, the better one first: "Do weights help with the
 * stairs?" is for the one that knows both. There is none for a request without a topic.
 */
export function desksOn(topics) {
  const telling = topics.filter((topic) => !SETTINGS.includes(topic)),
    more = telling.filter((topic) => topic !== "recovery");
  const able = (more.length ? more : telling).map((topic) => DESKS[topic] ?? RECOVERY);
  const knows = (desk) => able.filter((desks) => desks.includes(desk)).length;
  return [...(able[0] ?? [])].sort((one, other) => knows(other) - knows(one));
}

const made = new Map(); // language > { quiet, none, elsewhere, finds: { topic: { find, not } } }
function linesOf(code) {
  if (!made.has(code)) {
    const said = SAID.get(code),
      line = (phrases) => (phrases ? new Line(phrases, said) : null);
    const finds = Object.fromEntries(
      Object.entries(said)
        .filter(([name]) => isTopic(name))
        .map(([topic, phrases]) => [
          topic,
          { find: line(code === "en" ? `${topic} | ${phrases}` : phrases), not: line(said[`${topic}${NOT}`]) },
        ]),
    );
    made.set(code, {
      quiet: line(said.quiet),
      none: line(said.none),
      elsewhere: line(said.elsewhere),
      ...Object.fromEntries(
        ["ahead", "done"].flatMap((name) => [name, `${name}${NOT}`]).map((name) => [name, line(said[name])]),
      ),
      finds,
    });
  }
  return made.get(code);
}

/** The lines of a language, or none before it has come. */
export const linesIn = (code) => Object.values(SAID.get(code) ?? {});
/** All topics that have words of their own, once learnTopics has fetched them. */
export const allTopics = () => (SAID.get("en") ? Object.keys(linesOf("en").finds) : []);

const AS_SAID = {
  "which hospital": "choosing a hospital",
  "how long in hospital": "how long people stay in hospital",
  "told not to": "being told never to kneel",
  "looking after": "looking after somebody",
  "exercise before the operation": "getting fitter beforehand",
  "without the operation": "doing without the operation",
  further: "walking further",
  "more help": "getting more help",
  passenger: "getting into a car as a passenger",
  "pass water": "passing water",
  clots: "blood clots",
  "giving way": "a leg giving way",
  stick: "walking with a stick",
  groin: "pain in the groin",
  approach: "the way in, from the front or the back,",
  goals: "setting goals",
  "how long it lasts": "how long new joints last",
  "partial knee": "having half the knee replaced",
  "full knee": "having the full knee replaced",
  precautions: "movements to avoid",
  shower: "having a shower",
  "back to work": "going back to work",
  aids: "gadgets",
  wound: "caring for the wound",
  "numb skin": "numb skin",
  clicking: "a joint that clicks",
  insomnia: "sleeping badly",
  "a bath": "having a bath",
  "a fall": "having a fall",
  "weight on the leg": "putting weight on the leg",
  "sick note": "a sick note",
  "getting ready": "getting ready for the operation",
  packing: "packing a bag for the hospital",
  ice: "cooling with ice",
  lifting: "lifting things",
  allergy: "allergies",
  recovery: "how long recovery takes",
  strength: "getting stronger",
  balance: "keeping their balance",
  "first steps": "the first steps",
  "check-up": "the check-up",
};
/**
 * A topic in words that can stand in a sentence of ours: "What should somebody know about walking further?" The visitor
 * reads it before it goes, and a desk knows the topic by these words, too.
 */
export const asSaid = (topic) => AS_SAID[topic] ?? topic;

/**
 * Fetches the words of the languages a text may be in, or of all. Before that no text is about anything. It takes them
 * apart, too, one language after the other: on a slow phone each takes a moment. It never fails.
 */
export async function learnTopics(codes) {
  await SAID.learn(codes);
  for (const code of SAID.codes.filter((one) => !made.has(one))) {
    await breathe();
    linesOf(code);
  }
}

/** The words that our cards are read with. Those are in English, whatever language somebody writes in. */
export const learnCards = () => learnTopics(["en"]);

// The languages to look in, one group after the other until one finds something. Somebody who writes in another
// language may use an English word: "¿Necesito un fit note?" But "revisión" is no second operation, so the English
// words come last there. While the language isn't clear, all it may be count at once.
function groupsFor(text) {
  const { code } = languageOf(text) ?? {},
    may = languagesOf(text),
    here = (codes) => SAID.codes.filter((one) => codes.includes(one));
  if (!code) return [may.length ? here([...may, "en"]) : SAID.codes];
  const groups = code === "en" ? [] : [[code], may.filter((one) => one !== code && one !== "en")];
  return [...groups, ["en"]].map(here).filter(({ length }) => length);
}

const howMany = () => SAID.codes.length; // languages. With another one a text can be read anew
const says = (line) =>
  remembering(
    (text) =>
      groupsFor(text)
        .flat()
        .some((code) => {
          const { [line]: phrases, [`${line}${NOT}`]: not } = linesOf(code),
            said = without(not, plain(text), ".");
          return phrases?.for(said)?.test(said);
        }),
    howMany,
  );
/** Whether a text is about an operation on another part of the body. It may name a knee or a hip, too. */
export const isElsewhere = says("elsewhere");
const isAhead = says("ahead");
/** Whether a text tells that the operation has been done, or that something has just happened: "my new hip", "suddenly". */
export const isDone = says("done");
/**
 * The topics of a part of a text, without those that are none while the operation is still to come, as the whole text
 * tells. In doubt they stay: "The leg looks deformed, can they fix it?" may be about a new hip that has slipped out.
 */
export const topicsNow = (topics, text) =>
  topics.includes(ONCE_DONE) && isAhead(text) && !isDone(text) ? topics.filter((topic) => topic !== ONCE_DONE) : topics;
/** Of the troubles that a text tells next to a question about something else, those that can't wait. */
export const cantWait = (topics, text) =>
  topics.filter((topic) => topic === CANT_WAIT || (topic === ONCE_DONE && isDone(text)));
/** Whether a text asks for something that no card tells, though there is one on its topic: "How much sick pay will I get?" */
export const hasNoCard = says("none");

// What is left out keeps its length, so that everything else stays where it was. No phrase reaches over it, and
// only a quiet one leaves the "~" that a phrase may name.
function without(line, text, mark) {
  const phrases = line?.for(text);
  return phrases ? text.replace(phrases, (found) => mark.repeat(found.length)) : text;
}

/** Topics with the most telling ones first. Those that tell the same stay as they were. */
export const byRank = (topics) => [...topics].sort((one, other) => rankOf(one) - rankOf(other));

/**
 * The topics that a sentence or a few words name, as the cards call them, the most telling one first and then as
 * they stand there. For a message of several sentences there is Words.topicsIn, which knows what is asked.
 */
export const topicsIn = remembering((text) => {
  const places = new Map(); // topic > where it stands
  let said = plain(text);
  for (const codes of groupsFor(text)) {
    const lines = codes.map(linesOf);
    for (const { quiet, finds } of lines) {
      const rest = without(quiet, said, "~");
      for (const [topic, { find, not }] of Object.entries(finds)) {
        const told = without(not, rest, "."),
          found = find.for(told)?.exec(told);
        if (found) places.set(topic, Math.min(places.get(topic) ?? Infinity, found.index));
      }
    }
    if (places.size) break;
    // "O que pode correr mal?" is what can go wrong. In Spanish "correr" is only to run.
    said = lines.reduce((left, { quiet }) => without(quiet, left, "~"), said);
  }
  if (places.has("lasting pain")) places.delete("pain"); // that is about the first days
  // The card on what many are told is about kneeling: "They said I mustn't drive yet" is about driving.
  if (!places.has("kneeling") && [...places.keys()].some((topic) => topic !== TOLD && !SETTINGS.includes(topic)))
    places.delete(TOLD);
  const all = allTopics();
  return Object.freeze(
    byRank(
      topicsNow([...places.keys()], text).sort(
        (one, other) => places.get(one) - places.get(other) || all.indexOf(one) - all.indexOf(other),
      ),
    ),
  );
}, howMany);
