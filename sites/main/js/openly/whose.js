// Whose hip or knee somebody writes about in English: "Mum can't get her socks on". ../page/whose.js says what the page
// makes of it. Four things tell: whether they say for whom they ask, whose joint it is, who needs something, and how
// much speaks of whoever writes. Who only helps still says "I" a lot: "I bought him an electric bike, but he won't use it".
// And who asks for themselves names others: "I'd love to dance with my husband again". So a sign is clear only where
// it can't mean that. Where it can, it is open, and the page speaks to the visitor and asks.

import { PEOPLE, THEM } from "../page/whose.js";
import { isInEnglish } from "./english.js";
import { once } from "./telling.js";

// What families say as well, here and elsewhere. The page has no word of its own for these.
const KIN_SHE = ["(?:step|foster) (?:mum|mam|mom|mother|sister)", "ex wife", "mammy", "aunty", "nanny", "missus", "gramma", "grammy", "granma", "meemaw", "nannan", "nain", "nonna", "oma", "abuela", "yaya", "yiayia", "babcia", "lola", "nanay", "(?<!\\bmi )mama", "maa", "amma", "ammi", "umma", "mami", "nani", "dadi", "didi", "bibi", "tita", "stepmum", "stepmother", "godmother", "girlfriend"];
const KIN_HE = ["(?:step|foster) (?:dad|father|brother)", "ex husband", "(?<=\\b(?:my|me|our) )da", "pops?", "grandpops?", "hubby", "(?<!\\ban? )old man", "gramps", "grampa", "grampy", "granda", "papaw", "taid", "nonno", "opa", "abuelo", "pappou", "dziadek", "lolo", "tatay", "(?<!\\bmi )papa", "appa", "abbu", "abba", "baba", "papi", "dada", "mamu", "chacha", "bhai", "mzee", "tito", "stepdad", "stepfather", "godfather", "boyfriend"];
const KIN = ["(?:ex|business|work|dance|dancing|walking|golf|tennis|bridge|bowls) partner", "other half", "better half", "spouse", "fiancee?", "relative"];
const SHE = ["m[aou]m", "mummy", "mommy", "mother", "wife", "gran", "granny", "grandma", "grandmother", "nan", "nann?a", "sister", "aunt", "auntie", ...KIN_SHE].join("|");
const HE = ["dad", "daddy", "father", "husband", "grandd?ad", "grandpa", "grandfather", "brother", "uncle", ...KIN_HE].join("|");
const RELATIVES = new RegExp(`\\b(?:(?<she>${SHE})|(?<he>${HE})|(?:${[...KIN, ...PEOPLE].join("|")}))(?: in law)?(?=(?:'?s)?\\b)`, "g");
/** For the rules every relative is one short word: "qfmumq", "qmstepdadq", "qpfriendq". With all these names in each rule it takes twice as long to make them. */
const marked = (text) => text.replace(RELATIVES, (all, she, he) => `q${she ? "f" : he ? "m" : "p"}${all.replaceAll(" ", "")}q`);
const PERSON = "q[fmp][a-z]+q";
/** The visitor's own word again: "mum", or "mother-in-law". */
const wordOf = (person) => person.slice(2, -1).replace(/inlaw$/, "-in-law");
const OTHERS = "(?:man|woman|lady|ladies|gentlem[ae]n|fella|bloke|chap|client|patient|resident|mate|pal|buddy|cousin|colleague|old (?:boy|girl)|one of the (?:lads|boys|girls|guys))";
/** Who comes into a story, and is not whom they ask for: a pet, a child, whoever treats them, and somebody who has died. */
const PETS = "(?:dog|cat|horse|mare|pony|pup|puppy|spaniel|terrier|collie|labrador)s?";
const YOUNG = "(?:(?:grand)?(?:sons?|daughters?|child(?:ren)?|kids?)|(?<!old )(?:boys?|girls?)|(?<!one of the )lads?|lass(?:es)?|nephews?|nieces?|babies|baby|toddlers?|bairns?|(?:little|wee) ones?)";
const TREATS = "(?:surgeon|doctor|dr|gp|nurse|consultant|specialist|physio\\w*|therapist|chiropractor|osteopath|dentist|chemist|pharmacist|receptionist|carer|boss|manager|landlord|vicar|priest|imam|teacher|driver)s?";
const ONLY_TREATS = new RegExp(`^${TREATS}$`);
const GONE = `late ${PERSON}|lost (?:my|our) ${PERSON}|${PERSON} (?:has |had |s )?(?:died|passed|built|bought|planted|taught|sold)`;
const WOMAN = /\bqf[a-z]+q\b|\b(?:(?:grand)?daughters?|girls?|lass|nieces?|lady|ladies|woman|mare)\b/;
const MAN = /\bqm[a-z]+q\b|\b(?:(?:grand)?sons?|boys?|lads?|nephews?|man|gentlem[ae]n|fella|bloke|chap)\b/;
const KIND = "(?:(?:\\d+|year|old|older|oldest|elderly|elder|dear|poor|lovely|younger|big|little|best|good|frail|disabled|next|door) )*"; // "my 82 year old mum"
const MY = `(?:(?:my|our|me|mi|the|an?|this) ${KIND})?`;
const WHICH = "(?:(?:own|other|left|right|bad|new|old|poor|both|two|second|first|dodgy|sore|next|last|good) )*";
const JOINT = "(?:knees?|hips?|legs?|joints?|op|operation|surgery|replacement|pain|appointment|mobility)";
const HOW = "(?:(?:really|just|still|also|often|now|always|only|badly|desperately|currently|probably|even|then|not|never|so|too|very|does|is) ){0,5}";
/** What is said about somebody whose joint it is. "Can't help me" is not. */
const NEEDS = `${HOW}(?:${[
  "can't|won't|can (?:no longer|hardly|barely|only)|would like|would love|hopes?|wish(?:es)?|longs|dreams|misses|(?:has )?refuse[sd]|(?:has )?stopped|hasn't|has not",
  "wants?|needs?|struggles?|suffers?|limps?|finds?|fears|forgets|has (?:trouble|difficulty|difficulties|problems)|gets? (?:very |so |too |up |stuck|tired|stiff|pain)",
  `(?:has|has got|'s got) (?:(?:a|an|two|very|such|terrible|bad|awful|constant|lots of|new) )*(?:${JOINT}|arthritis)`,
  `(?:is|'s) ${HOW}(?:in pain|in agony|waiting|going to have|having (?:a|an|her|his|their|trouble|surgery|knee|hip)|getting (?:a|an|her|his|their|old|worse|stiff)|due|thinking|considering|scared|afraid|frightened|worried|stuck|struggling|suffering|limping|sleeping|unable|not able|bone on bone)`,
  "(?:doesn't|no longer) (?:walk|sleep|go|get|manage|kneel|leave|climb|dance|move|come|want)|had to (?:sit|stop|give up|turn back|leave|be (?:helped|carried|lifted))",
].join("|")})\\b(?! (?:(?:\\w+ )?(?:me|us|you|that i|help)|to (?:sell|buy|know|pay|talk|sue)|believe|understand|remember|wait|imagine|complain|bear)\\b)`;

const rules = (patterns) => patterns.map((pattern) => new RegExp(pattern.replaceAll("SHE", "(?<she>she|herself)").replaceAll("HE", "(?<he>he|himself)").replaceAll("PERSON", `(?<person>${PERSON})`), "g"));
/** What tells of somebody else, the clearest first. */
const ABOUT_THEM = [
  // They say for whom they ask.
  rules([
    `\\b(?:it's|it is|this is|that's|ask|asking|looking|writing|righting|write|filling this in|doing this|checking|worried|concerned|question|page|appointment|sheet|here)(?: (?:this|it|in|you|to))* (?:for|about|on behalf of) ${MY}(?:PERSON|${OTHERS})\\b(?!'| to (?:decide|say|know|choose|worry|read)\\b)`, // "It's for my mum."
    `(?:^|[.,;:!?] ?)(?:it's|it is|this is) ${MY}(?:PERSON|${OTHERS})\\b(?!'| (?:that|who|which|i|we|says|said|does)\\b)`, // "It's my mum, she's 78 ..."
    "^PERSON ?[.,:]", // "Wife. Stairs to the laundry."
    "\\b(?:asking|writing|filling this in|it's|this is) for (?![a-z]+ing\\b)[a-z.]+(?: [a-z.]+)? (?:next door|downstairs|upstairs)", // "Asking for Mr. Alvarez downstairs"
    "\\bnot (?:for|about) me\\b[ .,;:!]+(?:but |it's |it is |its |this is )?(?:for|about)\\b", // "It's not for me, it's for Graeme"
    "\\bfor me to (?:type|send|write (?:down|out|up))\\b", // "My father has written it out for me to type"
    `\\b(?:${MY}PERSON|${OTHERS})(?: [a-z]+)?(?: who| that)? i(?:'m| am) asking (?:for|about)\\b`, // "It's my neighbour Denzil I'm asking for"
    "\\b(?:SHE|HE|PERSON)(?:'s| is) too [a-z]+ to (?:ask|say|write|type)\\b", // "She's too proud to ask"
    "\\b(?:SHE|HE|PERSON) (?:won't|wouldn't|doesn't|can't) (?:ask|say|tell|write|type|fill|do (?:this|it))\\b(?: [a-z]+){0,4} so i(?: am|'m| will|'ll)\\b", // "My husband won't do this so I am"
    "^(?:(?:f|m|female|male|pt|patient)\\b[ ,:]*(?:aged? )?\\d\\d|\\d\\d ?(?:yo|y/o|yrs?|year old)? ?(?:f|m|female|male))\\b[^]*[.,;] ?(?:wants|needs|intends|struggles|lives|reports|uses|walks|sleeps)\\b", // "F 74, BMI 36. Wants to go back to ..."
    `\\bi(?:'m| am|'ve been)? (?:a |the )?(?:care for|caring for|carer for|taking care of|looking after|look after) (?:an?|one|two|my|our|this|the) (?:\\w+ ){0,2}(?:PERSON|${OTHERS})\\b`,
    "\\bi(?:'m| am) (?:his|her) care(?:r|giver)\\b|(?<!\\b(?:i'm|i am|as|being|me|just)(?: [a-z]+){0,2} )\\b(?:an?|the|this|my) (?:[a-z]+ )?(?:man|woman|gentleman|lady) (?:of |aged )?\\d\\d\\b|\\b(?:patient|client)s? of mine\\b|\\bmy (?:patient|client)\\b|\\bone of my (?:ladies|gentlemen|patients|clients|residents)\\b",
  ]),
  // The joint is his, hers or mum's.
  rules([
    `(?:^|[.;:!?] ?)(?:for|about|on behalf of) ${MY}PERSON\\b(?= ?(?:[.,;:!?(]|$)| (?:and|who|she|he|with|in|aged?|\\d))`, // "For my mum: walking and stairs"
    "\\b(?:SHE|HE)(?:'s| is) the one with\\b",
    "\\b(?:kills?|killing|hurts?|hurting|paining|bothers?|bothering|troubling) (?:(?<his>him)|(?<her>her))\\b(?! (?:to|that|when|seeing|watching|if|how|so)\\b)", // "the clutch is killing him"
    `(?<!\\b(?:got|have|had|did|after|since|inherited|like) (?:my |me |our )?)\\b(?:(?<her>her)|(?<his>his)|PERSON'?s) (?!own\\b)${WHICH}(?:knees?|hips?|legs?|joints?|op|operation|replacement|mobility)\\b(?! (?:is|are) (?:[a-z]+ )?(?:fine|ok|okay|good|great|perfect|grand|all right|alright)\\b)`,
    "\\b(?:(?<her>her)|(?<his>his)) (?:other|left|right|bad|new|second|first) one\\b", // "Now his other one is bone on bone"
  ]),
  // What they can't do, want or need.
  rules([
    `\\b(?:SHE|HE|(?<!\\b(?:with|for|to|after|than|of|from|like|visit|see|i'm|i am|am i|as|being) (?:my |our |the |a |some )?(?:only )?)\\b(?!an? q[fm])(?<!\\ban? (?=q[fm]))${MY}PERSON(?!s (?:all |both )?(?:want|need|struggle|suffer|limp|find|hope|wish|can't|won't|would)\\b)(?:'s)?(?: (?!and |or |who |can |has |is |to |s |s?he |says? |said |thinks |reckons |tells )[a-z]+){0,2}?(?: who| of mine| [^.;!?]*? (?:and|but)|,[^,.;!?]*,| \\([^)]*\\))?)(?:'?s|'d|'ll)? ?${NEEDS}`,
    `\\b(?:can|could|will|would|should|does|might) ${MY}PERSON\\b(?!')`, // "Can my mum kneel ...?"
    `\\b(?:if|whether|how|when) ${MY}PERSON (?:can|could|will|would|should|might)\\b`, // "how my mum would manage"
    `\\b(?:knee|hip|operation|surgery|it|this|that) (?:really )?(?:help|be good for|be right for|be worth it for|change for) ${MY}PERSON\\b(?!')`, // "Will a new knee help my mum?"
    `\\b(?:want|like|love|wish|hope|hoping)(?: that| for)? ${MY}(?:PERSON|(?<her>her|she)|(?<his>him|he)) (?:to|could|can|had|were|was|would)\\b`, // "I want my mum to ..."
    "\\b(?:SHE|HE)'d (?:like|love)\\b",
    `\\b(?!(?:i|we|you|he|she|they|it|that|this|who|and|but|or|so|as|to|then|now|nobody|somebody|someone|knees?|hips?|legs?|just|still|also|only|always|never|even|really|${TREATS}|${PETS}|${YOUNG})\\b)[a-z]+ ${NEEDS}(?: [a-z']+){0,6}? (?:(?<her>her|herself)|(?<his>his|himself))\\b(?! (?:walks?|run|food|dinner|tea|bottle|nappy|nap|lead|school|homework)\\b)`, // "Jo can't get his socks on"
  ]),
  // How old they are, and what was.
  rules([
    "\\b(?:SHE|HE|PERSON(?: in)?(?: [a-z]+)?),? ?(?:is |'s |aged |\\()?[4-9]\\d\\b(?! (?:(?:years|yrs|months|weeks|days) (?:ago|later|younger|older)|on|next|tomorrow|this|kilos?|kgs?|stone)\\b)",
    `\\b(?:SHE|HE|PERSON) ${HOW}(?:used to|couldn't|fell(?! (?:in love|for|out|asleep|pregnant)\\b)|slipp?e?d?|went (?:down|over)|(?:had|got) (?:an? |the |his |her )?${WHICH}${JOINT})\\b`,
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
const MINE = new RegExp(`\\b(?:my|mi|me) ${WHICH}(?:knees?|hips?|hop|legs?|joints?|op|operation|surgery|surgeon|replacement|groin|thigh|calf|foot|feet)\\b|\\b(?:on|with|for|do) this (?:\\w+ )?(?:knee|hip|hop|leg)\\b|\\bmine(?:'?s| is| are| went| has| goes)\\b|\\bit's mine\\b|\\b(?:about|after|afraid of|before|for|frightened of|get|getting|had|have|having|need|of having|scared of|with) mine\\b|\\bas [a-z]+ as mine\\b|\\bmy own(?=[.,;:!?]|$| (?:knees?|hips?)\\b)|\\bsame (?:here|(?:for|with|as) m[ey]|knees?|hips?|problem|thing|trade)\\b|\\bme too\\b|\\bruns in the family\\b|\\b(?:and )?now (?:me|mine)\\b|\\bi'm next\\b|\\bmy turn\\b|\\b(?:if|when|while) i(?:'m| am)?(?: go| have to go)? in\\b(?! (?:the|my|a|bed)\\b)`);
const I_HAVE = new RegExp(`\\bi(?:'ve|'m|'d)? (?:(?:have|had|got|get|getting|having|need|needed|been|told|waiting|due|down|am|was|do|on|the|for|in|to|an?|both|list|now|just|also|still|recently|already) )*${WHICH}(?:knees?|hips?|legs?|op|operation|surgery|replacement|arthritis|crutches|one done)\\b`);
/** What the visitor can't do, or wants for themselves. */
const I_WANT = /\b(?:i|me)(?:'d|'ve|'m)? (?:(?:really|just|still|also|only|now|would|always|do|am) )*(?:can't|can (?:hardly|barely|only|still|no longer)|couldn't|not able|unable|struggle|limp|hobble|used to|miss|want|wanted|need|(?:have|got) to|must|(?<=(?:would|'d) )like|love|hope|wish)\b(?! (?:to )?(?:know|ask|help|see|find|understand|tell|get (?:him|her|them)|hear|believe|imagine|say|the one)\b)|\b(?:so|nor|neither) (?:can|do|am|have|will) i\b|\b(?:can|could|will|would|should|shall|may|am|do) i (?:be able|ever|still|get|go|have (?:it|the|an)|walk|kneel|dance|drive|swim|sleep|run|lift|play|work|travel|need|do(?! (?:to help|for (?:him|her|them))\b)|be (?:in|off|out|laid|kept|on crutches))\b|\bi(?:'m| am) (?:\d\d\b|not able|unable)/;
/** "I have to be able to lift her", "Look after my mum": that is about whoever says it. */
const I_CARE = /\b(?:i|we)(?:'ve|'d)? (?:(?:would|have|got|really) )*(?:want|like|love|need|have|got|must) (?:to )?be able to\b|\bbecause of (?:my|me)\b|(?:^|[.,;] ?)(?:look after|care for|lift|help) (?:my|our)\b/;
/** Whoever is carried is the one with the knee. */
const CARED_FOR = /\b(?:carr(?:y|ies)|lifts?|washes|dresses|bathes|holds|pushes|pulls|hauls|hoists|drags|steadies|finish(?:es)?|kills?|beats?) me\b(?! mad)/;
/** "Kick a ball about": an answer to what the box asks. */
const AN_ANSWER = /^(?:to )?(?:be|get|go|play|walk|kneel|sleep|squat|dance|swim|ride|run|climb|sit|stand|cook|drive|garden|cut|bend|swing|throw|kick|carry|lift|have|make|pick|put|see|visit|take|work|travel|hike|fish)\b/;
/** What people say of themselves while they ask for somebody else: "I'm worried about her", "she lives with me". */
const NEUTRAL = [
  `\\b(?:i|we)(?:'m| am|'re| are| was|'ve been| have been|(?:'ll| will)(?: be)?)? ${HOW}(?:so |very |a bit |quite )?(?:asking|ask|writing|looking after|looking for|checking|worried|concerned|wondering|wonder|think|hope|hoping|wish|believe|guess|suppose|know|said|say|told|help|helping|care for|caring for|look after|live with|living with|visit|her|his|their|the)\\b`,
  `\\b(?:i|we)(?:'d| would)? ${HOW}(?:want|like|love|wish|hope|need|miss) (?:to (?:know|help|ask|find out|understand|learn|support|check|read|look after)\\b|(?:that |for )?(?:${MY}(?:[a-z]+ )?(?=(?:${PERSON}|${OTHERS})\\b)|(?:s?he|her|him|them)\\b))`,
  "\\b(?:i|we) (?:don't|can't) (?:know|tell|understand)\\b",
  "\\b(?:asks?|asked|asking|needs?|needed|wants?|tells?|told|tell|let|show|lives?|living|stays?|staying|relies|leans|depends|rings|rang|calls?|called|gives?|gave|sends?|sent) (?:(?:with|on|to|for) )?(?:me|us)\\b",
  "\\bhelp (?:me|us) (?:to )?(?:understand|find|know|see|choose|decide|prepare)\\b",
  "\\bmy (?:question|son|daughter|kids?|children|grand\\w+|nephews?|nieces?|youngest|eldest|oldest|house|home|place|flat|family|parents|side|turn)\\b",
  `\\bof mine\\b|\\b(?:my|our|me|mi) (?=(?:[a-z\\d]+ ){0,3}?${PERSON}(?:'?s)?\\b)`,
].map((pattern) => new RegExp(pattern, "g"));
const THEMSELVES = /\b(?:i|me|my|mine|myself|we|us|our|ours|ourselves)\b/;
/** "Mum and dad", "me and the wife", "his hip and her knee". */
const TWO = new RegExp([
  `\\b${PERSON} (?:and|or|&) (?:${MY}${PERSON}|me|myself|i both)\\b|\\b(?:me|myself|i) (?:and|&) ${MY}${PERSON}\\b`,
  `^${PERSON}, (?:and )?${PERSON}\\b`, // "Husband, father, 72"
  "\\b(?:both of (?:us|them)|(?:we|they|us|them) both|(?:us|the) two of (?:us|them)|us two|pair of (?:us|them)|my parents)\\b",
  `\\b(?:his|him) ${WHICH}(?:the )?${WHICH}(?:knees?|hips?)\\b[^.;!?]*\\bher ${WHICH}(?:knees?|hips?)\\b|\\bher ${WHICH}(?:knees?|hips?)\\b[^.;!?]*\\bhis ${WHICH}(?:knees?|hips?)\\b`,
].join("|"));
/** "Sister Beverley", "Auntie Pearl": everybody calls them that. */
const TITLE = /(?<!\b(?:[Mm]y|[Oo]ur|[Mm]e) )\b(?:[Ss]ister|[Bb]rother|[Ff]ather|[Mm]other|[Aa]unt(?:ie)?|[Uu]ncle|[Nn]an(?:a|na)?|[Gg]ran(?:ny)?) (?=[A-Z][a-z])/g;
/** "My wife's mum" is a mother-in-law. "My friend's dad" and "their nan" are somebody for whom the page has no word. */
const THEIRS = new RegExp(`\\b(?:(?<whose>${PERSON})'?s|(?!(?:it|he|she|that|what|who|there|here|where|how|let|one)')[a-z]+'s|(?:mate|pal|son|daughter|cousin|boss)s|their|his|her|your) (?:\\d+ year old |elderly |old |dear )?(?<who>q[fmp](?:${PEOPLE.join("|")})q)\\b`, "g");
/** "Mum of two, 45, hip" */
const PARENT = /\b(?:m[aou]m|mother|dad|father|parent|gran\w*|nan\w*) (?:of|to) (?:[1-9]|1\d|a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twins|many)\b(?! years)/g;
const relative = (whose, who) => {
  const kin = /^q[fm](?:husband|wife)q$/.test(whose) && { mum: "qfmother", mom: "qfmother", mam: "qfmother", mother: "qfmother", dad: "qmfather", father: "qmfather", sister: "qfsister", brother: "qmbrother" }[wordOf(who)];
  return kin ? `${kin}inlawq` : "qprelativeq";
};

/**
 * What people tell of somebody else to compare: an operation that is over, unless it was only days ago. "My sister's knee
 * was done in 2019 and she's never looked back."
 */
const OVER = new RegExp([
  `\\b(?:he|she|${PERSON}|${OTHERS})(?: [a-z']+){0,3}? (?:had|got) (?:[a-z0-9]+ ){0,5}?(?:done|replaced|replacement|operation|op|surgery|knees?|hips?|his|hers)\\b(?!(?: (?:replacement|operation|op|surgery))? (?:planned|booked|due|cancelled|postponed|put off|coming))`,
  `\\b(?:her|his|${PERSON}'?s) ${WHICH}${JOINT}(?: ${JOINT})? (?:only |both |always )?(?:was|were|went (?:at|wrong|badly|well|fine|ok)|lasted)\\b`,
  "\\b(?:put off|cancelled|refused|never had) (?:his|her) (?:op|operation|surgery)\\b|\\b(?:was|were) too (?:frail|old|ill|weak|late)\\b|\\bended up\\b",
  "\\b(?:over|since) (?:(?:his|hers)(?=[ ]?(?:[.,;:!?]|$))|(?:his|her) (?:op|operation|surgery)\\b)|\\b(?:died|passed away|swears? by)\\b",
].join("|"));
const LATELY = /\b(?:today|tonight|yesterday|this (?:morning|afternoon|evening|week)|last (?:night|week)|(?:mon|tues|wednes|thurs|fri|satur|sun)day|(?:days?|weeks?) ago|\d+(?:st|nd|rd|th))\b/;
/** What a wife wants may be for two: "The wife wants to go on a cruise. Knee's shot." And what a husband can't do may be left to whoever writes. */
const PEER = /^q[fmp](?:wife|husband|partner|missus|hubby|oldman|girlfriend|boyfriend|otherhalf|betterhalf|spouse|fiancee?|friend|sister|brother)q$/;
const AT_HOME = /^ (?:drive|cook|lift|carry|push|help|manage|cope|do (?:it|everything|the)|be left)\b/;
const THEIR_BODY = /\b(?:again|back|any ?more|(?:him|her)self|(?:his|her) (?:own|socks|shoes|legs?|knees?|hips?)|sle(?:ep\w*|pt)(?! (?:in the same|with me|beside|next to)\b)|bed|walk\w*|stairs|steps?|stand|kneel\w*|bath|shower|toilet|pain|doctor|gp|surgeon|hospital|op|operation|surgery|exercises|knees?|hips?)\b/;
const WITH_ME = new RegExp(`\\b(?:me|us|our|i|qprelativeq)\\b|\\bmy (?!${KIND}${PERSON})|\\b(?:her|his) (?:[a-z]+ )?${PERSON}\\b`);
/** "Right knee": nobody said whose. */
const BARE_JOINT = /(?:^|[.;:!?] ?)(?:(?:it's|the|left|right|both|bad|dodgy|new) )*(?:knees?|hips?)\b/;
/** Whoever looks after somebody can ask for themselves, and "asking for a friend" is a joke. */
const CARES = /\bi(?:'m| am|'ve been)? (?:a |the )?(?:care for|caring for|carer for|taking care of|looking after|look after)\b/;
const IN_DOUBT = new RegExp(`${CARES.source}|^(?:worried|concerned)|\\ba qpfriendq$|^(?:[.,;:!?] ?)?(?:it's|it is|this is) an? .*\\b(?:man|woman|lady)$`);
/** "Nan, 71, both knees", "grandma, 69": what somebody is at home. */
const CALLED = /^q[fm](?:gran|granny|grandma|grandmother|nana?|nanna|grandd?ad|grandpa|grandfather|oldman)q(?: ?[.,:]|,? \d\d)$/;

/** "Ex dancer, 66, wants her hips back", "just a man of 71 who wants his knee fixed": that can be whoever writes. */
const PROFILE = /^(?:[a-z]+ ){0,3}[a-z]+,? ?(?:of |aged )?\d\d(?:[,.]| who\b)/;
/** "My grandson can't understand why grandad won't play": grandad can be whoever writes. */
const CHILD_SAYS = new RegExp(`\\b(?:my|our) (?:[a-z]+ )?${YOUNG}\\b[^.;!?]*$`);

const inPlain = (text) => marked(text.replace(TITLE, "").toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[‘’`´]/g, "'").replace(/\s*\n\s*/g, ". ").replace(/[\s-]+/g, " ").trim()
  .replace(/\b(he|she|it)s\b/g, "$1's").replace(/\b(ca|do|does|wo|could|is|has)nt\b/g, "$1n't").replace(/\bcan ?not\b/g, "can't").replace(/\bdoes not\b/g, "doesn't").replace(/\bi(m|ve|d)\b/g, "i'$1")
  .replace(PARENT, "parent").replace(/\b(left|right|bad) nee[dt]\b/g, "$1 knee").replace(/\b(?:nothing|nowt|not much) (?:\w+ )?wrong with (?:his|her) \w+/g, " "))
  .replace(THEIRS, (all, whose, who) => relative(whose, who));

const withoutNeutral = (plain) => NEUTRAL.reduce((left, pattern) => left.replace(pattern, " "), plain);
/** How much speaks of the visitor's own joint, from 0 to 3. 1 is no more than an "I" or a "my". "Sleep. It's for my mum" answers for her. */
function ofMine(plain, saysForWhom = false) {
  const parts = plain.split(PARTS), own = parts.filter((part) => !THIRD.test(part)), wants = own.filter((part) => I_WANT.test(part)).length;
  if (MINE.test(plain) || wants > 1 || own.some((part) => I_HAVE.test(part))) return 3;
  if (wants || I_CARE.test(plain) || CARED_FOR.test(plain) || (!saysForWhom && AN_ANSWER.test(plain) && !/\b(?:his|him)\b/.test(parts[0]))) return 2;
  return withoutNeutral(plain).split(PARTS).some((part) => THEMSELVES.test(part) && !THIRD.test(part)) ? 1 : 0;
}

/** Everybody a text names, in order, and whether only beside others: "what happened to my uncle". */
const NAMED = new RegExp(`(?<by>\\b(?:to|of|with|from|at|near|like|than|by|and|your) (?:(?:my|our|his|her|your|the|their|an?) )?)?\\b(?:(?<not>${GONE}|${PETS}|${YOUNG}|${TREATS})|(?<person>${PERSON})|(?<some>${OTHERS}))\\b`, "g");

/**
 * Whom "he" stands for at each place of a text: { who, isEither, isUnknown }. `who` is { person }, or { not } for the dog or
 * the surgeon. Whoever is the matter comes first, and the surgeon last. "My sister lives with mum and says her hip is
 * worse" can mean either, and where nobody was named before, he is unknown.
 */
function pronounsIn(plain) {
  const named = [...plain.matchAll(NAMED)].map(({ 0: word, index, groups }) => ({ ...groups, index, isMan: MAN.test(word), isWoman: WOMAN.test(word) })), known = new Map();
  function look(at, isShe) {
    const before = named.filter(({ index, isMan, isWoman }) => index < at && !(isShe ? isMan : isWoman)), last = (is) => before.findLast(is);
    return {
      who: last(({ person, by }) => person && !by) ?? last(({ not, by }) => not && !by && !ONLY_TREATS.test(not)) ?? last(({ person }) => person) ?? before.at(-1) ?? null,
      isEither: new Set(before.map(({ person }) => person).filter(Boolean)).size > 1, isUnknown: !before.length,
    };
  }
  return ({ index, groups: { she, her, he, his } = {} }) => {
    const isShe = Boolean(she || her), key = `${isShe} ${index}`;
    if (!isShe && !he && !his) return { who: null, isEither: false, isUnknown: false };
    if (!known.has(key)) known.set(key, look(index, isShe));
    return known.get(key);
  };
}

/** Whom these places in a text name: "mum", or whom "she" stands for there. */
function whoIn(standsFor, places) {
  const [who = THEM] = places.map((place) => place.groups?.person ?? standsFor(place).who?.person).filter(Boolean).map(wordOf);
  return PEOPLE.includes(who.replace("-in-law", "")) ? who : THEM;
}

/** What each place that tells of somebody is worth: "clear", "open", or "over" for a story to compare with. */
function worthOf(plain, standsFor) {
  const isOver = once((sentence) => OVER.test(sentence) && !LATELY.test(sentence)), hasBody = once((sentence) => THEIR_BODY.test(sentence));
  const sentences = [...plain.matchAll(/[^.;!?]+/g)], hasBare = BARE_JOINT.test(plain), cares = CARES.test(plain), isProfile = PROFILE.test(plain), namesThem = /\b(?:my|our|he|she|his|her|him)\b/.test(plain);
  return (place, kind) => {
    const [sign] = place, end = place.index + sign.length;
    if (IN_DOUBT.test(sign) || (CALLED.test(sign) && !namesThem) || (cares && kind === 3)) return "open";
    if (kind === 0) return "clear";
    const [sentence] = sentences.findLast(({ index }) => index < end), isWithMe = WITH_ME.test(plain.slice(end, end + 80).split(PARTS)[0]);
    if (isOver(sentence)) return "over";
    const { who, isEither, isUnknown } = standsFor(place), person = place.groups?.person ?? who?.person;
    if (isEither || (isProfile && (isUnknown || who?.some)) || (place.groups?.person && !/^(?:my|our|me) /.test(sign) && CHILD_SAYS.test(plain.slice(0, place.index)))) return "open";
    if (kind === 1 || /\b(?:fell|slip\w*|over|down)$/.test(sign)) return "clear";
    if (/used to$/.test(sign) && place.groups?.person) return "open"; // "My gran used to kneel to do the step"
    const cannot = /\b(?:can't|can (?:no longer|hardly|barely|only)|limps?|struggles?|suffers?)$/.test(sign);
    if (kind === 2 && !cannot && hasBare && !hasBody(sentence)) return "open"; // "Mum wants to see Rome. Right knee"
    if (isUnknown && cannot && !hasBody(sentence)) return "open"; // "He says he will mind them, but he can't do plaits"
    if (!isUnknown && !PEER.test(person)) return isWithMe && !cannot && kind === 2 ? "open" : "clear";
    return isWithMe || (cannot ? AT_HOME.test(plain.slice(end)) : !hasBody(sentence)) ? "open" : "clear";
  };
}

/** Whom a text asks for, and whether that is certain: { person: "mum", isSure }. Without a person it is about whoever wrote it. */
function read(text) {
  if (!isInEnglish(text)) return { person: null, isSure: true }; // "mam 68 lat"
  const plain = inPlain(text), standsFor = pronounsIn(plain);
  /** Whether the place speaks of the dog, of a child or of whoever treats them. */
  const isNotAsked = (place) => Boolean(standsFor(place).who?.not);
  const found = ABOUT_THEM.map((patterns) => patterns.flatMap((pattern) => [...plain.matchAll(pattern)].filter((place) => !isNotAsked(place))));
  const worth = worthOf(plain, standsFor), told = found.map((places, kind) => places.map((place) => [place, worth(place, kind)]));
  const [asksFor, joint, needs, been] = told.map((places) => places.filter(([, is]) => is === "clear").length);
  const all = found.flat(), clear = asksFor + joint + needs + been, mine = ofMine(plain, asksFor > 0);
  if (!all.length) {
    if (mine > 1 || NOT_THEM.test(plain)) return { person: null, isSure: true };
    const people = [...plain.matchAll(SOMEBODY)].filter((place) => !isNotAsked(place) && !standsFor(place).who?.some);
    const unknown = people.filter((place) => !standsFor(place).who).length;
    if (unknown) return { person: THEM, isSure: false };
    const spoken = [...plain.matchAll(SPOKEN_OF[0])].filter((place) => !isNotAsked(place) && !FOR_ME.test(place.at(-1)));
    const [open] = mine && !people.length ? spoken.filter(({ index }) => index === 0) : spoken;
    return { person: open ? whoIn(standsFor, [open]) : null, isSure: !open };
  }
  if (TWO.test(plain)) return mine > 1 ? { person: null, isSure: true } : { person: THEM, isSure: false };
  if (mine > 1 && (!clear || (!asksFor && !joint && (mine > 2 || !needs)))) return { person: null, isSure: true };
  if (!clear) return mine && told.flat().every(([, is]) => is === "over") ? { person: null, isSure: true } : { person: whoIn(standsFor, all), isSure: false };
  const places = told.flat().filter(([, is]) => is !== "over").map(([place]) => place), whom = (some) => new Set(some.map((place) => whoIn(standsFor, [place])).filter((who) => who !== THEM));
  if (whom(found[1]).size > 1) return { person: THEM, isSure: false }; // "Mum's hip and dad's knees"
  const person = !asksFor && whom(places).size > 1 ? THEM : whoIn(standsFor, places);
  if (I_WANT.test(withoutNeutral(plain))) return { person, isSure: false };
  return { person, isSure: asksFor ? mine < 2 : mine === 0 || (mine === 1 && (joint > 0 || (needs > 0 && clear > 1))) };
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
