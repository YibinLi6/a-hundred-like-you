// Whether a message is English. A few words are hard to tell: "mam 68 lat" is Polish for "I am 68" and nobody's mam, and
// "do domu" is Polish for "home" and nothing to do. agents/language.js goes by the smallest words and is silent where
// there are too few. Then it takes one word that only English has.

import { languageOf } from "../../agents/language.js";
import { fold } from "../../agents/quotes.js";

const FAMILY = "mum|mummy|mom|mommy|mother|dad|daddy|father|husband|wife|granny|grand\\w+|sister|brother|aunt|auntie|uncle|friend|neighbou?r|mate|kids?|children|baby";
const JOINT = "knees?|hips?|legs?|joints?|surgery|arthritis|pain|painful|sore|hurts?|hurting|aches?|aching|stiff|swelling";
const SMALL = "the|my|and|with|without|this|that|again|back|up|down|out|off|over|into|from|just|still|never|always|only|every|about|she|his|him|they|it|ive|its|theres|cant|wont|dont|doesnt|didnt|couldnt|want|wants|need|needs|like|love|have|had|get|gets|got|getting|would|could|should|years?|old|new|big|little|long|far|day|days|week|weeks|month|months|home|house|help|please|yes|what|when|how|why|who|which";
// What people do. Not "go", "do", "serve", "train", "golf" and "march", which other languages have as well.
const DO = "walk|kneel|sleep|stand|sit|climb|dance|swim|run|ride|cycle|play|drive|cook|bake|clean|garden|dig|weed|lift|carry|hold|pick|push|pull|throw|kick|jump|hike|fish|sail|row|bowl|sing|pray|squat|crouch|bend|reach|turn|roll|cuddle|shop|travel|visit|fly|work|keep|make|take|bring|put on|wear|tie|cut|mow|chop|build|paint|feed|milk|chase|catch|teach|limp|hobble|wander|stroll|potter";
const PLACES = "feet|foot|toes?|toenails?|stairs?|steps?|floor|garden|allotment|church|beach|park|hill|hills|mountains?|road|street|shops?|bath|bathtub|shower|toilet|loo|bed|bedroom|chair|car|boat|bike|dog|socks|shoes|tights|gate|ladder|fishing|bowls|darts|choir|football|night|nights|bees|hens|sheep|cows|drums|gigs?|squats|trips?|drawers?|shelf|shed|horses?|bikes|pubs?|bridge|part(?:y|ies)|museums?|theatre|ballet|photography|pottery|archery|weights|independence|freedom";
// "Be independent", "stop being a burden", "look after myself", "bouldering".
const BEGINS = "^(?:to )?(?:(?:be|feel|stay|keep) \\w|stop \\w+ing\\b|not (?:be|have|having|need|rely|depend|think|use|wake)\\b)|\\b(?:my|him|her)self\\b|^(?:\\w+ ){0,2}\\w{3,}ing$|^piano$";
const ONLY_ENGLISH = new RegExp(`${BEGINS}|\\b(?:${FAMILY}|${JOINT}|${SMALL}|(?:${DO})(?:s|es|ing|ning|ting|ping|ming|ed)?|(?:danc|rid|cycl|driv|bak|hik|mak|tak|cuddl)ing|${PLACES})\\b`);

/** Whether a message is English. False as well where nobody can tell. */
export function isInEnglish(text) {
  const { code } = languageOf(text) ?? {};
  return code ? code === "en" : ONLY_ENGLISH.test(fold(text).text);
}
