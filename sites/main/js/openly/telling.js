// What people tell in passing. "I sleep in the chair", "he still plays badminton" and "since Ron died" have
// the words of a goal in them, and nobody wants anything there. English only, on folded text.

import { long } from "../../agents/phrases.js";

const SEAT = "(?:chairs?|armchair|settee|sofa|couch|recliner|bench|stool|bed settee)";
const WHO_SAYS = "(?:bloke|man|men|woman|women|lady|ladies|girl|boy|lad|chap|fella|guy|neighbou?rs?|friends?|mate|pal|people|somebody|someone|anybody|everybody|everyone|one|couple|family)";
const PLACE = `(?:${SEAT}|shops?|market|supermarket|car|van|taxi|bus|bath|shower|garden|toilet|stairs)`;
const PASSING = [
  // "He sleeps fine" and "stairs OK". Whoever answers "sleeping well", and no more, wants that.
  /\b(?:sleeps|sleeping|slept|i sleep|walks|walking|eats|works?|working) (?:fine|well|ok|okay|alright|all right|like a)\b/g,
  /^(?:\w+ ){0,3}\w+s (?:fine|ok|okay|no bother|no problem)$/g,
  /\b(?:neighbou?rs?|friend|lady|man|woman|people|family|girl|boy) (?:from|on) (?:the )?(?:\w+ )?floor\b/g,
  /\b(?:the|a|an|my|our|his|her) (?:\w+ )?(?:shop|store|office|school|hospital|place|warehouse|factory|library|cafe|pub|garage|bank|depot|yard|site) where (?:i|he|she|we) (?:still )?works?\b/g,
  // Where somebody is, and not what they do there.
  new RegExp(`\\b(?:sit|sits|sitting|sat|sleep|sleeps|sleeping|slept|doz\\w+|nap|naps|napping|wait|waits|waiting|natter\\w*|chat\\w*|liv\\w+|spend\\w*|spent|offer\\w*|bring\\w*|brought|puts?|putting) (?:\\w+ ){0,4}?(?:in|on|at|by|from|me|him|her|us|outside) (?:(?:the|a|an|my|his|her|our|their|that|this|old|same) ){0,2}(?:\\w+ )?${PLACE}\\b(?: downstairs)?`, "g"),
  /\b(?:drive|drives|drove|driving) (?:a|the) (?:\w+ )?(?:cab|taxi|van|lorry|bus|truck|coach|tractor|hgv)(?: for a living)?\b/g,
  /\b(?:bloke|man|woman|lady|girl|boy|neighbou?rs?|friend|people|flat|couple|(?:mr|mrs|miss|ms) \w+) (?:\w+ )?(?:up|down)stairs\b/g,
  new RegExp(`\\b(?:slip\\w*|slid|fell|fallen|tripp\\w*|(?:went|goes|gone) (?:over|down)) (?:\\w+ ){0,4}?(?:in|on|at|by|off|getting|over|down) (?:\\w+ ){0,4}?${PLACE}\\b`, "g"),
  // Who says it: "a man at the bus stop told me", "the lady up our street".
  new RegExp(`\\b${WHO_SAYS} (?:(?:from|just) )?(?:(?:up|down|across|along|over|round|in|on|at|from) )(?:the|my|our|this|that) (?:\\w+ )?(?:road|street|lane|hill|way|corner|village|estate|block|bus|bus stop|train|station|shops?|market|supermarket)\\b`, "g"),
  // Where somebody sleeps now, mostly because of the stairs.
  new RegExp(`\\b(?:been|is|are|was|now|hes|shes|im|he|she) (?:now |been )?sleep(?:s|ing)? (?:\\w+ )?(?:in|on) (?:the|a|his|her|my|our) (?:\\w+ )?(?:${SEAT}|dining room|living room|sitting room|front room|spare room|lounge|kitchen|parlou?r)\\b`, "g"),
  // What others do for them.
  /\b(?:they|he|she|we|i|who|somebody|someone) (?:\w+ )?(?:carry|carries|carried|bring|brings|brought|fetch|fetches|fetched|do|does|did|get|gets|got) (?:it|them|that|those|everything) for (?:me|him|her|us|them)\b/g,
  /\bstill (?:jumping|playing|dancing|running|riding|cycling|swimming|walking|climbing|skiing|golfing|bowling|gardening|digging)\b(?!.*\b(?:pain\w*|hurts?|but|sore|stiff\w*|struggl\w*|stick|frame)\b).*$/g,
  // Work and dates that have a night in them.
  /\b(?:work|works|worked|working|do|does|on) (?:\w+ )?(?:nights|night shifts?)\b|\b(?:last|the other|opening|first|monday|tuesday|wednesday|thursday|friday|saturday|sunday) nights?\b|\bnights? (?:shifts?|school|classes|nurse|bus)\b|\b(?:at|in|down) (?:\w+ ){1,3}every night\b|\bon (?:the|a|my|our) (?!(?:\w+ )?(?:loo|toilet|commode|floor)\b)(?:\w+ ){1,2}every night\b|\b\w+ hours? nights?\b/g,
  /\bstep by step\b/g,
  // What works well, what was never a trouble, and what they don't want. "I want to walk easily" is a wish.
  /^(?!.*\b(?:want\w*|wanna|wish|hope|hoping|again|miss|missing|goal|struggl\w*|could|cant|cannot|(?:like|love|able|need|have|try|trying|used) to|with no|without)\b)(?:\w+ ){1,8}(?:no problem|no bother|no trouble|no issue|(?<=\b(?:i|we|he|she|they|you|mum|mam|mom|dad|husband|wife) (?:\w+ ){1,7})easily)\b(?! (?:with|\w+ing)\b)/g,
  /\b(?:dont|doesnt|didnt|do not|does not|did not|not|never|no) (?:\w+ ){0,2}?(?:trouble|problems?|bother|bothered|issues?|difficulty|difficulties)\b.*$/g,
  /\b(?:dont|doesnt|didnt|do not|does not|did not|isnt|not|never) (?:really |even |actually |that |much |all that )?(?:hurt|hurts|hurting|ache|sore|painful|miss|care|bother|mind)\b.*$/g,
  /\b(?:dont|doesnt|didnt|wouldnt|would not|do not|does not|did not|not|never|arent|isnt) (?:really |even )?(?:want|wanting|need|needing|like|liked|looking|asking|trying|expecting|fancy|bothered) (?:to|for|about)\b(?! be (?:without|(?:a |such a )?burd))(?!(?<= want to) (?:be on|use|need|have|carry) (?:a|the|my|his|her) (?:\w+ )?(?:stick|cane|crutches|frame|walker|rollator)\b).*$/g,
  /(?<!\b(?:if|when|until|till|so|that|whether|hope|hoping|wish|once|be|not) )\b(?:im|i am|were|we are|hes|he is|shes|she is|theyre|they are|(?:i|he|she) was) (?:still |now |just |also )?able to\b(?!.*\b(?:but|only|barely|hardly)\b).*$/g,
  /(?<!\b(?:if|when|until|till|so|that|whether|hope|hoping|wish|once|how) )\b(?:i|we|he|she|they) (?:(?:can|do|does|still|just|always|usually) )*manages? to\b(?!.*\b(?:but|only|barely|hardly|holding|one at a time)\b).*$/g,
  /(?<!\b(?:if|when|until|till|so|that|whether|hope|hoping|wish|once|how) )\b(?:i|we|he|she|they) can (?:still )?(?:(?!(?:but|only|barely|hardly|if)\b)\w+ ){1,8}?(?:fine|ok|okay|alright|all right|well enough)$/g,
  /\bnever (?:really |ever |much )?(?:liked|enjoyed|cared for|fancied|been (?:one for|keen|a fan|into|much of|interested))\b.*$/g,
  /(?<!\b(?:to|and|just|would|be|finally|id) )\b(?:have|has|had|feel|feels|theres|there is|got) (?:absolutely |really |almost |hardly any )?no pain\b/g,
  /\b(?:hated|will not miss|wont miss|not (?:\w+ ){1,3}miss)\b.*$/g,
  /^.*\b(?:is|are|was|were|im|s|its|theyre) (?:perfectly |absolutely |quite |all |still |just )?(?:fine|ok|okay|grand|alright|all right|no bother|no problem|no trouble|easy|easier)\b/g,
  // "I can already climb stairs, but I can't kneel."
  /\b(?:i|we|he|she|they) (?:can already|already can) (?:climb|kneel|walk|stand|sleep|wash|dress|shop|do|manage|get|put|drive|garden|dance|swim|cook|sit|use|go)\b(?!.*\b(?:but|only|just|barely|hardly|if|when|with|pain\w*|slowly|stuck|one at a time)\b).*$/g,
  /(?<!\b(?:can|could|will|would) )\b(?:i|he|she|we|they|who|mum|mom|dad|husband|wife|brother|sister|friend|neighbour|neighbor|uncle|aunt\w*) (?:can |could |does |do )?still (?:can |could )?(?:(?:go|goes|do|does|play|plays|walk|walks|drive|drives|swim|swims|work|works|run|runs|cycle|cycles|dance|dances|ride|rides|cook|cooks|manage|manages|garden|gardens|get|gets)\b)(?! (?:pain|stiff|sore|stuck|cramp\w*|a lot)\b).*$/g,
  /^(?:i|he|she|we) (?:still )?(?:do|does) (?:all |most of )?(?:the|my own|my|his own|her own) (?:own )?(?:cooking|cleaning|housework|shopping|washing|ironing|driving)$/g,
  /\b(?:he|she|they|who|mum|mom|mam|dad|husband|wife|partner|daughter|son|sister|brother|friend|neighbou?r|carer|cleaner|in law) (?:does|do|did|doing|is doing) (?:all |most )?(?:of )?(?:the|my|his|her|our) (?:\w+ )?(?:cooking|cleaning|housework|shopping|washing up|washing|ironing|driving|garden|commode)\b/g,
  // What somebody bought or sold, a cruise that somebody else was on, and somebody else at the wheel.
  /\b(?:bought|sold)\b.*$/g,
  /\b(?:she|he|they|she s|he s|shes|hes|theyve) (?:has |have )?(?:been|went|gone) on (?:a|an|her|his|their)\b.*$/g,
  /\b(?:drives?|drove|driving) (?:me|us|him|her|them|over|round|past)\b.*$/g,
  // Somebody who is back on their feet: "she's back at Zumba", "he was up a ladder by Easter".
  /\b(?:hes|shes|he is|she is|he was|she was|he s|she s|they were|theyre) (?:already |now |all |well )?back (?:at|on|to|in|doing|playing|walking|running|dancing|driving)\b(?! (?:the list|hospital|bed|pain|tablets|painkillers|square)).*$/g,
  /\b(?:was|were) (?:up|back|out|walking|dancing|running|playing|driving|on) .*\b(?:by|within|after|in|at) (?:easter|christmas|spring|summer|autumn|\w+ (?:weeks|months)|no time)\b.*$/g,
  /\boutside (?:the |a |our )?(?:\w+ )?(?:shops?|supermarket|lidl|aldi|tesco|asda|sainsburys|morrisons|spar|chemist|cafe|pub|bank)\b|\b(?:tesco|asda|sainsburys|grocery|shopping|supermarket) (?:order|delivery|van|app)\b/g,
  // What brought it on: "I was walking the dog when it went", "an old running injury", "did it skiing", "too much football", "squash wrecked my hips", "wear and tear".
  /^(?:(?:and|so) )?(?:i|we|he|she) (?:was|were) (?:\w+ )?\w{2,}ing\b(?: (?!(?:when|but)\b)\w+){0,8}(?= when (?:it|i|my|the|his|her|he|she|something|suddenly)\b)/g,
  /(?<!\b(?:miss|misses|missed|love|loved|like|happy|happier|happiest|best|better|remember|remembers|back|days|than|time|life) )\b(?:when|while|as) (?:i|we|he|she) (?:was|were) (?:\w+ )?\w{2,}ing\b.*$/g,
  /\b(?:(?!(?:after|since|before|from|following|despite)\b)\w+ ){0,2}(?:injury|injuries|accident|crash)\b/g,
  /^(?:(?:just|its|from|after) )*(?:too much|(?:\d+ )?years of|a lifetime of|a life of) (?!pain|trouble|for\b|to\b)(?!.*\b(?:want|again|cant|cannot|miss|love|able|hurts?|pain\w*|struggl\w*|hard|difficult|stop|give)\b).*$/g,
  /(?<!\b(?:will|would|does|do|it|can|could|may|might|not|they) )\b(?:did|done|hurt|injured|twisted|tore|damaged|bust|busted|broke|knackered|buggered|smashed) (?:it|them|(?:(?:my|me|his|her|the|both) )+(?:\w+ )?(?:knees?|hips?|legs?|joints?|ankle|back)) (?:\w+ ){0,2}?\w{3,}ing\b.*$/g,
  /^(?!.*\b(?:want|again|like to|love to|hope|cant|back|miss)\b).*\b(?:ruined|wrecked|destroyed|finished|knackered|buggered|did for|wore out|did (?:this|it) to|caused) (?:it|this|me$|him$|her$|(?:(?:my|me|his|her|both|the) )+(?:\w+ )?(?:knees?|hips?|joints?)\b)/g,
  /\b(?:fell|fallen|came|knocked|thrown|kicked) (?:me |him |her )?off (?:my|a|an|the|his|her|our) (?!.*\b(?:want|again|like to|love to|hope|cant|back|miss)\b).*$/g,
  /^(?:(?:just|its|only|due to|from|normal|general|plain|years of|a bit of|a lot of) )*wear$|^tear$/g,
  // An age, where somebody writes from, and sayings: "pushing eighty", "jump the queue", "I can't stand hospitals".
  /\b(?:pushing|hitting|going on|approaching|nearing) (?:\d\d|fifty|sixty|seventy|eighty|ninety)\b/g,
  /^(?:(?:im|i am|we are|just) )?(?:visiting|writing|over|here) from\b.*$/g,
  /\b(?:sail\w* through\b.*|(?:jump|skip|beat)\w* the queue|play\w* (?:it safe|up(?! front)|the (?:percentages|odds|waiting game|long game))|stand\w* by (?:me|him|her|you)|climb\w* the walls(?! (?:of|at|in)\b)|danc\w* a?round (?:it|that|the (?:question|subject|issue))|swim\w* in (?:paperwork|debt)|fish\w* for (?:answers|information|compliments)|walk\w* (?:on eggshells|out on|all over)|jump\w* through hoops|kick\w* (?:the bucket|myself|the habit))\b/g,
  /\b(?:cant|cannot|couldnt) stand (?:my|hospitals?|doctors?|surgeons?|needles?|injections?|blood|people|him|her|them|it|the (?:thought|idea|sight|smell|noise|waiting|pain|food|surgeon|doctor))\b.*$/g,
  // "He'd kill me if he knew" is said in fun. "The operation would kill me" is not.
  /\b(?:hed|shed|theyd|hell|shell|theyll|(?:he|she|they|mum|mam|mom|dad|(?:my|our|the|his|her) (?:wife|husband|missus|daughter|son|sister|brother|boss|doctor|surgeon|physio)) (?:would|will|is going to|s going to)) (?:\w+ )?(?:kill|murder|shoot|strangle) (?:me|us)\b.*$/g,
  // What others told them to do, and "I regret to say".
  /\b(?:told|tells|tell|advised|advises|ordered|encouraged|encourages) (?:me|us|him|her) to (?!(?:stop|give|quit|forget|never|not|avoid|leave|wait|write|say|put|type|ask)\b).*$/g,
  // What a page or an AI does: "which AI do you run on", "who trains it", "do you work for the hospital".
  /\b(?:you|it|this|that|page|site|website|app|thing|one) (?:\w+ )?runs? on(?:$| (?:(?:an?|the|some) )?(?:ai|\w*gpt\w*|claude|gemini|llama|mistral|copilot|openai|google|cloudflare|amazon|batter(?:y|ies))\b.*$)|\b(?:what|which) (?:ai|model|llm|language model|chat ?bot|bot)\b.*$|\bwho (?:trains|trained|runs|ran|built|made|makes) (?:it|you|this|that)\b.*$/g,
  /\b(?:do|did|are|dont|who|whom) (?:(?:do|are|did) )?you (?:\w+ )?work(?:ing)? (?:for|with|at|here|there|together|weekends|nights)\b.*$/g,
  /\b(?:regrets?|sorry|afraid) to (?:say|tell|inform|report|admit)\b/g,
  // What they did for a living once.
  /\bused to work (?:in|at|as|for|on|with)\b.*$/g,
  /\bworked (?:as|in|at|for|on|with)\b.*$/g,
  // A death, or something dead. Whether one dies of the operation is another question.
  /^.*\b(?:died|passed away|passed on|has died|have died)\b(?! (?:of|from|during|on|under|after|in) (?:\w+ )?(?:operation|op|surgery|anaesthetic|anesthetic|table|theatre|hospital)\b).*$/g,
  /\bhad an? (?:\w+ )?(?:cousin|friend|uncle|aunt|auntie|brother|sister|mate|neighbou?r|colleague) (?:who )?(?:die|died|dies)\b.*$/g,
  /\bmy late (?:husband|wife|mother|father|mum|mom|dad|brother|sister)\b/g,
  // What somebody never was, or doesn't care for: "I'm no swimmer", "not golf", "not fussed about the gym".
  /\b(?:no|not (?:a|an|much of a)|never (?:a|an|much of a)) (?:\w+ )?(?:swimmer|dancer|golfer|gardener|runner|walker|climber|cyclist|skier|footballer|cook|driver|traveller|athlete)\b.*$/g,
  /^not (?:the |for |about )?(?:golf|dancing|running|skiing|jogging|swimming|football|tennis|cycling|marathons?|sports?|the gym)\b.*$/g,
  /\bnot (?:that |very |really |much |overly )?(?:fussed|interested|keen|fond)\b.*$/g,
  /^(?:(?:and|but) )?(?:i|he|she|we) (?:dont|doesnt|never) (?:garden|cook|drive|swim|dance|run|cycle|ski|golf|shop|jog|hike)$/g,
  // Autumn, a way by car, and a nose.
  /\bfalls? ago\b|\b(?:\w+ ){0,2}(?:hours?|minutes?|mins?|miles?|long|short) drive\b|\b(?:its|nose|stomach|tummy|eyes?|engine|tap|water|clock|time) (?:is |was |keeps )?running\b|\bnot when .*$/g,
  /\bstill in (?:the|a) (?!(?:bed|hospital|wheelchair|chair)\b)\w+/g,
].map(long);
// "I can't sit in the car" is a trouble, and "I want to sleep in a bed" a wish.
const MATTERS = /\b(?:cant|cannot|can not|couldnt|unable|want|wants|wish|hope|love to|like to|again|without|struggl\w*|miss|missing|goal|hard|difficult|hurts?|pain\w*|get|gets|getting)\b/;
const ONLY_IN_PASSING = 7; // the patterns before this one leave what matters alone

// Somebody does something or something is: "a girl pulled out in front of a bus", "I take the minibus". "The stairs at home" tells nothing.
const TELLS = long(/\b(?:i|we|he|she|they|it|you|there|who|im|ive|hes|shes|its|theres|theyre|weve|theyve|is|are|was|were|has|had|have|does|did|says|said|tells|told|say|think|thinks|comes|came|goes|went|lives|takes|took|gets|got|makes|made|puts|sells|sits|sat|stands|stood|works|wants|uses|\w{3,}ed)\b|\b(?:son|daughter|friend|mate|pal|neighbou?r|boss|colleague|cousin|grandson|granddaughter) \w+s\b/);
// A wish, a trouble, a fear or a question. Then the bus is not only a place.
const SIGN = long(new RegExp(`\\b(?:${[
  "want\\w*|wanna|supposed to|mean to|meant to|intends? to|due to|booked|planning|(?:im|i am|we are|hes|shes) (?:\\w+ )?(?:going to|gonna)(?! (?:the|a|an|my|our|his|her|be|have|get|see|need|find|miss)\\b)|fingers crossed|(?:it|that) was (?:\\w+ ){1,3}for me|wish\\w*|hop(?:e|es|ing)|like to|love to|would|id|hed|shed|wed|dream\\w*|miss|misses|missing|longs?|longing|rather|looking forward|prefer|must|need\\w*|let me|so (?:i|he|she|we|they) can",
  "again|back|able|without|on (?:my|his|her) own|by (?:my|him|her)self|alone|myself|properly|finally|proper",
  "cant|cannot|can not|couldnt|could not|wont|dont|doesnt|didnt|not|no(?! (?:computer|internet|email|phone)\\b)|never|no longer|nor|hardly|barely|scarcely|nothing|nobody|isnt|wasnt|hasnt|havent|hadnt|arent|canna|cannae",
  // What they love to do, and what they do every week: they do not want to lose it.
  "live for|lives for|passion\\w*|lov(?:e|es|ed) (?!to hear|from)|enjoy\\w*|everything to (?:me|him|her)|hobb(?:y|ies)|keen|(?:i|we) (?:\\w+ ){1,8}?(?:a lot|every|each|once a|twice a|times a|(?:on )?(?:mon|tues|wednes|thurs|fri|satur|sun)days)",
  "goals?|aims?|matters?|important|priority|bucket list|main thing|biggest|greatest|enem(?:y|ies)|challeng\\w*|battle|torture|hell|impossible|tricky|scary|dangerous|frustrat\\w*|humiliat\\w*",
  "struggl\\w*|hard|harder|hardest|tough\\w*|trouble|difficult\\w*|hurts?|hurting|pain\\w*|sore|ache\\w*|aching|agony|kill\\w*|murder|worst|worse|nightmare|dread\\w*|hat(?:e|es|ing)|stuck|stiff\\w*|swell\\w*|swollen|limp\\w*|hobbl\\w*|bad|terrible|awful|horrible|embarrass\\w*|ashamed|afraid|scared|terrified|asleep|awake|frighten\\w*|worr\\w*|fear\\w*|careful\\w*|tired|exhaust\\w*",
  "(?<!\\b(?:bus|tram|train|next|last|first) )stopp?\\w*|gave up|given up|giving up|giv(?:e|es) up|used to|only|nearly|almost|last time|slow\\w*|too|half ?way|minutes?|hours?|forever|ages|twice|three times|every time|each time|one at a time|sideways|backwards?|bottom|crawl\\w*|haul\\w*|drag\\w*|cling\\w*|hang(?:ing)? on|hold(?:ing)? (?:on|onto)|hands and knees|stick|crutch\\w*|frame|rail|wheelchair|help\\w*|since|until|till|til|ha(?:d|ve|s) to|a lot of|lots of|all day|all night|(?:whole|full) (?:day|night|shift)|steep|far|heavy|high|low|long|old type|for a living|waiting|loves?|tries|trying|tried|carefully",
  "can|could|will|how|when|where|what|which|if|whether|may|might|should",
  "\\d+ (?:steps|stairs|flights|floors)|(?:walk|swim|danc|cycl|play|work|jump|climb|hik|us|do|march|visit|garden)\\w*ed (?:\\w+ ){0,8}?every|(?:went|swam|ran|rode|did|sang|bowled) (?:\\w+ ){0,8}?every|its (?:just |only )?(?:the|\\w+ing)|(?:thing|trouble|problem|bit) is|thats the (?:thing|trouble|problem|bit|one)", // "it's getting up them steps"
].join("|")})\\b`));

// What the person whom they ask for does every week matters to them: "he prays five times a day".
const REGULARLY = /\b(?:a lot|every|each|once a|twice a|times a|(?:mon|tues|wednes|thurs|fri|satur|sun)days)\b/;

const FEW = 5; // words. So short a message is an answer: "stairs beat me", "I love my garden"

/** Reads the same long text only once in a row: the clauses of a sentence all ask for the same sentence. */
export function once(read) {
  let last = null, found;
  return (text) => {
    if (text !== last) [last, found] = [text, read(text)];
    return found;
  };
}
// "I can wash and dress" says what still works. "So I can wash", "if I can" and "can I" don't.
const STILL_WORKS = /(?<!\b(?:so|that|if|when|until|till|what|where|how|whether|before|hope|wish|think|only) )\b(?:i|he|she|we) can (?=[a-z]+)/g;
const hasSign = once((sentence) => SIGN.test(sentence.replace(STILL_WORKS, "i "))), isShort = once((all) => all.split(" ").length <= FEW);

/**
 * Whether a folded clause only tells what is or was, in a sentence without a wish or a trouble: "I take the minibus to
 * the end point".
 *
 * :param sentence: the sentence it stands in, folded
 * :param all: the whole message, folded
 * :param isForThem: whether the message is about somebody else, so that "he" is whoever has the bad knee
 */
export const isOnlyTold = (clause, sentence, all = sentence, isForThem = false) => TELLS.test(clause) && !hasSign(sentence) && !(isForThem && REGULARLY.test(sentence)) && !isShort(all);

const GOES_WELL = /\b(?:i|we|he|she|they) (?:can|could|still)\b(?!['’])(?:(?!\bbut\b|\bcan['’]?t\b|\bcannot\b)[^.;:!?])*?\bno (?:problem|bother|trouble|issue)s?\b(?! (?:with|to)\b)/i;
/** What a sentence says goes well, or "": "I can stand and do the ironing, no bother". */
export const goesWell = once((sentence) => GOES_WELL.exec(sentence)?.[0] ?? "");

/** A folded clause without what it tells in passing. Whoever answers "sitting on the low chairs at school", and no more, means the chairs. */
export function withoutPassing(clause, isAnswer = false) {
  return PASSING.reduce((left, find, i) => (i < ONLY_IN_PASSING && (isAnswer || MATTERS.test(left)) ? left : left.replace(find, " ")), clause).replace(/ +/g, " ").trim();
}
