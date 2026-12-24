// Matches everyday words to the questions the NHS asked, without AI. The English words come
// from the catalogue. This file adds the company they must keep: "again" is about a second
// operation only next to an operation, and "blood" is not about bleeding in "blood clot".
// other-languages.js has fewer words, for nine more languages.

import { desksFor, isAsked, isJust, knownAsks, learnAsks, onlyAsks, partFor } from "./asks.js";
import { isOnlyTheChoice } from "./background.js";
import { HAN } from "./phrases.js";
import { tellsOfAJob } from "./jobs.js";
import { languageOf, languagesOf } from "./language.js";
import { OTHER_LANGUAGES } from "./other-languages.js";
import { clauses, contentWords, fold, withoutOpening } from "./quotes.js";
import { withoutSlips } from "./slips.js";
import { isOnlyTold, withoutPassing } from "./telling.js";
import { learnTopics, topicsIn } from "./topics.js";
import { isAnAnswer, nearestToAWish } from "./wishes.js";

const sentenceAround = (text, { start, end }) => `${/[^.!?\n]*$/.exec(text.slice(0, start))[0]}${text.slice(start, end)}${/^[^.!?\n]*\??/.exec(text.slice(end))[0]}`.trim();
const suffixOf = (id) => id.slice(id.indexOf("-") + 1);
/** What people could do, without how hard it was: "could kneel down and get up again". */
export const inShort = ({ can }) => can.replace(/ (?:easily or )?with (?:little or no|a little) difficulty$/, "");
const phrase = (word) => new RegExp(`(?<![a-z0-9])${fold(word).text.replace(/ /g, "\\s+")}(?![a-z0-9])`);

// More ways to say the same thing than the catalogue lists.
const MORE = {
  kneel: ["on my knees", "hands and knees", "down on one knee"],
  pain: ["painkiller", "painkillers", "throbbing", "pain free"],
  night: ["sleepless", "good night s rest"],
  wash: ["wash myself", "clean myself"],
  stand: ["armchair", "settee", "out of a chair", "out of my chair", "rise from"],
  walk: ["wander", "on my feet", "walk far", "go far", "get far", "walker", "footpath", "postbox", "post box", "get about", "getting about", "out and about", "round the block", "a mile", "miles"],
  limp: ["limps", "waddle", "hobbles", "crutch", "crutches", "walking stick", "walking sticks", "zimmer", "rollator"],
  work: ["chores", "vacuum", "ironing", "decorating", "back to work", "my work", "cook"],
  giveway: ["gave way", "lets me down", "let me down", "collapse", "falls"],
  shop: ["grocery", "food shopping", "shops"],
  stairs: ["staircase", "stairwell", "step", "basement", "cellar", "attic"],
  socks: ["put my shoes on", "toenail", "boots"],
  sudden: ["stabs", "stab", "jolt", "jolts", "sudden pain", "sudden pains", "sharp pain", "sharp pains"],
  urine: ["pass water", "passing water", "urinate", "urinating", "urination"],
  readmitted: ["back into hospital"],
  again: ["another replacement", "operated on again", "operation again"],
};

// How people tell it when they use none of these words. It counts only in what visitors say of themselves: they see
// what was heard, and take it off with a tap. Nobody sees what a request from another website was taken for.
const PLACES = "(?:road|street|lane|block|park|lake|village|prom|promenade|pier|beach|bank|hill|hills|fields?|corridor|path|track|drive|mall|corner|mailbox|letterbox|post office|bus stop|gate|front|town|allotment)";
const OTHERWISE = {
  kneel: /\b(?:namaz|salah|sajda\w*|sujood|sujud|prostrat(?:e my|e him|e her|ing|ion)\w*|genuflect\w*|all fours|weed (?:my|the|our|his|her)|(?:down|up|off) (?:\w+ ){0,3}(?:carpet|rug|mat|lawn|grass)|(?:the|my|our|do|doing) weeds|tiling|(?:lay|laying|fit|fitting) (?:\w+ )?(?:floors?|flooring|carpets?|tiles))\b|\b(?:sit|sitting|get|getting|down|play|playing|crawl\w*) (?:\w+ ){0,3}?on (?:the )?(?:floor|carpet|rug|mat|grass|lawn)\b|\b(?:get|getting|down|up|off) (?:\w+ ){0,3}ground\b|\bget(?:ting)? back up\b(?! (?:on|onto|into|the|there|to)\b)/,
  pain: /\bwhy (?:it|they) hurts?\b|\b(?:knees?|hips?|legs?|it) (?:is|are|be) (?:worrying|paining|troubling|disturbing) (?:me|him|her)\b|\bpaining\b|\bwithout (?:\w+ ){0,2}(?:pain|hurting|agony|wincing)\b|\bin (?:\w+ ){0,2}(?:pain|agony)\b|\b(?:on|living on|full of|popping|eating) (?:\w+ ){0,3}(?:co ?codamol|paracetamol|ibuprofen|tramadol|codeine|naproxen|oxycodone|tylenol|advil|painkillers)\b/,
  night: /\b(?:lie|lying|lay|laying|turn|turning|roll|rolling) (?:\w+ ){0,2}?(?:(?:on|onto) (?:my|his|her|either|that|the) (?:\w+ )?side|over in bed)\b|\b(?:sleeps|insomnia|kip|nod off)\b|\b(?:not|hasnt|havent|barely|hardly|never) (?:\w+ ){0,2}slept\b|\bslept (?:badly|through|in (?:my|his|her|our) (?:own )?bed)\b|\b(?:up|awake) half the night\b/,
  wash: /\b(?:bathtub|the tub|wet room|washes|have a (?:good |long |hot )?soak|(?:in|into|out of|over) the tub)\b/,
  transport: /\b(?:(?:get|getting|hop|hopping) (?:on|off|on and off) (?:the )?(?:number |no )?\d+[a-z]?|tube|trams?|underground|subway|metro|cab|minibus|passenger seat|(?:climb\w*|get\w*|haul\w*|clamber\w*) (?:\w+ ){0,3}(?:in|into|out of|down from) (?:(?:my|his|her|the|a) )?(?:\w+ )?(?:truck|van|lorry|pick ?up|ute|jeep|combine|tractor)|to board|boarding|alight\w*|matatu|okada|rickshaw|trains|buses)\b/,
  walk: new RegExp(`\\b(?:camino|pilgrimage|coast(?:al)? path|pennine way|walking frame|keep(?:ing)? up(?! with (?:the )?(?:payments?|bills?|housework|exercises?|jobs?))|on foot|fells|the fell|munros?|trek\\w*|tramping|trails?|(?:\\w+day )?walkers|walked (?:\\w+ ){0,5}(?:every|each)|every \\w+ (?:\\w+ ){0,3}walked|ramblers?|(?:up|climb\\w*) (?:\\w+ )?(?:ski?dd?aw|snowdon|helvellyn|scafell|kinder|ben \\w+|pen y \\w+|sri pada|the (?:mountains?|munros?))|uphill|downhill|hill ?walk\\w*|to march (?:on|with|in|past|again|at)|two feet|own steam|(?:18|9|nine|eighteen) holes|(?:no|without (?:\\w+ ){0,3}) ?(?:scooter|wheelchair|buggy|trolley))\\b|\\bclimb\\w* (?:\\w+ ){0,3}(?:hills?|temple|fells?|peak)\\b|(?<!\\b(?:steps?|stairs|flights?) )\\b(?:get|getting|go|going|make it|manage|managing|pop|popping|up|down|along|across|end of|far as|back from) (?:\\w+ ){0,3}?(?:the|my|our) (?:\\w+ )?${PLACES}\\b|\\b(?:get|getting|make it|walk\\w*) (?:\\w+ ){0,2}?to the (?:toilet|loo|commode|bathroom)\\b|\\bby foot\\b|\\bdogs? (?:\\w+ ){0,5}(?:lead|leash|fat|walkies|walked)\\b|\\b(?:push\\w* (?:\\w+ )?in|out of) (?:a |the |this |my |his |her )?wheelchair\\b|\\b(?:im|am|hes|shes|is|been|ended up|now) (?:now |stuck )?in a wheelchair\\b|\\b(?:cant|cannot|couldnt|unable to|not able to|no longer|stopped) (?:\\w+ )?(?:go|going|come|coming) (?:out|down|round|around|over|across|to (?!(?:the |her |his |my |our )?(?:stairs|sleep|bed|bathroom|toilet|loo|choir|bingo|church|chapel|mass|club|pub|temple|mosque|work|school|yoga|golf|class\\w*|matches|games|concerts|dances)\\b)\\w+)\\b(?! (?:of|on|the stairs|stairs)\\b)|\\bget(?:ting)? to (?:the |my )?\\w+ (?:on (?:my|his|her) own|by (?:my|him|her)self)\\b`),
  stand: /\b(?:gets|got|straighten\w*|helped|haul\w*|heav\w*|lever\w*|push\w*) (?:(?:me|him|her|my|him|your|them)\w* )?up\b(?! (?:the|a|them|those|these|that|to|with|on|in|at|for|by|and (?:walk|go)|\d)\b)|\b(?:off|on and off|up from) (?:the|a|my) (?:\w+ )?(?:toilet|loo|commode|pew|bench|seat)\b/,
  limp: /\bwalk (?:normal|normally|straight|like (?:a )?normal\w*)\b|\bwithout (?:\w+ ){0,3}(?:sticks?|canes?|crutch(?:es)?|frame|walker|rollator)\b|\b(?:walk\w*|round|about|waddl\w*) (?:\w+ ){0,4}?like (?:a|an|my) (?:\w+ )?(?:penguin|duck|crab|cowboy|drunk\w*|pirate|robot|zombie|gran\w*|old \w+)\b/,
  work: /\b(?:off work|(?:keep|keep on|carry on|go on|continue|still be|stop) working|continue to work|stay (?:at|in) work|keep (?:my|his|her) job|self employed|for a living|my shifts?|(?:whole|full|double|long|\w+ hour) shifts?|(?:weeks|months|time) off|mow|mowing|shovel\w*|gutters|(?:the|his|her|my|own|own the|put the) bins|jobs (?:waiting|to do|need\w*)|my round|the till|(?:do|doing|to|at|with|manage) (?:the )?milking|lambing|tiling|plastering|roofing|cutting (?:the |my )?(?:vegetables|veg|grass|hedges?|turf)|how long (?:\w+ ){1,3}(?:be )?off(?: for| work)?$|mop|mopping|sweeping|washing up|do the dishes|do all (?:the )?works?|look after (?:my|the) (?:goats|cows|sheep|cattle|hens|chickens|pigs|horses|animals|farm|shop|stall)|back on the (?:boat|farm|site|tools|job)|will milk|^milking$|hang(?:ing)? (?:out )?the washing|at the (?:stove|sink|cooker)|(?:make|change|making|changing) the beds?)\b/,
  giveway: /\b(?:goes|going|went|go) (?:on me|from under|out from under)\b|\b(?:knee|hip|leg|joint|it) (?:\w+ ){0,2}?(?:packs? (?:in|up)|gives? out|gave out|giving out|lets go|locks?|locking|locked)\b|\b(?:cant|wont|cannot|canna|cannae|doesnt|not) (?:\w+ )?hold (?:me|him|her)\b|\b(?:unsteady|balance|wobbles?|wobbling|topple|toppling)\b|\b(?:keeps?|kept|scared of|afraid of|frightened of|fear of|worried about) (?:\w+ )?(?:falling|tripping|stumbling|going (?:over|down)(?! (?:it|this|that|the|and)\b))\b|\bbeen down (?:\w+ ){1,2}times\b|\bdown (?:she|he|i) (?:goes|go|went)\b|\b(?:it|knee|hip|leg|thing) went (?:again|on me|from under)\b|\bif (?:he|she|i) (?:goes|go) (?:down|over)\b|\b(?:catch|steady) (?:my|him|her)self\b/,
  shop: /\b(?:aldi|lidl|tesco\w*|asda|sainsbur\w*|morrisons|waitrose|walmart|costco|kroger|publix|woolworths|woolies|coles|the messages|do a big shop|corner shop|high street|carry\w* (?:\w+ ){0,3}(?:bags|shopping|groceries|vegetables|veg|messages))\b/,
  stairs: /\b(?:kerbs?|curbs?|escalators?|banisters?|bannisters?|up to bed|(?:first|second|third|fourth|1st|2nd|3rd|4th|top) floor|(?:two|three|four|2|3|4) up|climb\w* (?:up )?to the|up and down with)\b/,
  socks: /\b(?:trousers|underwear|knickers|underpants|shoelaces?|slippers on|toe nails?|(?:reach|touch|see|get to|cut) my (?:feet|toes|nails)|dress (?:my|him|her)self)\b/,
  sudden: /\b(?:electric shocks?|twinges?|catches me|jabs?|jabbing|like (?:a )?lightning)\b/,
  // The question compares with before. So "like myself" needs "again".
  better: /\b(?:feel|feeling|be|being) (?:\w+ )?(?:normal|human)\b|\bback to normal\b|\b(?:my|his|her) old self\b|\b(?:like me|myself|himself|herself) again\b|^everything (?:really|i suppose|please|again)$/,
  result: /\bregret(?:s|ted|ting)?\b/,
  wound: /\b(?:stuff|fluid|pus|yellow|leak\w*|ooz\w*|weep\w*|bleed\w*) (?:\w+ ){0,4}(?:dressing|bandage|wound|scar|cut)\b|\b(?:dressing|bandage|wound|scar|cut) (?:\w+ ){0,3}(?:leak\w*|ooz\w*|weep\w*|smells?|open(?:ed)? up)\b/,
  again: /\bwill (?:it|they|this) last\b|\b(?:go|gone|going|goes|went|been) back in(?:to theatre)? (?:twice|again|to fix)\b|\btook it out\b|\b(?:redone|redoing)\b|\bwear(?:s|ing)? out\b|\bcome loose\b|\bloosen\w*\b|\bdone (?:twice|again)\b/,
};

// Words that count only in some company (only), or not in some (not). In what visitors say of themselves some need
// more company (told). A weak word gives way to any other match in the same clause: "walk round the garden" is
// about walking.
const IN_CASE = /\b(?:im|den|dem|der|diesem|jedem|einem|jeden|keinen|diesen|einen|welchem) fall\b|\bfalls (?:ich|sie|er|es|man|wir|ihr|du|die|der|das|ein|eine|mein|meine|jemand|notig|etwas|nicht)\b/; // in German
const GETTING_UP = { only: /\b(?:up|out of|off|from|rise|rising|stand|standing) (?:\w+ ){0,4}?(?:chairs?|armchair|settee|sofa|couch|recliner)\b|\bstuck in (?:\w+ )?(?:chair|armchair|settee|sofa|couch|recliner)\b|\b(?:chairs?|armchair|settee|sofa|couch|recliner) (?:\w+ ){0,2}?(?:up|without)\b|^(?:(?:my|the|a|his|her|low|own|out|of|from|that|this|any) ){0,3}(?:chairs?|armchair|settee|sofa)$/, not: /\b(?:lift|lifts|lifted|lifting|carry|hoist\w*|help|helps|pull|pulls|get|gets) (?:him|her|them|(?:my|our|his|her|the) \w+) (?:\w+ ){0,4}(?:chairs?|armchair|settee|sofa)/ };
const COMPANY = {
  again: { only: /\b(?:operat\w*|surgery|replac\w*|theatre)(?: (?:on|all|over|the|my|it|up|done|through|once|a|same|knee|hip|for|this|that|yet|have|to|be|him|her|me))* again\b|\bagain (?:\w+ ){0,3}(?:operat|surg|replac|theatre)/ },
  chair: GETTING_UP, armchair: GETTING_UP, settee: GETTING_UP, sofa: GETTING_UP,
  // Which of two operations or hospitals is better is another question than how people feel.
  better: { weak: true, not: /better (?:off|not|to)|had better|know better|better than (?!(?:before|now|ever|expected|i|we|you|he|she|they|it|that)\b)|\bwhich (?:\w+ ){0,3}better|\b(?:robot\w*|keyhole|(?:un)?cement\w*|resurfacing|approach|implants?|surgeons?|hospitals?) (?:\w+ )?better/ },
  stockings: { not: /(?:compression|surgical|support|pressure|embolism|ted|flight) stockings/ },
  worth: { only: /(?!)/ },
  improve: { weak: true },
  improvement: { weak: true },
  happy: { weak: true, only: /happy with|happy about|be happy/ },
  success: { weak: true },
  knees: { only: /(?:on|onto|off|down on) (?:my |his |her |their |your |both |the )?knees\b(?! (?:god|that|they|the (?:good )?lord))/ },
  floor: { only: /(?:on|off|onto|to|from) the floor/, not: /\b(?:foot|leg|weight|toes) (?:\w+ )?(?:on|to) the floor|(?:shop|dance|ground|first|second|third|factory) floor/ },
  floors: { only: /\b(?:two|three|four|five|\d+|few|several|between|flights?|top|upper|up|down) (?:\w+ )?floors\b/ },
  garden: { weak: true, not: /garden cent(?:re|er)|beer garden|garden (?:chair|party)/ },
  pray: { not: /\b(?:i|we|they|you) (?:should |all |just |only |will |must )?pray\b(?! (?:on|at|five|5|standing|sitting|kneeling|properly))|pray (?:for|that|to|you|it)\b/ },
  golf: { weak: true, not: /golf club on/ },
  flight: { only: /\b(?:one|two|three|a|the|each|every|last|first|top|\d+) flights? (?:up|down|of)|flight of|(?:up|down) (?:a|one|the) flight/ },
  redo: { only: /redo (?:the |my |this |a |of )?(?:operation|op|surgery|knee|hip|joint|replacement)|^redo$|\b(?:need|have|a) (?:\w+ )?redo\b/ },
  job: { not: /(?:good|great|beautiful|lovely|nice|grand|bad|better|best|hip|knee|man|woman|person|big|hard|tough) job|job (?:lot|of it)/ },
  market: { not: /(?:sell|sells|selling|stall|materials|stock|job|labou?r|black|flea) (?:\w+ ){0,2}market|market (?:stall|day|trader|garden)/ },
  wake: { not: /\b(?:not|wont|never|dont|didnt) wake\b|wake up (?:after|from|at all|again|alive|in the middle|halfway)/ },
  walk: { not: /walk up (?:flat|apartment|building|no)\b|walk (?:me|us|him|her) through/ },
  scar: { weak: true, not: /show\w* (?:\w+ )?(?:the|her|his|my) scar/ },
  car: { only: /\b(?:get\w*|got|climb\w*|into|out|by|fold\w*|swing\w*|sit\w*|ride|riding|travel\w*|trips?|journeys?|long|hours?|minutes?|own) (?:\w+ ){0,4}car\b|\bcar (?:journey|trip|ride|seat|door|hurts?|is|without)|^(?:the |my )?car$/, not: /car (?:park|keys?|boot|insurance)|(?:wash|clean|fix|hire|hired|buy|bought|sold|sell) (?:the|my|his|a) (?:\w+ )?car/ },
  "on my feet": { not: /(?:im|i am|been) (?:\w+ )?on my feet/ },
  wash: { not: /\ba (?:bit of a )?wash\b|wash (?:the|my|his|her|our) (?:car|dishes|windows?|floors?|clothes|dog)/ },
  washing: { not: /washing (?:up|machine|line|day)|(?:the|hang\w*|his|our) washing\b/ },
  bath: { not: /bath ?time/ },
  cook: { not: /\b(?:our|the|a|good|my) cook\b|\bcook (?:comes|came|is|was|has|says|said)\b/, only: /\b(?:to|can|cant|cannot|could|couldnt|and|or|again|i) (?:\w+ )?cook\b|^cook\b/ },
  cleaning: { not: /cleaning (?:his|her|their) / },
  step: { not: /(?:next|first|small|big|baby|a|every) step\b|step (?:by|mum|mother|dad|father|son|daughter|children|sister|brother|back|in for)/ },
  "walking stick": { weak: true }, "walking sticks": { weak: true }, crutches: { weak: true }, crutch: { weak: true },
  grandchildren: { weak: true },
  grandkids: { weak: true },
  trust: { only: /trust (?:my|her|his|the knee|this|that|it|your)/ },
  fall: { not: new RegExp(`fall asleep|fall ill|\\b(?:after|since|the|this|last|next) (?:the |a |his |her |my |that )?fall\\b|${IN_CASE.source}`) },
  falls: { not: IN_CASE },
  falling: { not: /falling asleep/ },
  stick: { weak: true },
  cane: { weak: true },
  shops: { not: /\bonline\b/ },
  miles: { not: /\b(?:driv\w*|drove|commut\w*|liv\w*|by (?:car|bus|train)) (?:\w+ ){0,4}miles\b|\bmiles (?:away|from)\b/ },
  shop: { not: /\bonline\b|\b(?:charity|hospice|betting|chip|coffee|barbers?|corner|at the|at a) (?:\w+ )?shop\b|(?:work\w*|stand\w*|sit\w*|serv\w*|own|run|keep|open|have) (?:\w+ ){0,2}(?:in|at|a|the|my) (?:\w+ )?shop|shop (?:assistant|floor|keeper|window)|(?:ride|riding|cycl\w*|bike|drive|driving|scooter|bus|taxi) (?:\w+ ){0,3}to the shop/ },
  groceries: { not: /(?:bring|brings|get|gets|fetch|deliver\w*|carry) (?:him|her|them|me) (?:\w+ )?groceries/ },
  dog: { only: /walk|\bout\b/ },
  steps: { not: /(?:next|first|small|baby|my|daily) steps (?:a|per|today|yesterday)|(?:next|first|small|baby) steps|\b000 steps|steps (?:a|per|every|each) day/ },
  work: { not: /\bwork (?:(?:it |this |that )?out|nights)\b|\bsocial work|\b(?:out of|before|after|at) work\b(?= (?:when|at|on)\b|$)(?<!\b(?:back|be) at work)|\b(?:daughter|son|she|he|they) works?$|\bwork (?:the|a|an) (?!land|farm|fields?|allotment|garden|soil|night|full|whole|day|week|shift|till|bar|door|stall|market)\w+|(?:it|this|that|operation|surgery|knees?|hips?|legs?|they|one|anything|nothing) (?:\w+ )?work\b|\b(?:do|does|did) (?!i\b|we\b|you\b|he\b|she\b|mum\b|mom\b|dad\b|people\b|patients\b|(?:my|your|his|her|our|their) (?:(?:usual|normal|own|everyday|daily|regular|old) )?work\b)(?:\w+ ){1,4}work\b/ },
  drug: { only: /allerg|react|sick|side effect/ },
  reaction: { only: /allerg|drug|medicine|tablet|anaesthetic|anesthetic|to the/ },
  painkiller: { not: /allerg|react|sick/ },
  morphine: { only: /allerg|react|sick|side effect/ },
  blood: { not: /blood (?:clot|pressure|test|sugar|thinner)/, told: /\b(?:los\w+|loss|much|lots?|need\w*|given?|transfus\w*) (?:\w+ ){0,3}blood\b|blood (?:loss|transfusion|everywhere|coming|on|through)/ },
  allergic: { not: /allergic to (?:the |my |his |her )?(?:dogs?|cats?|horses?|nuts?|peanuts?|pollen|grass|dust|feathers?|wasps?|bees?|shellfish|eggs?|milk|hospitals?|exercise)\b/ },
  bed: { weak: true, not: /(?:in|into|out of|beside|by|next to|over|under|from) (?:\w+ )?bed/ },
  sleep: { not: /\b(?:put|puts|putting) (?:\w+ ){0,2}to sleep\b/ },
  night: { not: /(?:loo|toilet|commode|bathroom) (?:\w+ ){0,3}(?:at|in the|during the) night|going over it|in night|\b(?:work\w*|clean\w*|driv\w*|shifts?|guard\w*) (?:\w+ ){0,3}nights?\b|hospital|clock in the night|\bwards?\b|\ball night(?: \w+ing)?$/ }, // and not "afterwards"
  nights: { not: /hospital|\bwards?\b|some nights|\b(?:two|three|four|five|six|seven|ten|\d+) nights (?:in|at|run\w*|away|b|b and b|stay|half|full)\b|\bnights are\b/ },
  "get up": { not: /get up (?:(?:and|or) down )?(?:(?:the|them|those|these|that|my|our|a|an|this) )?(?:\w+ )?(?:stairs?|steps?|hills?|ladders?|bank|fell|mountain|street|road|tree|loft|there|flight)\b|get up (?:snowdon|helvellyn|scafell|kinder|skiddaw|ben \w+|pen y \w+)\b|get up (?:in|at|during|early|late|into|onto|to|\d)/ },
  toilet: { weak: true, only: /(?:off|from|onto|on|use|using|low) (?:\w+ ){0,2}toilet|^(?:the )?toilet|toilet (?:seat|without|alone|on my own|by)/ },
  pain: { weak: true, not: /pain in the (?:neck|backside|bum|arse|ass|butt|rear)|\bno pain no gain/ }, painful: { weak: true }, hurt: { weak: true }, hurts: { weak: true }, hurting: { weak: true },
  ache: { weak: true }, aching: { weak: true }, sore: { weak: true }, painkillers: { weak: true }, "pain free": { weak: true },
  sharp: { weak: true }, sudden: { weak: true },
};

// "My knees are killing me" tells how bad it is. It is about pain when nothing else is named.
const KILLING = /\b(?:knees?|hips?|legs?|it|they|this) (?:is|are|s) (?:\w+ )?(?:killing|murdering) (?:me|him|her)\b|\b(?:its|theyre) (?:killing|murdering) (?:me|him|her)\b/;
const ON_THE_WAY = new Set(["shop", "transport", "work"]);
const TO_WORK = /\b(?:to|from|before|after) (?:my )?work\b/; // "a ladder to do the gutters" is about work as well
// What people name in a story without wanting it: a bus, a shop, the first floor.
const IN_A_STORY = new Set(["kneel", "night", "wash", "transport", "walk", "stand", "work", "shop", "stairs", "socks"]);

// A pain somewhere else is not the joint's.
const PAINS = new Set(["pain", "sudden"]);
const ELSEWHERE = /\b(?:chest|heart|(?:my|her|his|the) back|back (?:pain|aches?|hurts?)|backache|neck|head|headaches?|shoulders?|stomach|tummy|arms?|hands?|wrists?)\b/;

// Nobody counted this here, in any language we know words of. In German "die" is only an article, "plane"
// a plan and "falls" an if, so that such words count where an English sentence would have them.
const DIE = /(?<=\b(?:to|could|can|might|may|would|should|i|you|he|she|they|we|it|people|patients|persons?|anyone|anybody|someone|somebody|ever|never|not|cant|dont|doesnt|didnt|did|does|do|many|women|men|mum|mom|dad|mother|father|husband|wife|who|often|or) )die\b|\bdie(?= (?:from|of|on|during|after|if|when|because|under|within|young|early|sooner|anyway|in (?:the |my |her |his |their )?(?:operation|surgery|hospital|theatre|sleep))\b|$)/;
const DYING = /\b(?:dies|dying(?! to\b)|died|deaths?|mortality|fatalit(?:y|ies)|(?<=\b(?:be|is|are|was|were|it|this|that) )fatal|surviv(?:e|es|ed|al|ing)|anaesthetic|anesthetic|morir\w*|muer(?:e|en|o|te|tes|tos?)|fallec\w*|mourir|meurt|meurent|mort(?:e|s|alite)?|deces|sterb\w*|stirbt|tod|todes\w*|mori(?:re|ro)|muoi\w*|morr(?:er|o|e|em)\w*|umrz\w*|umier\w*|smierc\w*|zgon\w*|muri(?:m|t)?|mor|moare|moarte\w*|olum(?!lu|suz)\w*|olmek\w*|olecek\w*)\b|死|去世|[过過]世/;

// Things people often ask about that the NHS never did, and the nearest questions it did.
const NEVER_ASKED = [
  { find: /danc(?:e|es|ing)\b|\b(?:quickstep|waltz\w*|tango|foxtrot|jive|jiving|ceilidhs?|salsa|zumba|rumba|bhangra|garba)\b|ballroom|\bbail(?:ar|e|es|o|ando)\b|\bdans(?:er|en|ez|eze)\b|\bdans et\w*|\btanz(?:en|t)?\b|\bball(?:are|o)\b|\bdan[cs]ar\b|\btanczy|\btaniec|跳[^ ]{0,3}舞|[广廣][场場]舞/, closest: ["walk", "stand"] },
  { find: /\b(?:swim|swam|swum)|\bnadar\b|\bnager\b|\bschwimmen\b|\bnuotare\b|\bplywa|\binot\b|\bsa inot|\byuz(?:me|mek)\b|游泳/, closest: ["walk"] },
  { find: /\b(?:run|running(?! (?:since|hot|late|low|out|short|a (?:fever|temperature|high)))|runner|jog|jogging|marathon|correr|courir|joggen|correre|biega\w*|alerg|kosmak)\b|跑步|慢跑/, closest: ["walk", "limp"] },
  { find: /\b(?:cycle|cycling|bike|bicycle|bicicletta|bicicleta|bici|velo|fahrrad|rad fahren|radfahren|rower\w*|bisiklet\w*)\b|自行[车車]|[骑騎][车車]|[单單][车車]|[脚腳]踏[车車]/, closest: ["walk", "stairs"] },
  { find: /\b(?:tennis|tenis|badminton|(?<!\b(?:the|of) )bowls|bowling|football|futbol|futebol|fussball|calcio|cricket|squash|pickleball|(?:5|five|6|six|7|seven) ?a ?side|sports?|deportes?|petanca|padel)\b|太[极極]|打[^ ]{0,3}球|踢球/, closest: ["walk", "limp"] },
  { find: /\b(?:ski|skiing|skate|skating|snowboard\w*|sledg\w+|surf|surfing|sail|sailing|esquiar)\b|滑[雪冰]/, closest: ["walk", "stairs"] },
  { find: /\b(?:horse|riding|caballo)\b|[骑騎][马馬]/, closest: ["walk", "stand"] },
  { find: /\bladders?\b|climb(?:ing)? (?:a |the |up )?(?:mountain|hill|tree)|爬山|登山|爬梯子/, closest: ["stairs", "walk"] },
  { find: /\b(?:yoga|pilates|gym|squat|squatting|crouch|crouching|cuclillas|sentadillas|agachar(?:me|se))\b|蹲|瑜[伽珈]/, closest: { knee: ["kneel"], hip: ["socks"] } },
  { find: /\b(?:drive|driving|conducir|manejar|conduire|autofahren|auto fahren|guidare|conduzir|dirigir|prowadzic|conduc)\b|araba kullan|[开開][车車]/, closest: ["transport"] },
  { find: /\b(?:fly|flying(?! (?:around|about|round))|flight to|(?<=\b(?:a|the|by|my|our|next) )plane|aeroplane|holidays?|vacation|cruises?|trips? to|avion|volar|viaj(?:ar|e|es|o)|vacaciones)\b|[飞飛][机機]|旅[游遊行]|度假|出[国國]/, closest: ["transport", "walk"] },
  { find: /\b(?:sex(?! only)|make love|intimate|intimacy|love life|marital|cuddl\w*|be(?:ing)? with (?:my|your|his|her) (?:husband|wife|partner)|(?:husband|wife|partner) (?:\w+ ){0,2}in bed|sexo|tener relaciones|hacer el amor)\b|性生活|同房/, closest: ["pain", "night"] },
  { find: /cross my legs|sit cross|cruzar las piernas|[盘盤]腿|二郎腿/, closest: ["pain", "stand"] },
  { find: /\b(?:carry(?! (?:on|with (?:you|me|him|her|us))\b)|carrying(?! on\b)|lifting|lift(?= (?:my|her|his|our|their|the|a|an|up|him|them|it|heavy|things|weights|boxes|shopping|bags|anything|something|some|grand\w*|children|kids|babies)\b)|(?<=\b(?:to|can|cant|cannot|couldnt|could|i|and|or|still|again|ever) )lift(?! (?:is|does|was|at|in)\b)|back (?:my|the|our|her) (?:grand\w+|baby|child|twins)|en brazos|levantar (?:peso|cosas)|cargar)\b|抱(?:着|著|起|得?[动動])?(?:小|外)?[孙孫孩娃]|[提搬](?:重|[东東]西)/, not: /carry\w* (?:\w+ ){0,3}(?:shopping|groceries|bags|vegetables|veg|messages)\b/, closest: ["shop", "work"] },
  { find: /\b(?:clots?|dvt|thrombosis)\b/, closest: ["readmitted"] },
  { find: /\b(?:go|goes|going|get|gets|getting) (?:anywhere|nowhere|out (?:any ?more|much|now|at all|of the house))\b|\bleave the house\b|\bhousebound\b|\bstuck (?:indoors|at home|in the house)\b/, closest: ["walk", "transport"] },
  { find: /\b(?:bingo|choir|darts|snooker|carnival|cinema|opera|concerts?|festivals?|fishing|angling|camping|caravan\w*|motorbikes?|motorcycles?|mopeds?|scooter riding|riding (?:\w+ )?scooter|boating|canoe\w*|kayak\w*|rowing|(?:go|going|get|getting|back) (?:\w+ )?to (?:the )?(?:pub|club|church|chapel|mass|temple|mosque|gurdwara|synagogue|match|games?|races))\b/, closest: ["walk", "transport"], weak: true },
  { find: /\bheels\b/, not: /my heels|heels? (?:hurt|is|are|pain)/, closest: ["walk", "stand"] },
  { find: DYING, not: /an(?:a|)esthetic (?:\w+ ){0,2}(?:still|coming|wear|wore|worn)/, closest: [] },
  { find: DIE, closest: [] },
  { find: /\b(?:kneel|kneeling|pray|praying|arrodill\w*|de rodillas|rezar)\b|跪|拜佛|[祷禱]告/, joint: "hip", closest: ["socks", "stand"] },
  { find: /\b(?:garden|gardening|allotment|weeding|jardin\w*|huerto)\b|花[园園]|[园園][艺藝]|菜[园園地]|[种種][花菜]/, joint: "hip", closest: ["work", "stand"], weak: true },
  { find: /\bgive way|gives way|giving way|\bdown (?:she|he|i) (?:goes|go|went)\b|\b(?:hip|leg) (?:\w+ )?(?:gives? out|gave out|gave way|packs? (?:in|up)|locks?|locked)\b|\bfalling\b(?! asleep)|\bfalls?\b(?! asleep)|\bme falla\b|\bse me dobla\b|\bcaer(?:me|se)\b|打[软軟]|(?:[髋髖胯腿]|[关關][节節])[^ ]{0,5}[软軟](?!骨)|[摔跌]倒/, not: IN_CASE, joint: "hip", closest: ["walk", "stairs"] },
  { find: /\b(?:grandchildren|grandkids|grandson|granddaughter|niet[oa]s?)\b|[孙孫][子女儿兒]/, joint: "hip", closest: ["stand", "walk"], weak: true },
  { find: /\b(?:socks?|tights|(?<!(?:compression|surgical|support|pressure|embolism|ted|flight) )stockings|(?:put\w*|get\w*|pull\w*|tie|tying|do|doing|wear|wearing|on|off|without|my own) (?:\w+ ){0,3}shoes?|shoes?(?= (?:\w+ )?(?:on|off)\b)|^shoes?$|shoelaces?|laces|trousers|dressed|toe ?nails?|(?:reach|touch|cut) my (?:feet|toes|nails)|calcetin\w*|zapat\w*|cordones|vestir(?:me|se)|pantalon\w*)\b|[袜襪]子|穿[鞋衣]|鞋[带帶]|[裤褲]子|[剪修][^ ]?[趾指]甲/, joint: "knee", closest: ["wash"] },
];

// The words for the two joints: in folded text, and as written for scripts that lose their
// vowel signs when folded.
const JOINTS = {
  knee: {
    folded: /\bknees?\b|\bkneecaps?\b|\btkr\b|\brodillas?\b|\bgenoux?\b|\bknie[ns]?\b|\bknie(?:gelenk|prothes|operation|schmerz|ersatz|op\b|tep\b)|\bginocchi[oa]?\b|\bjoelhos?\b|\bkolan\w*|\bgenunchi\w*|\bdiz(?:im\w*|ler\w*|i|e|de|den)?\b/,
    written: /колен|колін|膝|무릎|घुटन[ाेो]|ਗੋਡ[ਾੇਿ]|হাঁটু|ઘૂંટણ|ઢીંચણ|முழங்கால|گھٹن[اےو]|ركب[ةتن]|زانو|γόνατ|γονάτ/u,
  },
  hip: {
    folded: /\bhips?\b(?! hop)|\b(?:a|my|her|his|had|left|right|total|after|since|post|for) thr\b|\bthr (?:surgery|op|operation|recovery)\b|\bcaderas?\b|\bhanches?\b|\bhuft\w*|\b(?:l|un|all|dell|nell|sull)?ancas?\b|\bquadril\b|\bbiodr\w*|\bsold(?:ul|ului|uri)\b|\bheup(?:en)?\b|\bkalca\w*/,
    written: /бедр|тазобедр|стегн|[髋髖]|股関節|고관절|कूल्ह|ਚੂਲ[ਾੇ]|নিতম্ব|થાપ[ાો]|இடுப்பு|کولہ|ورك|لگن|[șş]old|ισχί/iu,
  },
};

// Whether to have it, and whether it is worth it, are not goals. The guide answers those.
const ABOUT_THE_CHOICE = /\bwill (?:a |the |this |my |her |his )?(?:new )?(?:knee|hip|operation|surgery|it|that|this) (?:change|help|fix|make|give|let|do|be)\b|\bknow (?:what|if|whether)\b(?! (?:i|he|she|we|they) (?:can|could|(?:will|would|ll) be able to) (?!(?:go through|cope|face|bear|do|have|take|wait|afford|stand|trust|manage)\b))|\bwhat to (?:think|do)\b|\bnot sure\b|\bworth\b|\bshould (?:i|we|she|he|they|mum|mom|dad|my \w+)\b(?! (?:\w+ )?(?:ask|bring|expect|know|wear|eat|tell|say|prepare|practi[cs]e)\b)|good idea|right (?:thing|decision|choice)|\brecommend\w*(?! (?:me )?(?:an?|some|any|the|good) (?!(?:\w+ )?(?:knee|hip|operation|surgery|replacement)\b))|\bgo ahead\b(?! and\b| with (?!(?:it|this|that|surgery|(?:an?|the|my|her|his) (?:new )?(?:knee|hip|operation|op|surgery|replacement))\b))|what would you do|\bwould you (?:have|get|do) (?:it|the|a|this)\b|\bi should (?:have|get|do) (?:it|the|a|this)\b|\bdo i (?:really |even |actually )?need (?:it|(?:an?|the|this) (?:new )?(?:knee|hip|operation|op|replacement)|surgery)\b|\bam i (?:too|not too) (?:old|young|late|early)\b|\bsay (?:yes|no) to (?:it|the|this|surgery)\b|\bme opero\b|\bdebo (?:operar|poner)\w*|\b(?:necesito|tengo que|hace falta) (?:que me )?oper\w*|\bnecesito (?:la|esta|una) (?:operacion|protesis|(?:rodilla|cadera) nueva)\b|\bdemasiado (?:mayor|viej[oa]|joven|pronto|tarde)\b|\besper(?:ar|o) (?:otro|un|unos|mas)\b|\b(?:vale|merece) la pena\b|\bh(?:ago|acer|acerle) caso\b|\b(?:imprescindible|necesario|obligatorio) (?:que me )?oper\w*|\bdeberia\b|\bconviene\b|vaut (?:la peine|le coup|il)|\bdois je\b|\bdevrais\b|\blohnt\b|\bsoll(?:te)? ich\b|\bne vale\b|\bdovrei\b|vale a pena|\bdeveria\b|\bdevo (?:fazer|ser|operar)\w*|\bwarto\b|\bpowin\w*|\bmerita\b|\bar trebui\b|\bdeger mi\b|\bolmali\b|值得|[应應][该該]|(?:[该該]不[该該]|要不要|需不需要|需要|用不用|有必要|是不是[该該要]|一定要|必[须須]|非[要得])[做动動开開换換]|[做换換]不[做换換]|非[做换換]不可|(?:胖|超重|[岁歲][数數]大|年[纪紀]大).{0,6}(?:可以|能)[^ ]{0,2}[做动動换換开開]|[听聽](?:医生|醫生|大夫|他|她)的|岁.{0,6}(?:太早|太年[轻輕]|太晚|太老)|[现現]在[做换換].{0,8}(?:[还還]是|再[做换換])|[做换換][还還]是不|再等(?:[一几幾半些]|等)/;

// The same question in other languages: "¿Le ayudará una cadera nueva?" But "What will help after
// the operation?" is one for the evidence desk.
const WHAT = "(?<!\\b(?:que|qui|was|cosa|che|co|ce|ne) (?:\\w+ ){0,2})";
const HELPS = "(?:ayudar(?:a|ia)|servir(?:a|ia)|cambiar(?:a|ia)|mejorar(?:a|ia)|solucionara|arreglara|\\w*aidera(?:it)?|changera(?:it)?|arrangera|hilft|helfen|\\w*aiuter(?:a|ebbe)|servirebbe|cambiera|risolvera|ajudar(?:a|ia)?|resolver(?:a|ia)?|mudara|pomoze|zmieni|ajuta|schimba|rezolva|yardim\\w*|yarar|degistirir|duzeltir)";
const NEW_JOINT = "(?:cadera|rodilla|operacion|protesis|hanche|genou|operation|prothese|hufte|knie|anca|ginocchio|operazione|protesi|quadril|joelho|operacao|protese|biodro|kolano|operacja|endoproteza|sold\\w*|genunchi\\w*|operati\\w*|kalca\\w*|diz\\w*|ameliyat\\w*|protez\\w*)";
const WILL_IT_HELP = new RegExp(`${WHAT}\\b${HELPS}\\b.{0,30}\\b${NEW_JOINT}\\b|\\b${NEW_JOINT}\\b.{0,30}${WHAT}\\b${HELPS}\\b|(?:[髋髖膝]|[关關][节節]|手[术術]).{0,10}(?:[帮幫]|改善|解[决決])`);

// What people ask about the page itself: which AI answers and who pays for it, whose the page is, where its
// figures come from, who is answering, and what it is for. asks.js has the words for all they may ask.
const ABOUT_THE_PAGE = ["ai", "owner", "source", "guide", "page"];
// The recovery desk has a card on this. "Does somebody come to my home and help?" is not about who is
// talking here, and "Can I have it if I live alone?" is not for a doctor.
const isOnTheirOwn = (text) => topicsIn(text).some((topic) => topic === "living alone" || topic === "help at home");
// What to eat only a doctor can tell, also with one of these on their mind: "Can I drink wine with my tablets?"
// Next to another topic food is not what they ask about: "How do I carry my breakfast with crutches?"
const EATING_AND = new Set(["painkillers", "clots", "stitches", "swelling", "sleeping", "insomnia", "recovery", "strength", "before the operation", "full knee", "partial knee"]);
const QUESTION = /[?？؟]\s*$|^\s*(?:what|whats|how|which|who|whos|whose|where|when|why|can|could|may|must|is|are|was|were|am|does|do|did|has|have|will|would|should|tell|show|find|explain)\b/i;
// "Still struggling, can I get more physio?"
const ASKS_INSIDE = /\b(?:can|could|should|do|does|will|would|is|are|what|when|how|who|which|where|why) (?:i|we|she|he|they|it|you|this|that|the|there|to)\b/;
// "I'd like to know when I may drive", in the other languages. Whoever writes that needs no question mark.
const WONDERS = /\b(?:quiero|quisiera|querria|queria|gustaria|necesito) saber\b|\bme pregunto\b|\b(?:veux|voudrais|aimerais) (?:bien )?savoir\b|\bme demande\b|\b(?:will|mochte|wurde)\b.{0,20}\bwissen\b|\bwusste gern\w*|\bfrage mich\b|\b(?:voglio|vorrei|volevo|piacerebbe) sapere\b|\bmi (?:chiedo|domando)\b|\b(?:quero|queria|gostaria de|gostava de) saber\b|\b(?:me pergunto|pergunto me)\b|\b(?:chce|chcialabym|chcialbym) (?:sie )?(?:do)?wiedziec\b|\bzastanawiam sie\b|\b(?:vreau|as vrea) sa (?:stiu|aflu)\b|\bma intreb\b|\b(?:bilmek|ogrenmek) ist\w+|\bmerak ediyorum\b|想知道|想[问問]|想了解|[请請][问問教]/;
const SHORT = 60; // characters; so short a message is a request even without a question mark
// "I live alone" asks for nothing. "First days at home" does.
const ABOUT_US = /\b(?:i|im|ive|id|me|my|we|our|us|he|she|his|her|hes|shes|mum|mom|dad|husband|wife)\b/;

// Age, home, what the doctor found and the operation itself tell us about the person. They
// are not goals either.
const ABOUT_THE_PERSON = /\bbone on bone\b|\barthritis\b|\bx ?rays?\b|\b(?:doctor|surgeon|consultant|specialist|gp|physio)s? (?:says?|said|thinks?|told|reckons?)\b|\b(?:im|i am|he is|she is|hes|shes) \d+\b|years old|\blives? alone\b|\bliving alone\b|\b(?:need|needs|having|have|has|get|getting|offered|told|waiting for|booked) (?:to have )?(?:a |an |my |his |her |the )?(?:\w+ )?(?:new |second |replacement )?(?:knee|hip|operation|surgery|replacement)\b|\b(?:operar|operan|operacion|operer|operation|operieren|operiert|operare|operar|operacao|operowa\w*|operacj\w*)\b|手术|手術/;

const sentencesIn = (text) => String(text).split(/(?<=[.!?。！？؟])\s*|\n+/).filter((sentence) => /[\p{L}\p{N}]/u.test(sentence));
const WHAT_IF = /^(?:and |but |so )?(?:what (?:if|happens)|y (?:que )?si|que (?:pasa|pasaria) si|et si|que se passe|e se|cosa succede|was (?:ist|passiert)|und wenn|a (?:co )?jesli|co (?:jesli|sie stanie)|si daca|ce se intampla|dar daca|ya)\b|[如]果|会怎|會怎/;
// "It's my left hip." "Sorry, I meant my hip, not my knee."
const AROUND_A_JOINT = /^(?:its?|is|s|my|the|our|her|his|mums?|moms?|dads?|left|right|both|other|one|old|bad|new|knees?|hips?|please|no|not|sorry|actually|i|mean|meant|about)$/;
const NOT_THE_JOINT = /\bnot (?:(?:my|the|her|his) )?(?:(?:left|right|new) )?(?:knee|hip)s?\b/g;
// "My knees are fine" and "my neighbour did both knees" do not name the joint they come with. In English only.
const NOT_THEIR_JOINT = /\b(?:my|the|her|his) (?:knee|hip)s? (?:are|is|s|work|works) (?:just |perfectly |still )?(?:fine|ok|okay|alright|all right|good|great)\b|\b(?:neighbou?r|friend|colleague|cousin|(?:brother|sister) in law|mate|pal)s? (?:did|got|had|has had) (?:\w+ ){0,2}?(?:knee|hip)s?\b(?: (?:done|replaced|replacement|op|operation))?/g;
const POINTS_TO_THE_HIP = /\b(?:groin|dysplasia)\b/;
const SHORT_IN_SIGNS = 6;
const asksOpenly = (sentence) => QUESTION.test(sentence) || WONDERS.test(fold(sentence).text);
// "To do the gutters" and "it hurts when I get up" ask nothing, though asks.js has to look into them.
const ASKS_IN_PASSING = /\b(?:can|could|should|will|would|may|am|is|are|does|did|do) (?:i|we|she|he|they|you)\b|\b(?:does|will|would|is|can|could|should) it\b|\b(?:wonder\w*|(?:to|dont|not) know|tell me|asking|ask|sure|no idea|find out|curious) (?:\w+ ){0,3}(?:if|whether|what|when|how|who|which|where|why)\b/;
const asksPlainly = (sentence) => asksOpenly(sentence) || ASKS_IN_PASSING.test(fold(sentence).text);
const isQuestion = (sentence) => asksOpenly(sentence) || ASKS_INSIDE.test(fold(sentence).text);

/** What a text tells: the sentences that ask nothing, and what a question says before it asks: "I live alone, can I manage?" */
export const toldIn = (text) => sentencesIn(text).flatMap((sentence) => (QUESTION.test(sentence)
  ? clauses(sentence).slice(0, -1).map((clause) => clause.text).filter((clause) => !QUESTION.test(clause))
  : [sentence]));
const requestsIn = (text) => sentencesIn(text).filter((sentence) => asksOpenly(sentence) || text.trim().length <= SHORT);

/** The sentences of a text that ask something, also inside: "I'd like to know what I can sow." */
export const askedIn = (text) => sentencesIn(text).filter((sentence) => isQuestion(sentence) || text.trim().length <= SHORT);

/** Whether a text speaks of dying, or of the anaesthetic. */
export const speaksOfDying = (text) => [DIE, DYING].some((find) => find.test(fold(text).text));

export class Words {
  /** The code of the language the texts are in. Null counts as English. */
  language = null;

  constructor(catalogue) {
    this.questions = catalogue.questions;
    this.byId = new Map(this.questions.map((question) => [question.id, question]));
    this.lists = new Map(this.questions.map((question) => [
      question.id,
      [
        ...[...new Set([...question.words, ...(MORE[suffixOf(question.id)] || [])])].map((word) => ({ word, find: phrase(word) })),
        ...(OTHERWISE[suffixOf(question.id)] ? [{ word: null, find: OTHERWISE[suffixOf(question.id)], isTold: true }] : []),
      ],
    ]));
    // The question in the catalogue's own words: its name, and what people could do.
    this.phrases = this.questions.flatMap((question) => [question.name, inShort(question)].map((words) => ({ question, words: ` ${fold(words).text} ` })));
  }

  /** The joint a text is about, in any language we know the word in, or null. */
  jointIn(text) {
    const plain = fold(text).text, folded = (this.english ? withoutSlips(plain).replace(NOT_THEIR_JOINT, " ") : plain).replace(NOT_THE_JOINT, " ");
    const written = String(text).normalize("NFC");
    const isShort = /\bTHR\b/.test(written) && /\p{Ll}/u.test(written); // for a total hip replacement. "thr hill" is a slip
    const [knee, hip] = [JOINTS.knee, JOINTS.hip].map((words) => words.folded.test(folded) || words.written.test(written) || (isShort && words === JOINTS.hip));
    if (knee && hip) {
      const operated = /(?:new|replace\w*|replacement of the|operat\w* on (?:my|the|her|his)) (?:left |right )?(knee|hip)|(knee|hip) (?:replac|operat|surg)/.exec(folded);
      return operated ? operated[1] || operated[2] : null;
    }
    return knee ? "knee" : hip || (this.english && POINTS_TO_THE_HIP.test(folded)) ? "hip" : null;
  }

  /**
   * Takes over the language somebody wrote in. A few words such as "stairs please" are too few
   * to tell, so they leave it as it was.
   */
  hear(text) {
    this.language = languageOf(text)?.code ?? this.language;
  }

  get english() {
    return this.language === null || this.language === "en";
  }

  /** True when this file knows words of the language, so that a claim can be checked. */
  get knowsLanguage() {
    return this.english || Object.hasOwn(OTHER_LANGUAGES, this.language);
  }

  // While the language is not clear, the words of all languages count.
  get #codes() {
    return this.language === null ? knownAsks() : [this.english ? "en" : this.language];
  }

  /**
   * Fetches the words for what may be asked in a text, and for the topics of the desks' cards. Without
   * them only the English ones count.
   */
  async learn(text) {
    const codes = this.language === null ? languagesOf(text) : [this.language];
    const some = codes.length ? codes : undefined;
    await Promise.all([learnAsks(some), learnTopics(some)]);
  }

  /** Whether a text has a question or a short remark of one kind in it. asks.js lists the kinds. */
  asks(kind, text) {
    return requestsIn(text).some((request) => isAsked(kind, request, this.#codes));
  }

  /** Whether every sentence of a text is of one kind and nothing else: "Hello. Good morning!" */
  isOnly(kind, text) {
    const sentences = sentencesIn(text);
    return sentences.length > 0 && sentences.every((sentence) => isAsked(kind, sentence, this.#codes));
  }

  /** Whether a text is nothing but a short question of one kind: "Does it work?" */
  isJust(kind, text) {
    const sentences = sentencesIn(text);
    return sentences.length === 1 && isJust(kind, sentences[0], this.#codes);
  }

  /** Whether a text only asks, without a word on what it is about: "What helps most?" */
  onlyAsks(text) {
    return onlyAsks(text, this.#codes);
  }

  /** Whether a text asks anything at all: "What does replacement mean here?" */
  asksSomething(text) {
    return sentencesIn(text).some(isQuestion);
  }

  /** Whether there is no more than one question in a text. */
  asksOneThing(text) {
    return sentencesIn(text).filter(isQuestion).length < 2;
  }

  /** Whether a text names a joint and says nothing else: "it's my left knee". */
  isOnlyTheJoint(text) {
    const words = fold(text).text.split(" ").filter(Boolean);
    const isShort = HAN.test(text) ? text.length <= SHORT_IN_SIGNS : words.length <= 3 || words.every((word) => AROUND_A_JOINT.test(word));
    return isShort && this.jointIn(text) !== null && !this.asksFor(text).length && ["knee", "hip"].every((joint) => {
      const { goals, unasked } = this.match(text, joint);
      return !goals.length && !unasked.length;
    });
  }

  /**
   * What a text asks for, first things first: "sheet", "hospital", "recovery" and "evidence" for
   * who can answer it, "compare" and "meaning" when it asks whether what the page shows is much,
   * or what it means. Every question goes to one of them.
   */
  asksFor(text) {
    if (this.#tellsWhatItIsAbout(text)) return ["recovery"];
    const codes = this.#codes;
    // "What can I ask you?" is about the page, and not about the surgeon.
    const isSheet = (sentence) => isAsked("sheet", sentence, codes) && !["page", "next"].some((kind) => isAsked(kind, sentence, codes));
    // "How are they like me?" is about the figures, whatever else is in it.
    const isOurs = (request) => isSheet(request) || this.asksWhetherToOperate(request) || this.asksAboutThePage(request) || this.asksADoctor(request) || ["privacy", "alike"].some((kind) => isAsked(kind, request, codes));
    const open = requestsIn(text).filter((request) => !isOurs(request));
    const isRemark = (request) => !isQuestion(request) && (!this.english || ABOUT_US.test(fold(request).text));
    const found = new Set(open.flatMap((request) => {
      const isHospital = isAsked("hospital", request, codes);
      const desks = desksFor(request, codes, !isHospital && !isRemark(request));
      if (!desks.length && isQuestion(request) && isOnTheirOwn(request)) return ["recovery"];
      return isHospital && !desks.length ? ["hospital"] : desks;
    }));
    if (sentencesIn(text).some(isSheet)) found.add("sheet");
    for (const kind of ["compare", "meaning"]) if (this.asks(kind, text)) found.add(kind);
    return ["sheet", "hospital", "recovery", "evidence", "compare", "meaning"].filter((what) => found.has(what));
  }

  // "I live alone. What can I do?" The question only asks, and what it is about is in what they told. Goals
  // come first: "I live alone, and I can't do my stairs. What can I do?"
  #tellsWhatItIsAbout(text) {
    const told = toldIn(text), questions = sentencesIn(text).filter(isQuestion);
    if (!told.some(isOnTheirOwn) || !questions.length) return false;
    const isOpen = (one) => this.onlyAsks(one) && !this.asksWhetherToOperate(one) && !this.asksAboutThePage(one) && !["sheet", "privacy", "meaning", "compare"].some((kind) => isAsked(kind, one, this.#codes));
    const { asked, unasked } = this.readRequest(told.join(" "));
    return questions.every(isOpen) && !asked.length && !unasked.length && !isAsked("ill", text, this.#codes);
  }

  /**
   * A text without what only the other desk can answer. What they tell stays: "I live alone. What do I
   * need at home, and what helps with sleep?" is "I live alone. What do I need at home?" for one of them.
   */
  partFor(desk, text) {
    return sentencesIn(text).map((sentence) => {
      const part = isQuestion(sentence) ? partFor(desk, sentence, this.#codes) : sentence;
      if (!part || part === sentence) return part.trim();
      const [end] = /\s*[?？]\s*$/.exec(sentence) ?? [""], start = sentence.startsWith("¿") && !part.startsWith("¿") ? "¿" : "";
      const bare = part.replace(/\s*[?？]\s*$/, "").replace(/^\p{Ll}/u, (letter) => letter.toLocaleUpperCase(this.language ?? "en"));
      return `${start}${bare}${end}`.trim();
    }).filter(Boolean).join(" ");
  }

  /** What somebody tells beside a question, as in match(): "I can't sit cross-legged for my prayers. Will this give it back?" */
  toldBeside(text, joint) {
    const told = sentencesIn(text).filter((sentence) => !(this.english ? asksPlainly(sentence) : isQuestion(sentence)));
    const { goals, unasked } = this.match(told.join(" "), joint);
    return { goals: goals.filter(({ strong }) => strong), unasked: unasked.filter(({ closest }) => closest.length) };
  }

  /** What somebody says they want, next to a question or not, as in match(): "I want to kneel again. What helps?" */
  wishesIn(text, joint) {
    const told = sentencesIn(text).filter((sentence) => !isQuestion(sentence) && isAsked("wish", sentence, this.#codes));
    const { goals, unasked } = this.match(told.join(" "), joint);
    return { goals: goals.filter(({ strong }) => strong), unasked };
  }

  /** Whether they ask about the page itself: "ai", "owner", "source", "guide", "page", or null. */
  asksAboutThePage(text) {
    const requests = requestsIn(text).filter((request) => !isOnTheirOwn(request));
    return ABOUT_THE_PAGE.find((kind) => requests.some((request) => isAsked(kind, request, this.#codes))) ?? null;
  }

  /** Whether only a doctor can tell: what goes with their illness or their medicines, and what they may eat. */
  asksADoctor(text) {
    const isOne = (kind, request) => isAsked(kind, request, this.#codes);
    return requestsIn(text).some((request) => (isOne("doctor", request) && (isOne("ill", request) || !isOnTheirOwn(request))) || (isOne("food", request) && this.#isOnlyAboutFood(request)));
  }

  #isOnlyAboutFood(request) {
    const { asked, unasked } = this.readRequest(request);
    return !asked.length && !unasked.length && topicsIn(request).every((topic) => EATING_AND.has(topic));
  }

  /** True for a question about dying, or about the anaesthetic. */
  asksAboutDying(text) {
    return requestsIn(text).some(speaksOfDying);
  }

  /** Whether it is about having the operation or not. "What if I don't have it?" is one for the evidence desk. */
  isAboutTheChoice(text) {
    const folded = fold(text).text;
    return (ABOUT_THE_CHOICE.test(folded) || WILL_IT_HELP.test(folded)) && !(WHAT_IF.test(folded) && topicsIn(text).includes("without the operation"));
  }

  /** True for "Should I have it done?", and not for "Should I do exercises before the operation?" */
  asksWhetherToOperate(text) {
    return this.isAboutTheChoice(text) && isOnlyTheChoice(text);
  }

  // True for "I'm 71", "I live alone", "They say I need a new hip".
  isAboutThePerson(text) {
    return ABOUT_THE_PERSON.test(fold(text).text);
  }

  /** How well a clause fits a question: "strong", "weak" or null. `openly` is for what visitors say of themselves. */
  fit(id, clause, language = this.language, { openly = false } = {}) {
    const folded = fold(clause).text;
    const other = (language ?? "en") === "en" ? null : OTHER_LANGUAGES[language] ?? {};
    const isElsewhere = PAINS.has(suffixOf(id)) && (other ? other.elsewhere : ELSEWHERE)?.test(folded) && !this.jointIn(clause);
    if (isElsewhere) return null;
    if (other) return other.goals?.[suffixOf(id)]?.test(folded) ? "strong" : null;
    let best = null;
    for (const { word, find, isTold } of this.lists.get(id) || []) {
      if ((isTold && !openly) || !find.test(folded)) continue;
      const rule = COMPANY[word];
      if (rule?.only && !rule.only.test(folded)) continue;
      if (openly && rule?.told && !rule.told.test(folded)) continue;
      if (rule?.not && rule.not.test(folded)) continue;
      if (!rule?.weak) return "strong";
      best = "weak";
    }
    return best;
  }

  /** The nearest questions for something nobody was asked about, or null when it was not that. */
  neverAsked(clause, joint, { weak = true } = {}) {
    const entry = this.#neverAskedEntry(clause, joint, weak);
    if (!entry) return null;
    const closest = Array.isArray(entry.closest) ? entry.closest : entry.closest[joint] || [];
    return closest.map((suffix) => `${joint}-${suffix}`).filter((id) => this.byId.has(id));
  }

  // "I'd love to sing in the choir again": nobody was asked, whatever it is.
  #nearestToAWish(folded, joint, isAnswer) {
    const closest = nearestToAWish(folded, joint, { isAnswer });
    return closest && closest.map((suffix) => `${joint}-${suffix}`).filter((id) => this.byId.has(id));
  }

  // "Ride my bike to the shop", "run for the train": the shop and the train only stand behind what somebody would do.
  #isOnTheWay(id, folded, joint) {
    if (!ON_THE_WAY.has(suffixOf(id)) || (suffixOf(id) === "work" && !TO_WORK.test(folded))) return false;
    const does = this.#neverAskedEntry(folded, joint, false)?.find.exec(folded)?.index ?? Infinity;
    return this.lists.get(id).every(({ find }) => !find.test(folded) || find.exec(folded).index > does);
  }

  #neverAskedEntry(clause, joint, weak) {
    const folded = fold(clause).text;
    return NEVER_ASKED.find((item) => (!item.joint || item.joint === joint) && (weak || !item.weak) && item.find.test(folded) && !item.not?.test(folded));
  }

  // The word in a clause that names what nobody was asked about: "dancing".
  #topicOf(clause, joint) {
    const { text, at } = fold(clause);
    const { index, 0: found } = this.#neverAskedEntry(clause, joint, true).find.exec(text);
    const start = text.lastIndexOf(" ", index) + 1;
    const end = `${text} `.indexOf(" ", index + found.length - 1);
    return clause.slice(at[start], (at[end] ?? clause.length) || clause.length).replace(/[\s\p{P}]+$/u, "");
  }

  /** Every question of a joint that fits a clause. Strong matches push weak ones out. */
  questionsIn(clause, joint, language = this.language, { openly = false } = {}) {
    const fits = this.questions.filter((question) => question.joint === joint).map((question) => [question.id, this.fit(question.id, clause, language, { openly })]);
    const strong = fits.filter(([, fit]) => fit === "strong").map(([id]) => id);
    if (strong.length) return { ids: strong, strong: true };
    // A weak match is the first in catalogue order: goals come before worries.
    return { ids: fits.filter(([, fit]) => fit === "weak").map(([id]) => id).slice(0, 1), strong: false };
  }

  /**
   * Reads a text without AI.
   * Returns { goals: [{ question, quote, strong }], unasked: [{ quote, closest }] }.
   * Quotes are stretches of the text. `openly` is for what visitors say of themselves. It takes a wish that no list has a
   * word for, and leaves out what they only tell. For the words of anybody else, in doubt a sentence is about our field.
   */
  match(text, joint, language = this.language, { openly = true } = {}) {
    const goals = new Map();
    const unasked = [];
    const isEnglish = (language ?? "en") === "en", work = `${joint}-work`, whole = isEnglish ? withoutSlips(fold(text).text) : "";
    const named = new Set(); // "Quickstep! He still goes dancing": one wish
    let job = null, bad = null;
    let answers = true; // "Walk without a stick, climb a gate, swim": a row of answers to what the box asks
    for (const clause of clauses(text)) {
      const quote = withoutOpening(clause).text;
      const plain = isEnglish ? withoutSlips(fold(clause.text).text) : clause.text;
      answers = (answers || /[.!?\n]\s*$/.test(text.slice(0, clause.start))) && isAnAnswer(plain);
      const said = openly && isEnglish ? withoutPassing(plain) : plain;
      const sentence = sentenceAround(text, clause), around = isEnglish ? withoutSlips(fold(sentence).text) : "";
      if (openly && isEnglish && !bad && KILLING.test(plain)) bad = { question: `${joint}-pain`, quote, strong: false };
      if (openly && isEnglish && !job && tellsOfAJob(plain, around, whole)) job = { question: work, quote, strong: false };
      const isStory = openly && isEnglish && !answers && !isQuestion(sentence) && isOnlyTold(said, around, whole);
      const found = this.questionsIn(said, joint, language, { openly }), { strong } = found;
      const ids = isStory ? found.ids.filter((id) => !IN_A_STORY.has(suffixOf(id))) : found.ids;
      if (this.isAboutTheChoice(clause.text) && !strong) continue;
      const closest = (isStory ? null : this.neverAsked(said, joint, { weak: !strong })) ?? (openly && isEnglish && !ids.length ? this.#nearestToAWish(said, joint, answers) : null);
      const wish = closest && this.#neverAskedEntry(said, joint, !strong), isKnown = named.has(wish);
      if (wish) named.add(wish);
      if (closest && !(strong && ids.some((id) => !closest.includes(id) && !(isEnglish && this.#isOnTheWay(id, said, joint))))) {
        if (!isKnown) unasked.push({ quote, closest });
        continue;
      }
      for (const question of ids) {
        const known = goals.get(question);
        if (!known || (strong && !known.strong)) goals.set(question, { question, quote, strong });
      }
    }
    if (job && this.byId.has(work) && !goals.has(work)) goals.set(work, job);
    if (bad && !goals.size && !unasked.length) goals.set(bad.question, bad);
    return { goals: [...goals.values()], unasked };
  }

  /**
   * What a short request such as "kneeling" is about, in any language we know words of:
   * { asked: [ids], unasked: [{ topic, closest: [ids] }] }. unasked holds what nobody was asked
   * about, such as "dancing". Both are empty when it names nothing.
   */
  readRequest(text, joint) {
    const joints = joint ? [joint] : ["knee", "hip"];
    const fits = (id) => !joint || this.byId.get(id).joint === joint;
    const inFull = this.#inFull(text).filter(fits);
    // "knee-pain" is an id here, "my knee pain at night" is not.
    const apart = String(text).replace(/(knee|hip) (?=[a-z])/gi, "$1, ");
    const ids = inFull.length ? inFull : joints.flatMap((one) => this.idsIn(apart, one)).filter(fits);
    if (ids.length) return { asked: [...new Set(ids)], unasked: [] };
    // Words of one language mean something else in another: "car" is French for "because".
    const { code } = languageOf(text) ?? {};
    const languages = code === "en" || OTHER_LANGUAGES[code] ? [code] : new Set([this.language, "en", ...Object.keys(OTHER_LANGUAGES)]);
    for (const language of languages) {
      const found = joints.map((one) => this.match(text, one, language, { openly: false }));
      const asked = found.flatMap(({ goals }) => goals.map(({ question }) => question));
      const unasked = asked.length ? [] : found.flatMap((one, i) => one.unasked.map(({ quote, closest }) => ({ topic: this.#topicOf(quote, joints[i]), closest })));
      if (asked.length || unasked.length) return { asked, unasked };
    }
    return { asked: [], unasked: [] };
  }

  // The questions whose own words stand in a text. "Walk without a limp" is not also "Walk ...".
  #inFull(text) {
    const folded = ` ${fold(text).text} `;
    const found = this.phrases.filter(({ words }) => folded.includes(words));
    return found.filter(({ words }) => !found.some((other) => other.words !== words && other.words.includes(words))).map(({ question }) => question.id);
  }

  /**
   * The catalogue ids named in whatever a model wrote in a field: "knee-kneel",
   * "kneel", "knee-kneel = Kneel down and get up again; knee-pain = ...".
   */
  idsIn(field, joint = null) {
    const text = String(field ?? "").toLowerCase();
    const full = [...text.matchAll(/(?<![a-z])(knee|hip)[-_ ]([a-z]+)(?![a-z])/g)].map((match) => `${match[1]}-${match[2]}`).filter((id) => this.byId.has(id));
    if (full.length) return [...new Set(full)];
    const word = text.trim().replace(/[.;:"']+$/g, "");
    const short = this.questions.filter((question) => suffixOf(question.id) === word || question.name.toLowerCase() === word);
    const ids = short.filter((question) => !joint || question.joint === joint).map((question) => question.id);
    return ids.length ? ids.slice(0, 1) : short.slice(0, 1).map((question) => question.id);
  }

  /** The same question for the other joint, or null when it was asked for one joint only. */
  forJoint(id, joint) {
    const twin = `${joint}-${suffixOf(id)}`;
    return this.byId.has(twin) ? twin : null;
  }
}

export { contentWords };
