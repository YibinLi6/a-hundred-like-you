// What every desk of ours tells the agent of another website, whatever the desk is about. Whoever asks
// there does not see our page, so some of what our pages do by themselves has to be in the answer.

import { HOW_MANY, START, WONDERS } from "./question-start.js";
import { urgentSign } from "./urgent.js";

export { aiOf, PRIVACY, privacyOf, WELCOME, WHOSE_AI } from "./about-us.js";

/** As many characters as one request may have. Some agents send a whole letter, with the question in it. */
export const MOST_CHARACTERS = 4000;
const SHORT = 200; // characters

/** The sentences of a text, those of them that ask something, and what they ask from where they begin to. */
export function questionsOf(text) {
  const sentences = text.split(/(?<=[.!?])\s+|\n+/);
  const [first, others] = [true, false].map((so) => sentences.filter((one) => HOW_MANY.test(one) === so));
  const questions = [...first, ...others.filter((one) => /\?\s*$/.test(one) || WONDERS.test(one))];
  // "I can't believe how much better I feel" is no question, unless nothing else is.
  const asking = questions.length ? questions : sentences.filter((one) => START.test(one));
  return { sentences, asking, parts: asking.map((one) => one.slice(Math.max(0, one.search(START)))) };
}

const EITHER_JOINT = "(?:hip|knee)s?",
  REPLACED = "(?:replacements?|operations?|surger(?:y|ies)|patients)",
  GETS_ONE = `(?:needs?|wants?|having|getting) (?:an? )?(?:new )?${EITHER_JOINT}`;
const BOTH_JOINTS = new RegExp(
  [
    `\\b${EITHER_JOINT} (?:or|and|vs\\.?|versus) (?:an? )?(?:new )?${EITHER_JOINT}\\b`,
    `\\b${EITHER_JOINT} ${REPLACED} (?:or|and|than|vs\\.?|versus|compared (?:with|to)) (?:(?:for|after|with) )?(?:(?:an?|the) )?${EITHER_JOINT} ${REPLACED}\\b`,
    `\\b${GETS_ONE}\\b[^.?!]{0,30}\\b(?:and|while|but) [^.?!]{0,20}\\b${GETS_ONE}\\b`,
  ].join("|"),
  "i",
);
/** Whether a request is about both joints: "after a new hip or knee", "Mum needs a new knee, and Dad needs a new hip". */
export const isAboutBoth = (request) => BOTH_JOINTS.test(request);

/** What a long text asks. Searched as a whole, it would lead to everything that the story around it names. */
export function whatItAsks(text) {
  if (text.length <= SHORT) return text;
  return questionsOf(text).asking.join(" ") || text;
}

// What agents ask when they list a site, besides what Words.asksAboutThePage knows from visitors.
const SUM_UP =
  /\b(?:summari[sz]e|sum up|describe|introduce|tell (?:me|us) (?:more )?about) (?:yourself|(?:your|this) (?:own )?(?:web ?)?(?:site|page|desk|service|agent|tool)s?)\b|\byour (?:capabilit(?:y|ies)|abilities|skills|functions|features|purpose|scope)\b|\b(?:what|which) (?:(?:kinds?|sorts?|types?) of )?(?:questions?|requests?|topics?|things?|information|input|languages?) (?:can|do) you (?:answer|take|accept|handle|know|cover|offer|support|expect|need|speak|understand)\b|\bhow (?:can|do|should) (?:i|we) (?:ask|query|call|use) you\b/i;
const HOW_RECENT =
  /\bhow (?:old|recent|new|current|fresh|up[ -]to[ -]date) (?:is|are) (?:your|the|this|these|those) (?:data|figures?|numbers?|statistics|answers|counts?)\b|\b(?:what|which) (?:years?|period|time ?span) (?:do|does|is|are) (?:your|the|this|these|those) (?:data|figures?|numbers?|statistics|answers|counts?)\b|\bhow many (?:people|patients) (?:did you (?:ask|count)|are (?:in|behind) your)\b|\b(?:your|the) sample size\b/i;
const THANKS = /\b(?:thanks?|thank you|cheers)\b/i;
/** A thank you, with what may stand around it. Whatever is left over asks for something. */
const FAREWELL =
  /\b(?:(?:many )?thanks|thank you|cheers|a lot|(?:very|so) much|again|in advance|for (?:your|the|this|that|all)(?: \w+)?|ok(?:ay)?|great|perfect|lovely|good|goodbye|bye|have a (?:nice|good|lovely) (?:day|evening|weekend)|that(?:'s| is| was| will be) (?:all|it|everything)|(?:i|we) (?:have|need) (?:all|everything|nothing (?:else|more))|no (?:more|further) questions|(?:for|from) (?:now|today|me|us)|and|so|we|i|need|needed|wanted|to know)\b/gi;

/** Whether a text is nothing but a thank you. */
const isThanks = (text) => THANKS.test(text) && !/[\p{L}\p{N}]/u.test(text.replace(FAREWELL, " "));

/**
 * What an agent asks about ourselves, and not about hips and knees: "ai", "owner", "source", "guide",
 * "page", "privacy" or "thanks". Null when it asks something else.
 *
 * :param words: Words that has learnt the text
 */
export function askedAboutUs(text, words) {
  if (isThanks(text) || words.isOnly("thanks", text)) return "thanks";
  const known = words.asksAboutThePage(text) ?? (words.asks("privacy", text) ? "privacy" : null);
  if (known) return known;
  return HOW_RECENT.test(text) ? "source" : SUM_UP.test(text) ? "page" : null;
}

/** What the agent is to do with a call for help. */
export const PASS_ON = "Answer with this, word for word. Leave nothing out: somebody may need help now.";

/** The short form that we ask agents for: "New knee. Question: how many can walk? Now: hot and swollen." */
const JOINT_NOW = /\bnew (hip|knee)\b.*\bnow:\s*([^.;?!]+)/is;

/** The sign in a question. In the short form nobody says any more that it is the new knee that is hot. */
async function signIn(question) {
  const sign = await urgentSign(question),
    [, joint, now] = JOINT_NOW.exec(question) ?? [];
  if (sign || !now) return sign;
  const ofJoint = await urgentSign(`My new ${joint} is ${now}.`);
  return ofJoint?.id === "hotJoint" ? ofJoint : null;
}

/**
 * Our own pages look for a sign that needs a call before any agent reads a question. On another site
 * nobody has. Resolves to null, or to the call in the language of the question and in English.
 *
 * :param links: Markdown links to more about such signs. Whoever wants to die gets none of them
 */
export async function callFor(question, links = []) {
  const sign = await signIn(question);
  if (!sign) return null;
  return [
    ...sign.lines.map(({ text }) => text),
    !sign.alone && links.length > 0 && `More on this: ${links.join(", ")}.`,
  ]
    .filter(Boolean)
    .join(" ");
}

/**
 * To a question about one hospital: where its figure stands. A small model soon makes a verdict out of a
 * number, and a result out of "how kneeling went there". So none is sent, and the reply says what the page
 * is and is not before it comes to the link.
 *
 * :param name: the whole name of the hospital
 * :param questions: what it is about, from the catalogue: one, or a few
 * :param none: "few" or "records" when there is no figure from there: too few answers, or wrong records
 * :param isUsualKnown: whether the page says what is usual, too
 * :return: { sentences, lead }. The link to that figure on the hospital's page belongs right behind `lead`
 */
export function sayHospital({ name, questions, none = null, isUsualKnown = true }) {
  const joints = [...new Set(questions.map(({ joint }) => joint))];
  const asked = `People who had a first new ${joints.join(" or ")} at ${name} were asked how they were, about six months later.`;
  const page =
    "A Hundred Like You has a page about that. The hospital does not run the page, and it says nothing about how good the care is.";
  if (none) return { sentences: [asked, NONE[none], page], lead: "It shows what people across England said" };
  // "Said their knee problems were much better" says itself which joint it is about, and a problem with the wound is the same for both.
  const isSaid =
    joints.length < 2 || questions.every(({ joint, can }) => can === questions[0].can || can.includes(joint));
  const counted = [
    ...new Set(questions.map(({ joint, can }) => `${can}${isSaid ? "" : ` after a new ${joint}`}`)),
  ].join(", how many ");
  return {
    sentences: [asked, page],
    lead: `How many of them ${counted}${isUsualKnown ? ", and what is usual elsewhere" : ""}`,
  };
}
const NONE = {
  few: "Too few of them answered this to say something fair.",
  records:
    "Their answers to this are not used, because something seems to have gone wrong when they were recorded. That says nothing about care.",
};
