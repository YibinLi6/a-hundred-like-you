// Whose hip or knee somebody writes about in English: "Mum can't get her socks on". ../page/whose.js says what the page
// makes of it. Four things tell: whether they say for whom they ask, whose joint it is, who needs something, and how
// much speaks of whoever writes. Who only helps still says "I" a lot: "I bought him an electric bike, but he won't use it".

import { PEOPLE, THEM } from "../page/whose.js";
import { isInEnglish } from "./english.js";

// What families say as well, here and elsewhere. The page has no word of its own for these.
const KIN_SHE = ["missus", "gramma", "grammy", "granma", "meemaw", "nannan", "nain", "nonna", "oma", "abuela", "yaya", "yiayia", "babcia", "lola", "nanay", "(?<!\\bmi )mama", "maa", "amma", "ammi", "umma", "mami", "nani", "dadi", "didi", "bibi", "tita", "stepmum", "stepmother", "godmother", "girlfriend"];
const KIN_HE = ["hubby", "old man", "gramps", "grampa", "grampy", "granda", "papaw", "taid", "nonno", "opa", "abuelo", "pappou", "dziadek", "lolo", "tatay", "(?<!\\bmi )papa", "appa", "abbu", "abba", "baba", "papi", "dada", "mamu", "chacha", "bhai", "mzee", "tito", "stepdad", "stepfather", "godfather", "boyfriend"];
const KIN = [...KIN_SHE, ...KIN_HE, "other half", "better half", "spouse", "fiancee?", "relative"];
const PERSON = `(?:${[...PEOPLE, ...KIN].join("|")})(?: in law)?`;
const OTHERS = "(?:man|woman|lady|ladies|gentlem[ae]n|fella|bloke|chap|client|patient|resident|mate|pal|buddy|cousin|colleague|old (?:boy|girl)|one of the (?:lads|boys|girls|guys))";
/** Who comes into a story, and is not whom they ask for: a pet, a child, whoever treats them, and somebody who has died. */
const PETS = "(?:dog|cat|horse|mare|pony|pup|puppy|spaniel|terrier|collie|labrador)s?";
const YOUNG = "(?:(?:grand)?(?:sons?|daughters?|child(?:ren)?|kids?)|(?<!old )(?:boys?|girls?)|(?<!one of the )lads?|lass(?:es)?|nephews?|nieces?|babies|baby|toddlers?|bairns?|(?:little|wee) ones?)";
const TREATS = "(?:surgeon|doctor|dr|gp|nurse|consultant|specialist|physio\\w*|therapist|chiropractor|osteopath|dentist|chemist|pharmacist|receptionist|carer|boss|manager|landlord|vicar|priest|imam|teacher|driver)s?";
const ONLY_TREATS = new RegExp(`^${TREATS}$`);
const GONE = `late ${PERSON}|lost (?:my|our) ${PERSON}|${PERSON} (?:has |had |s )?(?:died|passed|built|bought|planted|taught|sold)`;
const WOMAN = new RegExp(`\\b(?:m[aou]m|mummy|mommy|mother|wife|gran|granny|grandma|grandmother|nan|nann?a|sister|aunt|auntie|${KIN_SHE.join("|")}|(?:grand)?daughters?|girls?|lass|nieces?|lady|ladies|woman|mare)\\b`);
const MAN = new RegExp(`\\b(?:dad|daddy|father|husband|grandd?ad|grandpa|grandfather|brother|uncle|${KIN_HE.join("|")}|(?:grand)?sons?|boys?|lads?|nephews?|man|gentlem[ae]n|fella|bloke|chap)\\b`);
const KIND = "(?:(?:\\d+|year|old|older|oldest|elderly|elder|dear|poor|lovely|younger|big|little|best|good|frail|disabled|next|door) )*"; // "my 82 year old mum"
const MY = `(?:(?:my|our|me|mi|the|an?|this) ${KIND})?`;
const WHICH = "(?:(?:own|other|left|right|bad|new|old|poor|both|two|second|first|dodgy|sore|next|last|good) )*";
const JOINT = "(?:knees?|hips?|legs?|joints?|op|operation|surgery|replacement|pain|appointment|mobility)";
const HOW = "(?:(?:really|just|still|also|often|now|always|only|badly|desperately|currently|probably|even|then|not|never|so|too|very|does|is) )*";
/** What is said about somebody whose joint it is. "Can't help me" is not. */
const NEEDS = `${HOW}(?:${[
  "can't|won't|can (?:no longer|hardly|barely|only)|would like|would love|hopes?|wish(?:es)?|longs|dreams|misses|refuses|(?:has )?stopped|hasn't|has not",
  "wants?(?! [^.,;!?]*\\b(?:me|us|our|you|i)\\b)|needs?|struggles?|suffers?|limps?|finds?|fears|forgets|has (?:trouble|difficulty|difficulties|problems)|gets? (?:very |so |too |up |stuck|tired|stiff|pain)",
  `(?:has|has got|'s got) (?:(?:a|an|two|very|such|terrible|bad|awful|constant|lots of|new) )*(?:${JOINT}|arthritis)`,
  `(?:is|'s) ${HOW}(?:in pain|in agony|waiting|going to have|having (?:a|an|her|his|their|trouble|surgery|knee|hip)|getting (?:a|an|her|his|their|old|worse|stiff)|due|thinking|considering|scared|afraid|frightened|worried|stuck|struggling|suffering|limping|sleeping|unable|not able|bone on bone)`,
  "(?:doesn't|no longer) (?:walk|sleep|go|get|manage|kneel|leave|climb|dance|move|come|want)|had to (?:sit|stop|give up|turn back|leave|be (?:helped|carried|lifted))",
].join("|")})\\b(?! (?:(?:\\w+ )?(?:me|us|you|that i|help)|to (?:sell|buy|know|pay|talk|sue))\\b)`;

const rules = (patterns) => patterns.map((pattern) => new RegExp(pattern.replaceAll("SHE", "(?<she>she|herself)").replaceAll("HE", "(?<he>he|himself)").replaceAll("PERSON", `(?<person>${PERSON})`), "g"));
/** What tells of somebody else, the clearest first. */
const ABOUT_THEM = [
  // They say for whom they ask.
  rules([
    `\\b(?:it's|it is|this is|that's|ask|asking|looking|writing|righting|write|filling this in|doing this|checking|worried|concerned|question|page|appointment|sheet|here)(?: (?:this|it|in|you|to))* (?:for|about|on behalf of) ${MY}(?:PERSON|${OTHERS})\\b(?!')`, // "It's for my mum."
    `(?:^|[.,;:!?] ?)(?:it's|it is|this is) ${MY}(?:PERSON|${OTHERS})\\b(?!')`, // "It's my mum, she's 78 ..."
    "^PERSON ?[.,:]", // "Wife. Stairs to the laundry."
    "\\b(?:asking|writing|filling this in|it's|this is) for [a-z.]+(?: [a-z.]+)? (?<near>next door|downstairs|upstairs)", // "Asking for Mr. Alvarez downstairs"
    "(?:^|[.,;:!?] ?|\\b(?:it's|it is|this is|asking|but|and) )not (?:for|about) me\\b", // "It's not for me, it's for Graeme"
    "\\bfor me to (?:type|send|write (?:down|out|up))\\b", // "My father has written it out for me to type"
    `\\b(?:my|our) ${KIND}PERSON(?: in [a-z]+)?, [4-9]\\d\\b`, // "My uncle in Leeds, 64, hip"
    "^(?:(?:f|m|female|male|pt|patient)\\b[ ,:]*(?:aged? )?\\d\\d|\\d\\d ?(?:yo|y/o|yrs?|year old)? ?(?:f|m|female|male))\\b[^]*[.,;] ?(?:wants|needs|intends|struggles|lives|reports|uses|walks|sleeps|has|is)\\b", // "F 74, BMI 36. Wants to go back to ..."
    `\\bi(?:'m| am|'ve been)? (?:a |the )?(?:care for|caring for|carer for|taking care of|looking after|look after) (?:an?|one|two|my|our|this|the) (?:\\w+ ){0,2}(?:PERSON|${OTHERS})\\b`,
    "\\bi(?:'m| am) (?:an? |his |her |the )?care(?:r|giver)\\b|\\b(?:man|woman|gentleman|lady) (?:of |aged )?\\d\\d\\b|\\b(?:patient|client)s? of mine\\b|\\bmy (?:patient|client)\\b|\\bone of my (?:ladies|gentlemen|patients|clients|residents)\\b",
  ]),
  // The joint is his, hers or mum's.
  rules([
    `(?:^|[.,;:!?] ?)(?:for|about|on behalf of) ${MY}PERSON\\b(?!')`, // "For my mum: walking and stairs"
    "\\b(?:SHE|HE)(?:'s| is) the one with\\b",
    "\\b(?:kills?|killing|hurts?|hurting|paining|bothers?|bothering|troubling) (?:(?<his>him)|(?<her>her))\\b", // "the clutch is killing him"
    `(?<!\\b(?:got|had|did|after|since) )\\b(?:(?<her>her)|(?<his>his)|PERSON'?s) (?!own\\b)${WHICH}(?:knees?|hips?|legs?|joints?|op|operation|replacement|mobility)\\b`,
    "\\b(?:(?<her>her)|(?<his>his)) (?:other|left|right|bad|new|second|first) one\\b", // "Now his other one is bone on bone"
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
    "\\b(?:SHE|HE|PERSON(?: [a-z]+)?),? ?(?:is |'s |aged |\\()?\\d\\d\\b(?! (?:years|yrs|months|weeks|days) (?:ago|later|younger|older))",
    `\\b(?:SHE|HE|PERSON) ${HOW}(?:used to|couldn't|fell|slipp?e?d?|went (?:down|over)|(?:had|got) (?:an? |the |his |her )?${WHICH}${JOINT})\\b`,
  ]),
];
/** The first words are about them: "My mother is 79, she stays in Kisii." */
const BEGINS = `^(?:(?:hi|hello|hey|dear|good|morning|evening|afternoon|please|ok|so|well|sir|madam|all|there)[ ,.]+)*${MY}(?:PERSON)\\b(?!')`.replace("PERSON", PERSON);
const FIRST_WITH_AGE = new RegExp(`${BEGINS}(?:'s)?,? (?:(?:is|age|aged|of) )?[4-9]\\d\\b`);
/** Only that they are spoken of: "Granny say she and the stairs not speaking". */
const SPOKEN_OF = rules([`(?:^|[.,;:!?] ?|\\b(?:and|but|so|because|now|hi|hello|that|if) )(?:SHE|HE|${MY}PERSON(?:'s)?)\\b(?! (?:(?:says?|said|tells?|told|thinks|wants|asks?) (?:i|me|we|you|yes|no|to|come|it|the|that i|wait|fill|get|go|try|do|ask|just|put)|died|passed|built|bought|planted|taught|sold)\\b)([^.;!?]*)`]);
/** "She" and "him", also where nobody said who that is. */
const SOMEBODY = /\b(?:(?<she>she|hers?|herself)|(?<he>he|him|his|himself))\b(?! (?:says?|said|asks?|asking|saying|tells?|telling)\b)/g;
/** "My husband is a great help" */
const FOR_ME = new RegExp(`\\b(?:me|us|helps?)\\b|\\bmy (?!${KIND}${PERSON})`);
const NOT_THEM = /\b(?:had|got) (?:(?:it|both) done|his|hers|theirs|(?:his|her) (?:date|letter))\b|\b(?:grand(?:son|daughter|child\w*|kids)|baby|dog|cat|horse|mare)\b/;

const THIRD = new RegExp(`\\b(?:he|she|him|her|his|${PERSON}|${OTHERS})\\b`);
/** Where one thing ends that somebody says. */
const PARTS = /[.,;:!?]+| (?:and|but|so|because|cause|cos|coz|then|or|as|before|till|until) /;
/** The visitor's own joint. */
const MINE = new RegExp(`\\b(?:my|mi|me) ${WHICH}(?:knees?|hips?|hop|legs?|joints?|op|operation|surgery|surgeon|replacement|groin|thigh|calf|foot|feet)\\b|\\b(?:on|with|for|do) this (?:\\w+ )?(?:knee|hip|hop|leg)\\b|\\bmine(?:'?s| is| are| went| has| goes)\\b|\\b(?:and )?now (?:me|mine)\\b|\\bi'm next\\b|\\bmy turn\\b|\\b(?:if|when|while) i(?:'m| am)?(?: go| have to go)? in\\b(?! (?:the|my|a|bed)\\b)`);
const I_HAVE = new RegExp(`\\bi(?:'ve|'m|'d)? (?:(?:have|had|got|get|getting|having|need|needed|been|told|waiting|due|down|am|was|do|on|the|for|in|to|an?|both|list|now|just|also|still|recently|already) )*${WHICH}(?:knees?|hips?|legs?|op|operation|surgery|replacement|arthritis|crutches|one done)\\b`);
/** What the visitor can't do, or wants for themselves. */
const I_WANT = /\b(?:i|me)(?:'d|'ve|'m)? (?:(?:really|just|still|also|only|now|would|always|do|am) )*(?:can't|can (?:hardly|barely|only|still|no longer)|couldn't|not able|unable|struggle|limp|hobble|used to|miss|want|wanted|need|(?:have|got) to|must|(?<=(?:would|'d) )like|love|hope|wish)\b(?! (?:to )?(?:know|ask|help|see|find|understand|tell|get (?:him|her|them)|hear|believe|imagine|say|the one)\b)|\bneither can i\b|\b(?:can|could|will|would|should|shall|may|am|do) i (?:be able|ever|still|get|go|have (?:it|the|an)|walk|kneel|dance|drive|swim|sleep|run|lift|play|work|travel|need|do|be (?:in|off|out|laid|kept|on crutches))\b|\bi(?:'m| am) (?:\d\d\b|not able|unable)/;
/** "I have to be able to lift her", "Look after my mum": that is about whoever says it. */
const I_CARE = /\b(?:i|we)(?:'ve|'d)? (?:(?:would|have|got|really) )*(?:want|like|love|need|have|got|must) (?:to )?be able to\b|\bbecause of (?:my|me)\b|(?:^|[.,;] ?)(?:look after|care for|lift|help) (?:my|our)\b/;
/** Whoever is carried is the one with the knee. */
const CARED_FOR = /\b(?:carr(?:y|ies)|lifts?|washes|dresses|bathes|holds|pushes|pulls|hauls|hoists|drags|steadies|finish(?:es)?|kills?|beats?) me\b(?! mad)/;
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
const TITLE = /(?<!\b(?:[Mm]y|[Oo]ur|[Mm]e) )\b(?:[Ss]ister|[Bb]rother|[Ff]ather|[Mm]other|[Aa]unt(?:ie)?|[Uu]ncle|[Nn]an(?:a|na)?|[Gg]ran(?:ny)?) (?=[A-Z][a-z])/g;
/** "My wife's mum" is a mother-in-law. "My friend's dad" and "their nan" are somebody for whom the page has no word. */
const THEIRS = new RegExp(`\\b(?:(?<whose>${PERSON})'?s|their|his|her) (?:\\d+ year old |elderly |old |dear )?(?<who>${PEOPLE.join("|")})\\b`, "g");
const relative = (whose, who) => {
  const kin = /^(?:husband|wife)$/.test(whose) && { mum: "mother", mom: "mother", mam: "mother", mother: "mother", dad: "father", father: "father", sister: "sister", brother: "brother" }[who];
  return kin ? `${kin} in law` : "relative";
};

const inPlain = (text) => text.replace(TITLE, "").toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[‘’`´]/g, "'").replace(/\s*\n\s*/g, ". ").replace(/[\s-]+/g, " ").trim()
  .replace(/\b(he|she|it)s\b/g, "$1's").replace(/\b(ca|do|does|wo|could|is|has)nt\b/g, "$1n't").replace(/\bcan ?not\b/g, "can't").replace(/\bdoes not\b/g, "doesn't").replace(/\bi(m|ve|d)\b/g, "i'$1")
  .replace(THEIRS, (all, whose, who) => relative(whose, who)).replace(/\b(left|right|bad) nee[dt]\b/g, "$1 knee").replace(/\b(?:nothing|nowt|not much) (?:\w+ )?wrong with (?:his|her) \w+/g, " ");

/** How much speaks of the visitor's own joint, from 0 to 3. 1 is no more than an "I" or a "my". */
function ofMine(plain) {
  const parts = plain.split(PARTS), own = parts.filter((part) => !THIRD.test(part)), wants = own.filter((part) => I_WANT.test(part)).length;
  if (MINE.test(plain) || wants > 1 || own.some((part) => I_HAVE.test(part))) return 3;
  if (wants || I_CARE.test(plain) || CARED_FOR.test(plain) || AN_ANSWER.test(plain)) return 2;
  return NEUTRAL.reduce((left, pattern) => left.replace(pattern, " "), plain).split(PARTS).some((part) => THEMSELVES.test(part) && !THIRD.test(part)) ? 1 : 0;
}

/** Everybody a text names, in order, and whether only beside others: "what happened to my uncle". */
const NAMED = new RegExp(`(?<by>\\b(?:to|of|with|from|at|near|like|than|by|and|your) (?:(?:my|our|his|her|your|the|their|an?) )?)?\\b(?:(?<not>${GONE}|${PETS}|${YOUNG}|${TREATS})|(?<person>${PERSON})|(?<some>${OTHERS}))\\b`, "g");

/** Whom "he" stands for at a place: { person }, { not } for the dog or the surgeon, or null when nobody was named before. Whoever is the matter comes first, and the surgeon last. */
function behind(named, { index, groups: { she, her, he, his } = {} }) {
  const wrong = she || her ? MAN : WOMAN;
  const before = named.filter((one) => one.index < index && !wrong.test(one[0])).map(({ groups }) => groups);
  const last = (is) => before.findLast(is);
  return last(({ person, by }) => person && !by) ?? last(({ not, by }) => not && !by && !ONLY_TREATS.test(not)) ?? last(({ person }) => person) ?? before.at(-1) ?? null;
}
const isPronoun = ({ groups: { she, her, he, his } = {} }) => Boolean(she || her || he || his);
/** Whether the place speaks of the dog, of a child or of whoever treats them. */
const isNotAsked = (named, place) => isPronoun(place) && Boolean(behind(named, place)?.not);

/** Whom these places in a text name: "mum", or whom "she" stands for there. */
function whoIn(named, places) {
  const people = places.map((place) => {
    const { person, near } = place.groups ?? {};
    if (person || near) return person ?? "neighbour";
    return isPronoun(place) ? behind(named, place)?.person : null;
  });
  const [who = THEM] = people.filter(Boolean);
  return PEOPLE.includes(who.replace(" in law", "")) ? who.replace(" in law", "-in-law") : THEM;
}

/** Whom a text asks for, and whether that is certain: { person: "mum", isSure }. Without a person it is about whoever wrote it. */
function read(text) {
  if (!isInEnglish(text)) return { person: null, isSure: true }; // "mam 68 lat"
  const plain = inPlain(text), named = [...plain.matchAll(NAMED)], mine = ofMine(plain);
  const found = ABOUT_THEM.map((patterns) => patterns.flatMap((pattern) => [...plain.matchAll(pattern)].filter((place) => !isNotAsked(named, place))));
  const [asksFor, joint, needs] = found.map(({ length }) => length > 0), all = found.flat();
  if (!all.length) {
    if (mine > 1 || NOT_THEM.test(plain)) return { person: null, isSure: true };
    const people = [...plain.matchAll(SOMEBODY)].filter((place) => !isNotAsked(named, place) && !behind(named, place)?.some);
    const unknown = people.filter((place) => !behind(named, place)).length;
    if (unknown) return { person: THEM, isSure: mine === 0 && unknown > 1 };
    const spoken = [...plain.matchAll(SPOKEN_OF[0])].filter((place) => !isNotAsked(named, place) && !FOR_ME.test(place.at(-1)));
    const [open] = mine && !people.length ? spoken.filter(({ index }) => index === 0) : spoken;
    return { person: open ? whoIn(named, [open]) : null, isSure: !open };
  }
  if (TWO.test(plain)) return mine > 1 ? { person: null, isSure: true } : { person: THEM, isSure: false };
  if (mine > 1 && !asksFor && !joint && (mine > 2 || !needs)) return { person: null, isSure: true };
  return { person: whoIn(named, all), isSure: asksFor ? mine < 3 : mine === 0 || (mine === 1 && (joint || FIRST_WITH_AGE.test(plain) || (needs && all.length > 1))) };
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
