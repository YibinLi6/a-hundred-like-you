// Whether a message is English. A few words are hard to tell: "mam 68 lat" is Polish for "I am 68" and nobody's mam, and
// "do domu" is Polish for "home" and nothing to do. agents/language.js goes by the smallest words and is silent where
// there are too few. Then it takes one word that only English has.

import { languageOf } from "../../agents/language.js";
import { long } from "../../agents/phrases.js";
import { fold } from "../../agents/quotes.js";

const FAMILY = "mum|mummy|mom|mommy|mother|dad|daddy|father|husband|wife|granny|grand\\w+|sister|brother|aunt|auntie|uncle|friend|neighbou?r|mate|kids?|children|baby";
const JOINT = "knees?|hips?|legs?|joints?|surgery|arthritis|pain|painful|sore|hurts?|hurting|aches?|aching|stiff|swelling";
const SMALL = "the|my|and|with|without|this|that|again|back|up|down|out|off|over|into|from|just|still|never|always|only|every|about|she|his|him|they|it|ive|its|theres|cant|wont|dont|doesnt|didnt|couldnt|want|wants|need|needs|like|love|have|had|get|gets|got|getting|would|could|should|years?|old|new|big|little|long|far|day|days|week|weeks|month|months|home|house|help|please|yes|what|when|how|why|who|which|everything|anything|nothing|anywhere|everywhere|outside|outdoors|abroad|alone|asleep|normally|properly|freely|fewer|life|live|lives|living|family|people|world|enjoy|move|moving|exercise|workouts?|tablets|nappies|lose|(?:mon|tues|wednes|thurs|fri|satur|sun)days?";
// What people do. Not "go", "do", "serve", "train", "golf" and "march", which other languages have as well.
export const MORE_DOINGS = "haul|shave|hoist|drag|shove|squeeze|scrub|sweep|mop|wash|dress|undress|prune|harvest|plough|hunt|shoot|knit|sew|weave|carve|drill|hammer|mend|repair|polish|fold|stack|unload|shovel|rake|trek|stomp|wrestle|splash|paddle|abseil|scramble|skip|bounce|twirl|tiptoe|saddle|gallop|groom|shear|lug|heave|chuck|tread|perch|lace|zip|button|vacuum|dust|rinse|peel|whisk|knead|stir|fetch";
const DO = `walk|kneel|sleep|stand|sit|climb|dance|swim|run|ride|cycle|play|drive|cook|bake|clean|garden|dig|weed|lift|carry|hold|pick|push|pull|throw|kick|jump|hike|fish|sail|row|bowl|sing|pray|squat|crouch|bend|reach|turn|roll|cuddle|shop|travel|visit|fly|work|keep|make|take|bring|put on|wear|tie|cut|mow|chop|build|paint|feed|milk|chase|catch|teach|limp|hobble|wander|stroll|potter|${MORE_DOINGS}`;
const PLACES = "feet|foot|toes?|toenails?|stairs?|steps?|floor|garden|allotment|church|beach|park|hill|hills|mountains?|road|street|shops?|veg|bath|bathtub|shower|toilet|loo|bed|bedroom|chair|car|boat|bike|dog|socks|shoes|tights|dishes|furniture|weight|light ?bulbs?|gate|ladder|fishing|bowls|darts|choir|football|night|nights|bees|hens|sheep|cows|drums|gigs?|squats|trips?|drawers?|shelf|shed|horses?|bikes|pubs?|bridge|part(?:y|ies)|museums?|season|theatre|ballet|photography|pottery|archery|weights|independence|freedom";
// What people do for fun. Alone it answers the box: "chess", "the splits", "5k".
export const PASTIMES = "(?:midnight|sunday|high) mass|evensong|breaststroke|backstroke|front crawl|picnics?|twerk\\w*|hopscotch|hula(?: hoop\\w*)?|petanque|boules|croquet|ping pong|parkour|capoeira|trampolin\\w*|limbo|conga|can can|moonwalk|macarena|twist|cha cha(?: cha)?|polka|cartwheels?|handstands?|headstands?|leap ?frog|hide and seek|(?:jump|skipping) rope|ten pin|skittles|billiards|pool|paddle ?board\\w*|scuba|snorkel\\w*|water polo|aqua ?\\w+|treadmill|elliptical|cross trainer|peloton|spin|barre|qi ?gong|meditation|soccer|footy|shinty|aussie rules|frisbee|woodwork|carpentry|crochet|embroidery|sculpture|camper ?van|motor ?home|road trips?|dressage|polo|rodeo|roller ?(?:blades?|blading|skates?|skating)|body ?board\\w*|wind ?surf\\w*|wake ?board\\w*|guitar|violin|organ|bagpipes|tap|flamenco|disco|chess|cards|\\d+ ?k|sprints?|(?:high|long) jump|javelin|sumo|conkers|marbles|splits|burpees|lunges|(?:push|press|sit|pull) ups|star jumps|unicycle|tandem|quad bike|pedalo|mountain bike";
// Where people dream of going. Alone, "Venice" answers the box as well.
export const SIGHTS = "venice|rome|paris|florence|lisbon|barcelona|madrid|vienna|prague|berlin|amsterdam|istanbul|athens|london|edinburgh|dublin|new york|las vegas|vegas|italy|spain|france|greece|portugal|ireland|scotland|wales|cornwall|norway|iceland|india|japan|china|australia|new zealand|canada|america|africa|egypt|jamaica|cuba|mexico|peru|brazil|hawaii|alaska|florida|california|jerusalem|mecca|lourdes|santiago|(?:the )?(?:holy land|grand canyon|pyramids|taj mahal|eiffel tower|great wall|alps|dolomites|himalayas|highlands|lake district|lakes|outback|northern lights)|machu picchu|niagara(?: falls)?|yosemite|yellowstone|everest|kilimanjaro|snowdon|ben nevis|uluru|disney(?:land|world)?|blackpool|brighton|skye";
// "Be independent", "stop being a burden", "look after myself", "bouldering".
const BEGINS = `^(?:to )?(?:(?:be|feel|stay|keep|see|go (?:to|back|on|up|down|out|for|round)) \\w|stop \\w+ing\\b|not (?:be|have|having|need|rely|depend|think|use|wake)\\b)|\\b(?:my|him|her)self\\b|^(?:\\w+ ){0,2}\\w{3,}ing$|^piano$|^(?:(?:play|do|a|an|the|my|some|on|to|at) )*(?:${PASTIMES})(?: again)?$|^(?:${SIGHTS})(?: again| at \\d\\d)?$`;
const ONLY_ENGLISH = long(new RegExp(`${BEGINS}|\\b(?:${FAMILY}|${JOINT}|${SMALL}|(?:${DO})(?:s|es|ing|ning|ting|ping|ming|ed)?|(?:danc|rid|cycl|driv|bak|hik|mak|tak|cuddl)ing|${PLACES})\\b`));

/** Whether a message is English. False as well where nobody can tell. */
export function isInEnglish(text) {
  const { code } = languageOf(text) ?? {};
  return code ? code === "en" : ONLY_ENGLISH.test(fold(text).text);
}
