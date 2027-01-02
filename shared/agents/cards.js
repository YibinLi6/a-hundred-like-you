// Finding cards at the evidence and the recovery desk. The search is plain code, so that
// the desk's agent only chooses among cards that exist and fit.

import { sentencesOf } from "./caption.js";
import { plain } from "./phrases.js";
import { DANGERS, hasNoCard, isAside, isElsewhere, SETTINGS, topicsIn } from "./topics.js";

const MOST = 4;

/** What a desk says when it has no card on a request. Our main page reads it, too. */
export const NO_CARD = "There is no card on this.";
// "I have no card on this", as an agent says it in the visitor's language, without capitals and accents.
const HAS_NONE =
  /\bno (?:\w+ ){0,2}cards?\b|\b(?:not|dont|cant|cannot) (?:have |find |see )?(?:a|any) (?:\w+ ){0,2}cards?\b|\bkeine? (?:\w+ ){0,2}karten?\b|\b(?:ningun\w*|no (?:tengo|tenemos|hay)) (?:\w+ ){0,2}(?:fichas?|tarjetas?)\b|\b(?:aucune|pas de) (?:fiche|carte)s?\b|\b(?:nessuna|non (?:ho|abbiamo|c e)) (?:\w+ ){0,2}(?:sched[ae]|cart[ae])\b|\b(?:nenhum\w*|nao (?:tenho|temos|ha)) (?:\w+ ){0,2}(?:fichas?|cart\w+)\b|\b(?:zadnej|nie mam\w*) (?:\w+ ){0,2}kart\w*|\b(?:nicio|nu am\w*|nu exista) (?:\w+ ){0,2}(?:fis\w*|card\w*)|\bkart(?:im\w*)? yok\b|(?:没有|沒有).{0,8}卡/;
/** Whether a desk's agent says that none of its cards is about a request. */
export const saysItHasNone = (text) => sentencesOf(text).some((sentence) => HAS_NONE.test(plain(sentence)));

const suffixesOf = (ids) => new Set((ids ?? []).map((id) => id.slice(id.indexOf("-") + 1)));

// What a card is mainly about stands first among its topics, and what somebody asks about first stands first
// among theirs. The first of both counts most. What they only tell helps to choose among the cards on that.
const MAINLY = 4,
  ALSO = 3;
const topicsOf = ({ topics }) => topics ?? [];
function fitOfTopics(card, { asked, told }) {
  if (!asked.some((topic) => !SETTINGS.includes(topic) && topicsOf(card).includes(topic))) return 0;
  return [...asked, ...told].reduce((sum, topic, i) => {
    const place = topicsOf(card).indexOf(topic);
    return place < 0 ? sum : sum + (place === 0 ? MAINLY : ALSO) / (i === 0 ? 1 : i + 1.5);
  }, 0);
}

// Most people get a full new knee. What is known about a partial one comes after that, unless they name it. And whoever asks
// what helps reads first about something that has been tested.
const FOR_FEW = "partial knee",
  UNTESTED = "not tested yet",
  A_LITTLE = 0.05;
const lessFor = (card, { asked, told }) =>
  card.kind === UNTESTED
    ? 2 * A_LITTLE
    : topicsOf(card).includes(FOR_FEW) && ![...asked, ...told].includes(FOR_FEW)
      ? A_LITTLE
      : 0;

// The same for the goals of a card, for a request that has a goal and no topic: "Standing up from a chair".
const FEW_GOALS = 4; // a card with more is about everything
function fitOfGoals(card, wanted) {
  const goals = suffixesOf(card.goals),
    both = [...goals].filter((goal) => wanted.has(goal)).length;
  return both && (goals.size > FEW_GOALS ? 4 : 6) + (both - 1) * 2;
}

// Whoever lives alone reads about that before "What do I need ready?", whatever else they tell.
const ALONE = "living alone";
// How likely somebody is to die of it stands on no card: "Will I die on the table?"
const IN_THEATRE = ["the operation itself", "the anaesthetic"];

const isForJoint =
  (joint) =>
  ({ joints }) =>
    !joint || !joints?.length || joints.includes(joint);

// "My calf hurts. When can I drive?" Whom to call for that comes first, whatever else they ask.
function withDangersFirst({ asked, told, question }) {
  const dangers = DANGERS.filter((topic) => asked.includes(topic) || told.includes(topic)),
    others = (topics) => topics.filter((topic) => !DANGERS.includes(topic));
  return { asked: [...dangers, ...others(asked)], told: others(told), question };
}

// The topics of a request, or null when no card can be on it.
function subjectsOf(about, words) {
  if (words.byId.has(about)) return { asked: [], told: [], question: about }; // a goal, and nothing that somebody wrote
  if (isElsewhere(about) && !words.jointIn(about)) return null;
  const named = withDangersFirst(words.subjectsIn(about));
  if (!named.asked.length && hasNoCard(named.question)) return null;
  if (words.asksAboutDying(named.question) && named.asked.every((topic) => IN_THEATRE.includes(topic))) return null;
  // "How risky is a new knee?" The words for that are in asks/.
  return !named.asked.length && words.asks("wrong", named.question) ? { ...named, asked: ["risks"] } : named;
}

// Only a topic or a goal leads to a card, or its title. A word that both have in common, such as "England" or
// "weeks", says nothing, and a wrong card is worse than none.
function pick(cards, words, { joint, about }) {
  const named = subjectsOf(about, words);
  if (!named) return [];
  const wanted = suffixesOf(words.readRequest(named.question, joint).asked);
  const rank = (fitOf) => {
    const found = cards
      .filter(isForJoint(joint))
      .map((card) => ({ card, fit: fitOf(card) - lessFor(card, named) }))
      .sort((one, other) => other.fit - one.fit);
    // One that only touches on it would lead a small model astray.
    const least = Math.max(0.1, (found[0]?.fit ?? 0) / 3);
    return found
      .filter(({ fit }) => fit >= least)
      .slice(0, MOST)
      .map(({ card }) => card);
  };
  if (!named.asked.length) return rank((card) => fitOfGoals(card, wanted));
  const { asked, told } = named,
    aloneFirst = [...told].sort((one, other) => (other === ALONE) - (one === ALONE));
  return rank((card) => {
    const fit = fitOfTopics(card, { asked, told: aloneFirst });
    return fit && fit + (fitOfGoals(card, wanted) ? 0.1 : 0);
  });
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
  const said = plain(about),
    titled = cards.filter(({ title }) => title && said.includes(plain(title)));
  const [best, ...others] = [...titled, ...pick(cards, words, { joint, about })];
  const theirs = situations.map((one) => cards.filter(isForJoint(joint)).find((card) => card.situations?.[0] === one));
  return [...new Set([best, ...theirs, ...others])].filter(Boolean).slice(0, MOST + theirs.length);
}

// These sentences say nothing without the one before them.
const GOES_ON =
  /^(?:It|They|That|This|These|Those|But|So|Then|Do the same|The same|If it|If they|If so|In another|One we read|Others|The others|Another|The advice|The \d+ hours|After that|On stairs they|With a new hip, wait)\b|\bwithout it\b/;
const WARNS = /\b(?:999|111)\b/;
// What somebody wants to hear who asks "When may I?"
const SAYS_WHEN =
  /\b(?:\d+|several|a few|for) (?:hours?|days?|weeks?|months?|years?)\b|\bon the day of\b|\bfrom the first steps\b/;
const SAYS_UNTIL = /\b(?:until|unless|wait|not to)\b|^Don't\b/;
const FAR = 2;
const NEXT = 0.5; // what the sentences after the first one count: two short ones are no better than the one that answers
const ANSWER = 46; // words
const WITH_A_WARNING = 50;
const BALANCED = 60; // when the last sentence begins with "But"
const BRIEF = 30;
const SENTENCES = 3; // as many as a caption has room for
const HALF = /^But\b/;
const lengthOf = (sentences) =>
  sentences
    .map(({ text }) => text)
    .join(" ")
    .split(/\s+/).length;

// What a card says about the other joint, with the sentences that go on from there: "With a new knee, …
// That means no vacuuming. With a new hip, wait until …"
const NAMES = { knee: /\bknees?\b/i, hip: /\bhips?\b/i };
function markElsewhere(sentences, joint) {
  let isElsewhere = false;
  return sentences.map((one) => {
    const named = Object.keys(NAMES).filter((name) => NAMES[name].test(one.text));
    if (joint && named.length) isElsewhere = !named.includes(joint);
    else isElsewhere &&= GOES_ON.test(one.text);
    return { ...one, isElsewhere };
  });
}
/**
 * A card that begins with the other joint, as it speaks to somebody with this one: without those sentences,
 * and with the first of its sources that names this joint, because the very first is about the other, too.
 * Any other card stays as it is.
 */
export function cardFor(card, joint) {
  const all = markElsewhere(
      sentencesOf(card.says).map((text) => ({ text })),
      joint,
    ),
    ours = all.filter(({ isElsewhere }) => !isElsewhere);
  const from = card.also?.find(({ source }) => NAMES[joint]?.test(source));
  if (!all[0]?.isElsewhere || ours.length === 0 || !from) return card;
  return { ...card, says: ours.map(({ text }) => text).join(" "), source: from.source, year: from.year, url: from.url };
}

// How much each sentence of a card has to do with a request. Whoever asks when wants to hear a time first:
// "until your doctor says that it is safe" is one, too, but "after 48 hours" is a better one. When one may shower
// counts less for somebody who asks for a bath.
function weigh(card, { words, request }) {
  const { asked, told } = withDangersFirst(words.subjectsIn(request)),
    named = [...asked, ...told],
    asksWhen = words.asks("may", request) || /^(?:can|could|may)\b/i.test(request);
  const worthOf = (text, there) => {
    const isAbout = named.reduce(
      (sum, topic, i) => sum + (there.includes(topic) ? (i === 0 ? 3 : isAside(topic) ? 1 : 1.5) : 0),
      0,
    );
    const time = !asksWhen ? 0 : SAYS_WHEN.test(text) ? 3 : SAYS_UNTIL.test(text) ? 1 : 0;
    return isAbout + (time && there.length && !isAbout ? time - 1 : time);
  };
  const read = (field, weight) =>
    markElsewhere(
      sentencesOf(card[field] ?? "").map((text) => {
        const there = topicsIn(text);
        return {
          text,
          warns: WARNS.test(text),
          isOnIt: there.includes(asked[0]),
          worth: worthOf(text, there) * weight,
        };
      }),
      words.jointIn(request),
    );
  // What it says about its limits is worth less, and only what somebody asked about, or goes on with it.
  const limits = read("limits", 0.7).map((one, i, all) => ({
    ...one,
    isLimit: true,
    worth: one.worth || (all[i - 1]?.worth ? 0 : -1),
  }));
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
  // Where some sentences are on what was asked first, an answer has one of them, and they may all be in the limits.
  const onIt = all.filter(({ isOnIt, isElsewhere }) => isOnIt && !isElsewhere);
  const inLimits = onIt.length
    ? onIt.every(({ isLimit }) => isLimit)
    : mostOf(limits) > mostOf(says) || mostOf(says) === 0;
  // "Swelling is normal at first" never stands without the swelling that is not.
  const saysOnlyNormal = (some) =>
    some.some(({ text }) => /\bnormal\b/.test(text)) &&
    says.some(({ warns }) => warns) &&
    !some.some(({ warns }) => warns);
  // Nor what helped without what speaks against it: "But the group with a new knee had more problems".
  const isHalf = (some) => saysOnlyNormal(some) || HALF.test(all[all.indexOf(some.at(-1)) + 1]?.text);
  const most = (some) =>
    isBrief
      ? BRIEF
      : HALF.test(some.at(-1).text)
        ? BALANCED
        : some.some(({ warns }) => warns)
          ? WITH_A_WARNING
          : ANSWER;
  const isTooLong = (some) => lengthOf(some) > most(some) || (!isAlone && some.length > SENTENCES);
  // A card is read from its start, unless something speaks for another place: a sentence that is worth it, or that
  // the next one goes on from. There signs that need a call are always told from the first one on.
  const start = all.findIndex(({ isElsewhere }) => !isElsewhere);
  const isWorthIt = (i) => all[i].worth > 0 || (all[i + 1]?.worth > 0 && GOES_ON.test(all[i + 1].text));
  const mayStart = (one, i) =>
    i === start || (!isUrgent && isWorthIt(i) && !GOES_ON.test(one.text) && (!one.isLimit || inLimits));
  // The sentence of an advice that is far nearer to the request than the others comes first: often there is
  // only room for one. What a study found stays in its order.
  const waitsFor = ([first, ...others]) => {
    const by = Math.max(...others.map(({ worth }) => worth), 0) - first.worth;
    return by > FAR && !card.strength && !isUrgent ? by : 0;
  };
  const worthOf = (some) =>
    some.reduce((sum, one, i) => sum + one.worth * (i ? NEXT : 1), 0) -
    waitsFor(some) +
    (some[0] === all[start] ? 0.8 : 0) +
    some.length * 0.05;

  let best = null;
  for (const [from, first] of all.entries()) {
    if (!mayStart(first, from)) continue;
    for (let to = from + 1; to <= all.length && !all[to - 1].isElsewhere; to += 1) {
      const some = all.slice(from, to);
      if (isHalf(some) || (best && isTooLong(some)) || (!isUrgent && onIt.length && !some.some(({ isOnIt }) => isOnIt)))
        continue;
      if (!best || worthOf(some) > worthOf(best) || isTooLong(best)) best = some;
    }
  }
  // Nobody can read on where the card is not on show: "If you have poor blood flow, ask first."
  const last = all.indexOf(best?.at(-1)),
    rest = isAlone && best ? all.slice(last + 1) : [];
  for (const next of rest) {
    if (next.isElsewhere || next.isLimit !== all[last].isLimit || lengthOf([...best, next]) > most([...best, next]))
      break;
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
  const asked = first.when === "urgent" ? [] : withDangersFirst(words.subjectsIn(request)).asked,
    missing = asked.filter((topic) => !topicsOf(first).includes(topic));
  // "What do I need ready at home? I live alone" gets the card on that first, and then the one on what they ask.
  if (asked.length && !asked.includes(topicsOf(first)[0])) missing.push(asked[0]);
  const second = others.find((card) => card.when !== "urgent" && missing.includes(topicsOf(card)[0]));
  return [first, second]
    .filter(Boolean)
    .map((card) => ({
      ref: card.ref,
      text: answerOn(card, { words, request, isAlone, isBrief: isBrief || second !== undefined }),
    }));
}
