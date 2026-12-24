// What a request says about a person, read from its own words.
//
// A small model that has to fill in a form fills in all of it. "No disability" for somebody who
// never mentioned one gave a figure for other people. So nothing about a person counts here unless
// the words for it are there, and a "no" counts only for the word it belongs to: "a woman with a
// disability who can no longer kneel" has one.

import { isIts, isJoining, isOtherLabel, pointsBack } from "./about-what.js";
import { HOW_MANY as ASKS_HOW_MANY, joinLittleOrNo, START, WONDERS } from "./question-start.js";
import { fold } from "./quotes.js";
import { Cast, IF_TODAY } from "./whose.js";

// A "no", and the small words that may stand between it and what it denies: "does not have a
// disability", "doesn't consider herself disabled".
const NO = "(?:no(?! longer)|not(?! only)|never|nor|neither|without|non|isnt|arent|wasnt|doesnt|dont|didnt|hasnt|havent|free (?:of|from))";
const SMALL = "(?:a|an|any|the|this|that|her|his|my|their|other|known|registered|official|formal|real|actual|physical|underlying|considered|consider|considers|see|sees|think|thinks|of|herself|himself|myself|themselves|have|having|has|had|be|been|being|got|feel|feels|feeling|felt|suffer|suffers|suffering|from|with|at all|really|particularly|currently|seem|seems|appear|appears|sound|sounds|look|looks|to|as|very|health|medical)";
const DENIED = new RegExp(`\\b${NO}(?: ${SMALL}){0,6} $`);
const DENIES = new RegExp(`\\b${NO}\\b`);
/** After one of these a sentence starts anew, and a "no" before it is about something else. */
const ANEW = /\b(?:who|that|which|because|since|as|due|with)\b/;
/** "Disability: none", "Anxiety: not anxious". */
const DENIED_AFTER = /^(?: status)? (?:no|none|nil|false|negative|not (?:at all|any|anxious|low|depressed|disabled|present|a problem))$/;
/** Words about not knowing something say nothing about the person. */
const NOT_KNOWN = /\b(?:not|never|isnt|wasnt|didnt|doesnt|dont|havent|hasnt)\b(?: \w+){0,3} (?:said|say|stated?|mention\w*|specif\w*|known?|given|told|tell|clear|sure|provided|disclosed|recorded|asked)\b(?! (?:way|out|up)\b)|\b(?:unknown|unspecified|unclear|unsure|unstated|undisclosed)\b|\b(?:whether|if) (?:or not )?(?:i|he|she|they|the \w+) (?:is|has|have|am|are|was|feels?|considers?)\b|\bno (?:information|info|details?|mention|word|data|idea)\b|\bn a$/;

const WOMAN = /\b(?:woman|women|female|females|lady|ladies)\b/;
const MAN = /\b(?:man|men|male|males|gentleman|gentlemen)\b/;

const DISABLED = /\b(?:(?:disabled|handicapped)(?! (?:parking|toilets?|loos?|bays?|badge|access|ramps?|facilities)\b)|disabilit(?:y|ies)|handicaps?)\b/;
// "Low" is a mood only after a word for feeling, or on its own in a list: "anxious and low".
const ANXIOUS = /\b(?:anxious(?! (?:to|for|that)\b)|anxiety|depressed|depression|panicky)\b|(?:\b(?:feel|feels|feeling|felt|been|am|im|shes|hes|get|gets|getting)(?: \w+)? |^(?:\w+ )?)low(?=$| (?:mood|spirits?|about|at times|sometimes|lately|since|now|today|too|as well|because|with it)\b)|\blow (?:mood|spirits?)\b|\b(?:feel|feels|feeling|felt)(?: \w+){0,2} down\b/;

/** The conditions the NHS asked about. Two names for the same one count once. */
const CONDITIONS = [
  /\bheart (?:diseases?|conditions?|failure|trouble|problems?|issues?|attacks?)\b|\bangina\b|\b(?:bad|weak|dodgy) heart\b|^(?:my|his|her) heart$/,
  /\b(?:high|raised) blood pressure\b|\bhypertension\b/,
  /\bstrokes?\b/,
  /\b(?:poor|bad) circulation\b/,
  /\blung (?:diseases?|conditions?|trouble|problems?|issues?)\b|\basthma\w*\b|\bcopd\b|\bemphysema\b/,
  /\bdiabet\w*\b/,
  /\bkidney (?:diseases?|failure|trouble|problems?|issues?)\b/,
  /\bparkinson\w*\b|\bmultiple sclerosis\b|\bepilep\w*\b/,
  /\bliver (?:diseases?|trouble|problems?|issues?)\b/,
  /\bcancer\b/,
  /\bdepress(?:ion|ed)\b/,
];
const DEPRESSED = CONDITIONS.at(-1);
const ILLNESS = "(?:(?:health|medical) )?(?:conditions?|illness(?:es)?|diseases?|ailments?|complaints?|problems?|issues?)";
const OTHERS = new RegExp(`\\b(?:other|further) ${ILLNESS}\\b|\\b(?:health|medical) (?:conditions?|problems?|issues?)\\b|\\b(?:illness(?:es)?|diseases|ailments?)\\b`);
const FAMILY = /\b(?:in|of) (?:the|my|our|his|her) family\b|\bfamily history\b/;
const HEALTHY = /\b(?:otherwise|generally|perfectly) (?:healthy|well|fit)\b|\bin good health\b|\bnothing else wrong\b/;
const ONE = new RegExp(`\\b(?:one|another|a single) (?:other )?${ILLNESS}\\b`);
const MORE = new RegExp(`\\b(?:two|three|four|five|[2-9]|several|many|multiple|a few|various) (?:or more )?(?:other )?${ILLNESS}\\b`);

const NUMBER = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40 };
const COUNT = `(\\d+|${Object.keys(NUMBER).join("|")})`;
const numberIn = (word) => NUMBER[word] ?? Number(word);

/** "The pain stops her doing the housework", and not "it doesn't stop her" or "it stopped hurting". */
const STOPS = /(?<!\b(?:not|never|no longer|doesnt|dont|didnt|wont|cant|to) )\b(?:(?:stops?|stopped|prevents?|prevented) (?:(?:me|us|her|him|them|you) )?(?:from )?|(?:keeps?|kept) (?:me|us|her|him|them|you) from )(?!(?:hurting|aching|working)\b)(?:\w+ )?\w+ing\b/;

/** "Not severe" and "no severe pain" leave open how bad it is, and "mild to moderate" lies between two answers. */
const denied = (...degrees) => new RegExp(`(?<!\\bcan )\\b(?:not|no|never|nothing|isnt|wasnt|doesnt|without)\\b(?: (?!(?:with|but|has)\\b)\\w+){0,3} (?:${degrees.join("|")})\\b`);
const DEGREE = "(?:mild|slight|little|some|moderate|great|severe|extreme|unbearable)(?:ly)?";
const RANGE = `\\b${DEGREE} to (?:very )?${DEGREE}\\b`;
/** "She never walks without a limp" says the opposite of "never". */
const HOW_MANY_TIMES = "\\b(?:never|rarely|seldom|hardly|always|often|sometimes|usually|mostly|most|every|some|all the time)\\b";
const WELL = "\\b(?:without|free (?:of|from)|sleeps? (?:\\w+ ){0,2}(?:well|fine|through|soundly|better)|trust\\w*|rel(?:y|ies))\\b";
const TURNED_ROUND = new RegExp(`${HOW_MANY_TIMES}.*${WELL}|${WELL}.*${HOW_MANY_TIMES}`);

/** "She can't do heavy housework" and "she can't climb many stairs" leave open what she can do. */
const PARTLY = "(?:quite|really|always|without|easily|properly|normally|well|comfortably|for long|quickly|(?<!\\bat )all|much|many|every|whole|more than|heav(?:y|ier)|steep|big|tight|low|far|full time|hard floors?|(?:wash|dry) (?:my|her|his) (?:feet|hair|back|legs?))";
const CANT_PARTLY = new RegExp(`\\b(?:cant|cannot|can not|unable to|not able to|(?:hasnt|havent) been able to|couldnt|no longer)\\b.*\\b${PARTLY}\\b`);
const NOT_EASILY = /\b(?:not|never|hardly|nothing|isnt|wasnt|doesnt|dont|far from)\b(?: \w+){0,3} (?:easily|easy|ease)\b/;
/** "Sometimes severe" isn't how it usually is. */
const AT_TIMES = /\b(?:sometimes|occasionally)\b.*\b(?:pain\w*|hurts?|severe\w*|bad|moderate|mild)\b|\b(?:pain\w*|hurts?|severe\w*|bad|moderate|mild)\b.*\b(?:sometimes|occasionally|at times|(?:some|bad) days)\b/;

/** What somebody can do today, by kind of answer. The first pattern that fits decides. */
const DIFFICULTY = [
  ["?", new RegExp(`${RANGE} (?:difficulty|trouble|effort)\\b`)],
  ["0", /\b(?:cant|cannot|can not|unable to|not able to|couldnt)\b.*\bwithout (?:\w+ )?(?:help|assistance|somebody|someone)\b/],
  ["?", CANT_PARTLY],
  ["?", NOT_EASILY],
  ["?", /\b(?:without|no|not|isnt|doesnt|dont|hasnt|havent)(?: \w+){0,2} (?:much|great|major|considerable|(?:a )?lot of|too much|real) (?:difficulty|trouble|effort)\b/],
  ["3", /\b(?:hardly|barely|scarcely) any (?:difficulty|trouble|effort|problems?)\b/],
  ["1", /\b(?:nearly|almost|practically|virtually|next to) impossible\b|\b(?:great|extreme|severe|much|major|enormous|considerable) (?:difficulty|trouble|effort)\b|\b(?:a lot|lots) of (?:difficulty|trouble|effort)\b|\b(?:hardly|barely|scarcely)\b|\b(?:very|extremely) (?:hard|difficult)\b/],
  ["3", /\b(?:little|slight|minor|mild|minimal|a bit of|a touch of) (?:difficulty|trouble)\b|\ba (?:little|bit) (?:hard|difficult)\b|\bslightly (?:hard|difficult)\b/],
  ["4", /\bno (?:difficulty|difficulties|trouble|problems?)\b|\bwithout (?:any )?(?:difficulty|trouble|problems?)\b|(?<!\b(?:more|less|as|so|how) )\beasily\b|\bwith ease\b|(?<!\b(?:more|less|as|so|how|too|that|quite|fairly|relatively|reasonably|pretty) )\beasy\b/],
  ["2", /\b(?:some|moderate) (?:difficulty|trouble)\b/],
  ["0", /\b(?:cant|cannot|can not|can no longer|unable|not (?:at all )?able|(?:hasnt|havent) been able|couldnt|could not|no longer|impossible|not at all|gave up|given up|had to stop)\b/],
  ["0", STOPS],
  // How hard is it, then? That is for the person to say.
  ["?", /\b(?:difficulty|difficulties|difficult|trouble|struggl\w*|hard|tricky|awkward|painful)\b/],
];
/** Shopping is asked "on your own", so "only with help" is a no. With washing it may be either. */
const HELP = "with (?:\\w+ ){0,3}?(?:help|assistance)";
const RELATIVE = "(?:husband|wife|partner|daughter|son|sister|brother|mother|father|friend|neighbou?r)";
const NOT_ALONE = new RegExp([
  `\\bonly (?:\\w+ ){0,3}?${HELP}\\b|\\b${HELP} only\\b`,
  `\\bcan only (?:\\w+ ){1,3}?with (?:my|her|his|their) ${RELATIVE}\\b|\\bonly (?:\\w+ ){0,3}?(?:if|when) (?:someone|somebody|(?:my|her|his|their) ${RELATIVE}) (?:helps|goes|comes)\\b`,
  "(?<!\\b(?:is|are|am|lives?|feels?) )\\b(?:not|no longer) (?:alone|unaided|unassisted|independently|on (?:my|her|his|their) own|by (?:my|her|him|them)sel(?:f|ves)|without (?:\\w+ )?(?:help|assistance))\\b",
].join("|"));
const HOW_OFTEN = [
  ["?", denied("always", "often", "usually", "mostly", "frequently", "constantly", "(?:all|most of) the time", "every (?:day|step|time)")],
  ["?", TURNED_ROUND],
  ["1", /\b(?:most of the time|nearly always|almost always|mostly|usually|nearly all the time|almost all the time)\b/],
  ["0", /\b(?:all the time|always|constantly|every step|every day|the whole time)\b|\b(?:constant|permanent) limp\b/],
  ["4", /\b(?:rarely|never|hardly ever|seldom)\b/],
  ["3", /\b(?:sometimes|occasionally|from time to time|once in a while|at first)\b/],
  ["2", /\b(?:often|frequently|regularly|a lot)\b/],
];
const NOW = {
  kneel: DIFFICULTY, shop: [["0", NOT_ALONE], ...DIFFICULTY], stairs: DIFFICULTY, socks: DIFFICULTY, wash: DIFFICULTY, transport: DIFFICULTY,
  limp: HOW_OFTEN, giveway: HOW_OFTEN,
  pain: [
    ["?", denied("severe\\w*", "unbearabl\\w*", "terribl\\w*", "awful\\w*", "excruciating\\w*", "moderate\\w*", "mild\\w*", "slight\\w*")],
    ["?", new RegExp(RANGE)],
    ["?", AT_TIMES],
    ["3", /\bvery (?:mild|slight)\b/],
    ["0", /\b(?:severe\w*|unbearabl\w*|terribl\w*|awful\w*|agony|excruciating\w*)\b/],
    ["2", /\b(?:mild\w*|slight\w*|a little)\b/],
    ["1", /\bmoderate\w*\b/],
    ["4", /\b(?:no|without|free of) (?:\w+ )?pain\b(?! (?:relief|killers?|medic\w*|tablets?))|\bpain free\b|\b(?:doesnt|does not) hurt\b/],
  ],
  stand: [
    ["?", denied("a lot", "very much", "very painful(?:ly)?", "severe\\w*", "terribl\\w*", "unbearabl\\w*", "badly", "moderate\\w*", "slight\\w*", "mild\\w*")],
    ["?", new RegExp(RANGE)],
    ["?", AT_TIMES],
    ["0", /\bunbearabl\w*\b/],
    ["1", /\b(?:a lot|very much|very painful(?:ly)?|severe\w*|terribl\w*|badly)\b/],
    ["2", /\bmoderate\w*\b/],
    ["3", /\b(?:slight\w*|a little|a bit|mild\w*)\b/],
    ["4", /\b(?:doesnt|does not) hurt\b|\bno pain\b/],
  ],
  work: [
    ["?", denied("a great deal", "very much", "a lot", "much", "greatly", "severely", "completely", "moderately")],
    ["?", new RegExp(RANGE)],
    ["?", CANT_PARTLY],
    ["?", /\b(?:hardly|barely|scarcely) (?:any (?:pain|trouble|problems?|difficulty)|affects?|limits?|restricts?|interferes?|gets? in the way|stops?|bothers?|hurts?|hampers?|hinders?)\b/],
    ["1", /\b(?:a great deal|very much|a lot|most of|hardly|barely)\b|\b(?:greatly|severely) (?:limit|affect|restrict|reduc|hamper|hinder|interfer|disrupt)\w*/],
    ["3", /\b(?:a little|slight\w*|a bit)\b/],
    ["2", /\b(?:moderate\w*|somewhat|to some extent)\b/],
    ["0", /\b(?:cant|cannot|can no longer|unable to|not able to) go (?:out )?to work\b|\b(?:completely|cant|cannot|can not|can no longer|unable|not (?:at all )?able|no longer|impossible|gave up|given up|had to stop)\b/],
    ["0", STOPS],
    ["0", /(?<!\b(?:not|never|no longer|doesnt|dont|didnt|wont|cant|to) )\b(?:(?:stops|prevents) (?:(?:me|us|her|him|them|you) from )?|keeps (?:me|us|her|him|them|you) from )(?:(?:all|any|my|her|his|their|normal|usual) )*(?:house)?work\b/],
    ["4", /\bnot at all\b|\bno (?:trouble|problems?|difficulty)\b|\b(?:not|doesnt|never) (?:\w+ ){0,2}(?:in the way|stop|bother|affect|limit)\b.*\bat all\b/],
  ],
  night: [
    ["?", denied("(?:every|most|many|some|all) nights?", "often")],
    ["?", TURNED_ROUND],
    ["1", /\b(?:most|many|nearly every|almost every|nearly all|almost all) nights?\b/],
    ["0", /\b(?:every|each|all) (?:single )?night\b|\bnight after night\b|\bnightly\b/],
    ["3", /\b(?:one or two|a couple of|one|two) nights?\b|\bonce or twice\b|\b(?:rarely|occasionally|hardly ever)\b/],
    ["2", /\b(?:some|a few|several) nights\b|\b(?:sometimes|often)\b/],
    ["4", /\bno nights\b|\bnever\b|\bsleeps? (?:well|fine)\b/],
  ],
  sudden: [
    ["?", denied("(?:every|most|some) days?", "often", "constantly", "all the time")],
    ["?", TURNED_ROUND],
    ["1", /\b(?:most|nearly every|almost every) days?\b/],
    ["0", /\b(?:every|each) (?:single )?day\b|\bdaily\b|\ball the time\b|\bconstantly\b/],
    ["3", /\b(?:one or two|a couple of|one|two) days?\b|\bonce or twice\b|\b(?:rarely|occasionally|hardly ever)\b/],
    ["2", /\b(?:some|a few|several) days\b|\b(?:sometimes|often)\b/],
    ["4", /\bnever\b|\bno days\b/],
  ],
};

/** Words for each activity, in the forms that people use about today: "she kneels". */
const ABOUT = {
  kneel: /\bkneel\w*|\bknelt\b/, shop: /\bshop\w*|\bgrocer\w*/, stairs: /\bstairs?\b|\bsteps\b|\bclimb\w*|\b(?:up|down)stairs\b/,
  // "Can only get in and out with difficulty", after a question about cars. Out of bed would be something else.
  socks: /\bsocks?\b|\bstockings?\b|\btights\b/, wash: /\bwash\w*|\bbath(?!room)\w*|\bshower\w*/, transport: /\bcars?\b|\bbus(?:es)?\b|\btrains?\b|\btaxis?\b|\btransport\b|\bget(?:s|ting)? (?:in out|on off)\b(?! of\b)/,
  limp: /\blimp\w*/, giveway: /\b(?:gives?|giving|gave|given) (?:way|out)\b|\bbuckl\w*/, sudden: /\b(?:sudden|sharp|stabbing|shooting)\b/,
  pain: /\bpain\w*|\bhurts?\b|\bach\w+/, night: /\bbed\b|\bnights?\b|\bsleep\w*|\bwak(?:es?|ing)\b|\bwoken?\b|\bawake\b/, stand: /\bstand\w*|\b(?:get|gets|getting) up\b|\bchairs?\b/,
  work: /\b(?:house)?work\w*|\bchores\b|\bcleaning\b/, walk: /\bwalk\w*|\bhouse\b|\bhousebound\b|\bindoors\b|\bsteps\b/,
};
/** Getting in and out of a car was asked, and not who can drive one. */
const DRIVING = /\bdriv(?:e|es|ing)\b(?: (?:(?:a|the|my|her|his|their) )?cars?\b)?/g;
/** Pain in another place says nothing about the joint: "her back pain is severe", "severe pain in the other hip". */
const HURTS = "(?:pains?|painful|ach(?:es?|ing)|hurts?|hurting|sore)";
const ELSEWHERE = Object.fromEntries([["knee", "hips?"], ["hip", "knees?"]].map(([joint, other]) => {
  const place = `(?:back(?! of\\b)|spine|neck|shoulders?|arms?|elbows?|hands?|wrists?|fingers?|thumbs?|foot|feet|ankles?|toes?|chest|stomach|tummy|head|tooth|teeth|other (?:knee|hip|leg)|${other})`;
  return [joint, new RegExp(`\\b${place} (?:(?:is|are|really|very|often|always|\\w+ly) )*${HURTS}\\b|\\b${HURTS} (?:(?:in|from|of|with) )?(?:(?:my|her|his|the|a|an) )?(?:(?:lower|upper|left|right) )?${place}\\b`)];
}));
const PAINS = new Set(["pain", "stand", "work", "night", "sudden"]);
const kindOf = ({ id }) => id.slice(id.indexOf("-") + 1);
const isElsewhere = (text, question) => PAINS.has(kindOf(question)) && ELSEWHERE[question.joint].test(text);
/** Whether a text names the activity that a question asks about. */
function namesIt(text, question, words) {
  const kind = kindOf(question), said = kind === "transport" ? text.replace(DRIVING, "") : text;
  if (isElsewhere(said, question)) return false;
  return words.fit(question.id, said, "en") !== null || (ABOUT[kind]?.test(said) ?? false);
}
/** "How many can kneel? A woman, 74, finds it very hard": who they are stands between the two. */
const WHO_THEY_ARE = /^(?:(?:(?:very|slight(?:ly)?|mild(?:ly)?|moderate(?:ly)?|severe(?:ly)?|registered) (?:disability|disabled)|disability (?:slight|mild|moderate|severe)|a|an|the|my|his|her|their|in|with|has|have|is|no|not|any|present|yes|none|aged?|years?|old|older|elderly|adult|person|patient|man|woman|male|female|lady|gentleman|mother|father|mum|dad|husband|wife|disability|disabled|\d+s?)(?: |$))+$/;
/** "Little or no trouble" is one word here. It lies between two answers. */
const LITTLE_OR_NO = "littleorno";
const BETWEEN = [["?", new RegExp(LITTLE_OR_NO)]];
const OFTEN = new Set(["limp", "giveway", "sudden", "night"]);
/** Where the answers are the same for all: how hard it is. */
const HOW_HARD = new Set(["kneel", "shop", "stairs", "socks", "wash", "transport"]);

/** What somebody wants or asks about says nothing about today, and neither does what comes after. */
const WISHED = /\b(?:will|wont|would|want|wants|wanting|hope|hopes|hoping|(?:like|love) to|how (?:many|often|likely|far|difficult|hard|easy|easily|well|painful)|what share|once (?:they|he|she|i|we|you)|to be able)\b/;
const AFTER = /\b(?:after|following|afterwards|afterward|again)\b/;
const USED_TO = /\bused to\b/;
const WISH_BEGINS = new RegExp([WISHED, USED_TO, START].map(({ source }) => source).join("|"));
/** What used to be says nothing about today, either. "Before the operation" does, and so does "ten minutes before the pain gets bad". */
const PAST = /\bused to\b|\bbefore\b(?! (?:(?:the|an?|my|her|his|their) )?(?:\w+ )?(?:operation|op|surgery|replacement|new)\b| (?:the pain|it) (?:is|gets|becomes|hurts|starts)\b| (?:i|he|she|they) (?:has|have|needs?) to\b)|\bin the past\b|\bback then\b|\bwhen (?:i|he|she|they) (?:was|were)\b|\byears? ago\b|\blast (?:year|summer|winter|spring|autumn)\b|\bcould (?!not\b)|\b(?:was|were)\b.*\bwhen\b/;
const NOW_WORD = /\b(?:now|today|at the moment|at present|currently|these days)\b/;
const NOW_LABEL = /\b(?:now|today|at the moment|at present|current(?:ly)?|present|these days)\b/;
/** "Women who can't kneel": in a question that is still about today. */
const WHO = /\bwho (?:\w+ )?(?:cant|cannot|can not|can no longer|(?:can|could) (?:only|hardly|barely|easily)|could not|couldnt|(?:is|are) (?:unable|not able|no longer able)|had (?:no|some|great|a little|a lot of) (?:trouble|difficulty))\b/;
const TODAY = new RegExp(`${NOW_WORD.source}|${WHO.source}|\\bbefore (?:the|an?|my|her|his|their) (?:\\w+ )?(?:operation|op|surgery|replacement)\\b`);
/** "She can't kneel any more" is about today. "Will it not hurt any more?" is not. */
const ANY_MORE = /\b(?:any more|anymore|no longer)\b/;
const PEOPLE = "(?:people|persons?|women|woman|men|man|patients|those|others|how many|some(?:one|body)|any(?:one|body))";
const NOWADAYS = "(?:(?:now|currently|still|today|often|\\w+ly) )*";
const CAN = "(?:cant?|cannot|couldnt|could|are|is|were|was)(?: (?:not|no longer|only|hardly|barely|just|still|unable|able|to|easily|now|currently))* ";
const MODAL = "(?:can|could|will|would)";
const WITHOUT_MODAL = `(?: (?!${MODAL}\\b)\\w+)`;
const GOES_ON = `(?: (?!(?:${MODAL}|are|were|manages?|managed|ends?|gets?|got|have|has|had|do|did|said|says?|reports?|becomes?)\\b)\\w+)*`; // up to the next verb
const BADLY = "(?:(?:very|only|really) )*(?:severe|moderate|mild|slight|bad|terrible|awful|great|extreme|considerable|much|some|constant|a lot of|a little|very little) (?:\\w+ )?(?:pain|difficulty|trouble)\\b";
/** What a question says of those it asks about is how they are today. */
const OF_THOSE = [
  // "How many women who can't kneel can do it easily after that?" "... people whose pain is severe have none after that?"
  new RegExp(`\\bwho ${NOWADAYS}(?:${CAN})?\\w+${GOES_ON}|\\bwhose${WITHOUT_MODAL}{1,3}${GOES_ON}|\\bfor whom${WITHOUT_MODAL}+`),
  // "... people with severe pain have none after that?" "... who can kneel, but only with great difficulty can do it easily?"
  new RegExp(`(?<=\\b${PEOPLE}(?: like \\w+)? )with ${BADLY}${GOES_ON}|^(?:only |just )?with ${BADLY}(?= ${MODAL}\\b)`),
  // "How many go from severe pain to none?"
  new RegExp(`\\bfrom ${BADLY}(?: (?!to\\b)\\w+)*`),
  // "How many men climbing the stairs with great difficulty can do it easily later?"
  new RegExp(`(?<=\\b${PEOPLE} (?:(?:now|currently) )?)\\w{2,}ing\\b${GOES_ON}`),
  // "... can do it easily, given that he has great difficulty?"
  /\bgiven (?:that )?(?:they|he|she|i|we|you|people)\b.*$/,
];
/** Unless it is all they ask for: "How many people with severe pain?" */
const ASKS_FOR = /\b(?:how many|percentage|proportion|share|number|fraction|chances?)(?: (?:of|are|there|the|people|patients|women|men|others|those))* $/;
const OF_TODAY = [
  // "... people with some difficulty now can do it easily after that?"
  new RegExp(`\\b(?:who|whose|with|having) (?:\\w+ )*?${NOW_WORD.source}`),
  // "... can do it easily after that if they can't now?"
  new RegExp(`\\b(?:if|although|though|when) (?:they|he|she|i|we|you|people|it) (?=.*(?:${TODAY.source}|\\bbefore\\b)).*$`),
];
/** Nobody hopes for great difficulty. So "How many can put on their socks with great difficulty?" tells how it is now, */
const HARDSHIP = /\b(?:only |just )?with (?:(?:only|very|quite|really) )*(?:(?:great|extreme|severe|much|major|enormous|considerable|some|moderate|a lot of|lots of|real) )?(?:difficulty|trouble|effort)\b|\bwith (?:very )?(?:severe|terrible|great|moderate|a lot of) pain\b/;
/** unless it is about the time after the operation, or about how much trouble there may be at most. */
const LATER = /\b(?:after\w*|following|later|again|still|then|once|eventually|finally|end up|in the end|(?:days?|weeks?|months?|years?) (?:on|in|from)|operation|op|surgery|replac\w*|new (?:knees?|hips?|joints?)|had (?:it|one))\b/;
const AT_MOST = /\b(?:at (?:least|most)|even|albeit|no more than|less than|(?:no|little|without|easily) or|or (?:none|no|not|never|less|worse|without|better|easily))\b/;

/**
 * Where a part says something new, with a subject or a verb of its own: "she wants to kneel, but
 * can't do it now". Anything else goes on with what was said before: "climb the stairs and have no pain".
 */
const SUBJECT = "(?:i|im|ive|he|hes|she|shes|we|weve|it|its|they|theyre|theyve|you|youre|there|theres)";
const VERB = "(?:is|isnt|are|arent|was|wasnt|has|hasnt|have|havent|had|can|cant|cannot|could|couldnt|does|doesnt|do|dont|hurts?|aches?|stops?|keeps?|wakes?|gets?|makes?|feels?|gives?|limps?|struggles?|finds?|needs?|manages?)";
const FILLER = "(?:(?:so|then|now|yet|still|also|really|often|usually|sometimes|just|only|since|as|even) )*";
const NAMED = "(?!(?:how|what|which|who|people|women|men|patients|others|most|many|some|someone|somebody|to)\\b)\\w+";
const SAYS_ANEW = new RegExp(`^${FILLER}(?:${SUBJECT} \\w|${NAMED} ${VERB}\\b|(?:my|her|his|our|their|the|this|that|a|an) (?:\\w+ ){1,3}?${VERB}\\b|(?:is|isnt|has|hasnt|does|doesnt|finds|struggles|manages|needs|gets|feels|hurts|limps|suffers|unable|not able|no longer able|who|whose)\\b|with (?:(?:very|such|a|lot|of) )*(?:severe|moderate|bad|terrible|awful|constant|unbearable|great|considerable)\\b)`);
/** After a wish these are new, too. After "how many" they go on: "how many can't kneel and can't climb the stairs?" */
const CANT = new RegExp(`^${FILLER}(?:cant|cannot|can not|can (?:only|hardly|barely|just|no longer|still)|hardly|barely)\\b`);
const AGAINST = new Set(["but", "because", "although", "though", "while"]);
/** "Your 30 minute walk" and "the walk takes an hour" are about a walk, not about somebody's legs. */
const A_WALK = /\bwalks? (?:on \w+ )?(?:takes?|lasts?|is|was)\b|\b(?:your|the|this|that) (?:\w+ ){0,3}walks?\b/;
/** How long only counts next to the trouble it is about: "a member for 12 years" does not. */
const TROUBLE = /\b(?:knees?|hips?|joints?|pain\w*|hurt\w*|ach\w+|arthritis|problems?|trouble|bad|worse|sore|stiff|struggl\w*|suffer\w*|limp\w*|worn|(?:had|has|have) it|like (?:this|that)|put up with|lived with|it (?:all )?(?:started|began))\b/;
const OTHER_TIME = /\b(?:members?|group|club|married|retired|widow\w*|worked|working|job|lived here|friends?|known|teacher|nurse)\b/;
const ONLY_TIME = new RegExp(`^(?:for |over |about |nearly |almost |now )*${COUNT} years?(?: now)?$|^(?:for )?(?:decades|(?:many )?years|a long time|ages)$`);
/** "It feels as if it will give way" is about today all the same. */
const AS_IF = /\bas (?:if|though) (?:it|(?:the|my|her|his) \w+) (?:will|would)\b/gi;

/**
 * Reads a request.
 *
 * :param text: the request, in English
 * :param question: the question it asks about, from the catalogue
 * :param words: Words for that catalogue, to tell which part of the text is about the question
 * :return: { facts, unclear }. `facts` has what the text says about the person, by the catalogue's
 *   names: { now: "0", sex: "woman" }. `unclear` lists what it mentions without a clear answer.
 */
export function factsIn(text, question, words) {
  const parts = itemsOf(text), kind = kindOf(question);
  const names = (one) => namesIt(one, question, words);
  let last = null; // what was said last: "it" for the activity, "who" when only who they are came after it
  let isAsked = false; // whether the last question is about the activity, and about nothing else
  for (const part of parts) {
    part.fits = names(part.text);
    const isIt = part.fits || (pointsBack(part.text, kind) && !isElsewhere(part.text, question) && !(part.label && isOtherLabel(part.label) && !names(part.label)));
    part.goesOn = isIt && (last === "it" || (last === "who" && NOW_WORD.test(part.text)) || (isAsked && NOW_LABEL.test(part.label)));
    part.isAfterWho = isIt && last === "who" && HOW_HARD.has(kind);
    if (part.asks) isAsked = part.fits || (isAsked && isIt);
    if (part.fits) last = "it";
    else if (WHO_THEY_ARE.test(part.text) && !/^(?:yes|no)$/.test(part.text)) last &&= "who";
    else if (!isIt) last = null;
  }
  const able = (part) => { const says = abilityIn(part, question, words); return says && says.level !== "?" ? says.at : null; };
  const cast = new Cast(text, parts, able);
  const theirs = parts.filter(({ unknown }) => !unknown);
  // "How many women can do it? Her husband can't": he is not one of those that were asked for.
  const sex = sexIn(theirs.filter(({ asks }) => asks), cast);
  if (cast.patient?.sex && sex && cast.patient.sex !== sex) cast.patient = null;
  const found = {
    now: nowIn(theirs, cast, question, words),
    disability: yesOrNo(theirs, cast, DISABLED),
    sex: sexIn(theirs, cast),
    conditions: conditionsIn(theirs, cast),
    // In "How many people with anxiety could sleep?" the past is that of the others.
    anxious: yesOrNo(theirs.filter(({ text: part }) => !PAST.test(part) || TODAY.test(part) || ANY_MORE.test(part) || HOW_MANY.test(part)), cast, ANXIOUS),
    long: longIn(theirs, cast),
  };
  const entries = Object.entries(found).filter(([, value]) => value);
  return {
    facts: Object.fromEntries(entries.filter(([, value]) => value !== "?")),
    unclear: entries.filter(([, value]) => value === "?").map(([trait]) => trait),
  };
}

/** True when the text gives an age, which these counts can't use. */
export function saysAge(text) {
  const folded = fold(text).text;
  return /\b\d{2,3} years? olds?\b|\b(?:is|im|am|hes|shes|aged?) (?:[4-9]\d|1[01]\d)\b(?! (?:minutes?|years? (?:ago|of)|of|in|out|percent|per cent|people))|(?<!\d )\bof (?:[4-9]\d|1[01]\d)\b|\bin (?:his|her|their|my) (?:\d0s|(?:fif|six|seven|eigh|nine)t?ies)\b/.test(folded) || /[,(]\s*(?:[4-9]\d|1[01]\d)\s*[,)]/.test(text);
}

/**
 * Cuts a text into the smallest things it says: [{ text, listed, wished }], folded. `listed` is true for
 * the rest of a list that starts with a "no": "asthma" and "cancer" in "no diabetes, asthma or cancer".
 * `wished` is true for what somebody asks about or wants, up to where they say something new.
 */
function itemsOf(text) {
  const whole = joinLittleOrNo(String(text), LITTLE_OR_NO)
    .replace(/(^|[.;!?|\n]\s*)(?:before|start(?:ing (?:point|position))?|baseline)(?=:\s)/gi, /\bnow\b/i.test(text) ? "$&" : "$1Now")
    .replace(/\band\/or\b/gi, "or")
    .replace(/(?<=\p{L}{2})\s*\/\s*(?=\p{L}{2})/gu, " or ") // "can't kneel/climb stairs"
    .replace(AS_IF, "as if it might")
    .replace(/\bone or two\b/gi, "a couple of")
    .replace(/\bwith or without\b[^.,;!?]*/gi, "")
    .replace(/\b(in|up|wash\w*|(?<=\b(?:get\w*|put\w*|pull\w*|them|it) )on) (?:and|or) (out|down|dry\w*|off)\b/gi, "$1 $2")
    .replace(/\b(cars?|bus(?:es)?|trains?|taxis?) (?:and|or) (?:(?:use|take|catch|get on) )?(?:(?:a|the) )?(?=(?:cars?|bus(?:es)?|trains?|taxis?|public transport)\b)/gi, "$1 ")
    .replace(/\bwith ((?:an? |no )?(?:(?:slight|mild|moderate|severe|registered) )?disabilit(?:y|ies)) and ((?:very )?(?:severe|moderate|mild|bad|great|some|constant) (?:\w+ )?(?:pain|difficulty|trouble))\b/gi, "with $2, with $1")
    .replace(/\b(?:every )?now and (?:then|again)\b|\bon and off\b/gi, "sometimes")
    .replace(/\banything but\b/gi, "not")
    .replace(/\bcan neither\b/gi, "can't")
    .replace(/\b(?:anxious|anxiety|depress(?:ed|ion)|low|down) (?:or|and) (?:anxious|anxiety|depress(?:ed|ion)|low|down)(?=\s*:)/gi, "anxious")
    .replace(/\b(disability(?: status)?|disabled)\s*(?:(?:=|->|[-–])\s+|\?\s*(?=(?:yes|no|none|not)\b))/gi, "$1: ")
    .replace(DEGREE_AFTER, (_, what, when, how) => `${{ none: "no", "a lot": "a lot of" }[how.toLowerCase()] ?? how} ${what}${when}`);
  const pieces = whole.split(/([.!?;|\n]+)|(?<!\bdisab\w*(?: \w+)?):\s+(?=(?:i|my|he|she|his|her|we|our)\b)/i);
  return pieces.flatMap((sentence, i) => (i % 2 ? [] : partsOf(sentence, (pieces[i + 1] ?? "").includes("?") || HOW_MANY.test(sentence) || WONDERS.test(sentence))));
}

/** "Difficulty now: great", "Pain: none". */
const DEGREE_AFTER = /\b(difficulty|trouble|pain(?=[^.,;|!?]* none\b))((?: now| currently| today| at the moment)?)\s*(?::|=|\bis\b)\s*(none|a little|little|slight|mild|minor|some|moderate|great|severe|extreme|considerable|a lot)(?=\s*(?:[.,;|!?)]|$))/gi;
const HOW_MANY = new RegExp(`${ASKS_HOW_MANY.source}|\\bhow (?:far|much)\\b`, "i");

/** What stands before a colon goes for all behind it, up to where they say something new: "Disability: yes, moderate". */
const LABEL = /^([^:]+):\s(.*)$/s;
const saysAnew = (text) => SAYS_ANEW.test(text) || CANT.test(text) || /^can\b/.test(text);

/** "New hip: how many can ...": what comes first is only the heading. */
const HEADING = /^new (?:knee|hip)\b/;
function asksNow(sentence) {
  const text = fold(sentence).text.replace(HEADING, "");
  return HOW_MANY.test(sentence) && /\b(?:can|able to|manage to)\b/.test(text) && !LATER.test(text) && !AT_MOST.test(text);
}

/** "She can't climb the stairs or kneel", "great difficulty walking and kneeling": what the first begins with goes for the next, too. */
const OPENINGS = [
  { opens: /\b(?:cant|cannot|can not|couldnt|could not|can no longer|(?:unable|not able|no longer able) to|can (?:only|hardly|barely|scarcely)|(?:(?:very|extremely|really) )?(?:hard|difficult|impossible)(?: for \w+)? to)(?= \w)/, joins: ["or", "nor"], next: (word) => !isJoining(word) },
  { opens: /\b(?:(?:great|extreme|severe|considerable|some|moderate|slight|mild|little|no|any|much|a lot of) )?(?:difficulty|trouble)(?: (?:in|with))?(?= \w+ing\b)/, joins: ["or", "nor", "and", ","], next: (word) => word.endsWith("ing") },
];
const HAS_VERB = /\w (?:is|isnt|are|arent|was|has|hasnt|can|cant|cannot|could|does|doesnt|hurts|helps|stops|makes|needs|gets|finds|manages|feels|keeps|takes)\b/;
function carryOn(parts, i) {
  const part = parts[i], opening = parts[i - 1]?.opening;
  const own = OPENINGS.map((one) => ({ ...one, words: one.opens.exec(part.text)?.[0] })).find(({ words }) => words);
  const isJoined = opening?.joins.includes(part.joined) || (part.joined === "," && inListWithOr(parts, i));
  if (own) part.opening = own;
  else if (opening && isJoined && opening.next(part.text.split(" ")[0]) && !HAS_VERB.test(part.text)) Object.assign(part, { opening, text: `${opening.words} ${part.text}` });
}

function partsOf(sentence, isQuestion) {
  const pieces = sentence.split(/\s*(,\s|\s[-–]\s|(?<![\p{L}\p{N}])(?:and|or|nor|but|because|although|though|while)(?![\p{L}\p{N}]))\s*/iu);
  const parts = [];
  let label = "";
  for (let i = 0; i < pieces.length; i += 2) {
    const { text } = fold(pieces[i]), [, named, rest] = LABEL.exec(pieces[i]) ?? [];
    if (named) label = fold(named).text;
    if (saysAnew(fold(rest ?? pieces[i]).text) && !NOW_LABEL.test(label)) label = "";
    if (text) parts.push({ text, label, heading: named ? fold(named).text : "", asks: HOW_MANY.test(sentence), asksNow: asksNow(sentence), joined: (pieces[i - 1] || "").trim().toLowerCase() });
  }
  parts.forEach((part, i) => {
    part.isLast = i === parts.length - 1;
    carryOn(parts, i);
    const before = parts[i - 1];
    part.listed = i > 0 && (before.listed || DENIES.test(before.text)) && inListWithOr(parts, i) && !/\b(?:has|have|is|am|are|with|does|gets?|feels?|feeling|yes)\b/.test(part.text);
  });
  // "Anxious or low: not said" is about both.
  const unknown = parts.map(({ text }) => NOT_KNOWN.test(text));
  for (let i = parts.length - 1; i > 0; i -= 1) if (unknown[i] && parts[i].joined === "or") unknown[i - 1] = true;
  parts.forEach((part, i) => { part.unknown = unknown[i]; });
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
    } else if (SAYS_ANEW.test(part.text) || (CANT.test(part.text) && (!asked || AGAINST.has(part.joined)))) wished = false;
    part.wished = wished;
  }
}

/** What somebody fears or has read about isn't how it is: "She is worried about severe pain." */
const HEARD_OF = /\b(?:(?:fear|dread)(?:s|ing)?\b(?! (?:that|i|he|she|it)\b)|(?:afraid|scared|frightened|terrified) of\b|(?:worr(?:y|ies|ied)|nervous|anxious|concerned|reads?|heard|asks?|asked|told|warned|wonders?|thinks|thinking) (?:\w+ )?(?:about|of)\b).*$/;

/** What of a part is about today: a list of { text, from }. */
function aboutToday({ text: all, wished, asksNow, isLast }) {
  const text = all.replace(HEARD_OF, "");
  const isClear = (one) => TODAY.test(one) || ANY_MORE.test(one);
  if (!wished && (isClear(text) || IF_TODAY.test(text) || !(AFTER.test(text) || PAST.test(text)))) return [{ text, from: 0 }];
  if (!wished && PAST.test(text)) return [];
  // "As she can no longer kneel she wants a new knee", but not "she wants no pain any more".
  const before = text.slice(0, Math.max(0, text.search(WISH_BEGINS)));
  if (isClear(before) || SAYS_ANEW.test(before)) return [{ text: before, from: 0 }];
  const saidBy = (patterns) => patterns.map((pattern) => pattern.exec(text)).filter(Boolean).map(({ 0: said, index }) => ({ text: said, from: index }));
  const isGoal = ({ text: said, from }) => isLast && from + said.length === text.length && ASKS_FOR.test(text.slice(0, from));
  return [
    ...saidBy(OF_THOSE).filter((one) => !AFTER.test(one.text) && !WISHED.test(one.text) && !isGoal(one)),
    ...saidBy(OF_TODAY),
    ...(asksNow ? saidBy([HARDSHIP]) : []),
  ];
}

/** Does the list go on to an "or"? "No diabetes, asthma or cancer" denies all three. */
function inListWithOr(parts, i) {
  const next = parts.slice(i).find(({ joined }) => joined !== ",");
  return next !== undefined && ["or", "nor"].includes(next.joined);
}

/** "Disability: none mentioned", "Disability: uses a stick": before a colon the word says nothing yet. A yes, a no or a degree behind it does. */
const HOW_MUCH = "(?:very )?(?:slight|mild|minor|some|moderate|significant|considerable|severe|registered)";
const WHO_SAYS = "(?:(?:i|he|she|they) (?:has|have|says?|said) )?";
const SAYS_YES = new RegExp(`^${WHO_SAYS}(?:yes|one|present|true|positive)\\b|^${HOW_MUCH}(?: to ${HOW_MUCH})?$|\\bimpairment\\b`);
const SAYS_NO = new RegExp(`^${WHO_SAYS}(?:no|none|nil|absent|false|negative|not (?:any|present|at all))$|^${WHO_SAYS}(?:no|none)\\b(?! (?:\\w+ )?(?:one|info\\w*|details?|mention\\w*|idea|data|answer|said|stated|reported|recorded|given|specified)\\b)`);
const behind = (text) => (SAYS_NO.test(text) ? "no" : SAYS_YES.test(text) ? "yes" : null);

/** What a part says about a word: "yes", "no", "?" when it can't be told, or null without the word. */
function said(part, cast, cue) {
  const { heading, listed } = part, isHeading = cue === DISABLED && DISABLED.test(heading);
  const text = isHeading ? " ".repeat(heading.length) + part.text.slice(heading.length) : part.text; // the places stay the same
  const at = cue.exec(text);
  if (!at) return isHeading && cast.isTheirs(part, 0, heading.length) ? behind(text.trim()) : null;
  if (!cast.isTheirs(part, at.index, at.index + at[0].length)) return null;
  const before = text.slice(0, at.index);
  const after = text.slice(at.index + at[0].length);
  if (DENIED.test(before) || DENIED_AFTER.test(after)) return "no";
  if (listed) return "no";
  const no = DENIES.exec(before);
  return no && !ANEW.test(before.slice(no.index + no[0].length)) ? "?" : "yes";
}

function yesOrNo(parts, cast, cue) {
  const answers = new Set(parts.map((part) => said(part, cast, cue)).filter(Boolean));
  if (answers.size === 0) return null;
  return answers.size === 1 ? [...answers][0] : "?";
}

/** "Women" and "a man" say it. So does "my mother", or "she", if that is who it is about. */
function sexIn(parts, cast) {
  const [woman, man] = [WOMAN, MAN].map((cue) => parts.some((part) => said(part, cast, cue)));
  if (woman !== man) return woman ? "woman" : "man";
  return woman ? null : cast.patient?.sex ?? null;
}

function conditionsIn(all, cast) {
  const parts = all.filter(({ text }) => !FAMILY.test(text) && !(PAST.test(text) && DEPRESSED.test(text)));
  const says = (cue, answer = "yes") => parts.some((part) => said(part, cast, cue) === answer);
  const named = CONDITIONS.filter((condition) => says(condition)).length;
  if (named > 1 || says(MORE)) return "2+";
  if (named === 1 || says(ONE)) return "1";
  if (says(HEALTHY) || says(OTHERS, "no")) return "0";
  return says(OTHERS) ? "?" : null;
}

/** Whether it has been a problem for six years or more. "She is 74 years old" is about something else. */
function longIn(parts, cast) {
  for (const [i, part] of parts.entries()) {
    const { text } = part;
    if (OTHER_TIME.test(text)) continue;
    if (!TROUBLE.test(text) && !(ONLY_TIME.test(text) && part.joined && TROUBLE.test(parts[i - 1]?.text ?? ""))) continue;
    const years = new RegExp(`\\b(?:for|over|about|nearly|almost|than|last|past) ${COUNT} years?\\b(?! old)|\\b${COUNT} years? (?:ago|now)\\b`).exec(text);
    const since = /\bsince ((?:19|20)\d\d)\b/.exec(text);
    const vague = /\bfor (?:decades|(?:many )?years|a long time|ages)\b/.exec(text);
    const found = years ?? since ?? vague;
    if (!found || !cast.isTheirs(part, found.index)) continue;
    if (years) return numberIn(years[1] || years[2]) >= 6 ? "yes" : "no";
    if (since) return new Date().getFullYear() - Number(since[1]) >= 6 ? "yes" : "no";
    return /decades/.test(vague[0]) ? "yes" : "?";
  }
  return null;
}

/** Where on the question's five answers the person is today. */
function nowIn(parts, cast, question, words) {
  const found = parts
    .map((part) => ({ part, ...abilityIn(part, question, words) }))
    .filter(({ part, at }) => at && cast.isTheirs(part, ...at));
  if (found.length === 0 || cast.hadIt) return null;
  // What they call "now" counts more than the rest, and what names the activity more than what may be about it.
  const calledNow = found.filter(({ part }) => NOW_WORD.test(part.text)), left = calledNow.some(({ level }) => level !== "?") ? calledNow : found;
  // "She can get in easily, but gets out with great difficulty", "... but not out": that is neither.
  const isTurned = left.some(({ part }) => { const next = parts[parts.indexOf(part) + 1]; return next?.goesOn && AGAINST.has(next.joined) && /^not\b/.test(next.text) && !left.some((one) => one.part === next); });
  if (isTurned) return "?";
  const best = left.some(({ fits }) => fits) ? left.filter(({ fits, part }) => fits || AGAINST.has(part.joined)) : left;
  const levels = new Set(best.map(({ level }) => level).filter((level) => level !== "?"));
  return levels.size === 1 ? [...levels][0] : "?";
}

/** What a part says that somebody can do today: { level, at, fits }, or null. */
function abilityIn(part, question, words) {
  if (!question.nowQuestion || part.unknown) return null;
  const kind = kindOf(question);
  for (const { text, from } of aboutToday(part)) {
    // "How many women who can't climb the stairs can kneel?" says nothing about their kneeling.
    if (text !== part.text && !namesIt(text, question, words) && !pointsBack(text, kind)) continue;
    const read = firstOf(BETWEEN, text) ?? (kind === "walk" ? walkingTime(text) : firstOwn(NOW[kind], text, kind));
    // "A bit difficult" counts next to the stairs it is about, not after "my knee has been". "A man, no problems" may be about anything.
    if (read && (part.fits || (part.goesOn && !OFTEN.has(kind)) || (part.isAfterWho && read.level !== "4"))) return { level: read.level, at: read.at.map((place) => place + from), fits: part.fits };
  }
  return null;
}

function firstOf(patterns, text) {
  for (const [level, says] of patterns) {
    const match = says.exec(text);
    if (match) return { level, at: [match.index, match.index + match[0].length] };
  }
  return null;
}

/** As firstOf, but a degree of something else doesn't count: "a severely disabled woman with moderate pain". */
function firstOwn(patterns, text, kind) {
  for (let rest = text; ;) {
    const read = firstOf(patterns, rest);
    if (!read || isIts(rest, read.at, kind)) return read;
    const [start, end] = read.at;
    rest = rest.slice(0, start) + " ".repeat(end - start) + rest.slice(end); // the places stay the same
  }
}

const HOUSEBOUND = /\broom to room\b|\bhousebound\b|\ba few steps\b|\b(?:hardly|barely) walk\b/;
/** "Only around the house", but not "she is alone in the house". */
const HOUSE = /(?:^|\b(?:walk\w*|gets?|getting|go|goes|going|mov\w+|only|just|now|manages?|currently)\b.*)\b(?:(?:round|around|about|in|inside|within) (?:(?:the|my|her|his|our|their) )?(?:house|home|flat)|indoors)\b/;
const NOT_AT_ALL = /\b(?:cant|cannot|can not|can no longer|unable to|not able to) walk(?: at all| any more| anymore| now|$)/;
const MORE_THAN = /(?<!\b(?:no|not|never|cant|cannot|hardly) (?:\w+ ){0,3})\b(?:(?:more|longer) than|over)\b|\b(?:or|and) (?:more|longer)\b/;
const LESS_THAN = /\b(?:less than|under|not even)\b/;
const MINUTES = new RegExp(`\\b${COUNT}(?: (?:to|or) ${COUNT})? minutes?\\b`);

/** How long somebody can walk before the pain gets bad. */
function walkingTime(text) {
  if (A_WALK.test(text)) return null;
  const minutes = MINUTES.exec(text), isMore = MORE_THAN.test(text), isLess = LESS_THAN.test(text);
  if (minutes) return { level: forMinutes(numberIn(minutes[2] || minutes[1]), { isMore, isLess }), at: [minutes.index, minutes.index] };
  if (isMore) return firstOf([["4", /\bhalf an hour\b/], ["?", /\bquarter of an hour\b/], ["4", /\ban hour\b/]], text);
  return firstOf([["3", /\bhalf an hour\b/], ["2", /\bquarter of an hour\b/], ["4", /\ban hour\b|\bhours\b/], ["1", HOUSEBOUND], ["1", HOUSE], ["0", NOT_AT_ALL]], text);
}

/** "More than 30 minutes" is another answer than "30 minutes", and "more than 15" can be either of two. */
function forMinutes(minutes, { isMore, isLess }) {
  if (isMore && minutes >= 15 && minutes < 30) return "?";
  const most = minutes + (isMore ? 1 : isLess ? -1 : 0);
  if (most < 5) return "1";
  if (most <= 15) return "2";
  return most <= 30 ? "3" : "4";
}
