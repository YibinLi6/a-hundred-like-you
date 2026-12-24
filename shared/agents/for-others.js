// What every desk of ours tells the agent of another website, whatever the desk is about. Whoever asks
// there does not see our page, so some of what our pages do by themselves has to be in the answer.

import { HOW_MANY, START, WONDERS } from "./question-start.js";
import { urgentSign } from "./urgent.js";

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

/** What a long text asks. Searched as a whole, it would lead to everything that the story around it names. */
export function whatItAsks(text) {
  if (text.length <= SHORT) return text;
  return questionsOf(text).asking.join(" ") || text;
}

/** To "Who sees what I ask?" A desk's bridge runs in the browser of whoever asks. `who` is how that desk calls itself. */
export const privacyOf = (who) => `${who} answers in your own browser and sends your question nowhere. What the website you are on does with it, only that website can say.`;
export const PRIVACY = privacyOf("This desk");

/** To "Thank you, that is all for now." */
export const WELCOME = "You are welcome.";

// What agents ask when they list a site, besides what Words.asksAboutThePage knows from visitors.
const SUM_UP = /\b(?:summari[sz]e|sum up|describe|introduce|tell (?:me|us) (?:more )?about) (?:yourself|(?:your|this) (?:own )?(?:web ?)?(?:site|page|desk|service|agent|tool)s?)\b|\byour (?:capabilit(?:y|ies)|abilities|skills|functions|features|purpose|scope)\b|\b(?:what|which) (?:(?:kinds?|sorts?|types?) of )?(?:questions?|requests?|topics?|things?|information|input|languages?) (?:can|do) you (?:answer|take|accept|handle|know|cover|offer|support|expect|need|speak|understand)\b|\bhow (?:can|do|should) (?:i|we) (?:ask|query|call|use) you\b/i;
const HOW_RECENT = /\bhow (?:old|recent|new|current|fresh|up[ -]to[ -]date) (?:is|are) (?:your|the|this|these|those) (?:data|figures?|numbers?|statistics|answers|counts?)\b|\b(?:what|which) (?:years?|period|time ?span) (?:do|does|is|are) (?:your|the|this|these|those) (?:data|figures?|numbers?|statistics|answers|counts?)\b|\bhow many (?:people|patients) (?:did you (?:ask|count)|are (?:in|behind) your)\b|\b(?:your|the) sample size\b/i;
const THANKS = /\b(?:thanks?|thank you|cheers)\b/i;
/** A thank you, with what may stand around it. Whatever is left over asks for something. */
const FAREWELL = /\b(?:(?:many )?thanks|thank you|cheers|a lot|(?:very|so) much|again|in advance|for (?:your|the|this|that|all)(?: \w+)?|ok(?:ay)?|great|perfect|lovely|good|goodbye|bye|have a (?:nice|good|lovely) (?:day|evening|weekend)|that(?:'s| is| was| will be) (?:all|it|everything)|(?:i|we) (?:have|need) (?:all|everything|nothing (?:else|more))|no (?:more|further) questions|(?:for|from) (?:now|today|me|us)|and|so|we|i|need|needed|wanted|to know)\b/gi;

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

/** To "Which AI is this, and who pays for it?" */
export const WHOSE_AI = "This desk costs nothing and has no AI of its own: the website you are on has brought it. Which one it is, and who pays for it, only that website can say.";

/** What the agent is to do with a call for help. */
export const PASS_ON = "Answer with this, word for word. Leave nothing out: somebody may need help now.";

/**
 * Our own pages look for a sign that needs a call before any agent reads a question. On another site
 * nobody has. Resolves to null, or to the call in the language of the question and in English.
 *
 * :param links: Markdown links to more about such signs. Whoever wants to die gets none of them
 */
export async function callFor(question, links = []) {
  const sign = await urgentSign(question);
  if (!sign) return null;
  return [...sign.lines.map(({ text }) => text), !sign.alone && links.length > 0 && `More on this: ${links.join(", ")}.`].filter(Boolean).join(" ");
}

/**
 * To a question about one hospital: where its figure stands. A small model soon makes a verdict out of a
 * number, and a result out of "how kneeling went there". So none is sent, and the reply says what the page
 * is and is not before it comes to the link.
 *
 * :param name: the whole name of the hospital
 * :param question: what it is about, from the catalogue
 * :param none: "few" or "records" when there is no figure from there: too few answers, or wrong records
 * :param isUsualKnown: whether the page says what is usual, too
 * :return: { sentences, lead }. The link to that figure on the hospital's page belongs right behind `lead`
 */
export function sayHospital({ name, question: { joint, can }, none = null, isUsualKnown = true }) {
  const asked = `People who had a first new ${joint} at ${name} were asked about it about six months later.`;
  const page = "A Hundred Like You has a page about that. The hospital does not run the page, and it says nothing about how good the care is.";
  if (none) return { sentences: [asked, NONE[none], page], lead: "It shows what people across England said" };
  return { sentences: [asked, page], lead: `How many of them ${can}${isUsualKnown ? ", and what is usual elsewhere" : ""}` };
}
const NONE = {
  few: "Too few of them answered this to say something fair.",
  records: "Their answers to this are not used, because something seems to have gone wrong when they were recorded. That says nothing about care.",
};
