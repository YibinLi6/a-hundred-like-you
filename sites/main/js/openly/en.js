// How the page reads what visitors write of themselves in English. The rules in agents/words.js are for requests: a
// letter to a desk names what it asks about. Somebody who writes about their own knee tells a story, makes slips, and
// wants things that no list has a word for. They see what was heard and take it off with a tap, so more counts here.
//
// ../life.js fetches this when somebody begins to write. The first screen and the desks do without it.
//
//   telling.js   what somebody only tells is no goal
//   wishes.js    a wish that no list has a word for
//   jobs.js      a job that somebody has now
//   slips.js     slips of the keyboard
//   whose.js     whose hip or knee it is
//   english.js   whether so few words are English at all

import { jointIn } from "../../agents/joints.js";
import { asksOpenly, isQuestion, onlyTells } from "../../agents/questions.js";
import { long, quick } from "../../agents/phrases.js";
import { clauses, fold, withoutOpening } from "../../agents/quotes.js";
import { isTheWayToTheShops } from "../../agents/to-the-shops.js";
import { COMPANY, ELSEWHERE, NEVER_ASKED, PAINS } from "../../agents/everyday-words.js";
import { phrase, suffixOf } from "../../agents/match-goals.js";
import { sentencesIn } from "../../agents/questions.js";
import { isInEnglish } from "./english.js";
import { tellsOfAJob } from "./jobs.js";
import { withoutSlips } from "./slips.js";
import { goesWell, isOnlyTold, once, withoutPassing } from "./telling.js";
import { askedFor, asksForTheSame, asksForTwo, hasToldOf, mayAskFor } from "./whose.js";
import { answerIn, CANNOT_LIFT, doesWithout, doingIn, doneForThem, isADoing, isAnAnswer, isAHeading, isARow, isASaying, isEverything, isGone, isListed, isShort, isWished, keptIn, nearestAtLeast, nearestToAWish, RUNS, satFor, takesLong, withoutWordsAround } from "./wishes.js";

// More words for the questions than the lists have.
const MORE = {
  kneel: ["veg patch", "vegetable patch", "flower beds", "flowerbeds"],
  limp: ["hobbles", "crutch", "crutches", "walking stick", "walking sticks", "zimmer", "rollator"],
  work: ["cook"],
  shop: ["shops"],
  stairs: ["step", "basement", "cellar", "attic"],
};

// Clothes count where somebody puts them on. "In the good shoes", "ladies underwear" and "in another man's trousers" are no goal.
const PUT_ON = (clothes) => `\\b(?:put\\w*|get\\w*|got|pull\\w*|slip\\w*|tie|ties|tying|do|does|doing|lac(?:e|ing)|into|on(?! (?:my|his|her|their) feet)|off|without|chang\\w*|reach\\w*|wear) (?:\\w+ ){0,4}(?:${clothes})\\b|\\b(?:own|to (?:my|his|her)) (?:\\w+ )?(?:${clothes})\\b|\\b(?:${clothes}) (?:\\w+ )?(?:on|off)\\b|^(?:(?:my|the|his|her|left|right|both|and|or|also|just|mainly|mostly|really) )*(?:${clothes})(?: (?:are|is|and|or|again|please|myself|by|without|sideways|mainly|mostly|really|especially|too)\\b.*)?$`;
const SHOES = { only: new RegExp(PUT_ON("shoes?|boots")), not: /\b(?:dancing|football|walking|running) (?:shoes|boots)\b/ };

// How people tell it when they use none of these words.
const PLACES = "(?:road|street|lane|block|park|lake|village|prom|promenade|pier|beach|bank|hill|hills|fields?|corridor|path|track|drive|mall|corner|mailbox|letterbox|post office|bus stop|gate|front|town|allotment)";
// "10,000 steps a day" are walked, and no stairs.
const COUNTED_STEPS = /\b(?:\d+ ?k|\d{1,3}[ ,]?000|[1-9]\d{3}) steps\b(?! (?:up|down|to|at|into|in (?:the|a|my))\b)|\bsteps (?:a|per|every|each) day\b|\b(?:my|daily) steps (?:in|up|done|goal|target)\b|\b(?:my|the) daily steps\b|\bstep ?count\b|\bmore steps(?= |$)(?! (?:up|down|to|at|than)\b)/;
const OTHERWISE = {
  kneel: /\b(?:namaz|salah|sajda\w*|sujood|sujud|prostrat(?:e my|e him|e her|ing|ion)\w*|genuflect\w*|all fours|weed (?:my|the|our|his|her)|(?:down|up|off) (?:\w+ ){0,3}(?:carpet|rug|mat|lawn|grass)|(?:the|my|our|do|doing) weeds|tiling|(?:lay|laying|fit|fitting) (?:\w+ )?(?:floors?|flooring|carpets?|tiles))\b|\b(?:sit|sitting|get|getting|down|play|playing|crawl\w*) (?:\w+ ){0,3}?on (?:the )?(?:floor|carpet|rug|mat|grass|lawn)\b|\b(?:get|getting|down|up|off) (?:\w+ ){0,3}ground\b|\bget(?:ting)? back up\b(?! (?:on|onto|into|the|there|to|with (?:the|my|her|his) (?:messages|shopping|groceries|bags|pram|buggy))\b)|\bback (?:to|on|onto|at|in) (?:the|my|our) (?:\w+ )?(?:garden|allotment)\b|\b(?:get|gets|getting|got|climb\w*|crawl\w*) (?:(?:right|back|all the way|way) )?down (?:under|underneath|behind|beneath)\b|\b(?:get|gets|getting|got) (?:right )?down (?:to|and) (?:help|play|clean|scrub|weed|look|fix|mop|reach|see to|change|feed|stroke|pet|cuddle)\b|\b(?:get|getting|be|being) (?:right )?down (?:to|at|on) (?:their|his|her|the (?:kids|childrens?)) (?:level|height)\b|\b(?:bend\w*|crouch\w*) (?:right )?down (?:to|into|in front of|for) (?:the|a|my|our) (?:\w+ )?(?:oven|cupboard|drawer|fridge|freezer|socket|bottom shelf)\b|\bdown\b.*\b(?:pull|haul|heav|help|hoist|winch|lift|get|crane)\w* (?:me|us|him|her) (?:back )?up\b|\b(?:need\w*|without) (?:a crane|a winch|a hoist)\b|\bdown\b.*\bback up (?:again )?(?:on my own|by myself|unaided|without)\b|\bonce (?:im|i am|hes|shes) (?:\w+ )?down\b|\bstuck (?:down there|on the floor)\b|\b(?:get|gets|getting) (?:right )?down (?:to|at|on) (?:the|their|his|her|my) (?:\w+ )?(?:level|height)\b/,
  pain: /\b(?:be|being|get|getting|live|living) (?:(?:completely|totally|finally|just) )?out of (?:(?:the|this|all|constant|this constant) )?pain\b|\bwhy (?:it|they) hurts?\b|\b(?:knees?|hips?|legs?|it) (?:is|are|be) (?:worrying|paining|troubling|disturbing) (?:me|him|her)\b|\b(?:paining|painfree|painless)\b|^(?:to )?(?:(?:stop|cut (?:out|down)|(?:come |be |get |stay )?off|be rid of|give up|get rid of|not (?:need|take|have to take|depend on|rely on|live on)) (?:(?:taking|on|having to take|needing) )?|no more |fewer |less )(?:(?:the|my|all|any|so many|these|those|strong|daily) )*(?:co ?codamol|tramadol|codeine|morphine|ibuprofen|paracetamol|tylenol|advil|aspirin|naproxen|nurofen|oxycodone|painkillers?|pills|tablets)(?: (?:by \w+|before \w+|for good|at last|altogether|completely|entirely|soon))?$|\bwithout (?:\w+ ){0,2}(?:pain|hurting|agony|wincing)\b|\bin (?:\w+ ){0,2}(?:pain|agony)\b|\bwant off (?:the|my|these|those) (?:\w+ )?(?:tablets|painkillers|pills|tramadol|codeine|morphine)\b|\b(?:want|like|love|hope|able) to (?:be able to )?(?:come off|get off|be off|be rid of|stop taking|get rid of) (?:(?:the|my|all|these|those|strong) )*(?:tablets|painkillers|pills|tramadol|codeine|morphine)\b|\b(?:on|living on|full of|popping|eating) (?:\w+ ){0,3}(?:co ?codamol|paracetamol|ibuprofen|tramadol|codeine|naproxen|oxycodone|tylenol|advil|painkillers)\b|\b(?:knees?|hips?|legs?|joint) (?:\w+ )?(?:screaming|shrieking)\b/,
  night: /\b(?:lie|lying|lay|laying|turn|turning|roll|rolling) (?:\w+ ){0,2}?(?:(?:on|onto) (?:my|his|her|either|that|the) (?:\w+ )?side|over in bed)\b|\b(?:(?<!\b(?:everybody|everyone|dog|cat|baby) )sleeps(?! in (?:his|her|the|a) (?:boots|clothes|coat|van|truck|lorry|cab|car|shed)\b)|insomnia|kip|nod off)\b|\b(?:not|hasnt|havent|barely|hardly|never) (?:\w+ ){0,2}slept\b|\bslept (?:badly|through|in (?:my|his|her|our) (?:own )?bed)\b|\b(?:up|awake) half the night\b|^(?:to )?(?:not|stop|no more) (?:be |being )?(?:wak(?:e|ing|en)|woken) (?:up )?(?:every|all|at|in (?:the night|pain)|through|so|two|three|four|five|\d|with|because|from)\b|\bwak(?:es|ed|ing) (?:me|him|her) (?:up )?(?:at|about|around|by|every|in|half|most|each|during|through|two|three|four|five|\d)|\bwoken (?:up )?(?:at|by|every|in|about|around)\b|\b(?:turn|turning|roll|rolling) (?:over )?in (?:bed|my sleep|the night)\b|\b(?:turn|turning|roll|rolling) over in my sleep\b|\bpillows? between (?:my|the|his|her) (?:knees|legs)\b|\b(?:up|awake) (?:at|till|until) (?:one|two|three|four|five|\d{1,2}) ?(?:am\b|a m\b|oclock|in the morning)|\b(?:cant|cannot|couldnt|hard to|struggle to) (?:get )?(?:comfy|comfortable) (?:in bed|at night|to sleep)\b|\btoss\w* and turn\w*\b|\bdread (?:bed ?time|going to bed)\b|\bwak(?:es|ing) me (?:up )?when\b|\b(?:cant|stops? me|keeps? me from|stopping me) (?:\w+ )?(?:dropping|drifting|nodding) off\b|\b(?:anything for|just want) (?:\w+ )?(?:six|seven|eight) hours\b/,
  wash: /\b(?:bathtub|the tub|wet room|washes|have a (?:good |long |hot )?soak|(?:in|into|out of|over) the tub)\b/,
  transport: /\b(?:(?:get|getting|hop|hopping) (?:on|off|on and off) (?:the )?(?:number |no )?\d+[a-z]?|(?<!\bfrom (?:the )?)(?:tube|trams?|underground|subway|metro)|(?<!\b(?:clean|wash|polish|hoover|valet|fix|repair|mend)\w* (?:\w+ ){0,3})(?:cab|minibus)|passenger seat|(?:climb\w*|get\w*|haul\w*|clamber\w*) (?:\w+ ){0,3}(?:in|into|out of|down from) (?:(?:my|his|her|the|a) )?(?:\w+ )?(?:truck|van|lorry|pick ?up|ute|jeep|combine|tractor)|to board|boarding|alight\w*|matatu|okada|rickshaw|trains|buses)\b|(?:climb\w*|get\w*|haul\w*|clamber\w*|step\w*|hop\w*|swing\w*) (?:\w+ ){0,3}(?:in|into|out of|down from) (?:(?:my|his|her|the|a) )?(?:\w+ )?(?:f ?[123]50|silverado|tacoma|hilux|4x4|suv|land ?rover|rig|camper|rv|motor ?home|truck|van|lorry|ute|cab)\b|\b(?:tuk ?tuks?|e ?rickshaws?)\b/,
  // Whoever wants "back to my allotment" wants to garden, and not to get there.
  walk: new RegExp(`${COUNTED_STEPS.source}|\\b(?:up|down) (?:a|any|that|this|some) (?:\\w+ )?(?:hills?|slopes?|bank)\\b|^(?:(?:just|only|walk|get|go|make it) )*(?:to|down|up|round|along|as far as|there) (?!.*\\b(?:hospital|doctors?|clinic|surgery)\\b)(?:\\w+ ){0,5}and back\\b|\\b(?:camino|pilgrimage|coast(?:al)? path|pennine way|walking frame|keep(?:ing)? up(?! with (?:the )?(?:payments?|bills?|housework|exercises?|jobs?))|on foot|fells|the fell|munros?|trek\\w*|tramping|trails?|(?:\\w+day )?walkers|walked (?:\\w+ ){0,5}(?:every|each)|every \\w+ (?:\\w+ ){0,3}walked|ramblers?|(?:up|climb\\w*) (?:\\w+ )?(?:ski?dd?aw|snowdon|helvellyn|scafell|kinder|ben \\w+|pen y \\w+|sri pada|the (?:mountains?|munros?))|uphill|downhill|hill ?walk\\w*|to march (?:on|with|in|past|again|at)|two feet|own steam|(?:18|9|nine|eighteen) holes|(?:no|without (?:\\w+ ){0,3}) ?(?:scooter|wheelchair|buggy|trolley))\\b|\\bclimb\\w* (?:\\w+ ){0,3}(?:hills?|temple|fells?|peak)\\b|(?<!\\b(?:steps?|stairs|flights?) )\\b(?!(?:get|getting|go|going) back (?:to|on|onto) (?:the|my|our) (?:\\w+ )?allotment)(?:get|getting|go|going|make it|manage|managing|pop|popping|(?<!\\bg(?:ive|ives|ave|iven|iving) )up|down|along|across|end of|far as|back from) (?:\\w+ ){0,3}?(?:the|my|our) (?:\\w+ )?${PLACES}\\b|\\b(?:get|getting|make it|walk\\w*) (?:\\w+ ){0,2}?to the (?:toilet|loo|commode|bathroom)\\b|\\bby foot\\b|\\bdogs? (?:\\w+ ){0,5}(?:lead|leash|fat|walkies|walked)\\b|\\b(?:push\\w* (?:\\w+ )?in|out of) (?:a |the |this |my |his |her )?wheelchair\\b|\\b(?:im|am|hes|shes|is|been|ended up|now) (?:now |stuck )?in a wheelchair\\b|\\b(?:cant|cannot|couldnt|unable to|not able to|no longer|stopped) (?:\\w+ )?(?:go|going|come|coming) (?:out|down(?= \\w)|round|around|over|across|to (?!(?:the |her |his |my |our )?(?:stairs|sleep|bed|bathroom|toilet|loo|choir|bingo|church|chapel|mass|club|pub|temple|mosque|work|school|yoga|golf|class\\w*|matches|games|concerts|dances)\\b)\\w+)\\b(?! (?:of|on|(?:the |into the |to the )?(?:stairs|cellar|basement))\\b)|\\bget(?:ting)? to (?:the |my )?\\w+ (?:on (?:my|his|her) own|by (?:my|him|her)self)\\b`),
  stand: /\b(?:gets|got|straighten\w*|helped|haul\w*|heav\w*|lever\w*|push\w*) (?:(?:me|him|her|my|him|your|them)\w* )?up\b(?! (?:the|a|them|those|these|that|to|with|on|in|at|for|by|and (?:walk|go)|\d)\b)|\b(?:off|on and off|up from) (?:the|a|my) (?:\w+ )?(?:toilet|loo|commode|pew|bench|seat)\b|\b(?:off|out of|up from|rise from|rising from|on and off|in and out of) (?:(?:the|a|my|his|her|our|that|this|these|those|any) )?(?:(?!lift|car\b|bus\b|driv\w+|passenger)\w+ )?(?:recliner|(?:bar ?)?stool|armchair|settee|couch|sofa|beanbag|chairs)(?! ?lift)\b/,
  limp: /\b(?:no more|(?:not|stop|no longer) (?:to )?(?:need|needing|use|using|carry|carrying|(?:have|having|need) to (?:use|carry|take|have)|lean on|leaning on|rely on|relying on)|chuck|bin|burn|ditch|dump|lose|give up|put (?:down|away)|come off|be off|hand back) (?:(?:a|an|the|my|this|that|any|these|those|two|walking|zimmer) )*(?:sticks?|canes?|crutch(?:es)?|frame|walker|rollator|zimmer)\b(?! (?:yet|so far|at the moment|now)\b)|\bwalk (?:normal|normally|straight|like (?:a )?normal\w*)\b|\bwithout (?:\w+ ){0,3}(?:sticks?|canes?|crutch(?:es)?|frame|walker|rollator)\b|\b(?:dont|do not|doesnt|does not) want (?:to (?:be on|need|use|have|carry) )?(?:a|the|my|his|her) (?:\w+ )?(?:stick(?! (?:figure|man|to|in|of|it))|cane|crutches|frame|walker|rollator)\b|\b(?:walk\w*|round|about|waddl\w*) (?:\w+ ){0,4}?like (?:a|an|my) (?:\w+ )?(?:penguin|duck|crab|cowboy|drunk\w*|pirate|robot|zombie|gran\w*|old \w+)\b|\bdrag(?:s|ging|ged)? (?:my|his|her|one|the|that) (?:\w+ )?(?:leg|foot)\b|\blopsided\b|\b(?:walk\w*|go\w* about|getting about) (?:(?:all|a bit|so|very) )?(?:crooked|wonky|funny|sideways|bent over)\b|\b(?:lurch(?:es|ing)?|hobbl\w+|waddl(?:es|ed|ing))\b(?<!\blurch(?:es|ed)? (?:forward|to a))|\b(?:leg|foot) (?:\w+ )?drags\b|\bwalk\w* with (?:a )?(?:hitch|waddle|list|roll|hobble|dip)\b|\b(?:rolling|waddling|lopsided|uneven|funny|odd) (?:gait|walk)\b|\bthe way (?:i|he|she) walks?\b|\bwalk\w* (?:more )?(?:evenly|level)\b|\bshuffl\w+ (?:about|around|along|like)\b|\b(?:lean|leaning|dip|dipping|tipping) (?:over )?(?:to|on) one side\b|\bgo\w* about (?:all )?bent\b/,
  work: /\b(?:off work|(?:keep|keep on|carry on|go on|continue|still be|stop) working|continue to work|stay (?:at|in) work|keep (?:my|his|her) job|self employed|for a living|my shifts?|(?:whole|full|double|long|\w+ hour) shifts?|(?:weeks|months|time) off|mow|mowing|shovel\w*|gutters|(?:the|his|her|my|own|own the|put the) bins|jobs (?:waiting|to do|need\w*)|my round|the till|(?:do|doing|to|at|with|manage) (?:the )?milking|lambing|tiling|plastering|roofing|cutting (?:the |my )?(?:vegetables|veg|grass|hedges?|turf)|how long (?:\w+ ){1,3}(?:be )?off(?: for| work)?$|mop|mopping|sweeping|washing up|do (?:the|my|all the) dishes|mak(?:e|ing) (?:my|our|the|all the) (?:\w+ )?beds?|do all (?:the )?works?|look after (?:my|the) (?:goats|cows|sheep|cattle|hens|chickens|pigs|horses|animals|farm|shop|stall)|back on the (?:boat|farm|site|tools|job)|will milk|^milking$|hang(?:ing)? (?:out )?(?:the |my )?washing(?: out)?|at the (?:stove|sink|cooker)|(?:make|change|making|changing) the beds?)\b|\b(?:unload|load|lift|stack|unpack|shift|hump|lug)(?:s|ed|ing)? (?:\w+ ){0,2}?(?:boxes|pallets|crates|sacks|bales|stock|parcels|bricks|slabs|kegs)\b|\b(?:do|doing|done|manage) (?:the |my |all the |any )?hov(?:er|erring|ering)\b|\b(?:day|morning|afternoon|shift|week)s? (?:of )?(?:teaching|nursing|on the (?:wards?|floor|tills?|site|tools|buses))\b|\bteach(?:es|ing)? (?:year \d+|reception|a class|primary|nursery|pe)\b|\b(?:braid|plait)(?:s|ing)? (?!my )(?:\w+ )?hair\b|\b(?:do|doing) (?:braids|weaves)\b|\bbraid(?:s|ing)? and (?:do )?weaves?\b|\b(?:look(?:s|ing)? after|tend(?:s|ing)?|muck(?:s|ing)? out|milk(?:s|ing)?|shear(?:s|ing)?|herd(?:s|ing)?|round(?:s|ing)? up|see(?:ing)? to) (?:(?:my|the|a few|a|some|our|his|her|those|\d+) )?(?:\w+ )?(?:sheep|ewes|lambs|goats?|cows|cattle|herd|flock|hens|chickens|chooks|pigs|animals|beasts|livestock)\b|\bcut(?:s|ting)? (?:\w+ )?hair (?:all day|for a living|at the salon)\b|\bpush\w* (?:patients|hospital beds)\b|\bstack\w* shelves\b|\bshelf stack\w*\b|\b(?:delivery|post|paper|milk) rounds?\b/,
  giveway: /\b(?:goes|going|went|go) (?:on me|from under|out from under)\b|\b(?:knee|hip|leg|joint|it) (?:\w+ ){0,2}?(?:packs? (?:in|up)|gives? out|gave out|giving out|lets go|locks?|locking|locked)\b|\b(?:cant|wont|cannot|canna|cannae|doesnt|not) (?:\w+ )?hold (?:me|him|her)\b|^(?:to )?(?:feel|be|walk|stand) (?:\w+ )?(?:steady|steadier|sure footed)\b|\b(?:unsteady|balance|wobbles?|wobbling|topple|toppling)\b|\b(?:keeps?|kept|scared of|afraid of|frightened of|fear of|worried about) (?:\w+ )?(?:falling|tripping|stumbling|going (?:over|down)(?! (?:it|this|that|the|and)\b))\b|\bbeen down (?:\w+ ){1,2}times\b|\bdown (?:she|he|i) (?:goes|go|went)\b|\b(?:it|knee|hip|leg|thing) went (?:again|on me|from under)\b|\bif (?:he|she|i) (?:goes|go) (?:down|over)\b|\b(?:catch|steady) (?:my|him|her)self\b|\b(?:goes|going|went|gone) (?:right )?(?:from under|out from under|from underneath)\b|\b(?:knee|hip|leg|joint|kneecap|it|thing) (?:\w+ ){0,2}?(?:buckl\w+|gives? out|gave out|giving out|given out|packed (?:in|up)|(?:slip|pop)(?:s|ped|ping)? out|cav(?:es|ed|ing) in|crumpl\w+|(?:turns?|goes|went) to jelly)\b|\bbuckled\b(?! (?:up|in|my|his|her|the|into|on my)\b)|\bletting (?:me|him|her) down\b|\b(?:fold|folds|folding|folded|collaps\w+|slip|slips|slipped) (?:up )?(?:under|from under|underneath|beneath) (?:me|him|her)\b|\b(?:wont|will not|cant|cannot|doesnt|didnt|barely|wouldnt) (?:\w+ )?(?:hold|take|bear|support) (?:my weight|his weight|her weight|any weight)\b|\b(?:goes|going|went|gone|gives?|gave) (?:out )?(?:on|under|from under) (?:me|him|her)\b|\b(?:cant|cannot|couldnt|dont|can not) (?:\w+ )?(?:rely|depend|count) on (?:my|the|his|her|this|that) (?:\w+ )?(?:knee|leg)\b|\b(?:knee|leg|it) (?:just |suddenly )?drops me\b|\b(?:knee|leg) (?:\w+ )?(?:goes|went|gives) without (?:any )?warning\b/,
  shop: /\b(?:get|getting|do|doing|fetch|fetching|for|carry|carrying) (?:the|my|her|his|our) messages\b(?! (?:from|about|by|on|off|that|saying)\b)|\b(?:aldi|lidl|tesco\w*|asda|sainsbur\w*|morrisons|waitrose|walmart|costco|kroger|publix|woolworths|woolies|coles|the messages|do a big shop|corner shop|high street|carry\w* (?:\w+ ){0,3}(?:bags|shopping|groceries|vegetables|veg|messages))\b/,
  stairs: /(?<!\d )\b(?!\d*000\b)\d+ steps\b(?! (?:a|per|every|each|today|yesterday)\b)|\b(?:kerbs?|curbs?|escalators?|banisters?|bannisters?|up to (?:(?:my|his|her|their) )?(?:own )?bed|(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|\d+(?:st|nd|rd|th)|top) floor|(?:lifts?|elevators?) (?:(?:is|are|was|keeps?|always|often|has|have|been|just) )*(?:broke\w*|breaking|bust\w*|not working)|(?:lifts?|elevators?) (?:(?:is|are|was|always|often|been) )+(?:out(?! of)|down|off|stuck)|no (?:lift|elevator)(?! (?:home|to|there|from|back|for)\b)|(?:two|three|four|2|3|4) up|climb\w* (?:up )?to the|up and down with)\b|\b(?:foot ?bridge|over ?bridge)\b|\b(?:climb\w*|get\w* (?:up|over)|go\w* (?:up|over)) (?:the|a|that) (?:\w+ )?bridge (?:at|to|by) (?:\w+ ){0,2}?station\b/,
  socks: new RegExp(`${PUT_ON("trousers|underwear|knickers|underpants")}|\\b(?:cant|cannot|couldnt) (?:get|put|pull) (?:them|em) (?:back )?(?:on|off)\\b|\\b(?:shoelaces?|slippers on|toe nails?|(?:reach|touch|see|get to|cut) my (?:feet|toes|nails)|dress (?:my|him|her)self)\\b`),
  sudden: /\b(?:electric shocks?|twinges?|catches me|jabs?|jabbing|like (?:a )?lightning)\b|\bcatch(?:es|ing)? (?:in|at) (?:my|the|his|her) (?:\w+ )?(?:hip|groin)\b|\bstop(?:s|ping|ped)? (?:me|him|her) dead\b/,
  // The question compares with before. So "like myself" needs "again".
  better: /\b(?:feel|feeling|be|being) (?:\w+ )?(?:normal|human)\b|\bwant(?:s|ed)? (?:is )?(?:just )?(?:a|an|my) (?:normal|proper|ordinary) life\b|\bback to normal\b|\b(?:my|his|her) old self\b|\b(?:like me|(?:like|be|being|feel|feeling|become|for) (?:my|him|her)self) again\b|^(?:to )?(?:just )?(?:feel like|be) (?:me|myself)(?: again)?$|^(?:to )?feel (?:like|as|the way) i (?:did|used to|was)\b|^(?:to )?(?:(?:be able to|do|just|simply|absolutely|nearly|almost|literally) )*(?:everything|(?:(?:all )?(?:the )?things|what)(?= (?:that )?(?:i|we) ))(?: (?:really|i suppose|please|again|before|like before|(?:that )?(?:i|we) (?:used to|did|could)(?: do)?))+$|^(?:to )?(?:just )?(?:live|enjoy|enjoying|living) (?:(?:my|a|the rest of my) )?(?:life|normally|properly|fully|again|a little|like before)(?: again)?$|\b(?:get|getting|have|having) my (?:strength|confidence|energy|body|spark|mojo|groove|fitness|health) back\b|\b(?:have|having|live|living|lead|leading|enjoy|enjoying|back to) (?:an?|my|his|her) (?:\w+ ){0,2}(?:normal|ordinary|active|full|proper|decent|independent|pain ?free) life\b|\b(?:feel|(?<!\b(?:never|not|wont) )be) (?:\d\d|twenty|thirty|forty|fifty|sixty|young|younger|alive|well|fit|strong) again\b|\bworse (?:now |off )?than (?:before(?! (?:bed|lunch|breakfast|dinner|tea))\b|it was before|i was before|when i went in)|\bno better than (?:before|it was)\b/,
  result: /\bregret(?:s|ted|ting)?\b(?! to (?:say|tell|inform|report|admit)\b)|\bwish(?:es|ed)? (?:that )?(?:i|he|she|they|we|you)(?:d| had)? (?:never|not) (?:had|bothered|gone (?:for|through|ahead|in)|let|agreed)\b|\b(?:does|do|did|will|would) (?:(?:it|this|that|they)|(?:the|this|a|these) (?:new )?(?:op|operation|surgery|replacement|knees?|hips?|thing)) (?:(?:actually|really|even|truly|ever) )?works?\b(?! (?:out|on|with|for (?:my|the))\b)|\b(?:if|whether) (?:(?:the|this|an?|these) )?(?:new )?(?:op|operation|surgery|replacement) (?:(?:actually|really|even|truly) )?(?:works\b|is any good)|\b(?:is|was) (?:it|this|that|the (?:op|operation|surgery)) (?:(?:actually|really|even) )?(?:any good|worth it for (?:most )?(?:people|folks?|others))|\b(?:end|ends|ended) up (?:glad|happy|pleased|sorry|satisfied)\b|\bcomes? out of it (?:\w+ )?(?:glad|happy|pleased|sorry|better off)\b|(?<!\b(?:im|i am|am|so|very) )\b(?:glad|sorry) (?:they|people|most|folks?) (?:did|had|got|have had) (?:it|this|the (?:op|operation|surgery))\b|\bwish\w* (?:that )?(?:they|you|he|she|i)(?:d| had)? left (?:it|well alone)\b|\b(?:does|will) (?:it|this|the (?:op|operation|surgery)) (?:actually |really )?do what (?:they|it) (?:say|promise|claim)|\b(?:does|did) (?:it|this|the (?:op|operation|surgery|replacement)) (?:(?:actually|really) )?(?:make (?:a|any|much) difference|fix|sort|cure)\b|\b(?:does|did) (?:the )?(?:op|operation|surgery|replacement) (?:(?:actually|really) )?help\b|\bdid (?:it|this) help (?:people|others|folks?|most)\b|\b(?:people|they|you|most|folks?) wish\w* (?:that )?(?:they )?(?:hadnt|had not) (?:bothered|had it|gone)\b|\bhow (?:do|did) (?:most )?(?:people|folks?|others|patients) (?:get on with it|fare|find it)\b|\bwould (?:most )?(?:people|folks?|they|others) (?:do|have) it (?:all )?again\b|\b(?:op|operation|operations|surgery|replacements?) (?:\w+ )?(?:go|goes) well\b|\bhow successful (?:is|are)\b|\bif it (?:doesnt|dont|does not) work\b|\bcracked up to be\b|\b(?:are|were) (?:most )?(?:people|folks?|patients|they) (?:\w+ )?glad\b|\b(?:be|feel) sorry (?:that )?i(?:d| had)? (?:had it|did it|got it)\b/,
  wound: /\b(?:stuff|fluid|pus|yellow|leak\w*|ooz\w*|weep\w*|bleed\w*) (?:\w+ ){0,4}(?:dressing|bandage|wound|scar|cut)\b|\b(?:dressing|bandage|wound|scar|cut) (?:\w+ ){0,3}(?:leak\w*|ooz\w*|weep\w*|smells?|open(?:ed)? up)\b|\bincision\b|\b(?:red|angry|gaping|hot) (?:round|around|at|along) the edges\b/,
  again: /\bwill (?:it|they|this) last\b|\b(?:go|gone|going|goes|went|been) back in(?:to theatre)? (?:twice|again|to fix)\b|\btook it out\b|\b(?:redone|redoing)\b|\bwear(?:s|ing)? out\b(?! of\b)|\bcome loose\b|\bloosen\w*\b|\bdone (?:twice|again)\b|\bopen (?:it|me|him|her|them|the (?:knee|hip|leg)) (?:back )?up (?:again|a second time)\b|\bcut (?:me|him|her) open again\b|\b(?:ripped|taken) out and (?:done|redone|replaced)\b/,
  bleeding: /\b(?:haematoma|hematoma|blood collection|collection of blood|(?:leak|ooz|pour|seep)\w* (?:\w+ )?blood)\b/,
  urine: /\b(?:utis?|water infection|bladder infection|waterworks|cystitis)\b/,
  allergy: /\b(?:came|come|broke|breaking) out in (?:a )?(?:\w+ )?(?:rash|hives|blisters|welts)\b|\b(?:rash|hives|blisters) from (?:the |a )?(?:\w+ )?(?:plaster|tape|dressing|glue|stitches|tablets)\b/,
  readmitted: /\bback (?:in|into|to) (?:the )?(?:er\b|a and e|emergency room)/,
};

// The company that the words of the lists must keep here besides what COMPANY says: only in some, not in others, and
// weak where something else in the clause counts more.
const GETTING_UP = { only: /\b(?:up|out of|off|from|rise|rising|stand|standing) (?:\w+ ){0,4}?(?:chairs?|armchair|settee|sofa|couch|recliner)\b|\bstuck in (?:\w+ )?(?:chair|armchair|settee|sofa|couch|recliner)\b|\b(?:chairs?|armchair|settee|sofa|couch|recliner) (?:\w+ ){0,2}?(?:up|without)\b|^(?:(?:my|the|a|his|her|low|own|out|of|from|that|this|any) ){0,3}(?:chairs?|armchair|settee|sofa)$/, not: /\bs[ia]t(?:s|ting)? up (?:\w+ ){0,3}(?:in|on)\b|\b(?:lift|lifts|lifted|lifting|carry|hoist\w*|help|helps|pull|pulls|get|gets) (?:him|her|them|(?:my|our|his|her|the) \w+) (?:\w+ ){0,4}(?:chairs?|armchair|settee|sofa)|\bchairs? (?:\w+ )?up (?:\w+ )?(?:ramp|stairs|steps|hill|kerb)\b/ };

// Wanting to get up to bed at night is about getting there, and "to get up at night for the toilet" too: nothing hurts.
const NOTHING_HURTS = "^(?!.*\\b(?:pain\\w*|hurt\\w*|ach(?:e\\w*|ing)|throb\\w*|agony|cramp\\w*|stiff\\w*|sore|kill\\w*|wors\\w*|bad|uncomfortabl\\w*|comfortabl\\w*|comfy|settle|rest|turn\\w*|sleep\\w*|slept|asleep|wak\\w+|woke\\w*|awake)\\b).*";
const TO_BED = "\\b(?:up to|into|onto|(?:get|gets|getting|go|goes|going|gone|climb\\w*) (?:(?:up|back) )?in|(?:get|gets|getting) (?:(?:up|back) )?to|(?:go|goes|going|gone) up to) (?:(?:my|his|her|the|their|our|own) )*bed\\b";
const UP_FOR_THE_TOILET = "\\bget(?:s|ting)? up (?:(?:at|in the|during the) )?night (?:\\w+ ){0,4}(?:toilet|loo|wee|bathroom)\\b";
const orBedtime = (not) => new RegExp(`${not.source}|${NOTHING_HURTS}\\bto (?:\\w+ ){0,3}?(?:${TO_BED}|${UP_FOR_THE_TOILET})`);

// A night is about sleep where it is a good or a bad one. "I walk the dog every night" and "date night" are about something else.
const A_NIGHT = /\b(?:pain\w*|hurt\w*|ach\w+|throb\w*|agony|cramp\w*|stiff\w*|sleep\w*|slept|asleep|wak\w+|woke\w*|awake|rest|toss\w*|turn\w*|pillows?|bed|settle|comfortable|comfy|lie|lying|up|cry\w*|cries|worse|worst|bad|terrible|awful|rough|dread\w*|keep\w*|kept|disturb\w*|through|times|painkillers?|knees?|hips?|legs?|it|its|noise|hours?)\b.*\bnights?\b|\bnights?\b.*\b(?:pain\w*|hurt\w*|ach\w+|throb\w*|agony|cramp\w*|sleep\w*|asleep|wak\w+|awake|rest|bad|worse|worst|terrible|awful|dreadful|horrible|horrendous|ruined|broken|poor|hell|murder|torture|agony|long|through|without|when it|with it|knees?|hips?|legs?)\b|\b(?:full|whole|good|decent|proper|better|quiet|peaceful|entire|solid|unbroken|uninterrupted|undisturbed|restful) (?:\w+ )?nights?\b|^(?:(?:the|my|his|her|our|at|in|and|by|about|mostly|mainly|especially|during|every|all|long|late|also|just) )*nights?$/;

// One wish is one goal. "Usual work" is a job, the housework or working as such, and not "work in my garden". And what
// waits at the end of the way is no second goal: "walk to my allotment", "climb the stairs to sleep in my own bed".
const COMPANY_HERE = {
  shoe: SHOES, shoes: SHOES, boots: SHOES,
  dress: { only: /\b(?:to|can|cant|cannot|could|couldnt|or|still) (?:\w+ )?dress\b(?! (?:up|for|code|shop|size|fitting|rehearsal))|^(?:to )?dress\b(?! (?:up|for|code|shop|size|fitting|rehearsal|is|was)\b)|\bdress (?:my|him|her)self\b/ },
  dressing: { not: /\b(?:the|a|new|clean|fresh|wound|his|her|my|that|this) dressing\b|\bdressing (?:gown|room|table|up|is|was|came|chang\w*)\b/ },
  again: { only: /\b(?:operat\w*|surgery|replac\w*|theatre)(?: (?:on|all|over|the|my|it|up|done|through|once|a|same|knee|hip|for|this|that|yet|have|to|be|him|her|me))* again\b|\bagain (?:\w+ ){0,3}(?:operat|surg|replac|theatre)/ },
  chair: GETTING_UP, armchair: GETTING_UP, settee: GETTING_UP, sofa: GETTING_UP,
  knees: { not: /knees (?:god|that|they|the (?:good )?lord)/ },
  floor: { not: /\b(?:foot|leg|weight|toes) (?:\w+ )?(?:on|to) the floor|(?:shop|dance|ground|first|second|third|factory) floor/ },
  floors: { only: /\b(?:two|three|four|five|\d+|few|several|between|flights?|top|upper|up|down) (?:\w+ )?floors\b/ },
  garden: { not: /garden cent(?:re|er)|beer garden|garden (?:chair|party)|\b(?:sit|sits|sitting|sat|lie|lying|stand|standing|stroll\w*|tea|coffee|breakfast|lunch|dinner|eat|eating|read|reading|barbecue|bbq|drinks?) (?:\w+ )?(?:in|round|around) (?:the|my|our|his|her) (?:\w+ )?garden\b/ },
  allotment: { weak: true }, praying: { weak: true }, prayer: { weak: true },
  pray: { weak: true, not: /\b(?:i|we|they|you) (?:should |all |just |only |will |must )?pray\b(?! (?:on|at|five|5|standing|sitting|kneeling|properly))|pray (?:for|that|to|you|it)\b/ },
  golf: { weak: true, not: /golf club on/ },
  flight: { only: /\b(?:one|two|three|a|the|each|every|last|first|top|\d+) flights? (?:up|down|of)|flight of|(?:up|down) (?:a|one|the) flight/ },
  redo: { only: /redo (?:the |my |this |a |of )?(?:operation|op|surgery|knee|hip|joint|replacement)|^redo$|\b(?:need|have|a) (?:\w+ )?redo\b/ },
  job: { not: /(?:good|great|beautiful|lovely|nice|grand|bad|better|best|hip|knee|man|woman|person|big|hard|tough) job|job (?:lot|of it)/ },
  taxi: { not: /\btaxi (?:cant|cannot|can|wont|doesnt|will|never|only|driver|stops?|comes?|drops?|takes?|costs?)\b/ },
  market: { not: /\b(?:cattle|stock|job|labou?r|housing|property) market\b|\b(?:near|by|beside|behind|opposite|next to|outside|past) (?:the|our|that) (?:\w+ )?market|(?:sells?|selling|sold) (?:\w+ ){0,4}market|(?:stall|materials|stock|job|labou?r|black|flea) (?:\w+ ){0,2}market|market (?:stall|day|trader|garden|street|square|road|lane|town)\b/ },
  wake: { not: /\b(?:not|wont|never|dont|didnt) wake\b|wake up (?:after|from|at all|again|alive|in the middle|halfway)/ },
  walk: { not: /\bwalk (?:back )?(?:up|down|up and down|down and up)(?: \w+){0,3} (?:stairs|steps|staircase)\b|\bwalk (?:up|down)stairs\b|walk up (?:flat|apartment|building|no)\b|walk (?:me|us|him|her) through/ },
  scar: { weak: true, not: /show\w* (?:\w+ )?(?:the|her|his|my) scar|\bhow (?:long|big|large|wide|bad) (?:\w+ ){0,3}scar/ },
  car: { only: /\b(?:get\w*|got|climb\w*|into|out|by|fold\w*|swing\w*|sit\w*|ride|riding|travel\w*|trips?|journeys?|long|hours?|minutes?|own) (?:\w+ ){0,4}car\b|\bcar (?:journey|trip|ride|seat|door|hurts?|is|without)|^(?:the |my )?car$/, not: /car (?:park|keys?|boot|insurance)|(?:wash|clean|fix|hire|hired|buy|bought|sold|sell) (?:the|my|his|a) (?:\w+ )?car/ },
  "veg patch": { weak: true }, "vegetable patch": { weak: true }, "flower beds": { weak: true }, flowerbeds: { weak: true }, // like a garden
  "no lift": { not: /\bno lift (?:home|to|there|from|back|for)\b/ }, // a ride
  "on my feet": { not: /(?:im|i am|been|stay|be|stand\w*) (?:\w+ )?on my feet|\b(?:shift|service|day|hours?|mass|queue) (?:\w+ )?on my feet|\bon my feet (?:all|for|through|during|from|at|the whole)\b/ },
  wash: { not: /\ba (?:bit of a )?wash\b|wash (?:the|my|his|her|our) (?:car|dishes|windows?|floors?|clothes|dog)/ },
  washing: { not: /washing (?:up|machine|line|day)|(?:the|hang\w*|his|our) washing\b/ },
  bath: { not: /\bbath (?:my|the|our) (?:\w+ )?(?:baby|babies|kids?|children|child|toddler|twins|dogs?|grand\w+|mum|mam|mom|dad|husband|wife)\b|\b(?:visit\w*|round|around|explore|tour|near|city of|(?:go|going|get|trips?|travel\w*|drive|weekend|holiday|day|move|live|living) (?:\w+ )?(?:to|in|at)) bath\b(?! (?:my|him|her|the|them|without|again|alone|on|by|each|every|time|tub|or|and)\b)|\bbath (?:spa|abbey|for (?:a|the) (?:day|weekend))\b|bath ?time|\b(?:sea|river|bird|ice|sun|mud) bath|\b(?:over|next) to the bath\b|\bhold\w* (?:on )?(?:to )?the bath\b|\b(?:clean|scrub|bleach|wip)\w* (?:\w+ ){0,3}bath\b/ },
  cook: { not: /\b(?:our|the|a|good|my) cook\b|\bcook (?:comes|came|is|was|has|says|said)\b/, only: /\b(?:to|can|cant|cannot|could|couldnt|and|or|again|i) (?:\w+ )?cook\b|^cook\b/ },
  cleaning: { not: /cleaning (?:his|her|their) / },
  happy: { not: /\bbe (?:\w+ )?happy (?:(?:just|only) )?(?:to|if|\w+ing)\b/ }, // "I'd be happy just getting to the pond"
  steps: { not: COUNTED_STEPS },
  "gave way": { not: /\bgave way to\b/ },
  "lets me down": { not: /\b(?:never|not|nobody|he|she|daughter|son|wife|husband) (?:\w+ )?lets me down\b/ },
  // "Water infection" is about passing water, and no wound.
  infection: { not: /\b(?:water|bladder|urine|urinary|kidney|chest|ear|sinus|tooth|throat) infection/ },
  step: { not: /\bone step at a time\b|\bstep (?:class|classes|aerobics|dance|dancing|change|up (?:at|to)|down (?:as|from))\b|\b(?:do|doing|clean|cleaning|scrub\w*|sweep\w*|wash\w*) (?:\w+ ){0,3}step\b|(?:next|first|small|big|baby|a|every) step\b|step (?:by|mum|mother|dad|father|son|daughter|children|sister|brother|back|in for)|\bstep(?:s|ping|ped)? (?:(?:up|down|over|safely|easily) )?(?:into|in|out of|onto) (?:(?:the|my|a|his|her|that) )?(?:\w+ )?(?:shower|bath|tub|truck|van|ute|cab|lorry|car|bus|train|pick ?up|jeep)\b/ },
  "walking stick": { weak: true }, "walking sticks": { weak: true }, crutch: { weak: true },
  crutches: { weak: true, not: /(?<!\b(?:want to|hate to) )\bbe on crutches\b/ }, // "will I be on crutches" asks about the weeks after
  // "Not using a stick yet" tells how well it goes, and is no wish.
  stick: { not: /\bstick (?:people|m[ae]n|figures?|insects?|it|them|to|with|at)\b|\b(?:not|no|never|dont|doesnt|didnt|havent|hasnt|without) (?:\w+ ){0,5}stick (?:yet|so far|at the moment|for now)\b/ },
  cane: { weak: true, not: /\b(?:not|no|never|dont|doesnt|didnt|havent|hasnt|without) (?:\w+ ){0,5}cane (?:yet|so far|at the moment|for now)\b/ },
  bladder: { not: /\bgall ?bladder\b/ },
  pee: { not: /\b(?:squat\w*|crouch\w*|sit\w*|stand\w*) (?:\w+ )?(?:to|and|for a) pee\b|\bpee (?:standing|sitting|squatting|in the (?:bushes|woods))\b/ },
  fall: { not: /\bfall (?:in love|pregnant|asleep|apart)\b|\bfall (?:out(?! of)|in(?! (?:the|a|love))|behind)\b|\b(?:after|since|the|this|last|next) (?:the |a |his |her |my |that )?fall\b/ },
  shops: { not: /\bonline\b/ },
  miles: { not: /\b(?:driv\w*|drove|commut\w*|liv\w*|by (?:car|bus|train)) (?:\w+ ){0,4}miles\b|\bmiles (?:away|from|ahead|better|off)\b|\bstreets ahead\b/ },
  shop: { not: /\bonline\b|\b(?:books|accounts|cover\w*|shifts?) (?:\w+ ){0,2}for (?:the|a|my|her|his) (?:\w+ )?shop\b|\ball day\b|\bon (?:my|his|her|our) feet\b|\bbehind the (?:counter|till)\b|\bcustomers?\b|\b(?:charity|hospice|op|thrift|gift|betting|bridal|repair|body|barbers?|coffee|chip|corner|at the|at a) (?:\w+ )?shop\b|\b(?:ive|weve) got (?:a|the|my|our) (?:\w+ )?shop\b|(?:work\w*|volunteer\w*|help out|stand\w*|sit\w*|serv\w*|own|run|keep|open|have) (?:\w+ ){0,2}(?:in|at|a|the|my) (?:\w+ )?shop|shop (?:assistant|floor|keeper|window)|(?:ride|riding|cycl\w*|bike|drive|driving|scooter|bus|taxi) (?:\w+ ){0,3}to the shop/ },
  groceries: { not: /(?:bring|brings|get|gets|fetch|deliver\w*|carry) (?:him|her|them|me) (?:\w+ )?groceries/ },
  work: { not: /\b(?:tablets?|pills?|painkillers?|injections?|jabs?|physio\w*|exercises?|creams?|gel|treatments?|steroids?|medicines?|medication|brace|lift|phone|page|site|website|nothing|none(?: of (?:it|them|that|this|these|those))?|anything|something|that|this|it) (?:(?:do|does|did|dont|doesnt|didnt|will|wont|would|to|never|not|no longer|really|ever|just|only|has|have|hasnt|havent) ){0,3}work(?:s|ed|ing)?\b|\b(?:ladies|lads|girls|guys|boys|people|mates?|friends?|somebody|someone|everyone|woman|man|bloke|colleagues?) (?:\w+ )?(?:at|from) work\b|\bwork ?bench\b|\bwork (?:(?:in|on|at|with) )?(?:(?:the|my|our|his|her|their|a) )?(?:\w+ )?(?:gardens?|allotment|greenhouse|polytunnel|orchard|flower ?beds?|borders|(?:veg|vegetable|rose|raised) (?:patch|plot|beds?)|roses|vegetables|lawn)\b(?! cent)|\bwork (?:(?:it |this |that )?out|nights)\b|\bsocial work|\b(?:out of|before|after|at) work\b(?= (?:when|at|on)\b|$)(?<!\b(?:back|be) at work)|\b(?:daughter|son|she|he|they) works?$|\bwork (?:the|a|an) (?!land|farm|fields?|allotment|garden|soil|night|full|whole|day|week|shift|till|bar|door|stall|market)\w+|(?:knees|hips|legs?) (?:\w+ )?work\b/ },
  "my work": { not: /my work ?bench/ },
  blood: { only: /\b(?:los\w+|loss|much|lots?|need\w*|given?|transfus\w*) (?:\w+ ){0,3}blood\b|blood (?:loss|transfusion|everywhere|coming|on|through)/ },
  allergic: { not: /allergic to (?:the |my |his |her )?(?:dogs?|cats?|horses?|nuts?|peanuts?|pollen|grass|dust|feathers?|wasps?|bees?|shellfish|eggs?|milk|hospitals?|exercise)\b/ },
  bed: { not: orBedtime(/\b(?:make|making|made|change|changing|changed) (?:\w+ )?bed\b|(?:beside|by|next to|over|under|from|hospital) (?:\w+ )?bed|\bbed (?:is |was )?(?:down ?stairs|in (?:(?:the|my|our|his|her) )?(?:(?:front|living|dining|sitting|spare|back) ?room|lounge|kitchen|parlou?r|hall))\b/) }, // the bed as a thing: "they put a bed in the front room"
  awake: { not: /\bawake (?:for|during|while|when|through|throughout) (?:it|this|that|they|them|the (?:op\w*|surgery|whole|thing|procedure))\b|\byou(?:re| are| stay| keep)? awake\b|\b(?:will|would|can|could|ill|id|am|do) (?:(?:i|you|we|he|she|they) )?(?:be|keep|stay)(?: (?:me|you|him|her))? awake$|\bthey (?:keep|kept) (?:me|you|him|her|people) awake\b|\b(?:done|operat\w*|surgery) (?:\w+ ){0,3}awake\b/ }, // for the operation
  // "Is a private hip a better hip?" asks about the operation, and "I'm feeling so much better" is news.
  better: { not: /\bis it better\b|\b(?:until|till|til) (?:\w+ ){1,4}better\b|\bbetter (?:for \w+ )?(?:to|if|that|he|she|i|they|we|than)\b|^(?!.*\b(?:want|need)\b).*\bbetter (?:knees?|hips?|joints?|ones?|deal|operation|surgery|surgeon|hospital|replacement|material|type|brand|make|kind)\b|^(?:(?:and|but|so) )*(?:(?:im|i am|its|it is|things are|everything is|(?:(?:my|the) )?(?:knee|hip|leg)s? (?:is|are|s)) (?:(?:slowly|definitely|really|already|still) )*(?:doing|getting|feeling) (?:(?:much|a lot|so much|a little|a bit|slowly|way) )*better\b(?! (?:at|than))|(?:(?:its|but|and) )?getting better (?:every ?day|each day|all the time|by the day)\b)/ },
  improve: { not: /\bimprove (?:the |my |our |your )?(?:results?|outcomes?|chances?|odds|recovery)\b/ },
  sleep: { not: /\b(?:everybody|everyone|they|others|kids|children|dogs?|cats?|baby|guests|visitors) (?:all |just |still |always )?sleeps?\b|\bsleep (?:apn\w+|clinic|study)\b|\bsleep for (?:thinking|worry\w*|fretting)\b|\b(?:put|puts|putting) (?:\w+ ){0,2}to sleep\b|\b(?:stairs|upstairs)\b.* sleep (?:in|upstairs)\b/ },
  night: { only: A_NIGHT, not: orBedtime(/\b(?:date|girls|boys|lads|ladies|quiz|bingo|poker|darts|games?|wedding|opening|first|last|stag|hen|movie|film|curry|pub|club|dance|bonfire|\w+day) night\b|\bnight (?:out|away|at the|fishing|under|bus|flight|train|sky|club|owl|cap)\b|^good night$|\bmore than (?:a|one|1) night\b|\b(?:nobody|no ?one|anyone|someone|somebody|alone|on my own|by myself) (?:\w+ ){0,6}?(?:at|through the|during the|in the|over) ?night\b|\b(?:in|stay\w*|kept|keep \w+) (?:\w+ )?(?:for )?(?:a|one|1) night\b|(?:loo|toilet|commode|bathroom) (?:\w+ ){0,3}(?:at|in the|during the) night|going over it|in night|\b(?:work\w*|clean\w*|driv\w*|shifts?|guard\w*) (?:\w+ ){0,3}nights?\b|clock in the night|\ball night(?: \w+ing)?$/) },
  nights: { only: A_NIGHT, not: /\bfor (?:two|three|four|five|six|seven|eight|nine|ten|a few|a couple of|several|\d+) nights\b|\b(?:do|does|did|doing|on|work\w*) (?:\w+ ){0,2}nights\b|\bmore than \w+ nights\b|\b(?:two|three|four|five|six|seven|ten|\d+) nights (?:in|at|run\w*|away|b|b and b|stay|half|full)\b|\bnights are (?:me|us|mine|his|hers|ours)\b/ },
  "get up": { not: /get up (?:(?:and|or) down )?(?:(?:the|them|those|these|that|my|our|a|an|this) )?(?:\w+ )?(?:stairs?|steps?|hills?|ladders?|bank|fell|mountain|street|road|tree|loft|there|flight)\b|get up on (?!(?:my|his|her|me|your|their|to) )|get up (?:snowdon|helvellyn|scafell|kinder|skiddaw|ben \w+|pen y \w+)\b|get up (?:in|at|during|early|late|into|onto|to|\d)/ },
  // Whoever sees no point in getting up doesn't speak of a chair.
  "standing up": { not: /\b(?:cook|iron|work|wash|eat|shower|bak|paint|teach|sing|sleep|talk|chat|sign|speak|read)\w*\b.* standing up$/ },
  "stand up": { not: /\bstand up (?:comedy|comics?|comedians?|paddle\w*|for (?:my|him|her|them|your|our|what)|to (?:him|her|them|bullies))\b/ },
  "getting up": { not: /\b(?:point|reason|sense|use) (?:of|in|to|for) getting up|getting up (?:(?:and|or) down )?(?:(?:the|them|those|these|that|my|our|a|an|this) )?(?:\w+ )?(?:stairs?|steps?|hills?|ladders?|bank|fell|mountain|street|road|tree|loft|there|flight)\b/ },
  // "Grandkids in Perth" are far away, and not on the floor. Nor is a trip to the zoo with them.
  grandkids: { only: /\b(?:play\w*|floor|ground|carpet|down|games?|crawl\w*|kneel\w*|get up)\b/, not: /\bhave (?:\w+ )?grandkids (?:over|round|to stay|for)\b|\bgrandkids (?:\w+ )?(?:in|over in|down in) (?!the (?:garden|park|pool|yard|house)\b)/ }, grandchildren: { only: /\b(?:play\w*|floor|ground|carpet|down|games?|crawl\w*|kneel\w*|get up)\b/, not: /\bhave (?:\w+ )?grandchildren (?:over|round|to stay|for)\b|\bgrandchildren (?:\w+ )?(?:in|over in|down in) (?!the (?:garden|park|pool|yard|house)\b)/ },
  toilet: { only: /(?:off|from|onto|on|use|using|low) (?:\w+ ){0,2}toilet|^(?:the )?toilet|toilet (?:seat|without|alone|on my own|by)/ },
  hurts: { not: /\bhurts? (?:when|if) (?:i|you|they|he|she|we) (?:press|touch|poke|prod|push on|squeeze)\b|\bnothing (?:really|actually|even|much) hurts\b|\bnothing hurts(?:$| (?:yet|really|at the moment|me|right now|much)\b)/ },
  pain: { not: /pain in the (?:neck|backside|bum|arse|ass|butt|rear)|\bno pain no gain/ },
};

// What nobody was asked about: more words for the lines of NEVER_ASKED, each by a word that only this line has (also), what
// they do not mean (not), and for one line what counts here in its place (instead). Where a line is of many kinds, "golf,
// tennis and netball" are as many wishes, and "tennis, and tennis again" is one.
const HERE = {
  horse: { not: /\briding (?:(?:my|me|the|a) )?(?:\w+ )?(?:motorbikes?|motorcycles?|harley|triumph|honda|yamaha|kawasaki|ducati|bullet|enfield|moped|vespa|activa)\b/ },
  dancing: { also: /\b(?:quickstep|waltz\w*|tango|foxtrot|jive|jiving|ceilidhs?|salsa|zumba|rumba|bhangra|garba)\b/ },
  jogging: { not: new RegExp(`\\brunning since\\b|\\b${RUNS}|\\brun(?:s|ning)? (?:(?:a|the|my) (?:\\w+ )?(?:temperature|fever|risk|bath|tap|numbers?|figures?|tests?|sums?|search)|it|this|that|these|by|out|late|low|short|hot|in (?:the|my|our) family)\\b`) },
  tennis: { kinds: true, also: /\b(?:5|five|6|six|7|seven) ?a ?side\b|\b(?:net ?ball|volley ?ball|basket ?ball|base ?ball|soft ?ball|pickle ?ball|foot ?ball|racke?t ?ball|corn ?hole|ping ?pong|badmington|rugby|hockey|lacrosse|rounders|hurling|camogie|karate|judo|taekwondo|aikido|kung fu|martial arts?|boxing(?! (?:day|up|clever|the|it|them)\b)|gymnastics|parkruns?|triathlons?|bouldering|skateboard\w*|tai ?chi)\b/, not: /\b(?:the|of) bowls\b|\b(?:hockey|rugby|basketball|baseball|volleyball|judo|boxing|karate) (?:players?|coach|teachers?|instructor|club|injur\w+|accident|fans?|supporters?|career|days|champion\w*|league|union|ground|stadium|match|game|season|results?|on (?:the )?(?:tv|telly))\b|\bwatch\w* (?:\w+ ){0,3}(?:hockey|rugby|basketball|baseball|volleyball|boxing)\b/ },
  yoga: { kinds: true, also: /\b(?:crossfit|(?:spin(?:ning)?|step) class(?:es)?|step aerobics|deadlifts?|workouts?|lunges|childs? pose|down(?:ward)?(?: facing)? dog|warrior (?:pose|one|two)|(?:lotus|pigeon) (?:pose|position)|sun salutations?)\b|^(?:to )?(?:just )?(?:exercise|work out|working out)(?: (?:again|more|properly|regularly|every day|at home|at the gym|with (?:my|the) \w+))*$/, not: /\b(?:walk\w*|stand\w*|stood) (?:with|in) a crouch\b/ },
  skiing: { kinds: true, also: /\b(?:snowboard\w*|sledg\w+|sledding|snow ?shoe\w*|wind ?surf\w*|paddle ?board\w*|water ?ski\w*)\b/ },
  ladders: { kinds: true, also: /\b(?:rock climb\w*|abseil\w*|scrambling|backpacking)\b|\b(?:walk|climb|get|hike|go)\w* (?:up )?(?:ben \w+|snowdon|helvellyn|scafell(?: pike)?|skiddaw|pen y fan|table mountain|croagh patrick)\b|^(?:(?:go|to) )?backpack$/ },
  cycling: { also: /\b(?:biking|e ?bik\w+)\b/ },
  swimming: { also: /\bsw[au]m|\b(?:aqua ?(?:fit|aerobics|jog\w*|robics)|water aerobics)\b/ },
  holiday: { also: /\b(?:holidays|vacation|cruises?|trips? to|long (?:haul )?flights?|long haul)\b/, not: /\bflying (?:around|about|round)\b/ },
  sex: { also: /\b(?:love life|marital|cuddl\w*|be(?:ing)? with (?:my|your|his|her) (?:husband|wife|partner)|(?:husband|wife|partner) (?:\w+ ){0,2}in bed)\b/ },
  carry: { also: /\bback (?:my|the|our|her) (?:grand\w+|baby|child|twins)\b/, not: /\bcarry (?:on|with (?:you|me|him|her|us))\b|\bcarrying on\b|\blift (?:is|does|was|at|in)\b|carry\w* (?:\w+ ){0,3}(?:shopping|groceries|bags|vegetables|veg|messages)\b/ },
  // Whoever is afraid that it muddles somebody, or was once sick from it, doesn't ask how dangerous it is.
  anaesthetic: { not: /an(?:a|)esthetic (?:\w+ ){0,2}(?:still|coming|wear|wore|worn)|an(?:a|)esthetic (?:will|would|might|may|could|did|does) (?!kill)|\b(?:bad|rough|funny|sick|ill|reaction|trouble) (?:\w+ ){0,3}an(?:a|)esthetic|\b(?:never|didnt|did not) (?:come|came|wake|woke) (?:round|around|up|to)\b/ },
  dying: { not: /\b(?:until|till|til|before) (?:i|we|he|she) die\b/ }, "to die": { not: /\b(?:until|till|til|before) (?:i|we|he|she) die\b/ },
  "giving way": { also: /\bdown (?:she|he|i) (?:goes|go|went)\b|\b(?:hip|leg) (?:\w+ ){0,2}?(?:buckl\w+|gives? out|gave out|giving out|gave way|packs? (?:in|up)|locks?|locked)\b|\b(?:wont|will not|cant|cannot|doesnt) (?:\w+ )?(?:hold|take|bear|support) my weight\b|\b(?:goes|going|gone|went) from under (?:me|him|her)\b/ },
  socks: { instead: /\b(?:socks?|tights|(?<!(?:compression|surgical|support|pressure|embolism|ted|flight) )stockings|(?:put\w*|get\w*|pull\w*|tie|tying|do|doing|wear|wearing|on|off|without|my own) (?:\w+ ){0,3}shoes?|shoes?(?= (?:\w+ )?(?:on|off)\b)|^shoes?$|shoelaces?|laces|(?:put\w*|get\w*|pull\w*|into|on|off|own|my) (?:\w+ ){0,3}trousers|trousers (?:\w+ )?(?:on|off)\b|dressed|dress (?:my|him|her)self|toe ?nails?|(?:reach|touch|cut) my (?:feet|toes|nails))\b/ },
};
const NEVER_ASKED_EITHER = [
  { find: /\b(?:swing|throw|cock|get|sling|lift)\w* (?:a|my|me|the|one|his|her) leg over (?:(?:a|my|me|the|his|her|that) )?(?:\w+ )?(?:bike|motorbike|motorcycle|harley|triumph|honda|yamaha|kawasaki|suzuki|ducati|bullet|enfield|moped|scooter|vespa|activa|quad)\b|\b(?:on|onto) (?:the )?back of (?:(?:a|my|me|the|his|her) )?(?:\w+ ){0,2}?(?:bike|motorbike|motorcycle|moped|scooter|quad)\b|\b(?:get|getting|be|hop|hopping) back (?:on|onto) (?:(?:my|me|the) )?(?:harley|triumph|honda|yamaha|kawasaki|suzuki|ducati|bullet|enfield|moped|vespa|activa)\b|\brid(?:e|ing) (?:(?:my|me|the|a) )?(?:\w+ )?(?:motorbikes?|motorcycles?|harley|triumph|honda|yamaha|kawasaki|ducati|bullet|enfield|moped|vespa|activa)\b/, closest: ["transport"] },
  { kinds: true, find: /\b(?:for|at|to) (?:church|chapel|mass|temple|mosque|gurdwara|synagogue)\b(?! (?:road|street|lane|hill|hall|school)\b)|\b(?:sunday|morning|evening|midnight|friday|saturday) (?:service|mass|worship)\b|\b(?:church|chapel) service\b|\bservice at (?:st \w+|the (?:church|chapel|temple))|\b(?:prayers|worship) at (?:the |my )?(?:mosque|temple|gurdwara|synagogue|church)\b|\b(?:mosque|gurdwara|temple|synagogue|chapel) (?:every|each) (?:morning|week|day|friday|saturday|sunday|evening)\b|\b(?:dominoes|whist(?: drive)?|mahjong|coffee mornings?|quiz nights?)\b|\b(?:bridge|card|chess|lunch|book|knitting|quilting|sewing) club\b|\bmens shed\b|\b(?:day|community|senior) cent(?:re|er)\b|\b(?:at|to|watch\w*) the (?:cricket|footie|rugby|races|match|football)\b(?! (?:on|from) (?:the )?(?:tv|telly|television|sofa|radio)\b)/, closest: ["walk", "transport"] , weak: true },
  { find: /\b(?:watering|feeding|(?:to|can|still) water) (?:my|the|his|her|our|all the) (?:\w+ )?(?:plants?|pots|tomatoes|flowers|roses|vegetables|veg|baskets|seedlings|chickens|hens|chooks|ducks)\b/, closest: ["work", "walk"] },
  { find: /\b(?:go|goes|going|get|gets|getting) (?:anywhere|nowhere|out (?:any ?more|much|now|at all|of the house))\b|\bleave the house\b|\bhousebound\b|\bstuck (?:indoors|at home|in the house)\b|\bprisoner in (?:my|his|her) (?:\w+ )?(?:home|house|flat)\b/, closest: ["walk", "transport"] },
  { kinds: true, find: /\b(?:weight ?(?:training|lifting)|lift(?:ing)? weights|body ?pump|kettle ?bells?)\b/, closest: ["work", "stand"], weak: true },
  { kinds: true, find: /\b(?:bingo|choir|darts|snooker|carnival|cinema|opera|concerts?|festivals?|fishing|angling|camping|caravan\w*|motorbikes?|motorcycles?|mopeds?|scooter riding|riding (?:\w+ )?scooter|boating|canoe\w*|kayak\w*|rowing|(?:go|going|get|getting|back) (?:\w+ )?to (?:the )?(?:pub|club|church|chapel|mass|temple|mosque|gurdwara|synagogue|match|games?|races)|(?:go|going|get|getting|back) (?:\w+ )?to the (?:movies|pictures)|panto\w*|(?:theme|amusement|water) parks?|roller ?coasters?|(?:county|state) fairs?|(?:car|boat) shows?|car boot sales?|flea markets?|art galler(?:y|ies)|safaris?|(?:ball|baseball) games?)\b/, closest: ["walk", "transport"], weak: true },
  { find: /\bheels\b/, not: /my heels|heels? (?:hurt|is|are|pain)/, closest: ["walk", "stand"] },
];
const either = (...patterns) => new RegExp(patterns.filter(Boolean).map(({ source }) => source).join("|"));
const ENTRIES = NEVER_ASKED.map((entry) => {
  const [, more] = Object.entries(HERE).find(([word]) => entry.find.test(word)) ?? [];
  return more ? { ...entry, kinds: more.kinds, find: more.instead ?? either(entry.find, more.also), not: (entry.not || more.not) && either(entry.not, more.not) } : entry;
});
ENTRIES.splice(ENTRIES.findIndex(({ find }) => find.test("dying")), 0, ...NEVER_ASKED_EITHER); // whoever asks about dying asks about nothing else

const entryFor = (said, joint, { weak }) => ENTRIES.find((one) => (!one.joint || one.joint === joint) && (weak || !one.weak) && one.find.test(said) && !one.not?.test(said));
const closestOf = ({ closest }, joint) => (Array.isArray(closest) ? closest : closest[joint] ?? []);

const IN_GENERAL = /^(?:sports?|gym|workouts?|exercise|work out|working out)$/; // "I miss sport, I miss tennis"
const stemOf = (word) => word.replace(/[ -]/g, "").replace(/(?:ing|es|s|e)$/, "").replace(/(\w)\1$/, "$1");
// Of a weak line, whose words stand in many a story, another kind counts only where the clause is about it: "fly fishing".
const ABOUT_IT = /^(?:(?:and|or|also|plus|to|go|going|get|getting|back|my|our|the|some|more|a bit of|fly|sea) )*$/;

/** Whether a wish of this line is new next to those that are named: line > the kinds of it. */
function isNewWish(named, entry, said) {
  const { 0: word = "", index = 0 } = (entry.kinds && entry.find.exec(said)) || {}, kinds = named.get(entry);
  if (!kinds) return Boolean(named.set(entry, new Set([stemOf(word)])));
  if (!entry.kinds || IN_GENERAL.test(word) || kinds.has(stemOf(word)) || (entry.weak && !ABOUT_IT.test(said.slice(0, index)))) return false;
  return Boolean(kinds.add(stemOf(word)));
}

// "My knees are killing me" tells how bad it is. It is about pain when nothing else is named. In the same way "my
// bees" and "getting over the stile is hard" count, where the page would find nothing at all.
const KILLING = /\b(?:knees?|hips?|legs?|it|they|this) (?:is|are|s) (?:\w+ )?(?:killing|murdering) (?:me|him|her)\b|\b(?:its|theyre) (?:killing|murdering) (?:me|him|her)\b|\b(?:it|knees?|hips?|legs?|joints?) (?:\w+ )?aches?\b|\b(?:painkillers?|tablets?|pills?|paracetamol|co ?codamol|codeine|tramadol|morphine|ibuprofen|naproxen|injections?|jabs?) (?:(?:have|has|just|really|even|can|do|does) )*(?:dont|doesnt|do not|does not|didnt|wont|not|barely|hardly|scarcely|never|no longer|stopped|do nothing|does nothing|wore off|worn off|wear off|wears off)\b/;
const ANY_LIFE = /\b(?:an?|my) (?:normal|proper|ordinary) life\b/;
// "Is it worth it?" asks how it went for people. Beside a goal of their own the guide answers that with a card.
const WORTH_IT = /\b(?:is|was) (?:it|this|that|the (?:op|operation|surgery)) (?:(?:actually|really|even) )?worth (?:it\b|doing|having|the (?:\w+ )?(?:pain|bother|trouble|wait|hassle|risk|effort)|all (?:the|that)\b)|\bwill it (?:have been|be) worth\b/;
// "Kneel at the altar rail and get up again": the question about kneeling is about both.
const UP_AGAIN = /^(?!.*\b(?:chairs?|armchair|settee|sofa|toilet|loo|seat|bed|pew|bench)\b).*\bup (?:again|afterwards?|off (?:it|the (?:\w+ )?(?:floor|ground|carpet|grass)))\b/;
// "I read that 1 in 5 regret it. I want to sleep": a number from somewhere else is what they come with only where nothing
// of their own stands beside it.
const FROM_ELSEWHERE = /\b(?:read|reads|heard|saw|told|says?|said|tells?|reckons?|claims?|according to)\b.*\b(?:\d+|one|two|three|four|half|most|many|few|some|a third|a quarter) ?(?:in|out of|of|percent|per cent|people|patients)\b/;
// The lists know "I pray", and whoever asks for somebody else writes "he prays".
const THEY_DO = /\b(kneel|pray|garden|bake|climb|dance|swim|sing|play|jog|ski|cycle|golf)s\b|\b(go|do)es\b/g;
const THEIR_OWN = /^(?:(?:and|but) )?(?:my|our) (?:\w+ )?(?:son|daughter|grandson|granddaughter|nephew|niece|lad) (?:plays?|does|runs|rides|swims|dances|skis|sings|coaches|teaches)\b(?!.* with (?:me|us)\b)/; // "my son plays football", and nobody asks for him
// "My son wants to book a cruise", "they want an answer by Friday". But "my daughter wants me to dance at her wedding" is a wish of both.
const OTHERS_WANT = long(/^(?:(?:and|but|so|because|now|then) )*(?:they|(?:my|our|the) (?:\w+ )?(?:sons?|daughters?|kids|children|family|boss|agency|company|doctors?|gp|surgeons?|physio\w*|nurses?|hospital|council|school|teacher|coach|trainer|neighbou?rs?|friends?|mates?|brothers?|sisters?|in laws?|grand\w+)|every(?:body|one)|(?:some |other )?people) (?:\w+ )?(?:wants?|wanted|would (?:like|love)|hopes?|hoped|wish|wishes) (?!(?:me|us|him|her) (?:to|back|up)\b)(?!.*\b(?:with|for|to|around) (?:me|us)\b)/);
const OF_MINE = /^(?:(?:and|but|so|as|because) )?(?:i|im|ive|we|were|weve)\b/; // "I'm a nurse, and my patient asks": that job is not hers
const ASKS_AT_ONCE = /^(?:do|have) (?!(?:a|an|the|my|our|some|more)\b)/; // "Do dogs count?", and not "Do a cartwheel?"
const STILL_CAN = /^(?:(?:and|but|now) )?(?:i|he|she|we) can /;
const ON_THE_WAY = new Set(["shop", "transport", "work"]);
const TO_WORK = /\b(?:to|from|before|after) (?:my )?work\b/; // "a ladder to do the gutters" is about work as well
// What people name in a story without wanting it: a bus, a shop, the first floor.
const IN_A_STORY = new Set(["kneel", "night", "wash", "transport", "walk", "stand", "work", "shop", "stairs", "socks"]);
// "I want to know if I can climb a gate" is no question of whether to have it.
// "It goes whenever I come down the stairs" is a story, and the stairs are what it is about.
const EACH_TIME = /\b(?:every ?time|each time|whenever) (?:i|he|she|we) (?:\w+ )?(?:come|go|walk|get|climb)\w* (?:up|down) /;
// "I'm up half the night with it" tells, and what it tells of is what they want rid of.
const BAD_NIGHT = long(/\b(?:(?:up|awake) half the night|(?:keep|keeps|keeping) me (?:up|awake)|wak(?:es|ing) me|(?:cant|cannot) (?:get to |stay )?(?:sleep|asleep)|toss\w* and turn\w*|sit(?:ting)? up (?:in (?:a|the) chair )?(?:at|all) night)\b/);
const IF_THEY_CAN = /\bknow (?:what|if|whether)(?= (?:(?:i|he|she|we|they) (?:can|could|(?:will|would) (?:ever )?be able to)|(?:ill|hell|shell|well|theyll) (?:ever )?be able to) (?!(?:go through|cope|face|bear|(?:do|take|stand|have|manage)(?= (?:it|this|that|them|both|all|any|more|much|another|time|surgery|an?|the)\b|$)|wait|afford|trust)\b))/g;

// "My knees are fine", "my neighbour did both knees" and "go down on one knee" do not name the joint they come with. "THR"
// is a total hip replacement, and "thr hill" is a slip.
const NOT_THEIR_JOINT = /\b(?:on|onto) (?:one|bended) knees?\b|\b(?:my|the|her|his) (?:knee|hip)s? (?:are|is|s|work|works) (?:just |perfectly |still )?(?:fine|ok|okay|alright|all right|good|great)\b|\b(?:neighbou?r|friend|colleague|cousin|(?:brother|sister) in law|mate|pal)s? (?:did|got|had|has had) (?:\w+ ){0,2}?(?:knee|hip)s?\b(?: (?:done|replaced|replacement|op|operation))?/g;
const THR = /(?<!\b(?:a|my|her|his|had|left|right|total|bilateral|double|after|since|post|for) )\bthr\b(?! (?:surgery|op|operation|recovery)\b)/g;
const POINTS_TO_THE_HIP = /^(?!.*\b(?:knee|hip)s?\b).*\b(?:groin|dysplasia)\b/;

// "To do the gutters" and "it hurts when I get up" ask nothing, though agents/asks.js has to look into them.
const ASKS_IN_PASSING = /\b(?:can|could|should|will|would|may|am|is|are|does|did|do) (?:i|we|she|he|they|you)\b|\b(?:does|will|would|is|can|could|should) it\b|\b(?:wonder\w*|(?:to|dont|not) know|tell me|asking|ask|sure|no idea|find out|curious) (?:\w+ ){0,3}(?:if|whether|what|when|how|who|which|where|why)\b/;
function isPutAsAQuestion(sentence) {
  const plain = fold(sentence).text;
  return asksOpenly(sentence) && (/[?？]/.test(sentence) || !(isADoing(plain) || onlyTells(sentence)));
}
const asks = (sentence) => isPutAsAQuestion(sentence) || ASKS_IN_PASSING.test(fold(sentence).text);

// "What are my chances of walking without a stick?" "Do people sleep better afterwards?" That is what our figures say, and no
// card knows better. How long a new joint lasts, or how it is after three weeks, is another question.
const CHANCES = /\b(?:chances?|odds|likelihood|probability)\b|\bhow (?:likely|many (?:people|patients|of (?:us|them|you)|women|men))\b|\bwhat (?:percentage|proportion|share) of (?:people|patients|women|men)\b|^do (?:most |many |some |other )?(?:people|patients|others)\b/;
const HOW_LONG = /\b(?:years?|lasts?|decades?|days?|weeks?|(?<!\b(?:6|six) )months?)\b/;
// "I play the organ. Will I be able to do that again?" asks for what they told before.
const POINTS_BACK = long(/\b(?:(?:will|can|could|would|should|shall|might|may) (?:i|we|he|she|mum|mom|mam|dad|nan|gran|(?:my|our) \w+) (?:(?!have|need)\w+ ){0,4}?|(?:able|possible|possible for (?:me|us|him|her)|chance (?:i|we|he|she) (?:can|could|will|might)(?: still)?) (?:to )?)(?:do|doing|manage|managing|go back to|get back to|carry on with|keep up|return to|continue) (?:that|this|it|those|these|all that|all this)\b(?! (?:\w+ )?(?:operation|op|surgery|page|site|website|test|exercises?|physio\w*)\b)|\b(?:will|would|can|could) (?:that|this|it) (?:still )?be possible\b/);
// "I'm a lollipop lady and I don't want to give it up."
const GIVES_IT_UP = long(/\b(?:dont|do not|wont|will not|cant|cannot|never|refuse|refuses|hate|not) (?:\w+ ){0,4}?(?:(?:give|giving) (?:it|that|this|them) (?:all )?up|(?:stop|stopping|lose|losing|quit) (?:it|that|this|them|doing (?:it|that|this)))\b/);
// "Fencing (the sport, not the garden)". But "I can't do a thing. Not the stairs, not the garden" tells of both, and "I manage the shops, not the stairs" of one.
const ONLY_POINTS = /\b(?:back (?:to|at|on|into)|doing) (?:it|that|them)(?: again)?$/;
const LEFT_OUT = /^(?:(?:but|and|its|it is|just|only) )*not (?:in |on |at |for |to |by )?(?:the|my) (?:\w+ )?\w+(?: (?:in|on|at|by) (?:the|my) \w+)?$/, AT_A_LOSS = /\b(?:nothing|anything|a thing|much|no longer|any ?more|even|can|could|able|manage\w*|fine|ok|okay|alright)\b/, CANNOT = /\b(?:cant|cannot|couldnt|unable)\b/;
const pointsBack = (text) => { const plain = mended(text); return GIVES_IT_UP.test(plain) || POINTS_BACK.test(plain) && !/\b(?:when|how (?:soon|long|quickly)) (?:can|will|could|until|before|should|am|is)\b/.test(plain) && !HOW_LONG.test(plain); };
const asksHowItWent = (sentence) => CHANCES.test(sentence) && !HOW_LONG.test(sentence);

/** What they wrote without the quote marks and brackets around it: {"goal": "sailing"}. */
const bare = (quote) => { const inside = quote.replace(/^["“{[]+\s*|\s*["”}\]]+$/g, ""); return /["“”{}[\]]/.test(inside) ? quote : inside || quote; };
const folded = (text) => fold(text).text;
const mended = (text) => withoutSlips(folded(text));

// "piano / chess / my dog", "1) stairs 2) sleep". Only where each part is an answer by itself.
const SIGN_BETWEEN = /\band\/or\b|\s*[•·|+]\s*|\s[/&]\s|(?<=[a-z]{3})\/(?=[a-z]{3})|(?:^|\s)\(?\d{1,2}[.)]\s/gi;
const COUNTED = /^(?:in (?:this |that )?order:? )?\(?1[.)]? .*\s\(?2[.)]? .*\s\(?3[.)]? /i, NUMBER = /(?:^|\s)\(?[1-9][.)]?\s/g; // "1 my laces 2 the pier 3 the dodgems"
function atTheSigns(clause) {
  const isCounted = COUNTED.test(clause.text), signs = [...clause.text.matchAll(isCounted ? NUMBER : SIGN_BETWEEN)], ends = [...signs.map(({ index }) => index), clause.text.length];
  const parts = [0, ...signs.map(({ index, 0: sign }) => index + sign.length)].map((from, i) => ({ text: clause.text.slice(from, ends[i]), start: clause.start + from, end: clause.start + ends[i] })).filter(({ text }) => text.trim());
  return parts.length > 1 && (isCounted || parts.every(({ text }) => isListed(mended(text)))) ? parts : [clause];
}

/** "swimming gardening holidays": where they forgot the commas, each word is a clause. */
const inWords = (clause) => (/^\S+(?: \S+){2,7}$/.test(clause.text) && isARow(mended(clause.text)) ? [...clause.text.matchAll(/\S{3,}/g)].map(({ 0: text, index }) => ({ text, start: clause.start + index, end: clause.start + index + text.length })).filter(({ text }) => !/^(?:just|only|well|and)$/i.test(text)) : [clause]);
const apart = (clause) => atTheSigns(clause).flatMap(inWords);

/** The clauses of a text, each with the sentence it stands in, and whether it comes first behind another one. */
function* inSentences(text) {
  const ends = [...text.matchAll(/[.!?\n]/g)].map(({ index }) => index);
  let i = 0, from = -1, to = -1, sentence = "";
  for (const clause of clauses(text).flatMap(apart)) {
    while (ends[i] < clause.start) i += 1;
    let last = i;
    while (ends[last] < clause.end) last += 1; // "Mr. Alvarez" is in one clause
    const start = i ? ends[i - 1] + 1 : 0, end = ends[last] ?? text.length;
    if (start !== from || end !== to) [from, to, sentence] = [start, end, text.slice(start, text[end] === "?" ? end + 1 : end).trim()];
    yield { clause, sentence, isFirst: start > 0 && !text.slice(start, clause.start).trim() };
  }
}

/** What it reads before the visitor's own words, see practise(). */
const TO_PRACTISE = ["Knee", "I am a nurse", "I want to kneel", "Will I sleep through the night again?", "My mum is 82", "She can't get her socks on, and her hip hurts", "I hope she can climb the stairs again and get up from a chair"];

/** Reads for one Words, which asks it as long as the visitor writes English. */
export default class Openly {
  #words;
  #lists; // question id > [{ word, find }], and one pattern for all of them, because most clauses have none
  #anyOf;

  constructor(words) {
    this.#words = words;
    this.#lists = new Map([...words.lists].map(([id, list]) => {
      const more = (MORE[suffixOf(id)] ?? []).map((word) => ({ word, find: phrase(word) })), find = OTHERWISE[suffixOf(id)];
      return [id, [...list, ...more, ...find ? [{ find }] : []]];
    }));
    this.#anyOf = new Map([...this.#lists].map(([id, list]) => [id, either(...list.map(({ find }) => find))]));
  }

  /**
   * Reads a little at a time while the visitor still writes. A browser makes each pattern when it is first used, and that
   * takes far longer than using it. Without this the first message of all held the page for 0.15 seconds on our computer.
   */
  * practise() {
    for (const find of [...this.#anyOf.values(), ...ENTRIES.map(({ find }) => find)]) yield quick(find);
    for (const text of TO_PRACTISE) for (const read of ["jointIn", "tellsOfAJob", "match", "askedFor"]) yield this[read](text, "knee");
  }

  /** The joint a text is about, or null. */
  jointIn(text) {
    const plain = fold(text).text, isMeant = /\bTHR\b/.test(text) && /\p{Ll}/u.test(text);
    const left = [NOT_THEIR_JOINT, ...isMeant ? [] : [THR]].reduce((rest, pattern) => rest.replace(pattern, " "), plain);
    const right = isInEnglish(text) ? withoutSlips(left) : left; // "nee" is "no" in Dutch, so what stands there counts first
    return jointIn(left === plain ? text : left) ?? jointIn(right) ?? (POINTS_TO_THE_HIP.test(right) ? "hip" : null);
  }

  /** What a text says about somebody's goals, as Words.match returns it. */
  match(text, joint) {
    const endsAsking = once((sentence) => { const last = clauses(sentence.split(/[.!?;]\s/)[0]).at(-1)?.text; return Boolean(last) && isPutAsAQuestion(last); });
    const isClear = isInEnglish(text), plainly = isClear ? (words) => withoutWordsAround(mended(words)) : folded; // elsewhere only the lists count, as for a request
    const goals = new Map(), unasked = [], whole = plainly(text), work = `${joint}-work`;
    const named = new Map(); // "Quickstep! He still goes dancing": one wish
    const forThem = isClear ? askedFor(text) : null, isForThem = isClear && (forThem ?? mayAskFor(text)) !== null, fromElsewhere = new Set();
    let job = null, bad = null, atLeast = null, can = null, before = null;
    let inAStory = false; // "To stand, to minister for the whole service": a row that begins the message
    let answers = isClear; // "Walk without a stick, climb a gate, swim": a row of answers to what the box asks
    let heading = null, wishing = null; // the sentence that began with "things I miss:", and the last one that says a wish
    const read = new Set(); // "again and again and again" says no more than once
    const inPlain = once(plainly), isAsked = once(isQuestion), isFromElsewhere = once((sentence) => FROM_ELSEWHERE.test(sentence)), answer = isClear && !isAsked(text) ? answerIn(whole) : null, asksForTold = isClear && pointsBack(whole);
    if (isClear && isEverything(whole)) return { goals: [{ question: `${joint}-better`, quote: text.trim(), strong: true }], unasked };
    for (const { clause, sentence, isFirst } of inSentences(text)) {
      if (sentence !== before) read.clear();
      if (read.has(clause.text)) continue;
      read.add(clause.text);
      before = sentence;
      if (!plainly(clause.text)) continue; // "first of all," and "my goal:" say nothing yet
      if (isClear && isAHeading(plainly(clause.text))) { heading = sentence; continue; }
      const quote = bare(withoutOpening(clause).text), plain = plainly(clause.text), done = isClear && !/[?？]/.test(sentence) ? keptIn(plain) ?? satFor(plain) ?? takesLong(plain) ?? doneForThem(plain) : null, meant = done ?? (plain === whole ? answer : asksForTold ? doingIn(plain) : null), told = meant ?? (isClear && isShort(whole) && isGone(plain) ? plain : null) ?? withoutPassing(plain, plain === whole && isAnAnswer(plain)), said = isForThem ? told.replace(THEY_DO, "$1$2") : told, around = inPlain(sentence);
      answers = (answers || isFirst || done || (asksForTold && meant)) && isAnAnswer(meant ?? plain, inAStory && !meant) && (asksForTold || !endsAsking(sentence)) && !(sentence.endsWith("?") && ASKS_AT_ONCE.test(plain)); // not "making love, which position"
      inAStory ||= !answers && !isShort(whole);
      const isWanted = answers || (wishing === sentence && isAnAnswer(plain, true)); // "I want to climb a gate and feed my hens"
      if (isClear && isWished(plain)) wishing = sentence;
      if (!isForThem && !done && (THEIR_OWN.test(plain) || OTHERS_WANT.test(plain))) continue;
      if (isClear && LEFT_OUT.test(plain) && !AT_A_LOSS.test(whole) && !(isFirst && CANNOT.test(whole))) continue;
      if (isClear && goesWell(sentence).includes(clause.text)) continue;
      if (KILLING.test(plain)) bad ??= { question: `${joint}-pain`, quote, strong: false };
      const worth = isClear && !atLeast ? nearestAtLeast(said, joint, whole) : null;
      if (worth) atLeast = { quote, closest: this.#idsOf(worth, joint) };
      if (!job && !(forThem && OF_MINE.test(plain)) && tellsOfAJob(plain, around, whole)) job = { question: work, quote, strong: false };
      const isFigure = FROM_ELSEWHERE.test(plain) || (isFromElsewhere(around) && !nearestToAWish(plain, joint));
      const isStory = !isWanted && !isAsked(sentence) && (isOnlyTold(said, around, whole, isForThem) || (can === sentence && isAnAnswer(said))); // "I can wash and dress"
      can = isStory && STILL_CAN.test(said) ? sentence : null;
      const { found, strong } = CANNOT_LIFT.test(said) ? { found: [], strong: false } : this.#questionsIn(said, joint), ids = isStory ? found.filter((id) => !IN_A_STORY.has(suffixOf(id)) || (suffixOf(id) === "stairs" && EACH_TIME.test(said)) || (suffixOf(id) === "night" && BAD_NIGHT.test(said))) : found;
      if (!strong && this.#words.isAboutTheChoice(fold(clause.text).text.replace(IF_THEY_CAN, " "))) continue;
      const entry = entryFor(said, joint, { weak: !strong });
      const nearest = (isStory || !entry ? null : closestOf(entry, joint)) ?? (ids.length || !isClear ? null : nearestToAWish(heading === sentence ? `i miss ${said}` : said, joint, { isAnswer: isWanted }));
      const closest = nearest && this.#idsOf(nearest, joint), isKnown = Boolean(closest && entry) && !isNewWish(named, entry, said);
      if (closest && !(strong && ids.some((id) => !closest.includes(id) && !this.#isOnTheWay(id, said, joint)))) {
        const wish = { quote, closest };
        if (!isKnown) unasked.push(wish);
        if (isFigure) fromElsewhere.add(wish);
        continue;
      }
      const isOnlyTheWay = ids.includes(`${joint}-shop`) && isTheWayToTheShops(said, { walks: (one) => this.#named(`${joint}-walk`, one), shops: (one) => this.#named(`${joint}-shop`, one) }, whole);
      for (const question of ids) {
        if (suffixOf(question) === "stand" && goals.has(`${joint}-kneel`) && UP_AGAIN.test(said)) continue;
        if (isOnlyTheWay && suffixOf(question) === "walk") continue;
        const known = goals.get(question);
        if (known && !(strong && !known.strong) && !(fromElsewhere.has(known) && !isFigure)) continue;
        const goal = { question, quote, strong };
        goals.set(question, goal);
        if (isFigure) fromElsewhere.add(goal);
      }
    }
    if (job && this.#lists.has(work) && !goals.has(work)) goals.set(work, job);
    if (bad && !goals.size && !unasked.length) goals.set(bad.question, bad);
    if (atLeast && !goals.size && !unasked.length) unasked.push(atLeast); // the first of them: what follows is mostly a comment
    const worthIt = isClear && !goals.size && !unasked.length && this.#lists.has(`${joint}-result`) && clauses(text).find(({ text: said }) => WORTH_IT.test(mended(said)));
    if (worthIt) goals.set(`${joint}-result`, { question: `${joint}-result`, quote: bare(withoutOpening(worthIt).text), strong: true });
    if (goals.size + unasked.length > 1 && ANY_LIFE.test(folded(goals.get(`${joint}-better`)?.quote ?? ""))) goals.delete(`${joint}-better`);
    const heard = unasked.filter(({ quote, closest }) => quote !== job?.quote || !closest.includes(work)); // "I paint houses" is said once
    const spelledOut = heard.filter(({ quote }) => !ONLY_POINTS.test(folded(quote))); // "and love doing that" adds nothing to "dance again"
    const wishes = spelledOut.length ? spelledOut : heard;
    const all = [...goals.values()], own = (one) => !fromElsewhere.has(one);
    return [...all, ...wishes].some(own) ? { goals: all.filter(own), unasked: wishes.filter(own) } : { goals: all, unasked: wishes };
  }

  /**
   * Whether they tell a goal beside a question, "I can't sit cross-legged for my prayers. Will this give it back?", or ask
   * for what our own figures say about one.
   */
  tellsAGoal(text, joint) {
    const all = [...new Set(sentencesIn(text))], told = all.filter((sentence) => !asks(sentence)), { goals, unasked } = this.match(pointsBack(text) ? text : told.join(" "), joint);
    if (goals.some(({ strong }) => strong) || unasked.some(({ closest }) => closest.length > 0)) return true;
    if (goals.length && told.map(mended).some((sentence) => isAnAnswer(sentence) || nearestToAWish(sentence, joint))) return true; // "I'd like to golf"
    return all.some((sentence) => asksHowItWent(mended(sentence)) && this.match(sentence, joint).goals.length > 0);
  }

  /** Whether a few words ask for no card, though there is one on them: "no more crutches", "do the dusting", "one step at a time". */
  asksForNoCard(text) {
    const said = fold(text).text;
    return isADoing(said) || isASaying(said) || (doesWithout(said) && ["knee", "hip"].some((joint) => this.match(text, joint).goals.length > 0));
  }

  /** Whether a sentence of a text tells of a job that they have now. */
  tellsOfAJob(sentence, text) {
    return tellsOfAJob(fold(sentence).text, undefined, fold(text).text);
  }

  /** Whom a text asks for: "mum", or null when it is about whoever wrote it, or can be. */
  askedFor(text) {
    return askedFor(text);
  }

  /** Whom it may ask for, where only a question can tell. */
  mayAskFor(text) {
    return mayAskFor(text);
  }

  /** Whether it asks for two others at once: "Mum needs a new hip and Dad a new knee". */
  asksForTwo(text) {
    return asksForTwo(text);
  }

  /** Whether a text has told of the one that a question is about, and of somebody else, too. */
  hasToldOf(question, text) {
    return hasToldOf(question, text);
  }

  /** Whether a question names the one whom the text asks for. */
  asksForTheSame(question, text) {
    return asksForTheSame(question, text);
  }

  // The words of a question that count in a folded clause, one after the other.
  * #wordsIn(id, said) {
    if (!this.#anyOf.get(id).test(said)) return;
    for (const { word, find } of this.#lists.get(id)) {
      const rules = [COMPANY[word], COMPANY_HERE[word]].filter(Boolean);
      if (find.test(said) && !rules.some(({ only, not }) => (only && !only.test(said)) || not?.test(said))) yield { find, isWeak: rules.some(({ weak }) => weak) };
    }
  }

  // Where the first of them stands, as exec() tells it, or null.
  #named(id, said) {
    return [...this.#wordsIn(id, said)].map(({ find }) => find.exec(said)).sort((one, two) => one.index - two.index)[0] ?? null;
  }

  // How well a folded clause fits a question: "strong", "weak" or null.
  #fit(id, said) {
    if (PAINS.has(suffixOf(id)) && ELSEWHERE.test(said) && !this.jointIn(said)) return null;
    let best = null;
    for (const { isWeak } of this.#wordsIn(id, said)) {
      if (!isWeak) return "strong";
      best = "weak";
    }
    return best;
  }

  // As in Words: strong ones push weak ones out, and of these the first counts.
  #questionsIn(said, joint) {
    const fits = [...this.#lists.keys()].filter((id) => id.startsWith(`${joint}-`)).map((id) => [id, this.#fit(id, said)]);
    const all = (how) => fits.filter(([, fit]) => fit === how).map(([id]) => id), found = all("strong"), strong = found.length > 0;
    return { found: strong ? found : all("weak").slice(0, 1), strong };
  }

  #idsOf(suffixes, joint) {
    return suffixes.map((suffix) => `${joint}-${suffix}`).filter((id) => this.#lists.has(id));
  }

  // "Ride my bike to the shop", "run for the train": the shop and the train only stand behind what somebody would do.
  #isOnTheWay(id, said, joint) {
    if (!ON_THE_WAY.has(suffixOf(id)) || (suffixOf(id) === "work" && !TO_WORK.test(said))) return false;
    const does = entryFor(said, joint, { weak: false })?.find.exec(said)?.index ?? Infinity;
    return this.#lists.get(id).every(({ find }) => !find.test(said) || find.exec(said).index > does);
  }
}
