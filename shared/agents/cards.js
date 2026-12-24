// Finding cards at the evidence and the recovery desk. The search is plain code, so that
// the desk's agent only chooses among cards that exist and fit.

import { sentencesOf } from "./caption.js";
import { plain } from "./phrases.js";
import { contentWords } from "./quotes.js";
import { topicsIn } from "./topics.js";

const MOST = 4;

/** What a desk says when it has no card on a request. Our main page reads it, too. */
export const NO_CARD = "There is no card on this.";

// These words say nothing about the topic: every card here is about people with a new joint, and most of
// them were in hospital. For work as a job there is a topic of its own. No card is about planes and plants,
// which look like its "plan", nor about carrots, which look like its "carry". "When can I train again?" is
// not about trains: of those the list of topics knows.
const NO_TOPIC = new Set(`knee knees hip hips replacement replacements replaced operation op surgery people person help helps helped before after
  what which who when where why how many much time times long back even actually really still good better best first start thing things anything something
  day days week weeks work works worked need needs needed home few last lasts safe one ones matter matters someone somebody anyone anybody everyone everybody
  hospital hospitals ask asks asking tell tells come comes coming came plane planes take takes taking took normally
  plant plants planted planting carrot carrots train trains
  year years yr yrs old older age ages aged number numbers put puts putting make makes making made about`.split(/\s+/));
// Somebody who tells this wants to hear about it first, whatever else they ask.
const ABOUT_THEM = new Set(["living alone", "help at home", "looking after"]);
const BEFORE = "before the operation", WITHOUT = "without the operation";
// These topics say when, or with which kind of joint, and not what somebody wants to know. "Should I lose
// weight before the operation?" is not for the card on exercise before the operation.
const SETTINGS = new Set([BEFORE, "partial knee", "full knee"]);
const OF_SETTINGS = new Set(["partial", "half", "full", "total", "whole"]);
// A question which of two is better has a subject, too, although none of its words tells it.
const COMPARES = /\b(?:better|safer|worse) than\b|\bwhich (?:\w+ ){0,3}(?:better|best|safer|safest)\b|\b(?:partial|half)\b.*\b(?:or|versus|vs|and)\b.*\b(?:full|total|whole)\b|\b(?:full|total|whole)\b.*\b(?:or|versus|vs|and)\b.*\b(?:partial|half)\b/i;
const FEW_GOALS = 4; // a card with more is about everything
const ONLY_BY_NAME = "sex"; // a card on it goes to nobody who did not name it

// "drive" and "driving", but not "council" and "counting".
function sameWord(one, other) {
  let same = 0;
  while (same < one.length && one[same] === other[same]) same += 1;
  return one === other || (same >= 4 && same >= Math.min(one.length, other.length) - 1);
}
/** The words of a request that tell what it is about. A number does not: he is 12, and a card is for "weeks 6 to 12". */
export const tellingWords = (request) => [...new Set(contentWords(request))].filter((word) => !NO_TOPIC.has(word) && !/^\d/.test(word));
function hitsIn(text, asked) {
  const there = tellingWords(text);
  return asked.filter((word) => there.some((other) => sameWord(word, other))).length;
}
// How many words of a request stand among the topics of a card. A topic of several words is met only by all of
// them: "How can I make my home safe?" is not about "make love", nor "Can I stop smoking?" about "stop eating".
const LITTLE = new Set(["the", "my", "of", "on", "to"]);
const allWordsOf = (text) => plain(text).split(" ").filter((word) => !LITTLE.has(word));
function hitsInTopics(topics, asked, request) {
  const there = allWordsOf(request);
  const isMet = (topic) => allWordsOf(topic).every((word) => there.some((other) => sameWord(word, other)));
  return hitsIn(topics.filter(isMet).join(" "), asked);
}
const suffixesOf = (ids) => new Set((ids ?? []).map((id) => id.slice(id.indexOf("-") + 1)));

// How well the goals of a card fit those of the request. A card about one goal is not the best answer
// to somebody who names none.
function fitOfGoals(card, wanted) {
  const goals = suffixesOf(card.goals);
  if (!wanted.size) return goals.size === 1 ? -2 : 0;
  const both = [...goals].filter((goal) => wanted.has(goal)).length;
  return both && (goals.size > FEW_GOALS ? 4 : 6) + (both - 1) * 2;
}

const isForJoint = (joint) => ({ joints }) => !joint || !joints?.length || joints.includes(joint);

function pick(cards, words, { joint, about, questions }) {
  const asked = tellingWords(about).filter((word) => !OF_SETTINGS.has(word));
  const named = topicsIn(about), subjects = named.filter((topic) => !SETTINGS.has(topic)), settings = named.filter((topic) => SETTINGS.has(topic));
  // "Is a partial knee better?" does not ask who felt better.
  const compares = COMPARES.test(about), wanted = suffixesOf(compares ? questions?.filter((id) => !/-(?:better|result)$/.test(id)) : questions);
  // The words of the cards are English. Which ones of another language name a subject, its own list knows.
  const hasSubject = compares || wanted.size > 0 || subjects.length > 0 || (words.english ? asked.length > 0 : !words.onlyAsks(about));
  // Exercise before the operation is not what somebody means who asks about exercise.
  const isTooEarly = ({ topics }) => topics?.includes(BEFORE) && !named.includes(BEFORE);
  // Somebody who thinks of doing without it has not had it: "Still in pain after 3 months?" is hardly for them.
  const doesWithout = named.includes(WITHOUT) && cards.some(({ topics }) => topics?.includes(WITHOUT));
  const isTooLate = ({ situations }) => doesWithout && situations?.length === 1 && situations[0] === "after";
  const hits = (text) => hitsIn(text, asked);
  const isWelcome = ({ topics }) => !topics?.includes(ONLY_BY_NAME) || named.includes(ONLY_BY_NAME);
  const found = cards
    .filter(isForJoint(joint))
    .filter(isWelcome)
    .map((card) => {
      const title = named.length ? topicsIn(card.title) : [];
      // A card whose title is about the topic comes before one that only touches on it.
      const worthOf = (topics) => topics.filter((topic) => card.topics?.includes(topic)).reduce((sum, topic) => sum + (ABOUT_THEM.has(topic) ? 14 : 6) + (title.includes(topic) ? 2 : 0), 0);
      const tags = hitsInTopics([...(card.topics ?? []), ...(card.situations ?? [])], asked, about);
      const fit = fitOfGoals(card, wanted) + worthOf(subjects) + tags * 4 + hits(card.title) * 3;
      const score = fit + (fit > 0 || !hasSubject ? worthOf(settings) : 0) - (isTooEarly(card) ? 3 : 0) - (isTooLate(card) ? 14 : 0);
      // A word in its text alone brings no card: "don't wait for your next appointment" is not about making one.
      return { card, score: score > 0 ? score + Math.min(hits(card.says), 2) : 0 };
    })
    .sort((one, other) => other.score - one.score);
  // A card that only shares a word with the best ones would lead a small model astray.
  const least = Math.max(1, (found[0]?.score ?? 0) / 3);
  return found.filter(({ score }) => score >= least).slice(0, MOST).map(({ card }) => card);
}

/**
 * The cards that fit a request, best first.
 *
 * :param cards: all cards of the desk
 * :param words: a Words, which knows the questions of the catalogue
 * :param joint: "knee", "hip" or undefined
 * :param about: a goal or a topic in a few words, or a question id
 * :param situations: what somebody has told about their life, as the cards call it: "alone", "carer".
 *   Each brings the card about it along, right after the one that fits best
 */
export function findCards(cards, words, { joint, about = "", situations = [] }) {
  const [best, ...others] = pick(cards, words, { joint, about, questions: words.readRequest(about, joint).asked });
  const theirs = situations.map((one) => cards.filter(isForJoint(joint)).find((card) => card.situations?.[0] === one));
  return [...new Set([best, ...theirs, ...others])].filter(Boolean);
}

/**
 * The cards on what comes closest to something no card is about: on walking, for "dancing". A stay in
 * hospital is close to nothing else, and neither is a card on painkillers.
 */
export function closestCards(cards, words, { joint, about = "" }) {
  const { unasked } = words.readRequest(about, joint);
  const questions = unasked.flatMap(({ closest }) => closest.slice(0, 1)).filter((id) => !id.endsWith("-pain"));
  return pick(cards.filter(({ topics }) => !topics?.includes("hospital stay")), words, { joint, about: "", questions });
}

// These sentences say nothing without the one before them.
const GOES_ON = /^(?:It|They|That|This|These|Those|But|So|Then|Do the same|The same|If it|If they|If so|In another|The others|Another|The advice|The \d+ hours|After that|On stairs they|With a new hip, wait)\b|\bwithout it\b/;
const WARNS = /\b(?:999|111)\b/;
// What somebody wants to hear who asks "When may I?"
const SAYS_WHEN = /\b(?:\d+|several|a few) (?:hours?|days?|weeks?|months?)\b|\b(?:until|unless|wait|not to)\b|^Don't\b/;
const FAR = 2;
const ANSWER = 46; // words
const WITH_A_WARNING = 50;
const BALANCED = 60; // when the last sentence begins with "But"
const BRIEF = 30;
const SENTENCES = 3; // as many as a caption has room for
const HALF = /^But\b/;
const lengthOf = (sentences) => sentences.map(({ text }) => text).join(" ").split(/\s+/).length;

// What a card says about the other joint, from there up to where it comes to ours: "With a new knee, …
// That means no vacuuming. With a new hip, wait until …"
const NAMES = { knee: /\bknees?\b/i, hip: /\bhips?\b/i };
function markElsewhere(sentences, joint) {
  let isElsewhere = false;
  return sentences.map((one) => {
    const named = Object.keys(NAMES).filter((name) => NAMES[name].test(one.text));
    if (joint && named.length) isElsewhere = !named.includes(joint);
    return { ...one, isElsewhere };
  });
}
/**
 * A card that begins with the other joint, as it speaks to somebody with this one: without those sentences,
 * and with the first of its sources that names this joint, because the very first is about the other, too.
 * Any other card stays as it is.
 */
export function cardFor(card, joint) {
  const all = markElsewhere(sentencesOf(card.says).map((text) => ({ text })), joint), ours = all.filter(({ isElsewhere }) => !isElsewhere);
  const from = card.also?.find(({ source }) => NAMES[joint]?.test(source));
  if (!all[0]?.isElsewhere || ours.length === 0 || !from) return card;
  return { ...card, says: ours.map(({ text }) => text).join(" "), source: from.source, year: from.year, url: from.url };
}

// How much each sentence of a card has to do with a request. That it is about driving says nothing
// on a card about driving, but a bath does on the card about washing and dressing.
function weigh(card, { words, request }) {
  const [title, subjects, topics] = [contentWords(card.title), topicsIn(card.title), topicsIn(request)];
  const questions = sentencesOf(request).filter((sentence) => /[?？]\s*$/.test(sentence)).join(" ");
  // "Tell staff about any medicine" is no answer to "What about the pain?"
  const asked = tellingWords(questions || request).filter((word) => !title.some((other) => sameWord(word, other)));
  const named = subjects.every((topic) => topics.includes(topic)) ? topics.filter((topic) => !subjects.includes(topic)) : topics;
  const asksWhen = words.asks("may", request) || /^(?:can|could|may)\b/i.test(request);
  const worthOf = (text) => hitsIn(text, asked) * 3 + topicsIn(text).filter((topic) => named.includes(topic)).length * 1.5 + (asksWhen && SAYS_WHEN.test(text) ? 2 : 0);
  const read = (field, weight) => markElsewhere(sentencesOf(card[field] ?? "").map((text) => ({ text, warns: WARNS.test(text), worth: worthOf(text) * weight })), words.jointIn(request));
  // What it says about its limits is worth less, and only what somebody asked about, or goes on with it.
  const limits = read("limits", 0.7).map((one, i, all) => ({ ...one, isLimit: true, worth: one.worth || (all[i - 1]?.worth ? 0 : -1) }));
  return { says: read("says", 1), limits };
}

// What stands on a card that answers a request: one or more of its sentences as they are, next to each
// other. A title such as "Driving again: when, and whom to ask first" is no answer yet.
function answerOn(card, { words, request, isBrief, isAlone }) {
  const { says, limits } = weigh(card, { words, request });
  const isUrgent = card.when === "urgent";
  if (isUrgent && isAlone) return card.says;
  const all = isUrgent ? says : [...says, ...limits];
  const mostOf = (sentences) => Math.max(0, ...sentences.map(({ worth, isElsewhere }) => (isElsewhere ? 0 : worth)));
  const inLimits = mostOf(limits) > mostOf(says) || mostOf(says) === 0;
  // "Swelling is normal at first" never stands without the swelling that is not.
  const saysOnlyNormal = (some) => some.some(({ text }) => /\bnormal\b/.test(text)) && says.some(({ warns }) => warns) && !some.some(({ warns }) => warns);
  // Nor what helped without what speaks against it: "But the group with a new knee had more problems".
  const isHalf = (some) => saysOnlyNormal(some) || HALF.test(all[all.indexOf(some.at(-1)) + 1]?.text);
  const most = (some) => (isBrief ? BRIEF : HALF.test(some.at(-1).text) ? BALANCED : some.some(({ warns }) => warns) ? WITH_A_WARNING : ANSWER);
  const isTooLong = (some) => lengthOf(some) > most(some) || (!isAlone && some.length > SENTENCES);
  // A card is read from its start, unless something speaks for another place. There signs that need a
  // call are always told from the first one on.
  const start = all.findIndex(({ isElsewhere }) => !isElsewhere);
  const mayStart = (one, i) => i === start || (!isUrgent && one.worth > 0 && !GOES_ON.test(one.text) && (!one.isLimit || inLimits));
  // The sentence of an advice that is far nearer to the request than the others comes first: often there is
  // only room for one. What a study found stays in its order.
  const waitsFor = ([first, ...others]) => {
    const by = Math.max(...others.map(({ worth }) => worth), 0) - first.worth;
    return by > FAR && !card.strength ? by : 0;
  };
  const worthOf = (some) => some.reduce((sum, one) => sum + one.worth, 0) - waitsFor(some) + (some[0] === all[start] ? 0.8 : 0) + some.length * 0.05;

  let best = null;
  for (const [from, first] of all.entries()) {
    if (!mayStart(first, from)) continue;
    for (let to = from + 1; to <= all.length && !all[to - 1].isElsewhere; to += 1) {
      const some = all.slice(from, to);
      if (isHalf(some) || (best && isTooLong(some))) continue;
      if (!best || worthOf(some) > worthOf(best) || isTooLong(best)) best = some;
    }
  }
  // Nobody can read on where the card is not on show: "If you have poor blood flow, ask first."
  const last = all.indexOf(best?.at(-1)), rest = isAlone && best ? all.slice(last + 1) : [];
  for (const next of rest) {
    if (next.isElsewhere || next.isLimit !== all[last].isLimit || lengthOf([...best, next]) > most([...best, next])) break;
    best = [...best, next];
  }
  return (best ?? says).map(({ text }) => text).join(" ");
}

/**
 * What the cards that were found say to a request, in their own sentences: [{ ref, text }]. It is the
 * first card, and with it another one if they asked about two things and that one is about the second.
 *
 * :param cards: the cards, best first
 * :param words: a Words that has learnt the request
 * :param isBrief: true when there is little room
 * :param isAlone: true when the card itself is not on show. Then more of it is told, and signs that need a
 *   call in full
 */
export function answersFrom(cards, words, request, { isBrief = false, isAlone = false } = {}) {
  const [first, ...others] = cards;
  if (!first) return [];
  const missing = first.when === "urgent" ? [] : topicsIn(request).filter((topic) => !first.topics?.includes(topic));
  const second = missing.length ? others.find((card) => card.when !== "urgent" && topicsIn(card.title).some((topic) => missing.includes(topic))) : undefined;
  return [first, second].filter(Boolean).map((card) => ({ ref: card.ref, text: answerOn(card, { words, request, isAlone, isBrief: isBrief || second !== undefined }) }));
}
