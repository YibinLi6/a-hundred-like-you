// Whose hip or knee it is. After "Mum can't get her socks on" the page speaks of "people like your
// mum". The visitor's own words decide that, by the rules in this file. No AI is asked, none is told,
// and in doubt it is the visitor: somebody who is taken for their mum would think the page is broken.

import { canSay, spokenNow } from "../../ui/translate.js";

/** Whom people ask for, in the word that they use themselves: mum stays mum, and mom stays mom. */
export const PEOPLE = ["mum", "mummy", "mam", "mom", "mommy", "mother", "dad", "daddy", "father", "husband", "wife", "partner", "gran", "granny", "grandma", "grandmother", "nan", "nana", "nanna", "grandad", "granddad", "grandpa", "grandfather", "sister", "brother", "aunt", "auntie", "uncle", "friend", "neighbour", "neighbor"];
const PERSON = `((?:${PEOPLE.join("|")})(?: in law)?)`;
const KIND = "(?:(?:\\d+|year|old|older|oldest|elderly|dear|poor|lovely|younger|big|little|best|good|frail|disabled|next|door) )*"; // "my 82 year old mum"
const MY = `(?:(?:my|our) ${KIND})?`;
const JOINT = "(?:knees?|hips?|legs?|joints?|op|operation|surgery|replacement|pain|appointment|mobility)";
const HOW = "(?:(?:really|just|still|also|often|now|always|only|badly|desperately|currently|probably) )*";
/** What is said about somebody whose joint it is. */
const NEEDS = `${HOW}(?:${[
  "can't|cannot|can not|cant|can (?:no longer|hardly|barely|only)|couldn't|could not|could hardly",
  "wants?|would like|would love|'d like|'d love|hopes?|wishes|longs|dreams|misses",
  "needs?|struggles?|suffers?|limps?|finds?|has (?:trouble|difficulty|difficulties|problems)|gets (?:very |so |too )?(?:stuck|tired|stiff|pain)",
  `(?:has|has got|'s got) (?:(?:a|an|two|very|such|terrible|bad|awful|constant|lots of|new) )*(?:${JOINT}|arthritis)`,
  `(?:is|'s) ${HOW}(?:in pain|in agony|waiting|going to have|having (?:a|an|her|his|their|trouble|surgery)|getting (?:a|an|her|his|their|old|worse|stiff)|due|thinking|considering|scared|afraid|worried|stuck|struggling|suffering|limping|unable|not able|\\d+)`,
  "(?:doesn't|does not|no longer) (?:walk|sleep|go|get|manage|kneel|leave|climb|dance|move)",
].join("|")})\\b(?! (?:me|us|my|our|you|help)\\b)`;
/** What a sentence can begin after. */
const START = "(?:^|[.,;:!?] ?|\\b(?:and|but|because|so|as|since|that|if|whether|how|when|hi|hello) |\\bi(?:'m| am)? (?:look after|looking after|care for|caring for|live with|living with) )";

/** What tells of somebody else. Each has the person in its first group. */
const ABOUT_THEM = [
  `(?<!\\b(?:with|for|to|after|than|of) ${MY})\\b${PERSON}(?: of mine|,[^,.;!?]*,| \\([^)]*\\)| who| [^.;!?]*? (?:and|but))?(?:'?| )${NEEDS}`, // "Mum, 82, can't ...", "Mum lives alone and can't ..."
  `\\b${PERSON}'?s (?:[a-z]+ ){0,2}${JOINT}\\b`, // "my husband's bad knee"
  `\\b${PERSON},? (?:is |aged |\\()?\\d\\d\\b`, // "my mum is 82"
  `\\b(?:can|could|will|would|should|does|might) ${MY}${PERSON}\\b(?!')`, // "Can my mum kneel ...?"
  `\\b(?:if|whether|how|when) ${MY}${PERSON} (?:can|could|will|would|should|might)\\b`, // "how my mum would manage"
  `\\b(?:knee|hip|operation|surgery|it|this|that) (?:really )?(?:help|be good for|be right for|be worth it for|change for) ${MY}${PERSON}\\b(?!')`, // "Will a new knee help my mum?"
  `\\b(?:want|like|love|wish|hope|hoping)(?: that| for)? ${MY}${PERSON} (?:to|could|can|had|were|was|would)\\b`, // "I want my mum to ..."
  `(?:^|[.,;:!?] ?|\\b(?:it's|it is|this is|that's|ask|asking|looking|writing|checking|worried|concerned|question|page|appointment|sheet|here) )(?:for|about|on behalf of) ${MY}${PERSON}\\b(?!')`, // "It's for my mum."
  `${START}${MY}${PERSON}\\b(?!').*?\\b(?:she|he|they)(?:'?| )${NEEDS}`, // "My mum had a fall. She can't ..."
].map((pattern) => new RegExp(pattern, "gs"));

/** What people say of themselves while they ask for somebody else: "I'm worried about her", "she lives with me". */
const NEUTRAL = [
  `\\b(?:i|we)(?:'m| am|'re| are| was|'ve been| have been|(?:'ll| will)(?: be)?)? ${HOW}(?:so |very |a bit |quite )?(?:asking|ask|writing|looking after|looking for|checking|worried|concerned|wondering|wonder|think|hope|hoping|wish|believe|guess|help|helping|care for|caring for|look after|live with|living with|visit|her|his|their|the)\\b`,
  `\\b(?:i|we)(?:'d| would)? ${HOW}(?:want|like|love|wish|hope|need) (?:to (?:know|help|ask|find out|understand|learn|support|check|read|look after)\\b|(?:that |for )?${MY}(?=${PERSON}\\b)|her\\b|him\\b|them\\b)`,
  "\\b(?:i|we) (?:don't|do not|can't) (?:know|tell|understand)\\b",
  "\\b(?:asks?|asked|asking|needs?|needed|wants?|tells?|told|tell|let|show|lives?|living|stays?|staying|relies|leans|depends|rings|rang|calls?|called|gives?|gave|sends?|sent) (?:(?:with|on|to|for) )?(?:me|us)\\b",
  "\\bhelp (?:me|us) (?:to )?(?:understand|find|know|see|choose|decide|prepare)\\b",
  "\\bmy (?:question|son|daughter|kids?|children|grandchildren|house|home|place|flat|family|parents|side|turn)\\b",
  "\\bof mine\\b",
  `\\b(?:my|our) (?=${KIND}${PERSON}(?:'?s)?\\b)`,
].map((pattern) => new RegExp(pattern, "g"));
const THEMSELVES = /\b(?:i|me|my|mine|myself|we|us|our|ours|ourselves)\b/;
const TWO = new RegExp(`\\b${PERSON} (?:and|or|&) ${MY}${PERSON}\\b`);

/**
 * Whom a text asks for.
 *
 * :return: "mum", in the word of the text, or null when it is about whoever wrote it, or can be
 */
export function askedFor(text) {
  const plain = text.toLowerCase().replace(/[‘’`´]/g, "'").replace(/\s*\n\s*/g, ". ").replace(/[\s-]+/g, " ").trim();
  const people = new Set(ABOUT_THEM.flatMap((pattern) => [...plain.matchAll(pattern)].map(([, person]) => person)));
  if (people.size !== 1 || TWO.test(plain)) return null;
  if (THEMSELVES.test(NEUTRAL.reduce((left, pattern) => left.replace(pattern, " "), plain))) return null;
  const [person] = people;
  return person.replace(" in law", "-in-law");
}

/** What the visitor wrote up to their first goal, and what else has a goal in it. A question to the guide can be about anything. */
function aboutGoals({ words, goals }) {
  const quotes = goals.filter(({ quote, state }) => quote && state !== "dropped").map(({ quote }) => quote);
  const hasGoal = (message) => quotes.some((quote) => message.includes(quote)); // every quote is a piece of a message
  const first = words.findIndex(hasGoal);
  return first < 0 ? words : words.filter((message, i) => i < first || hasGoal(message));
}

/**
 * Whom the visitor asks for: "mum", or null for themselves. They can say so, too: `page.forMe`. The
 * file of another language has rules of its own, which give the same English words, and its word for
 * each person. For a person without a word there, the page speaks to the visitor.
 */
export function whose({ visit, forMe }) {
  if (forMe) return null;
  const words = aboutGoals(visit).join("\n"), person = askedFor(words) ?? spokenNow().asked?.(words);
  return person && canSay(person) ? person : null;
}
