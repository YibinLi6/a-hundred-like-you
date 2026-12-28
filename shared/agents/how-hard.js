// Reads how hard something is for somebody, on the five answers of its question: "0" for "No, not at
// all" up to "4" for "Yes, easily". "?" means that it is said, but not clearly.

import { isIts } from "./about-what.js";
import { AT_FIRST, LITTLE_OR_NO } from "./request-parts.js";

const NUMBER = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  fifteen: 15,
  twenty: 20,
  thirty: 30,
  forty: 40,
};
export const COUNT = `(\\d+|${Object.keys(NUMBER).join("|")})`;
export const numberIn = (word) => NUMBER[word] ?? Number(word);

/** "The pain stops her doing the housework", and not "it doesn't stop her" or "it stopped hurting". */
const STOPS =
  /(?<!\b(?:not|never|no longer|doesnt|dont|didnt|wont|cant|to) )\b(?:(?:stops?|stopped|prevents?|prevented) (?:(?:me|us|her|him|them|you) )?(?:from )?|(?:keeps?|kept) (?:me|us|her|him|them|you) from )(?!(?:hurting|aching|working)\b)(?:\w+ )?\w+ing\b/;

/** "Not severe" and "no severe pain" leave open how bad it is, and "mild to moderate" lies between two answers. */
const denied = (...degrees) =>
  new RegExp(
    `(?<!\\bcan )\\b(?:not|no|never|nothing|isnt|wasnt|doesnt|without)\\b(?: (?!(?:with|but|has)\\b)\\w+){0,3} (?:${degrees.join("|")})\\b`,
  );
const DEGREE = "(?:mild|slight|little|some|moderate|great|severe|extreme|unbearable)(?:ly)?";
const RANGE = `\\b${DEGREE} to (?:very )?${DEGREE}\\b`;
/** "She never walks without a limp" says the opposite of "never". */
const HOW_MANY_TIMES =
  "\\b(?:never|rarely|seldom|hardly|always|often|sometimes|usually|mostly|most|every|some|all the time)\\b";
const WELL =
  "\\b(?:without|free (?:of|from)|sleeps? (?:\\w+ ){0,2}(?:well|fine|through|soundly|better)|trust\\w*|rel(?:y|ies))\\b";
const TURNED_ROUND = new RegExp(`${HOW_MANY_TIMES}.*${WELL}|${WELL}.*${HOW_MANY_TIMES}`);

/** "She can't do heavy housework" and "she can't climb many stairs" leave open what she can do. */
const PARTLY =
  "(?:quite|really|always|without|easily|properly|normally|well|comfortably|for long|quickly|(?<!\\bat )all(?! over\\b)|much|many|every|whole|more than|heav(?:y|ier)|steep|big|tight|low|far|full time|hard floors?|(?:wash|dry) (?:my|her|his) (?:feet|hair|back|legs?))";
const CANT_PARTLY = new RegExp(
  `\\b(?:cant|cannot|can not|unable to|not able to|(?:hasnt|havent) been able to|couldnt|no longer)\\b.*\\b${PARTLY}\\b`,
);
const NOT_EASILY =
  /\b(?:not|never|hardly|nothing|isnt|wasnt|doesnt|dont|cant be|cannot be|far from)\b(?: \w+){0,3} (?:easily|easy|ease)\b/;
/** "Sometimes severe" isn't how it usually is. */
const AT_TIMES =
  /\b(?:sometimes|occasionally)\b.*\b(?:pain\w*|hurts?|severe\w*|bad|moderate|mild)\b|\b(?:pain\w*|hurts?|severe\w*|bad|moderate|mild)\b.*\b(?:sometimes|occasionally|at times|(?:some|bad) days)\b/;

/** "On bad days she can't do it" and "she can't do it when it hurts" leave open how it usually is. */
const SOME_DAYS = new RegExp(
  [
    "\\b(?:sometimes|occasionally|at times|now and (?:then|again)|from time to time|once in a while|(?:some|bad|good|certain|other) (?:days?|mornings?|evenings?))\\b",
    "\\b(?:cant|cannot|can not) (?:\\w+ ){0,5}often\\b|\\boften (?:cant|cannot|can not|unable)\\b",
    "\\b(?:when|if|unless|until|in) (?:(?:it|its|the|my|her|his|knee|hip|pain|joint|she|he|i|im|shes|hes|weather|is|gets|feels|too|very) )*(?:hurts?|bad|cold|wet|tired|sore|swollen|stiff|painful)\\b",
  ].join("|"),
);
/** "It was easy", "it is no easy task", "easily, with some help", "never without trouble": none of them says that it is easy. */
const EASY =
  "(?:easy|easily|with ease|no (?:trouble|difficulty|problems?)|without (?:\\w+ )?(?:trouble|difficulty|problems?|effort))";
const DOING_IT =
  "(?:kneeling|shopping|doing|climbing|walking|going|putting|washing|drying|showering|bathing|getting|using (?:a |the )?(?:car|bus|train|public))";
const NOT_SO_EASY = new RegExp(
  [
    `\\b(?:was|were|had|found|did|went)\\b.*\\b${EASY}\\b`,
    "\\bno easy\\b",
    `\\b${EASY}\\b.*\\b(?:with (?:\\w+ ){0,2}(?:help|assistance)|only|if|when(?! ${DOING_IT}\\b)|once|unless|until)\\b`,
    `\\b(?:only|with (?:\\w+ ){0,2}(?:help|assistance))\\b.*\\b${EASY}\\b`,
    "\\b(?:not|never|rarely|seldom|doesnt|isnt|nothing)\\b.*\\bwithout\\b.*\\b(?:trouble|difficulty|problems?|effort)\\b",
  ].join("|"),
);

/** "No pain when sitting" and "mild at rest" leave open how it is on their feet. */
const AT_REST = new RegExp(
  [
    "\\b(?:no|without) (?:\\w+ )?pain (?:when|while|if|unless|except|at rest|during|by day|in the (?:day|morning)|sitting|lying|resting)\\b",
    "\\b(?:mild|slight|little|minor)\\b(?: \\w+)? (?:at rest|by day|during the day|(?:(?:when|while) (?:\\w+ )?)?(?:sit(?:s|ting)?|rest(?:s|ing)?|lying|lies))\\b",
  ].join("|"),
);
export const isAtRest = (text) => AT_REST.test(text);

/** What somebody can do today, by kind of answer. The first pattern that fits decides. */
const DIFFICULTY = [
  ["?", new RegExp(`${RANGE} (?:difficulty|trouble|effort)\\b`)],
  [
    "0",
    /\b(?:cant|cannot|can not|unable to|not able to|couldnt)\b.*\bwithout (?:\w+ )?(?:help|assistance|somebody|someone)\b/,
  ],
  ["?", SOME_DAYS],
  ["?", CANT_PARTLY],
  ["?", NOT_EASILY],
  ["?", NOT_SO_EASY],
  ["?", /\b(?:becoming|getting) (?:\w+ )?(?:impossible|hard|difficult)\b/],
  [
    "?",
    denied(
      "impossible",
      "(?:very|extremely|terribly|particularly|so|too|overly) (?:hard|difficult|tricky|awkward|painful)",
    ),
  ],
  ["0", /\b(?:not|isnt|no longer) possible\b/],
  [
    "?",
    /\b(?:without|no|not|isnt|doesnt|dont|hasnt|havent)(?: \w+){0,2} (?:much|great|major|considerable|(?:a )?lot of|too much|real) (?:difficulty|trouble|effort)\b/,
  ],
  ["3", /\b(?:hardly|barely|scarcely) any (?:difficulty|trouble|effort|problems?)\b/],
  [
    "1",
    /\b(?:nearly|almost|practically|virtually|next to) impossible\b|\b(?:great|extreme|severe|much|major|enormous|considerable) (?:difficulty|trouble|effort)\b|\b(?:a lot|lots) of (?:difficulty|trouble|effort)\b|\b(?:hardly|barely|scarcely)\b|\b(?:very|extremely) (?:hard|difficult)\b/,
  ],
  [
    "3",
    /\b(?:little|slight|minor|mild|minimal|a bit of|a touch of) (?:difficulty|trouble)\b|\ba (?:little|bit) (?:hard|difficult)\b|\bslightly (?:hard|difficult)\b/,
  ],
  [
    "4",
    /\bno (?:difficulty|difficulties|trouble|problems?)\b|\bwithout (?:any )?(?:difficulty|trouble|problems?)\b|(?<!\b(?:more|less|as|so|how) )\beasily\b|\bwith ease\b|(?<!\b(?:more|less|as|so|how|too|that|quite|fairly|relatively|reasonably|pretty|(?:takes?|taking) (?:it|things)) )\beasy\b/,
  ],
  ["2", /\b(?:some|moderate) (?:difficulty|trouble)\b/],
  // "He can't be the only one" is no trouble.
  [
    "0",
    /\b(?:cant|cannot|can not|can no longer|unable|not (?:at all )?able|(?:hasnt|havent) been able|couldnt|could not|no longer|impossible|not at all|gave up|given up|had to stop)\b(?!(?: to)? be\b(?! (?:done|managed)\b))/,
  ],
  ["0", STOPS],
  // How hard is it, then? That is for the person to say.
  ["?", /\b(?:difficulty|difficulties|difficult|trouble|struggl\w*|hard|tricky|awkward|painful)\b/],
];
/** Shopping is asked "on your own", so "only with help" is a no. With washing it may be either. */
const HELP = "with (?:\\w+ ){0,3}?(?:help|assistance)";
const RELATIVE = "(?:husband|wife|partner|daughter|son|sister|brother|mother|father|friend|neighbou?r)";
const NOT_ALONE = new RegExp(
  [
    `\\bonly (?:\\w+ ){0,3}?${HELP}\\b|\\b${HELP} only\\b`,
    `\\bcan only (?:\\w+ ){1,3}?with (?:my|her|his|their) ${RELATIVE}\\b|\\bonly (?:\\w+ ){0,3}?(?:if|when) (?:someone|somebody|(?:my|her|his|their) ${RELATIVE}) (?:helps|goes|comes)\\b`,
    "(?<!\\b(?:is|are|am|lives?|feels?) )\\b(?:not|no longer) (?:alone|unaided|unassisted|independently|on (?:my|her|his|their) own|by (?:my|her|him|them)sel(?:f|ves)|without (?:\\w+ )?(?:help|assistance))\\b",
  ].join("|"),
);
const HOW_OFTEN = [
  [
    "?",
    denied(
      "always",
      "often",
      "usually",
      "mostly",
      "frequently",
      "constantly",
      "(?:all|most of) the time",
      "every (?:day|step|time)",
    ),
  ],
  ["?", TURNED_ROUND],
  ["1", /\b(?:most of the time|nearly always|almost always|mostly|usually|nearly all the time|almost all the time)\b/],
  ["0", /\b(?:all the time|always|constantly|every step|every day|the whole time)\b|\b(?:constant|permanent) limp\b/],
  ["4", /\b(?:rarely|never|hardly ever|seldom)\b/],
  ["3", new RegExp(`\\b(?:sometimes|occasionally|from time to time|once in a while|at first|${AT_FIRST})\\b`)],
  ["2", /\b(?:often|frequently|regularly|a lot)\b/],
];
/** After "How many can do the housework?" it is no answer to "How much does the pain get in the way?" */
const NOT_AT_ALL_ALONE =
  /^(?!.*\b(?:pain\w*|hurt\w*|ach\w+|trouble|difficult\w*|way|affect\w*|limit\w*|interfer\w*|bother\w*)\b).*\bnot at all\b(?! (?:able|possible)\b)/;
export const isNotAlone = (text, kind) => kind === "shop" && NOT_ALONE.test(text);
const NOW = {
  kneel: DIFFICULTY,
  shop: [["0", NOT_ALONE], ...DIFFICULTY],
  stairs: DIFFICULTY,
  socks: DIFFICULTY,
  wash: DIFFICULTY,
  transport: DIFFICULTY,
  limp: HOW_OFTEN,
  giveway: HOW_OFTEN,
  pain: [
    [
      "?",
      denied(
        "severe\\w*",
        "unbearabl\\w*",
        "terribl\\w*",
        "awful\\w*",
        "excruciating\\w*",
        "moderate\\w*",
        "mild\\w*",
        "slight\\w*",
      ),
    ],
    ["?", new RegExp(RANGE)],
    ["?", AT_TIMES],
    ["3", /\bvery (?:mild|slight)\b/],
    ["0", /\b(?:severe\w*|unbearabl\w*|terribl\w*|awful\w*|agony|excruciating\w*)\b/],
    ["2", /\b(?:mild\w*|slight\w*|a little)\b/],
    ["1", /\bmoderate\w*\b/],
    [
      "4",
      /\b(?:no|without|free of) (?:\w+ )?pain\b(?! (?:relief|killers?|medic\w*|tablets?))|\bpain free\b|\b(?:doesnt|does not) hurt\b/,
    ],
  ],
  stand: [
    [
      "?",
      denied(
        "a lot",
        "very much",
        "very painful(?:ly)?",
        "severe\\w*",
        "terribl\\w*",
        "unbearabl\\w*",
        "badly",
        "moderate\\w*",
        "slight\\w*",
        "mild\\w*",
      ),
    ],
    ["?", new RegExp(RANGE)],
    ["?", AT_TIMES],
    ["0", /\bunbearabl\w*\b/],
    ["1", /\b(?:a lot|very much|(?:very|extremely) painful(?:ly)?|great pain|severe\w*|terribl\w*|badly)\b/],
    ["2", /\bmoderate\w*\b/],
    ["3", /\b(?:slight\w*|a little|a bit|mild\w*)\b/],
    ["?", NOT_AT_ALL_ALONE],
    ["4", /\b(?:doesnt|does not) hurt\b|\bno pain\b|\bnot at all\b/],
  ],
  work: [
    ["?", denied("a great deal", "very much", "a lot", "much", "greatly", "severely", "completely", "moderately")],
    ["?", new RegExp(RANGE)],
    ["?", NOT_AT_ALL_ALONE],
    ["?", CANT_PARTLY],
    [
      "?",
      /\b(?:hardly|barely|scarcely) (?:any (?:pain|trouble|problems?|difficulty)|affects?|limits?|restricts?|interferes?|gets? in the way|stops?|bothers?|hurts?|hampers?|hinders?)\b/,
    ],
    [
      "1",
      /\b(?:a great deal|very much|a lot|most of|hardly|barely)\b|\b(?:greatly|severely) (?:limit|affect|restrict|reduc|hamper|hinder|interfer|disrupt)\w*/,
    ],
    ["3", /\b(?:a little|slight\w*|a bit)\b/],
    ["2", /\b(?:moderate\w*|somewhat|to some extent)\b/],
    [
      "0",
      /\b(?:cant|cannot|can no longer|unable to|not able to) go (?:out )?to work\b|\b(?:completely|cant|cannot|can not|could not|couldnt|can no longer|unable|not (?:at all )?able|no longer|impossible|gave up|given up|had to stop)\b/,
    ],
    ["0", STOPS],
    [
      "0",
      /(?<!\b(?:not|never|no longer|doesnt|dont|didnt|wont|cant|to) )\b(?:(?:stops|prevents) (?:(?:me|us|her|him|them|you) from )?|keeps (?:me|us|her|him|them|you) from )(?:(?:all|any|my|her|his|their|normal|usual) )*(?:house)?work\b/,
    ],
    [
      "4",
      /\bnot at all\b|\bno (?:trouble|problems?|difficulty)\b|\b(?:not|isnt|arent|wasnt|never) limited\b|\b(?:doesnt|does not|never|not|isnt) (?:get |gets |getting )?in the way\b|\b(?:not|doesnt|never) (?:\w+ ){0,2}(?:in the way|stop|bother|affect|limit|interfere)\b.*\bat all\b/,
    ],
  ],
  night: [
    ["?", denied("(?:every|most|many|some|all) nights?", "often")],
    ["?", TURNED_ROUND],
    ["1", /\b(?:most|many|nearly every|almost every|nearly all|almost all) nights?\b/],
    [
      "0",
      /\b(?:every|each|all) (?:single )?night\b|\bnight after night\b|\bnightly\b|\b(?:once|twice|times) (?:a|per|each|every) night\b/,
    ],
    ["3", /\b(?:one or two|a couple of|one|two) nights?\b|\bonce or twice\b|\b(?:rarely|occasionally|hardly ever)\b/],
    ["2", /\b(?:some|a few|several) nights\b|\b(?:sometimes|often)\b/],
    [
      "4",
      /\bno nights\b|\bnever\b|\bsleeps? (?:well|fine)\b|\b(?:no|without|free of) (?:\w+ )?pain (?:in bed|at night|(?:in|during) the night)\b/,
    ],
  ],
  sudden: [
    ["?", denied("(?:every|most|some) days?", "often", "constantly", "all the time")],
    ["?", TURNED_ROUND],
    ["1", /\b(?:most|nearly every|almost every) days?\b/],
    ["0", /\b(?:every|each) (?:single )?day\b|\bdaily\b|\ball the time\b|\bconstantly\b/],
    ["3", /\b(?:one or two|a couple of|one|two) days?\b|\bonce or twice\b|\b(?:rarely|occasionally|hardly ever)\b/],
    ["2", /\b(?:some|a few|several) days\b|\b(?:sometimes|often)\b/],
    ["4", /\bnever\b|\bno days\b|\b(?:no|without|free of) (?:sudden|sharp|stabbing|shooting)\b/],
  ],
};
const BETWEEN = [["?", new RegExp(LITTLE_OR_NO)]];

/**
 * What a text says of the activity it is about.
 *
 * :param kind: the kind of question, such as "stairs"
 * :return: { level, at }, with the place of the words as [start, end], or null
 */
export function levelIn(text, kind) {
  return firstOf(BETWEEN, text) ?? (kind === "walk" ? walkingTime(text) : firstOwn(NOW[kind], text, kind));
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
  // Nobody says it more often than that in one breath, and a text made to keep us busy ends here.
  for (let rest = text, tries = 0; tries < 12; tries += 1) {
    const read = firstOf(patterns, rest);
    if (!read || isIts(rest, read.at, kind)) return read;
    const [start, end] = read.at;
    rest = rest.slice(0, start) + " ".repeat(end - start) + rest.slice(end); // the places stay the same
  }
  return null;
}
/** "Your 30 minute walk" and "the walk takes an hour" are about a walk, not about somebody's legs. */
const A_WALK =
  /\b(?:operation|op|surgery|it) (?:\w+ )?(?:takes?|took|lasts?|lasted)\b|\bwalks? (?:on \w+ )?(?:takes?|lasts?|is|was)\b|\b(?:your|the|this|that) (?:\w+ ){0,3}walks?\b/;

const HOUSEBOUND = /\broom to room\b|\bhousebound\b|\ba few steps\b|\b(?:hardly|barely) walk\b/;
/** "Only around the house", but not "she is alone in the house". */
const HOUSE =
  /(?:^|\b(?:walk\w*|gets?|getting|go|goes|going|mov\w+|only|just|now|manages?|currently)\b.*)\b(?:(?:round|around|about|in|inside|within) (?:(?:the|my|her|his|our|their) )?(?:house|home|flat)|indoors)\b/;
const NOT_AT_ALL =
  /\b(?:cant|cannot|can not|could not|couldnt|can no longer|unable to|not able to) walk(?: at all| any more| anymore| now| without severe pain|$)|\bsevere (?:at once|straight away|right away|immediately|from the (?:start|first step))\b/;
const MORE_THAN =
  /(?<!\b(?:no|not|never|cant|cannot|hardly) (?:\w+ ){0,3})\b(?:(?:more|longer) than|over) (?:(?:about|around|roughly|some) )?$/;
const OR_MORE = /^ (?:or|and) (?:more|longer)\b/;
const LESS_THAN = /\b(?:less than|under|not even) (?:(?:about|around|roughly) )?$/;
const MINUTES = new RegExp(`\\b${COUNT}(?: (?:to|or) ${COUNT})? minutes?\\b`);
const HOURS = /\b(?:half an hour|(?:a )?quarter of an hour|an hour)\b/;

/** How long somebody can walk before the pain gets bad. */
function walkingTime(text) {
  if (A_WALK.test(text)) return null;
  const isSomeDays = SOME_DAYS.exec(text);
  if (isSomeDays) return { level: "?", at: [isSomeDays.index, isSomeDays.index] };
  const minutes = MINUTES.exec(text),
    time = minutes ?? HOURS.exec(text);
  const before = time ? text.slice(0, time.index) : "",
    isMore = time !== null && (MORE_THAN.test(before) || OR_MORE.test(text.slice(time.index + time[0].length)));
  if (minutes)
    return {
      level: forMinutes(numberIn(minutes[2] || minutes[1]), { isMore, isLess: LESS_THAN.test(before) }),
      at: [minutes.index, minutes.index],
    };
  if (isMore)
    return firstOf(
      [
        ["4", /\bhalf an hour\b/],
        ["?", /\bquarter of an hour\b/],
        ["4", /\ban hour\b/],
      ],
      text,
    );
  return firstOf(
    [
      ["3", /\bhalf an hour\b/],
      ["2", /\bquarter of an hour\b/],
      ["4", /\ban hour\b|\bhours\b/],
      ["1", HOUSEBOUND],
      ["1", HOUSE],
      ["0", NOT_AT_ALL],
    ],
    text,
  );
}

/** "More than 30 minutes" is another answer than "30 minutes", and "more than 15" can be either of two. */
function forMinutes(minutes, { isMore, isLess }) {
  if (isMore && minutes >= 15 && minutes < 30) return "?";
  const most = minutes + (isMore ? 1 : isLess ? -1 : 0);
  if (most < 5) return "1";
  if (most <= 15) return "2";
  return most <= 30 ? "3" : "4";
}
