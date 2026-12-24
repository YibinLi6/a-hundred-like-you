// What every desk of ours tells the agent of another website, whatever the desk is about. Whoever asks
// there does not see our page, so some of what our pages do by themselves has to be in the answer.

import { urgentSign } from "./urgent.js";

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
