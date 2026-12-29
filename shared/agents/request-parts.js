// Cuts a request into the smallest things it says, and tells which of them are about today.
//
// "She wants to kneel again, but can only do it with great difficulty now" has a wish in it and how it
// is. Only the second counts. In "How many women who can't kneel can do it afterwards?" the question
// itself tells how it is today.

import { inListWithOr, shareOpenings } from "./in-a-list.js";
import { HOW_MANY as ASKS_HOW_MANY, joinLittleOrNo, START, WONDERS } from "./question-start.js";
import { fold } from "./quotes.js";
import { inFull } from "./shorthand.js";
import { IF_TODAY } from "./whose.js";

// A "no", and the small words that may stand between it and what it denies: "does not have a
// disability", "doesn't consider herself disabled".
export const NO =
  "(?:no(?! longer)|not(?! only)|never|nor|neither|without|non|isnt|arent|wasnt|doesnt|dont|didnt|hasnt|havent|free (?:of|from))";
export const DENIES = new RegExp(`\\b${NO}\\b`);
/** Words about not knowing something say nothing about the person. */
const NOT_KNOWN =
  /\b(?:not|never|isnt|wasnt|didnt|doesnt|dont|havent|hasnt)\b(?: \w+){0,3} (?:said|say|stated?|mention\w*|specif\w*|known?|given|told|tell|clear|sure|provided|disclosed|recorded|asked)\b(?! (?:way|out|up)\b)|\b(?:unknown|unspecified|unclear|unsure|unstated|undisclosed)\b|\b(?:whether|if) (?:or not )?(?:i|he|she|they|the \w+) (?:is|has|have|am|are|was|feels?|considers?)\b|\bno (?:information|info|details?|mention|word|data|idea)\b|\b(?:none|nothing) (?:\w+ )?(?:said|stated|mentioned|specified|given|told|provided|disclosed|recorded|reported|noted|listed)\b|\bno ?(?:one|body) (?:\w+ )?(?:asked|said|knows|mentioned)\b|\bn a$/;
/** "Little or no trouble" is one word here. It lies between two answers. */
export const LITTLE_OR_NO = "littleorno";
/** And so is "sometimes, or just at first", an answer of our own form: a "sometimes" alone could also be when it goes well. */
export const AT_FIRST = "sometimesatfirst";

/** What somebody wants or asks about says nothing about today, and neither does what comes after. */
const WISHED =
  /\b(?:will|wont|would|want|wants|wanting|hope|hopes|hoping|wish|wishes|goals?|aims?|outcomes?|target|expectations?|looking for|(?:like|love) to|how (?:many|often|likely|far|difficult|hard|easy|easily|well|painful)|what share|once (?:they|he|she|i|we|you)|be (?:free|rid|able|without))\b/;
const AFTER =
  /\bafter\b(?! (?:(?:an?|the|my|her|his|every|each) )?(?:\w+ )?(?:meals?|dinner|lunch|sitting|resting|lying|standing|walking|minutes?|hours?|steps|while)\b)|\b(?:following|afterwards|afterward|again)\b/;
const USED_TO = /\bused to\b/;
const WISH_BEGINS = new RegExp([WISHED, USED_TO, START].map(({ source }) => source).join("|"));
/** What used to be says nothing about today, either. "Before the operation" does, and so does "ten minutes before the pain gets bad". */
const PAST_TIME =
  /\bused to\b|\bbefore\b(?! (?:(?:the|an?|my|her|his|their) )?(?:\w+ )?(?:operation|op|surgery|replacement|new)\b| (?:the pain|it) (?:is|gets|becomes|hurts|starts)\b| (?:i|he|she|they) (?:has|have|needs?) to\b)|\bin the past\b|\bback then\b|\bwhen (?:i|he|she|they) (?:was|were)\b|\byears? ago\b|\blast (?:year|summer|winter|spring|autumn)\b|\b(?:was|were)\b.*\bwhen (?!\w+ing\b)/;
export const PAST = new RegExp(`${PAST_TIME.source}|\\bcould (?!not\\b)`);
export const NOW_WORD = /\b(?:now|today|at the moment|at present|currently|these days)\b/;
export const NOW_LABEL = /\b(?:now|today|at the moment|at present|current(?:ly)?|present|these days)\b/;
/** "Women who can't kneel": in a question that is still about today. */
const WHO =
  /\bwho (?:\w+ )?(?:cant|cannot|can not|can no longer|(?:can|could) (?:only|hardly|barely|easily)|could not|couldnt|(?:is|are) (?:unable|not able|no longer able)|had (?:no|some|great|a little|a lot of) (?:trouble|difficulty))\b/;
export const TODAY = new RegExp(
  `${NOW_WORD.source}|${WHO.source}|\\bbefore (?:the|an?|my|her|his|their) (?:\\w+ )?(?:operation|op|surgery|replacement)\\b`,
);
/** "She can't kneel any more" is about today. "Will it not hurt any more?" is not. */
export const ANY_MORE = /\b(?:any more|anymore|no longer)\b/;
const PEOPLE =
  "(?:people|persons?|women|woman|men|man|patients|those|others|how many|some(?:one|body)|any(?:one|body))";
const NOWADAYS = "(?:(?:now|currently|still|today|often|\\w+ly) )*";
const CAN =
  "(?:cant?|cannot|couldnt|could|are|is|were|was)(?: (?:not|no longer|only|hardly|barely|just|still|unable|able|to|easily|now|currently))* ";
const MODAL = "(?:can|could|will|would)";
const WITHOUT_MODAL = `(?: (?!${MODAL}\\b)\\w+)`;
const GOES_ON = `(?: (?!(?:${MODAL}|are|were|manages?|managed|ends?|gets?|got|have|has|had|do|did|said|says?|reports?|becomes?)\\b)\\w+)*`; // up to the next verb
const BADLY =
  "(?:(?:very|only|really) )*(?:severe|moderate|mild|slight|bad|terrible|awful|great|extreme|considerable|much|some|constant|a lot of|a little|very little) (?:\\w+ )?(?:pain|difficulty|trouble)\\b";
/** What a question says of those it asks about is how they are today. */
const OF_THOSE = [
  // "How many who can't now can do it after that?"
  new RegExp(
    `\\bwho ${NOWADAYS}(?:cant|cannot|couldnt|could not)(?: (?:now|today|currently|at present|at the moment|at all|before|yet))*(?= (?:${MODAL}|are)\\b|$)`,
  ),
  // "How many women who can't kneel can do it easily after that?" "... people whose pain is severe have none after that?"
  new RegExp(
    `\\bwho ${NOWADAYS}(?:${CAN})?\\w+${GOES_ON}|\\bwhose${WITHOUT_MODAL}{1,3}${GOES_ON}|\\bfor whom${WITHOUT_MODAL}+`,
  ),
  // "... people with severe pain have none after that?" "... who can kneel, but only with great difficulty can do it easily?"
  new RegExp(`(?<=\\b${PEOPLE}(?: like \\w+)? )with ${BADLY}${GOES_ON}|^(?:only |just )?with ${BADLY}(?= ${MODAL}\\b)`),
  // "How many go from severe pain to none?"
  new RegExp(`\\bfrom ${BADLY}(?: (?!to\\b)\\w+)*`),
  // "How many men climbing the stairs with great difficulty can do it easily later?"
  new RegExp(`(?<=\\b${PEOPLE} (?:(?:now|currently) )?)\\w{2,}ing\\b${GOES_ON}`),
  // "... can do it easily, given that he has great difficulty?"
  /\bgiven (?:that )?(?:they|he|she|i|we|you|people)\b.*$/,
];
/** "How many women who are disabled and can't kneel can do it after that?": the second part is still about who they are. */
const WHO_THEY_ARE = OF_THOSE[1];
const STILL_WHO =
  /^(?:(?:now|currently|still|also) )*(?:cant|cannot|can (?:only|hardly|barely|no longer)|could(?:nt| (?:not|only|hardly|barely))|ha(?:ve|d)|are (?:unable|not able|no longer able)|find)\b/;
const HAVE_IT = /\b(?:new|operat\w*|op|surgery|replace\w*)\b/; // "who have a new knee and can't kneel" is about later
function isStillWho(part, before) {
  const who = part.asks && STILL_WHO.test(part.text) && WHO_THEY_ARE.exec(before.text);
  return Boolean(who) && who.index + who[0].length === before.text.length && !HAVE_IT.test(who[0]);
}
/** Unless it is all they ask for: "How many people with severe pain?" */
const ASKS_FOR =
  /\b(?:how many|percentage|proportion|share|number|fraction|chances?)(?: (?:of|are|there|the|people|patients|women|men|others|those))* $/;
const OF_TODAY = [
  // "... people with some difficulty now can do it easily after that?"
  new RegExp(`\\b(?:who|whose|with|having) (?:\\w+ )*?${NOW_WORD.source}`),
  // "... can do it easily after that if they can't now?"
  new RegExp(
    `\\b(?:if|although|though|when) (?:they|he|she|i|we|you|people|it) (?=.*(?:${TODAY.source}|\\bbefore\\b)).*$`,
  ),
];
/** Nobody hopes for great difficulty. So "How many can put on their socks with great difficulty?" tells how it is now, */
const HARDSHIP =
  /\b(?:only |just )?with (?:(?:only|very|quite|really) )*(?:(?:great|extreme|severe|much|major|enormous|considerable|some|moderate|a lot of|lots of|real) )?(?:difficulty|trouble|effort)\b|\bwith (?:very )?(?:severe|terrible|great|moderate|a lot of) pain\b/;
/** unless it is about the time after the operation, or about how much trouble there may be at most. */
const LATER =
  /\b(?:after\w*|following|later|again|still|then|once|eventually|finally|end up|in the end|(?:days?|weeks?|months?|years?) (?:on|in|from)|operation|op|surgery|replac\w*|new (?:knees?|hips?|joints?)|had (?:it|one))\b/;
const AT_MOST =
  /\b(?:at (?:least|most)|even|albeit|no more than|less than|(?:no|little|without|easily) or|or (?:none|no|not|never|less|worse|without|better|easily))\b/;

/**
 * Where a part says something new, with a subject or a verb of its own: "she wants to kneel, but
 * can't do it now". Anything else goes on with what was said before: "climb the stairs and have no pain".
 */
const SUBJECT = "(?:i|im|ive|he|hes|she|shes|we|weve|it|its|they|theyre|theyve|you|youre|there|theres)";
const VERB =
  "(?:is|isnt|are|arent|was|wasnt|has|hasnt|have|havent|had|can|cant|cannot|could|couldnt|does|doesnt|do|dont|hurts?|aches?|stops?|keeps?|wakes?|gets?|makes?|feels?|gives?|limps?|struggles?|finds?|needs?|manages?)";
const FILLER =
  "(?:(?:so|then|now|these days|nowadays|today|currently|lately|at the moment|at present|yet|still|also|really|often|usually|sometimes|just|only|since|as|even) )*";
const NAMED = "(?!(?:how|what|which|who|people|women|men|patients|others|most|many|some|someone|somebody|to)\\b)\\w+";
const SAYS_ANEW = new RegExp(
  `^${FILLER}(?:${SUBJECT} \\w|${NAMED} ${VERB}\\b|(?:my|her|his|our|their|the|this|that|a|an) (?:\\w+ ){1,3}?${VERB}\\b|(?:is|isnt|has|hasnt|does|doesnt|finds|struggles|manages|needs|gets|feels|hurts|limps|suffers|unable|not able|no longer able|who|whose)\\b|with (?:(?:very|such|a|lot|of) )*(?:severe|moderate|bad|terrible|awful|constant|unbearable|great|considerable)\\b)`,
);
/** After a wish these are new, too. After "how many" they go on: "how many can't kneel and can't climb the stairs?" */
const CANT = new RegExp(
  `^${FILLER}(?:cant|cannot|can not|can (?:only|hardly|barely|just|no longer|still)|hardly|barely)\\b`,
);
export const AGAINST = new Set(["but", "because", "although", "though", "while"]);
/** "It feels as if it will give way" is about today all the same. */
const AS_IF = /\bas (?:if|though) (?:it|(?:the|my|her|his) \w+) (?:will|would)\b/gi;

/**
 * Cuts a text into the smallest things it says, and returns them in order:
 *
 *   text     its words, folded, with what the list that it stands in began with
 *   own      its own words, folded
 *   joined   what stands before it in the sentence: ",", "and", "but", or "" for the first
 *   isApart  true where that is ", and" or ", but"
 *   label    what stands before a colon and goes for it: "disability" in "Disability: yes, moderate"
 *   heading  the same, where the text itself begins with it
 *   listed   true for the rest of a list that starts with a "no": "asthma" in "no diabetes, asthma or cancer"
 *   unknown  true where it says that something isn't known
 *   asks     true in a sentence that asks how many
 *   asksNow  true when such a sentence can't be about the time after the operation
 *   wished   true for what somebody asks about or wants, up to where they say something new
 *   isLast   true for the last of its sentence
 */
export function itemsOf(text) {
  const whole = joinLittleOrNo(inOneSentence(withAnswers(inFull(String(text)))), LITTLE_OR_NO)
    .replace(
      /(^|[.;!?|\n]\s*)(?:before(?: (?:(?:the|an?|my|her|his|their) )?(?:operation|op|surgery|replacement))?|start(?:ing (?:point|position))?|baseline):\s+(had\b(?! to\b))?/gi,
      (all, start, had) => (/\bnow\b(?! and\b)/i.test(text) ? all : `${start}Now: ${had ? "has" : ""}`),
    )
    .replace(/(^|[.;!?|\n]\s*)now:\s+had\b(?! to\b)/gi, "$1Now: has")
    .replace(
      /(^|[.;!?|\n]\s*)((?:for|about|regarding|concerning|considering|given|take) (?:an?|my|our|the|some(?:one|body)|people|women|men|patients)\b[^.:;?!|\n]{3,200}):\s+(?=(?:how|what|which|can|could|will|would|do|does|is|are)\b)/gi,
      "$1$2. ",
    ) // "For a man who can't kneel: how many can?"
    .replace(ASKED_BY, "$1 asks")
    .replace(I_CANT, "can't")
    .replace(OR_ONLY, ` ${LITTLE_OR_NO}`)
    .replace(OWN_WORDS, "")
    .replace(/\b(sudden),? (?=sharp\b)/gi, "$1 ")
    .replace(/\b(?:rarely|seldom|hardly ever) or never\b/gi, "never")
    .replace(/\b(?:only )?sometimes(?: now)?,? or just at first\b/gi, AT_FIRST)
    .replace(/\b(?:held|holds?|holding) (?:(?:me|us|her|him|them|you) )?back\b/gi, "limited")
    .replace(
      /\b(?:every ?day|daily|day[- ]to[- ]day) (?:life|living|activit(?:y|ies)|tasks|routines?|things)\b/gi,
      "usual work",
    )
    .replace(BOTH_WORK, "$1 ")
    .replace(/\band\/or\b/gi, "or")
    .replace(
      new RegExp(
        `\\b(${PEOPLE}) that(?= (?:can(?:not)?|could(?:n['’]?t)?|are|is|were|was|have|has|had|find|finds|found|now|currently|still|only)\\b)`,
        "gi",
      ),
      "$1 who",
    )
    .replace(DESCRIBED, "$1$3 $2. ")
    .replace(/(?<=\p{L}{2})\s*\/\s*(?=\p{L}{2})/gu, " or ") // "can't kneel/climb stairs"
    .replace(AS_IF, "as if it might")
    .replace(/:\s*yes,?\s+(?=(?:one|two|three|four|five|several|\d)\b)/gi, ": ")
    .replace(
      /\b(one|two|three|four|five|[1-9]) or more(?=\s*(?:[.,;|\n]|$)| (?:[a-z-]+ ){0,3}(?:illness|condition|disease|problem|comorbid))|\b([1-9])\+(?!\s*(?:years?|decades?))/gi,
      "$1$2 plus",
    )
    .replace(
      /\b(one|two|three|[1-9]) or (two|three|four|[2-9])(?=\s*(?:[.,;|\n]|$)| (?:[a-z-]+ ){0,3}(?:illness|condition|disease|problem|comorbid))|\b(\d{1,2})\s*[-–]\s*(\d{1,2})\b/gi,
      "$1$3 to $2$4",
    )
    .replace(
      /\b(?:once|two|three|four|five|six|[1-9])(?: or | to |-)(?=(?:twice|(?:three|four|five|six|seven|eight|[1-9]) times) (?:a|per|each|every) night\b)/gi,
      "",
    ) // "two or three times a night"
    .replace(/\bone or two\b/gi, "a couple of")
    .replace(/\bwith or without\b[^.,;!?]*/gi, "")
    .replace(
      /\b(in|up|wash\w*|(?<=\b(?:get\w*|put\w*|pull\w*|them|it) )on) (?:and|or) (out|down|dry\w*|off)\b/gi,
      "$1 $2",
    )
    .replace(
      /\b(cars?|bus(?:es)?|trains?|taxis?) (?:and|or) (?:(?:use|take|catch|get on) )?(?:(?:a|the) )?(?=(?:cars?|bus(?:es)?|trains?|taxis?|public transport)\b)/gi,
      "$1 ",
    )
    .replace(
      /\bwith ((?:an? |no )?(?:(?:slight|mild|moderate|severe|registered) )?disabilit(?:y|ies)) and ((?:very )?(?:severe|moderate|mild|bad|great|some|constant) (?:\w+ )?(?:pain|difficulty|trouble))\b/gi,
      "with $2, with $1",
    )
    .replace(/\b(?:every )?now and (?:then|again)\b|\bon and off\b/gi, "sometimes")
    .replace(/\banything but\b/gi, "not")
    .replace(/\bcan neither\b/gi, "can't")
    .replace(/\b(disability(?: status)?|disabled)\s*(?:=|->|[-–])\s+/gi, "$1: ")
    .replace(MOODS, "anxious")
    .replace(/\b(?:whether|if) (i|he|she|they|the \w+) (?:has|have|is|am|are|feels?) (?=[^.:;?!\n]{3,40}:)/gi, "$1, ") // "Whether she has a disability: no"
    .replace(
      /\b(?:(?:a )?(?:woman|female) or (?:a )?(?:man|male)|(?:a )?(?:man|male) or (?:a )?(?:woman|female)):/gi,
      "Person:",
    )
    .replace(/\b(disab\w*(?: \w+)?:[^.;:(]*?)\s*\(([^)]*)\)/gi, "$1, $2") // "Disability: moderate (walks with a stick)"
    .replace(
      DEGREE_AFTER,
      (_, what, when, how) => `${{ none: "no", "a lot": "a lot of" }[how.toLowerCase()] ?? how} ${what}${when}`,
    );
  const pieces = whole.split(ENDS);
  return pieces.flatMap((sentence, i) =>
    i % 2
      ? []
      : partsOf(sentence, (pieces[i + 1] ?? "").includes("?") || HOW_MANY.test(sentence) || WONDERS.test(sentence)),
  );
}

const MOOD = "(?:anxious|anxiety|depress(?:ed|ion)|panicky|low(?: mood| spirits)?|down|stress(?:ed)?|worried)";
const TRAIT = `(?:disabilit(?:y|ies)|disabled|${MOOD}|diabet(?:es|ic)|asthma|(?:heart|lung|kidney|liver) (?:disease|trouble|problems?|condition)|high blood pressure|strokes?|cancer|illness(?:es)?|conditions|diseases|health problems|comorbidities)`;
const ANSWER =
  "(?:yes|no|none|not|nil|absent|present|true|false|negative|positive|never|unknown|unclear|unsure|unspecified|n\\/a|low|normal|mild|moderate|severe|slight|very|high|a (?:bit|little)|sometimes|often|\\d+|nobody|nothing|(?:(?:i|he|she|they) )?(?:is|are|am|has|have|do|does|did)(?:n['’]?t| not)?)";
/** "Is she anxious? No." "Disability? Not known." Such a question says nothing about them, only its answer does. */
const OF_THEM =
  "(?:is|are|was|does|do|did|has|have) (?:she|he|they|you|(?:the|this|my|your|her|his) [\\p{L}]+) (?:[\\p{L}'’]+ ){0,4}?|(?:(?:any|other|some|her|his|known|existing|health|medical|long[- ]term|registered|feels?|feeling|has|have|having|a|an|or|and|current|considers? (?:her|him|them)sel(?:f|ves)) )*";
const ASKED_OF_THEM = new RegExp(
  `(?<=^|[.;!?|\\n]\\s*)(${OF_THEM})((?:${TRAIT}(?:,? (?:or|and) |, | ?\\/ ?)?)+(?: (?:level|status|symptoms|at all|too|now|today|currently))*)\\s*\\?+\\s*(${ANSWER}\\b[^.;:!?|\\n]{0,40}(?=[.;!|\\n]|$))?`,
  "giu",
);
const NOTHING_ELSE = new RegExp(
  `^(?:(?:and|so|ok|okay),? )?(?:${OF_THEM})(?:${TRAIT}(?:,? (?:or|and) | ?\\/ ?)?)+(?: (?:at all|too|now|today|currently))*\\s*\\?$`,
  "iu",
);
/** Whether a "no" behind a question says no to all of it: "Does she have a disability?", but not "Do you know if she has one?" */
export const isPlainlyAsked = (question) =>
  NOTHING_ELSE.test(question) &&
  !/\b(?:if|whether|know|sure|tell|mind|want|no|not|never|without)\b|n['’]t\b/i.test(question);
const withAnswers = (text) =>
  text.replace(ASKED_OF_THEM, (_, who, trait, answer) => (answer ? `${who}${trait}: ${answer}` : `${who}? `));
/** Where a sentence ends. "It is hard: she can't kneel" says two things, "Anxious: she isn't" and "Now: she can't" one. */
const ENDS =
  /([.!?;|\n]+)|(?<!\b(?:disab\w*(?: \w+)?|now|today|currently|person|patient)):\s+(?=(?:i|my|he|she|his|her|we|our)\b)(?!(?:i|he|she|we) (?:(?:am|is|are|has|have|do|does)(?:n['’]?t| not)?(?: (?:one|any|that|none|two|three|four|several|\d))?|says? (?:yes|no))\s*(?:[.,;!?|\n]|$))/i;
/** "Anxiety, stress or low mood: no" has one answer for all of it. */
const MOODS = new RegExp(
  `\\b${MOOD}(?:(?:,| or| and|, or|, and) ${MOOD})+(?=(?: (?:level|status|score|symptoms))?\\s*:)`,
  "gi",
);

/** Our own form asks about "the last four weeks", for "your usual work, housework included", "with a stick if you use one". Some repeat it, and it says nothing about them. */
const OWN_WORDS =
  /,?\s*\b(?:(?:in|over|during) the (?:last|past) (?:four|4|few) weeks|housework included|with a stick if \w+ uses? one)\b(?=\s*[,.;:?!)]|\s+\w|\s*$)|\bcount only (?:trouble|difficulty|pain) [^.;?!]*[.;?!]?/gi;
/** "Had no pain in bed, or only on one or two nights in four weeks": what is counted takes two of the answers together. */
const OR_ONLY = /,? or (?:limped )?only (?:on one or two (?:nights|days) in four weeks|now and then)\b/gi;
/** One of its answers is "No, I can't". Behind "Can he wash himself now?" that isn't about whoever writes. */
const I_CANT = /(?<=[?:.]\s+(?:no(?: now)?,? )?)i can(?:not|['’]?t)(?=(?: now)?\s*(?:[,.;|\n]|$))/gi;
/** "Asked by a disabled woman about her husband." */
const ASKED_BY =
  /(?<=^|[.;!?|\n]\s*)(?:asked|requested|sent|written) by ((?:an?|the|my|our) (?:[\p{L}'’-]+ ){0,4}?[\p{L}'’-]+)(?=\s*[.;|\n]| (?:about|for|on behalf of) )/giu;
/** "Usual work and housework" is one thing, too. */
const BOTH_WORK =
  /\b((?:house)?work|chores|cleaning|cooking|jobs?) (?:and|or) (?=(?:(?:the|my|her|his|their|your|usual|normal|daily|everyday) )*(?:(?:house)?work|chores|cleaning|cooking|jobs?)\b)/gi;

/** "How often does he limp now? Most of the time": cut off from its question, an answer may be about anything. */
const ITS_ANSWER =
  /(?<=^|[.;:!?|\n]\s*|,\s*)how (?:often|much|bad|long)(?: (?:do|does|did|is|are|can))? ([^?.;|\n]*)\?\s+([\p{L}\p{N}'’]+(?:(?:, ?| )[\p{L}\p{N}'’]+){0,8},? ?)(?=[.;|\n]|$)/giu;
const LAST_WEEKS = /\b(?:now|today|currently|at the moment|these days|(?:last|past) (?:four|4|few) weeks)\b/i;
function inOneSentence(text) {
  return text.replace(ITS_ANSWER, (all, asked, answer, at) => {
    const before = text
      .slice(0, at)
      .split(/[.;!?|\n]/)
      .at(-1);
    return LAST_WEEKS.test(before + asked) ? `${asked} ${answer}` : all;
  });
}

/** "How many can kneel (woman, 74, can only do it with great difficulty now) after a new knee?" tells who it is on the way. */
const DESCRIBED =
  /([^().;?!]*)\(([^()]*(?:,[^()]*|\b(?:wom[ae]n|m[ae]n|female|male|disab\w*|now|today)\b[^()]*))\)([^().;?!]*\?)/gi;

/** "Difficulty now: great", "Pain: none". */
const DEGREE_AFTER =
  /\b(difficulty|trouble|pain(?=[^.,;|!?]* none\b))((?: in (?:the|my|her|his|their) (?:\w+ )?(?:knee|hip))?(?: now| currently| today| at the moment)?)\s*(?::|=|\bis\b)\s*(none|a little|little|slight|mild|minor|some|moderate|great|severe|extreme|considerable|a lot)(?=(?: now)?\s*(?:[.,;|!?)]|$))/gi;
export const HOW_MANY = new RegExp(`${ASKS_HOW_MANY.source}|\\bhow (?:far|much)\\b`, "i");

/** What stands before a colon goes for all behind it, up to where they say something new: "Disability: yes, moderate". */
const LABEL = /^(.+):\s(.*)$/s;
const saysAnew = (text) => SAYS_ANEW.test(text) || CANT.test(text) || /^can\b/.test(text);

/** "New hip: how many can ...": what comes first is only the heading. */
const HEADING = /^new (?:knee|hip)\b/;
function asksNow(sentence) {
  const text = fold(sentence).text.replace(HEADING, "");
  return (
    HOW_MANY.test(sentence) && /\b(?:can|able to|manage to)\b/.test(text) && !LATER.test(text) && !AT_MOST.test(text)
  );
}

function partsOf(sentence, isQuestion) {
  const pieces = sentence.split(
    /\s*(,\s|\s[-–]\s|(?<![\p{L}\p{N}])(?:and|or|nor|but|because(?! of\b)|although|though|while)(?![\p{L}\p{N}]))\s*/iu,
  );
  const parts = [],
    asked = { asks: HOW_MANY.test(sentence), asksNow: asksNow(sentence) };
  let label = "";
  for (let i = 0; i < pieces.length; i += 2) {
    const { text } = fold(pieces[i]),
      [, named, rest] = LABEL.exec(pieces[i]) ?? [];
    if (named) label = `${NOW_LABEL.test(label) ? "now " : ""}${fold(named).text}`; // "Now: kneel down and get up again: with some difficulty"
    if (saysAnew(fold(rest ?? pieces[i]).text) && !NOW_LABEL.test(label)) label = "";
    if (text)
      parts.push({
        text,
        own: text,
        isApart: i > 1 && !pieces[i - 2].trim(),
        label,
        heading: named ? fold(named).text : "",
        ...asked,
        joined: (pieces[i - 1] || "").trim().toLowerCase(),
      });
  }
  shareOpenings(parts);
  parts.forEach((part, i) => {
    part.isLast = i === parts.length - 1;
    const before = parts[i - 1];
    part.isStillWho = i > 0 && isStillWho(part, before);
    part.listed =
      i > 0 &&
      (before.listed || DENIES.test(before.text)) &&
      inListWithOr(parts, i) &&
      !/\b(?:has|have|is|am|are|with|does|gets?|feels?|feeling|yes)\b/.test(part.text);
  });
  // "Anxious or low: not said" is about both.
  const unknown = parts.map(({ text }) => NOT_KNOWN.test(text));
  for (let i = parts.length - 1; i > 0; i -= 1) if (unknown[i] && parts[i].joined === "or") unknown[i - 1] = true;
  parts.forEach((part, i) => {
    part.unknown = unknown[i];
  });
  markWishes(parts, isQuestion);
  return parts;
}

function markWishes(parts, isQuestion) {
  const begins = ({ text }) => WISHED.test(text) || USED_TO.test(text) || (isQuestion && START.test(text));
  let wished = isQuestion && !parts.some(begins); // "Little or no pain?"
  let asked = isQuestion;
  for (const part of parts) {
    if (begins(part)) {
      wished = true;
      asked = START.test(part.text);
    } else if (SAYS_ANEW.test(part.text) || (CANT.test(part.text) && (!asked || AGAINST.has(part.joined))))
      wished = false;
    part.wished = wished;
  }
}

/** What somebody fears or has read about isn't how it is: "She is worried about severe pain." */
const HEARD_OF =
  /\b(?:(?:fear|dread)(?:s|ing)?\b(?! (?:that|i|he|she|it)\b)|(?:afraid|scared|frightened|terrified) of\b|(?:worr(?:y|ies|ied)|nervous|anxious|concerned|reads?|heard|asks?|asked|told|warned|wonders?|thinks|thinking) (?:\w+ )?(?:about|of)\b).*$/;

/** What of a part is about today: a list of { text, from }. */
export function aboutToday({ text: all, label, wished, asks, asksNow, isLast, isStillWho }) {
  const text = all.replace(HEARD_OF, "");
  // "Now: could kneel with some difficulty."
  const isLabelled = NOW_LABEL.test(label) && !PAST_TIME.test(text);
  const isClear = (one) => isLabelled || TODAY.test(one) || ANY_MORE.test(one);
  if (!wished && (isClear(text) || IF_TODAY.test(text) || !(AFTER.test(text) || PAST.test(text))))
    return [{ text, from: 0 }];
  if (!wished && !asks && PAST.test(text)) return [];
  // "As she can no longer kneel she wants a new knee", but not "she wants no pain any more".
  const before = text.slice(0, Math.max(0, text.search(WISH_BEGINS)));
  if (isClear(before) || SAYS_ANEW.test(before)) return [{ text: before, from: 0 }];
  const saidBy = (patterns) =>
    patterns
      .map((pattern) => pattern.exec(text))
      .filter(Boolean)
      .map(({ 0: said, index }) => ({ text: said, from: index }));
  if (isStillWho) return [{ text: WHO_THEY_ARE.exec(`who ${text}`)[0].slice(4), from: 0 }];
  const isGoal = ({ text: said, from }) =>
    isLast && from + said.length === text.length && ASKS_FOR.test(text.slice(0, from));
  return [
    ...saidBy(OF_THOSE).filter((one) => !AFTER.test(one.text) && !WISHED.test(one.text) && !isGoal(one)),
    ...saidBy(OF_TODAY),
    ...(asksNow ? saidBy([HARDSHIP]) : []),
  ];
}
