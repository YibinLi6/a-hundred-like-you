// Whose hip or knee somebody writes about in English: "Mum can't get her socks on". ../page/whose.js says what the page
// makes of it. Four things tell: whether they say for whom they ask, whose joint it is, who needs something, and how
// much speaks of whoever writes. Who only helps still says "I" a lot: "I bought him an electric bike, but he won't use it".

import { PEOPLE, THEM } from "../page/whose.js";

const PERSON = `(?:${PEOPLE.join("|")})(?: in law)?`;
const WOMAN = /^(?:m[aou]m|mother|wife|gran(?:ny|dm|$)|nan|sister|aunt)/, MAN = /^(?:dad|father|husband|gran(?:dd|da|dp|df)|brother|uncle)/;
const OTHERS = "(?:man|woman|lady|ladies|gentlem[ae]n|fella|bloke|chap|client|patient|resident|mate|pal|buddy|cousin|colleague)";
const PETS = "(?:dog|cat|horse|mare|pony|pup|puppy|spaniel|terrier|collie|labrador)s?";
const KIND = "(?:(?:\\d+|year|old|older|oldest|elderly|elder|dear|poor|lovely|younger|big|little|best|good|frail|disabled|next|door) )*"; // "my 82 year old mum"
const MY = `(?:(?:my|our|me|mi|the|an?|this) ${KIND})?`;
const WHICH = "(?:(?:own|other|left|right|bad|new|old|poor|both|two|second|first|dodgy|sore|next|last|good) )*";
const JOINT = "(?:knees?|hips?|legs?|joints?|op|operation|surgery|replacement|pain|appointment|mobility)";
const HOW = "(?:(?:really|just|still|also|often|now|always|only|badly|desperately|currently|probably|even|then|not|never|so|too|very|does|is) )*";
/** What is said about somebody whose joint it is. "Can't help me" is not. */
const NEEDS = `${HOW}(?:${[
  "can't|won't|can (?:no longer|hardly|barely|only)|would like|would love|hopes?|wish(?:es)?|longs|dreams|misses|refuses|(?:has )?stopped|hasn't|has not",
  "wants?|needs?|struggles?|suffers?|limps?|finds?|fears|forgets|has (?:trouble|difficulty|difficulties|problems)|gets? (?:very |so |too |up |stuck|tired|stiff|pain)",
  `(?:has|has got|'s got) (?:(?:a|an|two|very|such|terrible|bad|awful|constant|lots of|new) )*(?:${JOINT}|arthritis)`,
  `(?:is|'s) ${HOW}(?:in pain|in agony|waiting|going to have|having (?:a|an|her|his|their|trouble|surgery|knee|hip)|getting (?:a|an|her|his|their|old|worse|stiff)|due|thinking|considering|scared|afraid|frightened|worried|stuck|struggling|suffering|limping|sleeping|unable|not able|bone on bone)`,
  "(?:doesn't|no longer) (?:walk|sleep|go|get|manage|kneel|leave|climb|dance|move|come|want)",
].join("|")})\\b(?! (?:\\w+ )?(?:me|us|you|that i|help)\\b)`;

const rules = (patterns) => patterns.map((pattern) => new RegExp(pattern.replaceAll("SHE", "(?<she>she|herself)").replaceAll("HE", "(?<he>he|himself)").replaceAll("PERSON", `(?<person>${PERSON})`), "g"));
/** What tells of somebody else, the clearest first. */
const ABOUT_THEM = [
  // They say for whom they ask.
  rules([
    `\\b(?:it's|it is|this is|that's|ask|asking|looking|writing|righting|write|filling this in|doing this|checking|worried|concerned|question|page|appointment|sheet|here)(?: (?:this|it|in|you|to))* (?:for|about|on behalf of) ${MY}(?:PERSON|${OTHERS})\\b(?!')`, // "It's for my mum."
    `(?:^|[.,;:!?] ?)(?:it's|it is|this is) ${MY}(?:PERSON|${OTHERS})\\b(?!')`, // "It's my mum, she's 78 ..."
    "^PERSON ?[.,:]", // "Wife. Stairs to the laundry."
    "\\b(?:asking|writing|filling this in|it's|this is) for [a-z.]+(?: [a-z.]+)? (?<near>next door|downstairs|upstairs)", // "Asking for Mr. Alvarez downstairs"
    `\\bi(?:'m| am|'ve been)? (?:a |the )?(?:care for|caring for|carer for|taking care of|looking after|look after) (?:an?|one|two|my|our|this|the) (?:\\w+ ){0,2}(?:PERSON|${OTHERS})\\b`,
    "\\bi(?:'m| am) (?:an? |his |her |the )?care(?:r|giver)\\b|\\b(?:man|woman|gentleman|lady) (?:of |aged )?\\d\\d\\b|\\b(?:patient|client)s? of mine\\b|\\bmy (?:patient|client)\\b|\\bone of my (?:ladies|gentlemen|patients|clients|residents)\\b",
  ]),
  // The joint is his, hers or mum's.
  rules([
    `(?:^|[.,;:!?] ?)(?:for|about|on behalf of) ${MY}PERSON\\b(?!')`, // "For my mum: walking and stairs"
    "\\b(?:SHE|HE)(?:'s| is) the one with\\b",
    `(?<!\\b(?:got|had|did|after|since) )\\b(?:(?<her>her)|(?<his>his)|PERSON'?s) ${WHICH}(?:knees?|hips?|legs?|joints?|op|operation|replacement|mobility)\\b`,
  ]),
  // What they can't do, want or need.
  rules([
    `\\b(?:SHE|HE|(?<!\\b(?:with|for|to|after|than|of|from|like|visit|see) (?:my |our |the |a |some )?)\\b${MY}PERSON(?:'s)?(?: (?!and |or |who |can |has |is |to |s )[a-z]+){0,2}?(?: who| of mine| [^.;!?]*? (?:and|but)|,[^,.;!?]*,| \\([^)]*\\))?)(?:'?s|'d|'ll)? ?${NEEDS}`,
    `\\b(?:can|could|will|would|should|does|might) ${MY}PERSON\\b(?!')`, // "Can my mum kneel ...?"
    `\\b(?:if|whether|how|when) ${MY}PERSON (?:can|could|will|would|should|might)\\b`, // "how my mum would manage"
    `\\b(?:knee|hip|operation|surgery|it|this|that) (?:really )?(?:help|be good for|be right for|be worth it for|change for) ${MY}PERSON\\b(?!')`, // "Will a new knee help my mum?"
    `\\b(?:want|like|love|wish|hope|hoping)(?: that| for)? ${MY}(?:PERSON|(?<her>her|she)|(?<his>him|he)) (?:to|could|can|had|were|was|would)\\b`, // "I want my mum to ..."
    "\\b(?:SHE|HE)'d (?:like|love)\\b",
    `\\b(?!(?:surgeon|doctor|gp|nurse|consultant|physio|therapist|boss|${PETS})\\b)[a-z]+ ${NEEDS}(?: [a-z']+){0,6}? (?:(?<her>her|herself)|(?<his>his|himself))\\b`, // "Jo can't get his socks on"
  ]),
  // How old they are, and what was.
  rules([
    "\\b(?:SHE|HE|PERSON(?: [a-z]+)?),? ?(?:is |'s |aged |\\()?\\d\\d\\b(?! (?:years|months|weeks|days) (?:ago|later))",
    `\\b(?:SHE|HE|PERSON) ${HOW}(?:used to|couldn't|fell|slipp?e?d?|went (?:down|over)|(?:had|got) (?:an? |the |his |her )?${WHICH}${JOINT})\\b`,
  ]),
];
/** Only that they are spoken of: "Granny say she and the stairs not speaking". */
const SPOKEN_OF = rules([`(?:^|[.,;:!?] ?|\\b(?:and|but|so|because|now|hi|hello|that|if) )(?:SHE|HE|${MY}PERSON(?:'s)?)\\b(?! (?:says?|said|tells?|told|thinks|wants|asks?) (?:i|me|we|you|yes|to|come|it|the|that i|wait)\\b)([^.;!?]*)`]);
const NOT_THEM = /\b(?:had|got) (?:his|hers|theirs|it|both) done\b|\b(?:grand(?:son|daughter|child\w*|kids)|baby|dog|cat|horse|mare)\b/;

const THIRD = new RegExp(`\\b(?:he|she|him|her|his|${PERSON}|${OTHERS})\\b`);
/** Where one thing ends that somebody says. */
const PARTS = /[.,;:!?]+| (?:and|but|so|because|cause|cos|coz|then|or|as) /;
/** The visitor's own joint. */
const MINE = new RegExp(`\\b(?:my|mi|me) ${WHICH}(?:knees?|hips?|hop|legs?|joints?|op|operation|surgery|surgeon|replacement|groin|thigh|calf|foot|feet)\\b|\\b(?:on|with|for|do) this (?:\\w+ )?(?:knee|hip|hop|leg)\\b|\\bmine is\\b`);
const I_HAVE = new RegExp(`\\bi(?:'ve|'m|'d)? (?:(?:have|had|got|get|getting|having|need|needed|been|told|waiting|due|down|am|was|do|on|the|for|in|to|an?|both|list|now|just|also|still|recently|already) )*${WHICH}(?:knees?|hips?|legs?|op|operation|surgery|replacement|arthritis)\\b`);
/** What the visitor can't do, or wants for themselves. */
const I_WANT = /\b(?:i|me)(?:'d|'ve|'m)? (?:(?:really|just|still|also|only|now|would|always|do|am) )*(?:can't|can (?:hardly|barely|only|still|no longer)|couldn't|not able|unable|struggle|limp|hobble|used to|miss|want|wanted|need|(?:have|got) to|must|(?<=(?:would|'d) )like|love|hope|wish)\b(?! (?:to )?(?:know|ask|help|see|find|understand|tell|get (?:him|her|them)|hear|believe|imagine|say|the one)\b)|\bneither can i\b|\b(?:can|could|will|would|should|shall|may|am|do) i (?:be able|ever|still|get|go|have (?:it|the|an)|walk|kneel|dance|drive|swim|sleep|run|lift|play|work|travel|need|do)\b|\bi(?:'m| am) (?:\d\d\b|not able|unable)/;
/** "I have to be able to lift her", "Look after my mum": that is about whoever says it. */
const I_CARE = /\b(?:i|we)(?:'ve|'d)? (?:(?:would|have|got|really) )*(?:want|like|love|need|have|got|must) (?:to )?be able to\b|\bbecause of (?:my|me)\b|(?:^|[.,;] ?)(?:look after|care for|lift|help) (?:my|our)\b/;
/** "Kick a ball about": an answer to what the box asks. */
const AN_ANSWER = /^(?:to )?(?:be|get|go|play|walk|kneel|sleep|squat|dance|swim|ride|run|climb|sit|stand|cook|drive|garden|cut|bend|swing|throw|kick|carry|lift|have|make|pick|put|see|visit|take|work|travel|hike|fish)\b/;
/** What people say of themselves while they ask for somebody else: "I'm worried about her", "she lives with me". */
const NEUTRAL = [
  `\\b(?:i|we)(?:'m| am|'re| are| was|'ve been| have been|(?:'ll| will)(?: be)?)? ${HOW}(?:so |very |a bit |quite )?(?:asking|ask|writing|looking after|looking for|checking|worried|concerned|wondering|wonder|think|hope|hoping|wish|believe|guess|suppose|know|said|say|told|help|helping|care for|caring for|look after|live with|living with|visit|her|his|their|the)\\b`,
  `\\b(?:i|we)(?:'d| would)? ${HOW}(?:want|like|love|wish|hope|need) (?:to (?:know|help|ask|find out|understand|learn|support|check|read|look after)\\b|(?:that |for )?${MY}(?=${PERSON}\\b)|her\\b|him\\b|them\\b)`,
  "\\b(?:i|we) (?:don't|can't) (?:know|tell|understand)\\b",
  "\\b(?:asks?|asked|asking|needs?|needed|wants?|tells?|told|tell|let|show|lives?|living|stays?|staying|relies|leans|depends|rings|rang|calls?|called|gives?|gave|sends?|sent) (?:(?:with|on|to|for) )?(?:me|us)\\b",
  "\\bhelp (?:me|us) (?:to )?(?:understand|find|know|see|choose|decide|prepare)\\b",
  "\\bmy (?:question|son|daughter|kids?|children|grand\\w+|nephews?|nieces?|youngest|eldest|oldest|house|home|place|flat|family|parents|side|turn)\\b",
  `\\bof mine\\b|\\b(?:my|our|me|mi) (?=(?:[a-z\\d]+ ){0,3}?${PERSON}\\b)`,
].map((pattern) => new RegExp(pattern, "g"));
const THEMSELVES = /\b(?:i|me|my|mine|myself|we|us|our|ours|ourselves)\b/;
const TWO = new RegExp(`\\b${PERSON} (?:and|or|&) ${MY}${PERSON}\\b`);
/** "Sister Beverley", "Auntie Pearl": everybody calls them that. */
const TITLE = /(?<!\b(?:[Mm]y|[Oo]ur|[Mm]e) )\b(?:[Ss]ister|[Bb]rother|[Ff]ather|[Mm]other|[Aa]unt(?:ie)?|[Uu]ncle|[Nn]an(?:a|na)?|[Gg]ranny?) (?=[A-Z][a-z])/g;

const inPlain = (text) => text.replace(TITLE, "").toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[‘’`´]/g, "'").replace(/\s*\n\s*/g, ". ").replace(/[\s-]+/g, " ").trim()
  .replace(/\b(he|she|it)s\b/g, "$1's").replace(/\b(ca|do|does|wo|could|is|has)nt\b/g, "$1n't").replace(/\bcan ?not\b/g, "can't").replace(/\bdoes not\b/g, "doesn't").replace(/\bi(m|ve|d)\b/g, "i'$1");

/** How much speaks of the visitor's own joint, from 0 to 3. 1 is no more than an "I" or a "my". */
function ofMine(plain) {
  const parts = plain.split(PARTS), own = parts.filter((part) => !THIRD.test(part)), wants = own.filter((part) => I_WANT.test(part)).length;
  if (MINE.test(plain) || wants > 1 || own.some((part) => I_HAVE.test(part))) return 3;
  if (wants || I_CARE.test(plain) || AN_ANSWER.test(plain)) return 2;
  return NEUTRAL.reduce((left, pattern) => left.replace(pattern, " "), plain).split(PARTS).some((part) => THEMSELVES.test(part) && !THIRD.test(part)) ? 1 : 0;
}

/** Everybody a text names, in order. "He" can be the dog as well. */
const NAMED = new RegExp(`\\b(?:(?<person>${PERSON})|${OTHERS}|(?<pet>${PETS}))\\b`, "g");
/** Whether "he" is the dog there, because nobody else is named before. */
function isPet(plain, { index, groups: { she, her, he, his } = {} }) {
  const before = [...plain.matchAll(NAMED)].filter((one) => one.index < index);
  return Boolean((she || her || he || his) && before.length && before.every(({ groups }) => groups.pet));
}

/** Whom these places in a text name: "mum", or whom "she" stands for there. */
function whoIn(plain, places) {
  const named = [...plain.matchAll(NAMED)].filter(({ groups }) => groups.person);
  const people = places.map(({ index, groups: { person, near, she, her, he, his } = {} }) => {
    if (person || near) return person ?? "neighbour";
    const other = she || her ? MAN : he || his ? WOMAN : null;
    return other && named.findLast((one) => one.index < index && !other.test(one[0]))?.[0];
  });
  return (people.find(Boolean) ?? THEM).replace(" in law", "-in-law");
}

/** Whom a text asks for, and whether that is certain: { person: "mum", isSure }. Without a person it is about whoever wrote it. */
function read(text) {
  const plain = inPlain(text), mine = ofMine(plain);
  const found = ABOUT_THEM.map((patterns) => patterns.flatMap((pattern) => [...plain.matchAll(pattern)].filter((place) => !isPet(plain, place))));
  const [asksFor, joint, needs] = found.map(({ length }) => length > 0), all = found.flat();
  if (!all.length) {
    const [spoken] = mine || NOT_THEM.test(plain) ? [] : [...plain.matchAll(SPOKEN_OF[0])].filter(([, ...groups]) => !/\b(?:me|us|my|help)\b/.test(groups.at(-2)));
    return { person: spoken ? whoIn(plain, [spoken]) : null, isSure: !spoken };
  }
  if (TWO.test(plain)) return mine > 1 ? { person: null, isSure: true } : { person: THEM, isSure: false };
  if (mine > 1 && !asksFor && !joint && (mine > 2 || !needs)) return { person: null, isSure: true };
  return { person: whoIn(plain, all), isSure: asksFor ? mine < 3 : mine === 0 || (mine === 1 && (joint || (needs && all.length > 1))) };
}

/**
 * Whom a text asks for.
 *
 * :return: "mum", in the word of the text, THEM, or null when it is about whoever wrote it, or can be
 */
export function askedFor(text) {
  const { person, isSure } = read(text);
  return isSure ? person : null;
}

/** Whom a text may ask for, where only a question can tell. Null when nothing is open. */
export function mayAskFor(text) {
  const { person, isSure } = read(text);
  return isSure ? null : person;
}
