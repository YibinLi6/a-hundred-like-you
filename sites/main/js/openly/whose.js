// Whose hip or knee somebody writes about in English: "Mum can't get her socks on". ../page/whose.js says what the page
// makes of it. Four things tell: whether they say for whom they ask, whose joint it is, who needs something, and how
// much speaks of whoever writes. Who only helps still says "I" a lot: "I bought him an electric bike, but he won't use it".
// And who asks for themselves names others: "I'd love to dance with my husband again". So a sign is clear only where
// it can't mean that. Where it can, it is open, and the page speaks to the visitor and asks.

import { long, matchesOf } from "../../agents/phrases.js";
import { PEOPLE, THEM } from "../page/whose.js";
import { isInEnglish } from "./english.js";
import { once } from "./telling.js";

// What families say as well, here and elsewhere. The page has no word of its own for these.
const KIN_SHE = ["(?:step|foster) (?:mum|mam|mom|mother|sister)", "ex wife", "mammy", "aunty", "nanny", "missus", "gramma", "grammy", "granma", "meemaw", "nannan", "nain", "nonna", "oma", "abuela", "yaya", "yiayia", "babcia", "lola", "nanay", "(?<!\\bmi )mama", "maa", "amma", "ammi", "umma", "mami", "nani", "dadi", "didi", "bibi", "tita", "stepmum", "stepmother", "godmother", "girlfriend"];
const KIN_HE = ["(?:step|foster) (?:dad|father|brother)", "ex husband", "(?<=\\b(?:my|me|our) )da", "pops?", "grandpops?", "hubby", "(?<!\\ban? )old man", "(?<=\\b(?:my|me|our) )(?:old|arl|auld|ould) (?:fella|feller|fellow|lad|man)", "gramps", "grampa", "grampy", "granda", "papaw", "taid", "nonno", "opa", "abuelo", "pappou", "dziadek", "lolo", "tatay", "(?<!\\bmi )papa", "appa", "abbu", "abba", "baba", "papi", "dada", "mamu", "chacha", "bhai", "mzee", "tito", "stepdad", "stepfather", "godfather", "boyfriend"];
const KIN = ["(?:ex|business|work|dance|dancing|walking|golf|tennis|bridge|bowls) partner", "other half", "better half", "spouse", "fiancee?", "relative"];
const SHE = ["m[aou]m", "mummy", "mommy", "mother", "wife", "gran", "granny", "grandma", "grandmother", "nan", "nann?a", "sister", "aunt", "auntie", ...KIN_SHE].join("|");
const HE = ["dad", "daddy", "father", "husband", "grandd?ad", "grandpa", "grandfather", "brother", "uncle", ...KIN_HE].join("|");
const RELATIVES = long(new RegExp(`\\b(?:(?<she>${SHE})|(?<he>${HE})|(?:${[...KIN, ...PEOPLE].join("|")}))(?: in law)?(?=(?:'?s)?\\b)`, "g"));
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
const A_NEW = WHICH.replace("own", "own|a|an|the|her|his|their|one|total|full|half|partial");
const JOINT = "(?:knees?|hips?|legs?|joints?|op|operation|surgery|replacement|pain|appointment|mobility)";
const HOW = "(?:(?:really|just|still|also|often|now|always|only|badly|desperately|currently|probably|even|then|not|never|so|too|very|does|is) ){0,5}";
/** What is said about somebody whose joint it is. "Can't help me" is not. */
const NEEDS = `${HOW}(?:${[
  "can't|won't|can (?:no longer|hardly|barely|only)|would like|would love|hopes?|wish(?:es)?|longs|dreams|misses|(?:has )?refuse[sd]|(?:has )?stopped|hasn't|has not",
  "wants?|needs?|struggles?|suffers?|limps?|finds?|fears|forgets|has (?:trouble|difficulty|difficulties|problems)|gets? (?:very |so |too |up |stuck|tired|stiff|pain)",
  `(?:has|has got|'s got) (?:(?:a|an|two|very|such|terrible|bad|awful|constant|lots of) )*(?:${JOINT}|arthritis)`, // not a new one: that is done
  `(?:is|'s) ${HOW}(?:in pain|in agony|waiting|going to have|having (?:trouble|difficult\\w+|problems|${A_NEW}${JOINT})|getting (?:old|worse|stiff|${A_NEW}${JOINT})|due|thinking|considering|scared|afraid|frightened|worried|stuck|struggling|suffering|limping|sleeping|unable|not able|bone on bone)`,
  "(?:doesn't|no longer) (?:walk|sleep|go|get|manage|kneel|leave|climb|dance|move|come|want)|had to (?:sit|stop|give up|turn back|leave|be (?:helped|carried|lifted))",
].join("|")})\\b(?! (?:(?:\\w+ )?(?:me|us|you|that i|help(?! (?:(?:with|to|getting|get|on|up|in|off|out|and|when|the|her|his) )+(?:stairs|steps|walk\\w*|dress\\w*|bath\\w*|wash\\w*|socks|shoes|toilet|shower|stand|bed|chair)\\b))|(?:always|often) [a-z]+ (?:me|us)|to (?:sell|buy|know|pay|talk|sue|be there|come|visit|stay)|keep (?!going|walking|standing|moving)[a-z]+ing|believe|understand|remember|wait|imagine|complain|bear|know|read|hear|decide|agree|afford|think|say|tell|visit|come (?:over|round|and)|mind|look after)\\b)`;

const rules = (patterns) => patterns.map((pattern) => long(new RegExp(pattern.replaceAll("SHE", "(?<she>she|herself)").replaceAll("HE", "(?<he>he|himself)").replaceAll("PERSON", `(?<person>${PERSON})`), "g")));
/** What tells of somebody else, the clearest first. */
const ABOUT_THEM = [
  // They say for whom they ask.
  rules([
    `\\b(?:it's|it is|this is|that's|ask|asking|looking|writing|righting|write|filling this in|doing this|checking|worried|concerned|question|page|appointment|sheet|here)(?: (?:this|it|in|you|to|for my q[a-z]+q|for (?:some |any |a bit of )?(?:advice|help|tips|information)))* (?:for|about|on behalf of) ${MY}(?:PERSON|${OTHERS})\\b(?!'| to (?:decide|say|know|choose|worry|read)\\b)`, // "It's for my mum."
    `(?:^|[.,;:!?] ?)(?:it's|it is|this is) ${MY}(?:PERSON|${OTHERS})\\b(?!'| (?:that|who|which|i|we|says|said|does)\\b)(?:,? (?:really|actually|mostly|mainly))?`, // "It's my mum, she's 78 ..."
    "^PERSON ?[.,:]", // "Wife. Stairs to the laundry."
    "[.;!?] ?PERSON ?[.,:] ?(?:[4-9]\\d\\b|(?:r|l|left|right|both|bad|new) (?:knees?|hips?)\\b|(?:knees?|hips?)\\b)", // "How do you persuade someone? Neighbour, left hip."
    "\\b(?:asking|writing|filling this in|it's|this is) for (?![a-z]+ing\\b)[a-z.]+(?: [a-z.]+)? (?:next door|downstairs|upstairs)", // "Asking for Mr. Alvarez downstairs"
    "\\bnot (?:for|about) me\\b[ .,;:!]+(?:but |it's |it is |its |this is )?(?:for|about)\\b", // "It's not for me, it's for Graeme"
    "\\b(?:SHE|HE|PERSON)\\b[^.;!?]*(?<!\\b(?:good|best|better|easier|time|useful|helpful|important|nice|right)) for me to (?:type|send|write)\\b", // "My father has written it out for me to type"
    `\\b(?:${MY}PERSON|${OTHERS}|${YOUNG})(?: [a-z]+)?(?: who| that)? i(?:'m| am) asking (?:for|about)\\b`, // "It's my neighbour Denzil I'm asking for"
    `\\b(?:asking|writing|enquiring|question|it's|it is|this is)(?: this)? (?:for|about|on behalf of) ${MY}(?:son|daughter|nephew|niece)(?: in law)?\\b(?!'| to\\b)`,
    "\\b(?:SHE|HE|PERSON)(?:'s| is) too [a-z]+ to (?:ask|write|type)\\b(?! (?:me|us)\\b)", // "She's too proud to ask"
    "\\b(?:SHE|HE|PERSON) (?:won't|wouldn't|doesn't|can't) (?:ask|say|tell|write|type|fill|do (?:this|it))\\b(?: [a-z]+){0,4} so i(?: am|'m| will|'ll)\\b", // "My husband won't do this so I am"
    "^(?:(?:f|m|female|male|pt|patient)\\b[ ,:]*(?:aged? )?\\d\\d|\\d\\d ?(?:yo|y/o|yrs?|year old)? ?(?:f|m|female|male))\\b[^]*[.,;] ?(?:wants|needs|intends|struggles|lives|reports|uses|walks|sleeps)\\b", // "F 74, BMI 36. Wants to go back to ..."
    `\\bi(?:'m| am|'ve been)? (?:a |the )?(?:care for|caring for|carer for|taking care of|looking after|look after) (?:an?|one|two|my|our|this|the) (?:\\w+ ){0,2}(?:PERSON|${OTHERS})\\b`,
    "\\bi(?:'m| am) (?:his|her) care(?:r|giver)\\b|(?:\\b(?:look\\w* after|liv\\w+ (?:in (?:(?:the|his|her) house )?)?with|stay\\w* with|work\\w* (?:with|for)|car\\w+ for) )?(?<!\\b(?:i'm|i am|as|being|me|just)(?: [a-z]+){0,2} )\\b(?:an?|the|this|my) (?:[a-z]+ )?(?:man|woman|gentleman|lady) (?:of |aged )?\\d\\d\\b(?: (?:that |who |whom )?i (?:look|care|clean|cook|shop|visit|work)\\b)?|\\b(?:patient|client)s? of mine\\b|\\bmy (?:patient|client)\\b|\\bone of my (?:[a-z]+ ){0,2}(?:ladies|gentlemen|patients|clients|residents|beginners|pupils|students|members|customers|regulars|volunteers|parishioners|tenants)\\b",
  ]),
  // The joint is his, hers or mum's.
  rules([
    `(?:^|[.;:!?] ?)(?:for|about|on behalf of) ${MY}PERSON\\b(?= ?(?:[.,;:!?(]|$)| (?:and|who|she|he|with|in|aged?|\\d))`, // "For my mum: walking and stairs"
    "\\b(?:SHE|HE)(?:'s| is) the one with\\b",
    "\\b(?:kills?|killing|hurts?|hurting|paining|bothers?|bothering|troubling) (?:(?<his>him)|(?<her>her))\\b(?! (?:to|that|when|seeing|watching|if|how|so)\\b)", // "the clutch is killing him"
    `(?<!\\b(?:got|have|'ve|had|did|after|since|inherited|like) (?:my |me |our )?)(?<!(?<!\\b(?:operat\\w+|pain|weight|pressure|swelling) )\\bon )\\b(?:(?<her>her)|(?<his>his)|PERSON'?s) (?!own\\b)${WHICH}(?:knees?|hips?|legs?|joints?|op|operation|replacement|mobility)\\b(?! (?:is|are) (?:[a-z]+ )?(?:fine|ok|okay|good|great|perfect|grand|all right|alright)\\b)`,
    "\\b(?:(?<her>her)|(?<his>his)) (?:other|left|right|bad|new|second|first) one\\b", // "Now his other one is bone on bone"
    `\\bmy (?:[a-z]+ )?(?:${YOUNG}|${OTHERS}|boss|carer|cleaner|teacher|landlady|landlord|lodger|tenant|flatmate|student)(?: in law)?'?s+ (?!own\\b)${WHICH}(?:knees?|hips?|op|operation|replacement)\\b`, // "My boss's hip"
  ]),
  // What they can't do, want or need.
  rules([
    `\\b(?:SHE|HE|(?<!\\b(?:with|for|to|after|than|of|from|like|visit|see|i'm|i am|am i|as|being|below|above|opposite|beside|near|behind|at|by) (?:my |our |the |a |some )?(?:only )?)\\b${MY}PERSON(?!s (?:all |both )?(?:want|need|struggle|suffer|limp|find|hope|wish|can't|won't|would)\\b)(?:'s(?! (?:(?!and |but )[a-z]+ ){1,2}(?:can't|won't|needs?|wants?|has|would|can|gets?)\\b))?(?: (?!and |or |who |can |has |is |to |s |s?he |says? |said |thinks |reckons |tells )[a-z]+){0,2}?(?: who| of mine| [^.;!?]*? (?:and|but)|,[^,.;!?]*,| \\([^)]*\\))?)(?:'?s|'d|'ll)? ?${NEEDS}`,
    `\\b(?:can|could|will|would|should|does|might) ${MY}PERSON\\b(?!')`, // "Can my mum kneel ...?"
    `\\b(?:if|whether|how|when) ${MY}PERSON (?:can|could|will|would|should|might)\\b`, // "how my mum would manage"
    "(?:^|[.,;!?] ?|\\b(?:and|so|but|how long|how soon|how far|when|what) )(?:can|could|will|would|should|might) (?:SHE|HE)\\b", // "When will she be able to drive?"
    "\\b(?:before|until|till) (?:SHE|HE) (?:can|could|will|would|gets?|is able)\\b", // "How long before he can climb up into the cab?"
    `\\b(?:persuade|convince|encourage|talk) (?:somebody|someone|(?<his>him)|(?<her>her)|them|${MY}PERSON) (?:to|into) (?!let\\b|(?:help|give|take|drive) me\\b)`, // "How do I persuade her to have it done?"
    `\\b(?:knee|hip|operation|surgery|it|this|that) (?:really )?(?:help|be good for|be right for|be worth it for|change for) ${MY}PERSON\\b(?!')`, // "Will a new knee help my mum?"
    `\\b(?:want|like|love|wish|hope|hoping)(?: that| for)? ${MY}(?:PERSON|(?<her>her|she)|(?<his>him|he)) (?:to|could|can|had|were|was|would)\\b`, // "I want my mum to ..."
    "\\b(?:SHE|HE)'d (?:like|love)\\b",
    `\\b(?!(?:i|we|you|he|she|they|it|that|this|who|and|but|or|so|as|to|then|now|nobody|somebody|someone|knees?|hips?|legs?|just|still|also|only|always|never|even|really|${PERSON}|${TREATS}|${PETS}|${YOUNG})\\b)[a-z]+ ${NEEDS}(?: [a-z']+){0,6}? (?:(?<her>her|herself)|(?<his>his|himself))\\b(?! (?:walks?|run|food|dinner|tea|bottle|nappy|nap|lead|school|homework)\\b)`, // "Jo can't get his socks on"
  ]),
  // How old they are, and what was.
  rules([
    "\\b(?:SHE|HE|PERSON(?: in)?(?: [a-z]+)?),? ?(?:is |'?s |aged |\\()?[4-9]\\d\\b(?! (?:(?:years|yrs|months|weeks|days) (?:ago|later|younger|older)|on|next|tomorrow|this|kilos?|kgs?|stone)\\b)",
    `\\b(?:SHE|HE|PERSON) ${HOW}(?:used to|couldn't(?! (?:believe|care|understand|wait|imagine|stop|tell|help)\\b)|fell(?! (?:in love|for|out|asleep|pregnant)\\b)|slipp?e?d?|went (?:down|over)|(?:had|got) (?:an? |the |his |her )?${WHICH}${JOINT})\\b`,
    `\\b(?!(?:i|we|you|they|it|and|but|or|who|he|she|never|just|always|also|has|had|have|only|${PERSON})\\b)[a-z]+(?:'s)? (?:has |have )?(?:just |now |already |finally )?(?:got|had) (?:(?<her>her)|(?<his>his)) ${WHICH}(?:knees?|hips?|operation|op)\\b`, // "Darlene got her new hip"
  ]),
];
/** Only that they are spoken of: "Granny say she and the stairs not speaking". */
const SPOKEN_OF = rules([`(?:^|[.,;:!?] ?|\\b(?:and|but|so|because|now|hi|hello|that|if) )(?:SHE|HE|${MY}PERSON(?:'s)?)\\b(?! (?:(?:says?|said|tells?|told|thinks|wants|asks?) (?:i|me|we|you|yes|no|to|come|it|the|that i|wait|fill|get|go|try|do|don't|ask|just|put|not to|never)|(?:says?|said|reckons?|thinks?|swears?|tells me|told me)(?![^.;!?]*\\b(?:s?he|his|hers?|him|knees?|hips?|legs?|pain\\w*|hurt\\w*|agony|stairs|steps|chair|sleep\\w*|walk\\w*|kneel\\w*|bed|operation|op|surgery)\\b)|died|passed|built|bought|planted|taught|sold)\\b)([^.;!?]*)`]);
/** "She" and "him", also where nobody said who that is. */
const SOMEBODY = long(/\b(?:(?<she>she|hers?|herself)|(?<he>he|him|his|himself))\b(?! (?:says?|said|asks?|asking|saying|tells?|telling|told|reckons?|thinks?|thought)\b)/g);
/** "My husband is a great help" */
const FOR_ME = long(new RegExp(`\\b(?:me|us|helps?)\\b|\\bmy (?!${KIND}${PERSON})`));
const NOT_THEM = /\b(?:had|got) (?:(?:it|both) done|(?:his|hers|theirs)(?! (?:other |left |right |new |bad )?(?:knees?|hips?|legs?|op|operation|surgery)\b)|(?:his|her) (?:date|letter))\b|\b(?:grand(?:son|daughter|child\w*|kids)|baby|dog|cat|horse|mare)\b/;

const THIRD = long(new RegExp(`\\b(?:he|she|him|her|his|${PERSON}|${OTHERS})\\b`));
/** Where one thing ends that somebody says. */
const PARTS = /[.,;:!?]+| (?:and|but|so|because|cause|cos|coz|then|or|as|before|till|until) /;
/** The visitor's own joint. */
const MINE = long(new RegExp(`\\b(?:my|mi|me) ${WHICH}(?:knees?|hips?|hop|legs?|joints?|op|operation|surgery|surgeon|replacement|groin|thigh|calf|foot|feet)\\b|\\b(?:on|with|for|do) this (?:\\w+ )?(?:knee|hip|hop|leg)\\b|\\bmine(?:'?s| is| are| went| has| goes)\\b|(?:^|[.;!?] ?)mine\\b|\\bit's mine\\b|\\b(?:about|after|afraid of|before|for|frightened of|get|getting|had|have|having|need|of having|scared of|with) mine\\b|\\bas [a-z]+ as mine\\b|\\bmy own(?=[.,;:!?]|$| (?:knees?|hips?)\\b)|\\bsame (?:here|(?:for|with|as) m[ey]|knees?|hips?|problem|thing|trade)\\b|\\bme too\\b|\\bruns in the family\\b|\\b(?:and )?now (?:me|mine)\\b|\\bi'm next\\b|\\bmy turn\\b|\\b(?:if|when|while) i(?:'m| am)?(?: go| have to go)? in\\b(?! (?:the|my|a|bed)\\b)|\\bi(?:'ve| have| keep| kept)? (?:been )?put(?:ting)? (?:it|this|the op\\w*) off\\b|\\bthis (?:\\w+ )?(?:knee|hip) (?:can't|cyah|won't|is|has|isn't|keeps|will|doesn't|hurts|got|gone)\\b|\\bwork (?:so |like that )?for me\\b|\\b(?:than|like) mine\\b|\\b(?:don't|not) want to (?:go|be|end up|finish(?: up)?) (?:(?:down )?the same way|like (?:him|her|them|that|my|our))\\b|\\b(?:if|when|while|once|until|till|before|after) i(?:'ve (?:had|got)| have| get| had) (?:this|the|that|an?) (?:new )?(?:knee|hip|op|operation|surgery)\\b(?! (?:chair|cushion|brace|support))|\\b(?:while|when|if) i(?:'m| am) (?:laid up|recovering|off my feet|out of action|on crutches|in hospital)\\b`));
const I_HAVE = long(new RegExp(`\\bi(?:'ve|'m|'d)? (?:(?:have|had|got|get|getting|having|need|needed|been|told|waiting|due|down|am|was|do|on|the|this|that|for|in|to|an?|both|list|now|just|also|still|recently|already|one with) )*${WHICH}(?:knees?|hips?|legs?|op|operation|surgery|replacement|arthritis|crutches|one done|(?:one |two )?new ones?)\\b`));
/** What the visitor can't do, or wants for themselves. */
const I_WANT = long(/\b(?:i|me)(?:'d|'ve|'m)? (?:(?:really|just|still|also|only|now|would|always|do|am) )*(?:can't|can (?:hardly|barely|only|still|no longer)|couldn't|not able|unable|struggle|limp|hobble|used to|miss|want|wanted|need|(?:have|got) to|must|(?<=(?:would|'d) )like|love|hope|wish)\b(?! (?:to )?(?:know|ask|help|see|find|understand|tell|get (?:him|her|them)|hear|believe|imagine|say|the one)\b)|\b(?:so|nor|neither) (?:can|do|am|have|will) i\b|\b(?:can|could|will|would|should|shall|may|am|do) i (?:be able|ever|still|get|go|have (?:it|the|an)|walk|kneel|dance|drive|swim|sleep|run|lift|play|work|travel|need|do(?! (?:to help|for (?:him|her|them))\b)|be (?:in|off|out|laid|kept|on crutches))\b|\bi(?:'m| am) (?:\d\d\b|(?:fif|six|seven|eigh|nine)ty\b|not able|unable|no (?:use|good)\b|useless|housebound|in a wheelchair)|\bdid i (?:go|do|leave|wait|start|stop|get|have)\b|\bwhy (?:can't|couldn't|shouldn't|don't|won't) i\b/);
/** "I have to be able to lift her", "Look after my mum": that is about whoever says it. */
const I_CARE = /\b(?:i|we)(?:'ve|'d)? (?:(?:would|have|got|really|just|only|still) )*(?:want|like|love|need|have|got|must) (?:to )?be able to\b|\bbecause of (?:my|me)\b|(?:^|[.,;] ?)(?:look after|care for|lift|help) (?:my|our)\b/;
/** Whoever is carried is the one with the knee. */
const CARED_FOR = /\b(?:carr(?:y|ies)|lifts?|washes|dresses|bathes|holds|pushes|pulls|hauls|hoists|drags|steadies|finish(?:es)?|kills?|beats?) me\b(?! mad)/;
/** "Kick a ball about": an answer to what the box asks. */
const AN_ANSWER = long(/^(?:(?:just |really )?(?:want|need|hope|hoping|like|love|would (?:like|love)|trying) )?(?:to )?(?:be|get|go|play|walk|kneel|sleep|squat|dance|swim|ride|run|climb|sit|stand|cook|drive|garden|cut|bend|swing|throw|kick|carry|lift|have|make|pick|put|see|visit|take|work|travel|hike|fish|(?:watch|meet|hug|cuddle) (?:him|her|them|my|our|the))\b/);
/** What people say of themselves while they ask for somebody else: "I'm worried about her", "she lives with me". */
const NEUTRAL = [
  `\\b(?:i|we)(?:'m| am|'re| are| was|'ve been| have been|(?:'ll| will)(?: be)?)? ${HOW}(?:so |very |a bit |quite )?(?:asking|ask|writing|looking after|looking for|checking|worried|concerned|wondering|wonder|think|hope|hoping|wish|believe|guess|suppose|know|said|say|told|help|helping|care for|caring for|look after|live with|living with|visit|her|his|their|the)\\b`,
  `\\b(?:i|we)(?:'d| would)? ${HOW}(?:want|like|love|wish|hope|need|miss) (?:to (?:know|help|ask|find out|understand|learn|support|check|read|look after)\\b|(?:that |for )?(?:${MY}(?:[a-z]+ )?(?=(?:${PERSON}|${OTHERS})\\b)|(?:s?he|her|him|them)\\b))`,
  "\\b(?:i|we) (?:don't|can't) (?:know|tell|understand)\\b",
  "\\b(?:asks?|asked|asking|needs?|needed|wants?|tells?|told|tell|let|show|lives?|living|stays?|staying|relies|leans|depends|rings|rang|calls?|called|gives?|gave|sends?|sent) (?:(?:with|on|to|for) )?(?:me|us)\\b",
  "\\bhelp (?:me|us) (?:to )?(?:understand|find|know|see|choose|decide|prepare)\\b",
  "\\bmy (?:question|son|daughter|kids?|children|grand\\w+|nephews?|nieces?|youngest|eldest|oldest|house|home|place|flat|family|parents|side|turn)\\b",
  `\\bof mine\\b|\\b(?:my|our|me|mi) (?=(?:[a-z\\d]+ ){0,3}?${PERSON}(?:'?s)?\\b)`,
].map((pattern) => long(new RegExp(pattern, "g")));
const THEMSELVES = /\b(?:i|me|my|mine|myself|we|us|our|ours|ourselves)\b/;
/** "Mum and dad", "me and the wife", "his hip and her knee". */
const HIS_AND_HERS = `\\b(?:his|him) ${WHICH}(?:the )?${WHICH}(?:knees?|hips?)\\b[^.;!?]*\\bher ${WHICH}(?:knees?|hips?)\\b|\\bher ${WHICH}(?:knees?|hips?)\\b[^.;!?]*\\bhis ${WHICH}(?:knees?|hips?)\\b`;
const TWO = long(new RegExp([
  `\\b${PERSON} (?:and|or|&) (?:${MY}${PERSON}|me|myself|i both)\\b|\\b(?:me|myself|i) (?:and|&) ${MY}${PERSON}\\b`,
  `^${PERSON}, (?:and )?${PERSON}\\b`, // "Husband, father, 72"
  "\\b(?:both of (?:us|them)|(?:we|they|us|them) both|(?:us|the) two of (?:us|them)|us two|pair of (?:us|them)|my parents)\\b",
  HIS_AND_HERS,
].join("|")));
/** "Sister Beverley", "Auntie Pearl": everybody calls them that. */
const TITLE = /(?<!\b(?:[Mm]y|[Oo]ur|[Mm]e) )\b(?:[Ss]ister|[Bb]rother|[Ff]ather|[Mm]other|[Aa]unt(?:ie)?|[Uu]ncle|[Nn]an(?:a|na)?|[Gg]ran(?:ny)?) (?=[A-Z][a-z])/g;
const HELLO = "(?:hello|hi|hey|dear|respected|good (?:morning|evening|afternoon|day)|yes|ok|okay|thanks|thank you|sir|madam|oh)[ ,/]+";
/** "Mam, is it possible to sit on the floor?", "Hello my friend, I need my knee": whom they speak to, and that is us. */
const TO_US = long(new RegExp([
  `^(?:${HELLO})+(?:my |dear )*${PERSON}(?= ?[,.;:!]|$)|^(?:${HELLO})*(?:my |dear )*${PERSON}(?=,? please\\b)`,
  `^(?:${HELLO})*(?:my |dear )*${PERSON} ?[,.;:!] (?=(?:please|tell|look|listen|help|thank|god|bless|forgive|how|what|when|where|why|(?:can|could|will|would|is|are|do|does|did|may|should|have) (?:i|one|you|we|it|the|there|my|this|an?|anyone|people))\\b)(?![^.;!?]*\\b(?:he|she|him|his|her)\\b)`,
].join("|")));
/** "My wife's mum" is a mother-in-law. "My friend's dad", "my dad's mate" and "the kids' nan" are somebody for whom the page has no word. */
const THEIRS = long(new RegExp(`\\b(?:(?<whose>${PERSON})'?s|(?!(?:it|he|she|that|what|who|there|here|where|how|let|one)')[a-z]+'s|(?:mate|pal|son|daughter|cousin|boss)s|(?:kid|twin|boy|girl|lad|grandkid)s'?|(?:grand)?children|their|his|her|your) (?:\\d+ year old |elderly |old |dear |best |other )?(?<who>${PERSON}|mate|pal|buddy|cousin|colleague|workmate|boss|carer|landlord|landlady|lodger|flatmate)\\b`, "g"));
/** "Auntie Pearl next door can't get up her steps", also where nobody writes capitals. */
const TITLE_AND_NAME = long(/(?<!\b(?:my|our|me|mi|his|her|their|your|the|an?|old|poor|dear|younger|older|big|little) )\b(?:sister|brother|father|mother|aunt(?:ie|y)?|uncle|nana?|granny) (?!(?:in|law|and|or|who|has|had|is|was|can|says?|said|still|really|just|also|now|always|only|never|then|even|not|too|very|does)\b)(?=[a-z]{3,} (?:[a-z]{3,} )?(?:from|at|next door|down the|can't|won't|needs|wants)\b)/g);
/** "She's like a mother to me", "Jean is a grandmother": that is nobody's own mother. "I have a sister" is. */
const NOBODYS = long(new RegExp(`(?<!\\b(?:have|got|has|'ve|with) )\\b(?:an?|another|any|every|no|some(?:body|one)'?s) (?:(?:second|real|great|proud|busy|young|new|good) )*(?:${SHE}|${HE})(?: and (?:${SHE}|${HE}))?\\b(?! (?:of mine|in law))`, "g"));
/** "Our Keith can't get up the stairs" */
const OUR = /\b[Oo]ur (?=[A-Z][a-z]{2,}(?:'?s)?\b(?! (?:Lord|Lady|Father|God|Saviou?r|NHS)\b))(?!(?:Lord|Lady|Father|God|Saviou?r|Mum|Mam|Mom|Dad|Nan|Gran)\b)/g;
/** "Mum of two, 45, hip", "wife of a farmer" */
const PARENT = long(/\b(?:m[aou]m|mother|dad|father|parent|gran\w*|nan\w*) (?:of|to) (?:[1-9]|1\d|a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twins|many|(?:the )?(?:bride|groom))\b(?! years)|\b(?:wife|husband) of an? \w+/g);
/** "Nan here, 74, both knees" */
const HERE = long(new RegExp(`^((?:${HELLO})*)(?:(?:old|your) )?${PERSON} here\\b(?= ?(?:[.,;:!]|$)| (?:with|and|aged?|\\d))`));
/** "My neighbour's lad" is a lad. */
const THEIR_CHILD = long(new RegExp(`\\b${PERSON}'?s (?=${KIND}${YOUNG}\\b)`, "g"));
const relative = (whose, who) => {
  const kin = /^q[fm](?:husband|wife)q$/.test(whose) && { mum: "qfmother", mom: "qfmother", mam: "qfmother", mother: "qfmother", dad: "qmfather", father: "qmfather", sister: "qfsister", brother: "qmbrother" }[wordOf(who)];
  return kin ? `${kin}inlawq` : "qprelativeq";
};

/** "Our Keith's had both his done", "she never walked again after hers": whoever says "hers" thinks of their own. */
const COMPARES = long(/\bhad (?:(?:both|the|two|all|one|of) ){0,3}(?:his|hers|theirs)(?: (?!knees?|hips?|legs?|op)[a-z]+){0,2} (?:done|replaced)\b|\b(?:after|since|from|regrets?|regretted|bend|straighten|kneel on|walk on|lean on|trust) (?:his|hers|theirs)(?= ?(?:[.,;:!?]|$)| (?:and|but|or|so|because|cos|though|now|yet|at all|still|either|fine|in|last|two|three)\b)/);
/**
 * What people tell of somebody else to compare: an operation that is over, unless it was only days ago. "My sister's knee
 * was done in 2019 and she's never looked back."
 */
const OVER = long(new RegExp([
  COMPARES.source,
  `\\b(?:he|she|${PERSON}|${OTHERS}|one of my [a-z]+)(?: [a-z']+){0,3}? (?:had|got) (?:[a-z0-9]+ ){0,5}?(?:done|replaced|replacement|operation|op|surgery|knees?|hips?|his|hers)\\b(?!(?: (?:replacement|operation|op|surgery))? (?:planned|booked|due|cancelled|postponed|put off|coming))`,
  `\\b(?:her|his|${PERSON}'?s) ${WHICH}${JOINT}(?: ${JOINT})? (?:only |both |always )?(?:was|were|went (?:at|wrong|badly|well|fine|ok|septic|bad)|got infected|lasted|after (?:the|his|her) (?:op|operation|surgery))\\b`,
  `\\b(?:saw|seen|see|seeing|watch(?:ed|ing)|look(?:ed|ing) at|heard (?:about|of)|know about|remember|think(?:ing)? of) ${MY}${PERSON}'?s ${WHICH}${JOINT}\\b`,
  "\\bleft it (?:too|so) (?:late|long)\\b|\\bwaited too long\\b",
  "\\b(?:put off|cancelled|refused|never had) (?:his|her) (?:op|operation|surgery)\\b|\\b(?:was|were) too (?:frail|old|ill|weak|late)\\b|\\bended up\\b",
  "\\b(?:loves?|raves? about|(?:delighted|thrilled|chuffed|pleased|happy|over the moon) (?:with|about)|proud of|(?:goes on|won't shut up|never stops talking|keeps talking) about|swears? by|show(?:s|ed) me|enjoying) (?:his|her)\\b",
  "\\b(?:over|since) (?:(?:his|hers)(?=[ ]?(?:[.,;:!?]|$))|(?:his|her) (?:op|operation|surgery)\\b)|\\b(?:died|passed away|swears? by)\\b",
].join("|")));
/** "She still limps after two years": after her operation, or with a bad knee that nobody mended? Only they can say. */
const AFTERWARDS = /\bstill (?!waiting\b)[^.;!?]*\b(?:after (?:an?|one|two|three|four|five|six|\d+|[a-z]+teen) (?:whole )?(?:years?|months?|weeks?)|(?:years?|months?|weeks?) (?:on|later|after(?:wards)?))\b(?! (?:the|her|his|he|she|they|i|we)\b)/;
const LATELY = /\b(?:today|tonight|yesterday|this (?:morning|afternoon|evening|week)|last (?:night|week)|(?:mon|tues|wednes|thurs|fri|satur|sun)day|(?:days?|weeks?) ago|\d+(?:st|nd|rd|th))\b/;
/** What a wife wants may be for two: "The wife wants to go on a cruise. Knee's shot." And what a husband can't do may be left to whoever writes. */
const PEER = /^q[fmp](?:wife|husband|partner|missus|hubby|oldman|girlfriend|boyfriend|otherhalf|betterhalf|spouse|fiancee?|friend|sister|brother)q$/;
/** "Mum can't cope with dad": he can be the one with the knee. */
const WITH_THEM = new RegExp(`^ (?:cope with|live with|manage|leave|lift|carry|move|help|look after|care for|wash|dress) (?:him|her|them|${MY}${PERSON})\\b`);
/** "Can my mum visit?", "will my dad cope without me?" */
const FOR_THEM = /^(?:can|could|will|would|should|does|might|if|whether|how|when) /;
const COMES = /^ (?:have to|need to|be allowed|be there|be with|come|visit|stay|sit in|look after|mind|take (?:over|time)|be (?:all right|alright|okay?|fine))\b/;
/** Where whoever writes speaks of themselves. */
const I_SAY = /\b(?:i|me|myself|we|us)\b/;
const IT_IS = /^(?:[.,;:!?] ?)?(?:it's|it is|this is) (?!for|about|on)/, TYPES = /^ (?:[a-z]+ )?(?:typing|writing|speaking)\b/, ONE_OF_MINE = /\b(?:of mine|one of my)\b/;
const hasJoint = (plain) => /\b(?:knees?|hips?|op|operation|replacement)\b/.test(plain);
/** "Mother, 44, hip" is whoever writes. "Mum, 82, hip" is not, and "husband, 66" can be either. */
function isOwnAge(plain) {
  const [, who, age] = /^q[fmp]([a-z]+)q[.,:]? ?(\d\d)\b/.exec(plain) ?? [];
  return /^(?:husband|wife|partner)$/.test(who) || (/^(?:m[aou]m|mother|dad|father)$/.test(who) && age < 60);
}
const AT_HOME = /^ (?:drive|cook|lift|carry|push|help|manage|cope|do (?:it|everything|the))\b/;
/** "Mum can't be left": who sits with her when I go in, or when she comes out? */
const BE_LEFT = /^ be left\b/;
const THEIR_BODY = long(/\b(?:again|back|any ?more|(?:him|her)self|(?:his|her) (?:own|socks|shoes|legs?|knees?|hips?)|sle(?:ep\w*|pt)(?! (?:in the same|with me|beside|next to)\b)|bed|walk\w*|stairs|steps?|stand|kneel\w*|bath|shower|toilet|pain|doctor|gp|surgeon|hospital|op|operation|surgery|exercises|list|knees?|hips?)\b/);
const ITS_BODY = /\b(?:pain|agony|stiff|had to [a-z]+|stopped|no longer)$/;
const WITH_ME = long(new RegExp(`\\b(?:me|us|our|i|qprelativeq)\\b|\\bmy (?!${KIND}${PERSON})|\\b(?:her|his) (?:[a-z]+ )?(?:${PERSON}|${YOUNG})\\b`));
/** "Right knee": nobody said whose. */
const BARE_JOINT = /(?:^|[.;:!?] ?)(?:(?:it's|the|left|right|both|bad|dodgy|new) )*(?:knees?|hips?)\b/;
/** Whoever looks after somebody can ask for themselves, and "asking for a friend" is a joke. "Male, 68, wants to play golf" and "a woman of 85" can be whoever writes. */
const CARES = long(new RegExp(`\\bi(?:'m| am|'ve been)? (?:(?:a |the )?(?:care for|caring for|carer for|taking care of|looking after|look after)|(?:his|her|their) care(?:r|giver))\\b|\\bi (?:(?:have to|still|also|do) )*(?:lift|carry|wash|dress|bathe|feed|hoist|turn) (?:him|her|them|${MY}${PERSON})\\b`));
const IN_DOUBT = long(new RegExp(`${CARES.source}|^(?:worried|concerned)|\\ban? ${PERSON}$|\\b(?:son|daughter|nephew|niece)(?: in law)?$|^(?:[.,;:!?] ?)?(?:it's|it is|this is) an? .*\\b(?:man|woman|lady)$|^(?:f|m|female|male|\\d\\d)\\b|^(?:an?|the|this|my) (?:[a-z]+ )?(?:man|woman|gentleman|lady) (?:of |aged )?\\d\\d$|^qprelativeq ?[.,:]$`)); // "Sandra's husband. 70. Golf"
/** "Nan, 71, both knees", "this grandma can't kneel": what somebody is at home, and calls themselves. */
const CALLED = /^(?:q[fm](?:gran|granny|grandma|grandmother|nana?|nanna|grandd?ad|grandpa|grandfather|oldman)q(?: ?[.,:]|,? \d\d)$|(?:this |old )+q[fm](?:gran|nan|oldman))/;

/** "Ex dancer, 66, wants her hips back", "just a man of 71 who wants his knee fixed": that can be whoever writes. */
const PROFILE = /^(?!(?:[a-z']+ ){0,3}(?:i|i'm|my|our|am)\b)(?:[a-z]+ ){0,3}[a-z]+,? ?(?:of |aged )?\d\d\b(?! ?(?:years? ago|months?|weeks?|days?|miles?|min\w*|steps?|stairs|holes|lengths|km?|times)\b)/;
const OF_A_THIRD = /\b(?:wants|needs|hopes|likes|loves|lives|has|struggles|finds|uses|walks|sleeps|works|can't)\b/;
/** "My daughter needs a new hip": the page has no word for her, so it asks. */
const NO_WORD = `(?:my|our|the|me) ${KIND}(?:${YOUNG}|${OTHERS}|boss|carer|cleaner|teacher|landlady|landlord|lodger|tenant|flatmate|roommate|student)(?: in law)?`;
const HAS_IT_TOO = [
  new RegExp(`\\b${NO_WORD}(?:(?:'?s|'d)? ?${NEEDS}| (?:should|can|could|will|may)(?: not)?\\b)([^.;!?]*)`),
  new RegExp(`\\b${NO_WORD}\\b[^.;!?]*?(?: (?:and|but|who) |[.;!?] (?:she|he)(?='s | ))(?:'s)? ?${NEEDS}([^.;!?]*)`), // "My daughter plays netball. She needs a new hip."
  new RegExp(`\\b(?:should|can|could|will|may) ${NO_WORD}\\b(?! (?:have to |need to )?(?:come|visit|stay|sit|look|mind|take|drive|be|bring|help)\\b)([^.;!?]*)`), // "What should my daughter-in-law not do after her operation?"
].map(long);
/** "My grandson can't understand why grandad won't play": grandad can be whoever writes. */
const CHILD_SAYS = long(new RegExp(`\\b(?:my|our|the) (?:[a-z]+ )?${YOUNG}\\b[^.;!?]*$`));

const inPlain = (text) => marked(text.replace(TITLE, "").replace(OUR, "our relative ").toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[‘’`´]/g, "'").replace(/\s*\n\s*/g, ". ").replace(/[\s-]+/g, " ").trim()
  .replace(/\b(he|she|it)s\b/g, "$1's").replace(/\b(ca|do|does|wo|could|is|has)nt\b/g, "$1n't").replace(/\bcan ?not\b/g, "can't").replace(/\bdoes not\b/g, "doesn't").replace(/\bi(m|ve|d)\b/g, "i'$1")
  .replace(PARENT, "parent").replace(NOBODYS, "a parent").replace(TITLE_AND_NAME, "").replace(/\b(left|right|bad) nee[dt]\b/g, "$1 knee").replace(/\b(?:nothing|nowt|not much) (?:\w+ )?wrong with (?:his|her) \w+/g, " "))
  .replace(TO_US, "").replace(HERE, "$1i am a parent").replace(THEIR_CHILD, "").replace(THEIRS, (all, whose, who) => relative(whose, who));

const withoutNeutral = (plain) => NEUTRAL.reduce((left, pattern) => left.replace(pattern, " "), plain);
/** How much speaks of the visitor's own joint, from 0 to 3. 1 is no more than an "I" or a "my". "Sleep. It's for my mum" answers for her. */
function ofMine(plain, saysForWhom = false) {
  const parts = plain.split(PARTS), own = parts.filter((part) => !THIRD.test(part)), wants = own.filter((part) => I_WANT.test(part)).length;
  if (MINE.test(plain) || wants > 1 || own.some((part) => I_HAVE.test(part))) return 3;
  if (wants || I_CARE.test(plain) || CARED_FOR.test(plain) || (!saysForWhom && AN_ANSWER.test(plain) && !/^(?!(?:to )?(?:watch|see|meet|visit|hug|cuddle) him\b).*\b(?:his|him)\b/.test(parts[0]))) return 2;
  return withoutNeutral(plain).split(PARTS).some((part) => THEMSELVES.test(part) && !THIRD.test(part)) ? 1 : 0;
}

/** Everybody a text names, in order, and whether only beside others: "what happened to my uncle". */
const NAMED = long(new RegExp(`(?<by>\\b(?:to|of|with|from|at|near|like|than|by|and|your) (?:(?:my|our|his|her|your|the|their|an?) )?)?\\b(?:(?<not>${GONE}|${PETS}|${YOUNG}|${TREATS})|(?<person>${PERSON})|(?<some>${OTHERS}))\\b`, "g"));

/**
 * Whom "he" stands for at each place of a text: { who, isEither, isUnknown }. `who` is { person }, or { not } for the dog or
 * the surgeon. Whoever is the matter comes first, and the surgeon last. "My sister lives with mum and says her hip is
 * worse" can mean either, and where nobody was named before, he is unknown.
 */
function pronounsIn(plain) {
  const named = matchesOf(plain, NAMED).map(({ 0: word, index, groups }) => ({ ...groups, index, isMan: MAN.test(word), isWoman: WOMAN.test(word), hasThing: /^'?s /.test(plain.slice(index + word.length, index + word.length + 3)) })), known = new Map();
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

/** "Mother is 86 ... Mum won't have help": that is one person. */
const kinOf = (who) => who.replace(/^m[uao]m(?=$|-)|^mommy$|^mummy$/, "mother").replace(/^dad(?:dy)?(?=$|-)/, "father").replace(/^(?:gran(?:ny|dma)?|nan(?:n?a)?)$/, "grandmother");

const sentenceAt = (plain, at) => [...plain.matchAll(/[^.;!?]+/g)].findLast(({ index }) => index <= at)?.[0] ?? "";
/** Everybody whom these places name, each of them once. */
const kinIn = (standsFor, places) => new Set(places.map((place) => whoIn(standsFor, [place])).filter((who) => who !== THEM).map(kinOf));

/** What each place that tells of somebody is worth: "clear", "open", or "over" for a story to compare with. */
function worthOf(plain, standsFor) {
  const isOver = once((sentence) => OVER.test(sentence) && !LATELY.test(sentence)), hasBody = once((sentence) => sentence.split(PARTS).some((part) => THEIR_BODY.test(part) && !I_SAY.test(part)));
  const sentences = [...plain.matchAll(/[^.;!?]+/g)], hasBare = BARE_JOINT.test(plain), cares = CARES.test(plain), isProfile = PROFILE.test(plain), namesThem = /\b(?:my|our|he|she|his|her|him)\b/.test(plain);
  return (place, kind) => {
    const [sign] = place, end = place.index + sign.length, { 0: sentence, index: start } = sentences.findLast(({ index }) => index < end), rest = plain.slice(end, start + sentence.length), [next] = rest.slice(0, 80).split(PARTS).filter(Boolean);
    if (IN_DOUBT.test(sign) || (CALLED.test(sign) && !namesThem) || (place.index === 0 && isOwnAge(plain))) return "open";
    if (kind === 0) return IT_IS.test(sign) && (I_SAY.test(next) || TYPES.test(rest)) ? "open" : ONE_OF_MINE.test(sign) && isOver(sentence) ? "over" : "clear";
    if (isOver(sentence)) return "over";
    if (AFTERWARDS.test(sentence)) return "open";
    const { who, isEither, isUnknown } = standsFor(place), person = place.groups?.person ?? who?.person;
    if (isEither || (isProfile && (isUnknown || who?.some)) || (place.groups?.person && !/^(?:my|our|me) /.test(sign) && CHILD_SAYS.test(plain.slice(0, place.index)))) return "open";
    if (kind === 1) return person || place.groups?.she || place.groups?.he || place.groups?.her || place.groups?.his ? "clear" : "open"; // the page has no word for a boss
    const isWithMe = WITH_ME.test(rest.slice(0, 80).split(PARTS)[0]);
    if (kind === 3) {
      if (cares || place.groups?.her || place.groups?.his || (/used to$/.test(sign) && (place.groups?.person || isWithMe))) return "open"; // "My gran used to kneel to do the step", "he used to hold my hand"
      if (!place.groups?.person && who?.hasThing) return "open"; // "The step into my sister's bath is too high, she's 70 and hops in"
      if (/couldn't$/.test(sign) && I_SAY.test(next)) return "open"; // "My brother couldn't keep up with me"
      return !/\d$/.test(sign) || (!I_SAY.test(sentence) && (hasBody(plain) || hasJoint(plain))) ? "clear" : "open"; // "Mother is 91 and I am all she has"
    }
    const cannot = /\b(?:can't|can (?:no longer|hardly|barely|only)|limps?|struggles?|suffers?)$/.test(sign);
    const isOfBody = hasBody(sentence) || ITS_BODY.test(sign) || (THEIR_BODY.test(next) && !I_SAY.test(next));
    if (FOR_THEM.test(sign)) return COMES.test(rest) || (!isOfBody && !/^ manage\b(?! (?:my|our|the (?:kids|children|farm|house|shop|dog)))/.test(rest)) ? "open" : "clear"; // "Can my mum visit?"
    if (!cannot && hasBare && !isOfBody) return "open"; // "Mum wants to see Rome. Right knee"
    if (WITH_THEM.test(rest) || BE_LEFT.test(rest) || (cares && hasBare)) return "open";
    if (isUnknown && cannot && !isOfBody) return "open"; // "He says he will mind them, but he can't do plaits"
    if (!isUnknown && !PEER.test(person)) return isWithMe && !cannot ? "open" : "clear";
    return isWithMe || (cannot ? AT_HOME.test(rest) : !isOfBody) ? "open" : "clear";
  };
}

/** What a text tells of others, for each kind in ABOUT_THEM: { plain, standsFor, isNotAsked, told }. `told` has each place with what it is worth. */
const toldOfThem = once((text) => {
  const plain = inPlain(text), standsFor = pronounsIn(plain);
  /** Whether the place speaks of the dog, of a child or of whoever treats them. */
  const isNotAsked = (place) => Boolean(standsFor(place).who?.not);
  const found = ABOUT_THEM.map((patterns) => patterns.flatMap((pattern) => matchesOf(plain, pattern).filter((place) => !isNotAsked(place))));
  const worth = worthOf(plain, standsFor);
  return { plain, standsFor, isNotAsked, told: found.map((places, kind) => places.map((place) => [place, worth(place, kind)])) };
});

/** Whom a text asks for, and whether that is certain: { person: "mum", isSure }. Without a person it is about whoever wrote it. */
const read = once((text) => {
  if (!isInEnglish(text)) return { person: null, isSure: true }; // "mam 68 lat"
  const { plain, standsFor, isNotAsked, told } = toldOfThem(text);
  const [asksFor, joint, needs, been] = told.map((places) => places.filter(([, is]) => is === "clear").length);
  const all = told.flat().map(([place]) => place), clear = asksFor + joint + needs + been, mine = ofMine(plain, asksFor > 0);
  if (!all.length) {
    const [said = ""] = HAS_IT_TOO.map((find) => find.exec(plain)?.[1]).filter(Boolean), isAThird = (PROFILE.test(plain) && OF_A_THIRD.test(plain)) || (THEIR_BODY.test(said) && !WITH_ME.test(said));
    if (isAThird && mine < 2) return { person: THEM, isSure: false };
    if (mine > 1 || NOT_THEM.test(plain) || (COMPARES.test(plain) && !LATELY.test(plain))) return { person: null, isSure: true };
    const people = matchesOf(plain, SOMEBODY).filter((place) => !isNotAsked(place) && !standsFor(place).who?.some);
    const unknown = people.filter((place) => !standsFor(place).who).length;
    if (unknown) return { person: THEM, isSure: false };
    const spoken = matchesOf(plain, SPOKEN_OF[0]).filter((place) => !isNotAsked(place) && !FOR_ME.test(place.at(-1)));
    const [open] = mine && !people.length ? spoken.filter(({ index }) => index === 0) : spoken;
    return { person: open ? whoIn(standsFor, [open]) : null, isSure: !open };
  }
  if (TWO.test(plain)) return mine > 1 ? { person: null, isSure: true } : { person: THEM, isSure: false };
  if (mine > 1 && (!clear || (!asksFor && !joint && (mine > 2 || !needs)))) return { person: null, isSure: true };
  if (!clear) return mine && told.flat().every(([, is]) => is === "over") ? { person: null, isSure: true } : { person: whoIn(standsFor, all), isSure: false };
  const places = told.flat().filter(([, is]) => is !== "over").map(([place]) => place), whom = (some) => kinIn(standsFor, some);
  if (whom(told[1].map(([place]) => place)).size > 1) return { person: THEM, isSure: false }; // "Mum's hip and dad's knees"
  const person = !asksFor && whom(places).size > 1 ? THEM : whoIn(standsFor, places);
  if (I_WANT.test(withoutNeutral(plain))) return { person, isSure: false };
  const ages = told[3].filter(([, is]) => is === "open").length;
  return { person, isSure: asksFor ? mine < 2 : mine === 0 || (mine === 1 && (joint > 0 || (needs > 0 && clear + ages > 1))) };
});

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

const A_BAD = "(?:bad|sore|dodgy|worn|painful|arthritic|terrible|awful)";
/** "Dad needs a new knee", "Mum is 81, has been offered a new hip": the joint of one of them. */
const NEEDS_ONE = long(new RegExp(`\\b(?<person>${PERSON})(?:'?s)?\\b(?:(?!\\b(?:${PERSON}|i|me|we|us)\\b)[^.;!?])*?\\b(?:(?:needs?|wants?|having|getting|due|offered|booked|listed|waiting|down|in)(?: for| in for)? ${A_NEW}|(?:has|has got|'s got) (?:(?:a|two|very|really) )*${A_BAD} )(?:knees?|hips?|op|operation|surgery|replacement)\\b`, "g"));
/** "Mum needs a new hip and Dad a new knee": the second of them, without a verb. */
const AND_ONE = long(new RegExp(`\\b(?:and|but|while|whereas) ${MY}(?<person>${PERSON}) (?:(?:a|one|two|both|his|her) )*(?:new|total|full|partial) (?:knees?|hips?)\\b`, "g"));
const needing = (plain) => [...matchesOf(plain, NEEDS_ONE), ...matchesOf(plain, AND_ONE)];
/** "I live with my mum and dad and can't kneel": they are only told of. */
const NOT_BESIDE = "(?<!\\b(?:with|after|care for|caring for|carer for|cook for|shop for|help|helping|visit|visiting|see|seeing|to|of|than|by|from|at|near|like) (?:(?:my|our|the) )?)";
const BOTH = `(?:my parents|(?:both|the two) of them|they both|them both|${MY}${PERSON} and ${MY}${PERSON})`;
/** "I'm asking for both my parents", "Mum and dad can't walk far" */
const BOTH_NEED = long(new RegExp(`\\b(?:asking|writing|enquiring|question|it's|it is|this is) (?:for|about|on behalf of) (?:both )?${BOTH}\\b|${NOT_BESIDE}\\b${BOTH}(?:(?!\\b(?:i|me|we|us|help\\w*)\\b)[^.;!?])*?\\b(?:can't(?! (?:believe|understand|wait|agree|decide))|struggle|need(?! to know)|suffer|limp|waiting for|offered(?! to)|having|(?:have|got) (?:(?:very|really) )?${A_BAD}) ?(?:(?!\\b(?:i|me|we|us|help\\w*)\\b)[^.;!?])*(?=[.;!?]|$)|${HIS_AND_HERS}`));

/** Whether a text asks for two others at once: "Mum needs a new hip and Dad a new knee". "My mum and I" are not two others. */
export function asksForTwo(text) {
  if (!isInEnglish(text)) return false;
  const { plain, standsFor, told } = toldOfThem(text);
  if (ofMine(plain, true) > 1) return false;
  const joints = told[1].filter(([, is]) => is === "clear").map(([place]) => place), isPast = (place) => OVER.test(sentenceAt(plain, place.index));
  return BOTH_NEED.test(plain) || kinIn(standsFor, [...joints, ...needing(plain).filter((place) => !isPast(place))]).size > 1;
}

/** Whether a text has told of the one that a question is about, beside others: "And what about Dad?", after what Mum and Dad each want. */
export function hasToldOf(question, text) {
  if (!isInEnglish(text)) return false;
  const { standsFor, told } = toldOfThem(text), clear = [...told[1], ...told[2]].filter(([, is]) => is === "clear").map(([place]) => place);
  const kin = kinIn(standsFor, [...clear, ...needing(toldOfThem(text).plain)]), asked = matchesOf(inPlain(question), NAMED).filter(({ groups }) => groups.person);
  return kin.size > 1 && asked.some((place) => kin.has(kinOf(whoIn(standsFor, [place]))));
}

/** Whether a question names the one whom the text asks for: "Is it worse for my mum?", after "My mother needs a new knee". */
export function asksForTheSame(question, text) {
  if (!isInEnglish(text)) return false;
  const person = askedFor(text) ?? mayAskFor(text), { standsFor } = toldOfThem(text);
  if (!person || person === THEM) return false;
  return matchesOf(inPlain(question), NAMED).some((place) => place.groups.person && kinOf(whoIn(standsFor, [place])) === kinOf(person));
}
