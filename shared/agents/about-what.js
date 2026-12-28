// Tells whether a part of a request is about what was asked, or about something else.
//
// After "How many can kneel?" the words "She can't do it any more" are about kneeling, but "She can't climb
// the stairs" and "She can hardly dress" are not. And a degree belongs to the word next to it: neither "a
// moderate disability" nor "Disability: moderate" says how bad the pain is. Nobody can list all that people
// may tell besides. So these lists have the words that can be about anything, and any other word is about
// something else.

const listOf = (words) => new Set(words.split(/\s+/).filter(Boolean));

/** Words that only join others: who, when, where, and how sure somebody is. */
const JOINING = listOf(`
  a an the this that these those it its thats there here one ones some any each every either both all more most less least such same
  others person persons people patient patients client clients user visitor adult woman women man men lady gentleman male female
  mother mum mom father dad wife husband partner grandmother grandma gran nan grandfather grandad grandpa aunt uncle sister brother
  daughter son friend neighbour neighbor relative parent mr mrs ms miss
  i im ive me my mine myself you your he hes him his himself she shes her hers herself we our us they theyre them their themselves
  who whose which what and or nor but so as if when while though although because since until than then also too yet however unless
  at by for from in into among amongst of off on onto out over to under up down w with without within about around after afterwards afterward before during through per due owing
  is isnt are arent was wasnt be been being am has hasnt have havent had do does doesnt dont did didnt can cant cannot could couldnt
  no not never nothing none yes yeah
  now today currently presently present moment right days day time times lately recently nowadays already still again ever always often usually
  sometimes mostly generally normally occasionally
  enough very really quite rather fairly pretty extremely incredibly just only even almost nearly practically virtually simply sadly unfortunately`);
/** Words that can be said of anything that is hard to do. */
const PLAIN = listOf(`
  able unable manage manages managed managing cope copes coping find finds found finding get gets getting got become becomes became becoming
  seem seems feel feels real big huge constant daily battle challenge challenging happen happens experience experiences experienced experiencing suffer suffers suffering encounters try tries tried trying struggle struggles struggled struggling need needs needed take takes doing done
  stop stopped gave given requires relies says say said reports reported describes described rates rated calls called thinks states explains tells
  longer long hard harder hardly barely scarcely difficult difficulty difficulties trouble effort problem problems issue issues
  easy easily easier ease impossible possible tricky awkward tough
  pain painful painfully free hurt hurts hurting ache aches aching sore agony discomfort uncomfortable
  severe severely moderate moderately mild mildly slight slightly terrible terribly awful awfully unbearable unbearably excruciating
  great greatly considerable major minor minimal extreme enormous little bit lot lots deal much somewhat touch extent
  slowly quickly properly well fully completely totally entirely comfortably safely bad badly worse worst anymore
  own alone unaided unassisted independently help helps assistance aid someone someones somebody somebodys anyone anybody
  mothers fathers husbands wifes partners sisters brothers daughters sons friends neighbours neighbors
  stick sticks cane crutch crutches rail rails handrail banister frame cushion pillow holding
  knee knees hip hips joint joints leg legs left new operation surgery replacement op fall accident injury
  disabled disability disabilities handicap handicapped registered old older elderly
  aged age year years month months week weeks ago last past half two three four five six seven eight nine ten fifteen twenty thirty forty
  level status severity degree score current ability function situation baseline start starts started starting begins point position question request note notes details context background profile answer
  thing activity task twice once couple littleorno sometimesatfirst`);
const DISABLED = /^(?:disab|handicap)/;
export const isJoining = (word) => JOINING.has(word);
/** "Now", "Great", "Cannot": words that nobody is called. */
export const isCommon = (word) => JOINING.has(word) || PLAIN.has(word);

export const kindOf = ({ id }) => id.slice(id.indexOf("-") + 1);

/** Words for each activity, in the forms that people use about today: "she kneels". */
const ABOUT = {
  kneel: /\bkneel\w*|\bknelt\b/,
  shop: /\bshop\w*|\bgrocer\w*/,
  stairs: /\bstairs?\b|\bsteps\b|\bclimb\w*|\b(?:up|down)stairs\b/,
  // "Can only get in and out with difficulty", after a question about cars. Out of bed would be something else.
  socks: /\bsocks?\b|\bstockings?\b|\btights\b/,
  wash: /\bwash\w*|\bbath(?!room)\w*|\bshower\w*/,
  transport:
    /\bcars?\b|\bbus(?:es)?\b|\btrains?\b|\btaxis?\b|\btransport\b|\bget(?:s|ting)? (?:in out|on off)\b(?! of\b)/,
  limp: /\blimp\w*/,
  giveway: /\b(?:gives?|giving|gave|given) (?:way|out)\b|\bbuckl\w*/,
  sudden: /\b(?:sudden|sharp|stabbing|shooting)\b/,
  pain: /\bpain\w*|\bhurts?\b|\bach\w+/,
  night: /\bbed\b|\bnights?\b|\bsleep\w*|\bwak(?:es?|ing)\b|\bwoken?\b|\bawake\b/,
  stand: /\bstand\w*|\b(?:get|gets|getting) up\b|\bchairs?\b/,
  work: /\b(?:house)?work\w*|\bchores\b|\bcleaning\b/,
  walk: /\bwalk\w*|\bhouse\b|\bhousebound\b|\bindoors\b|\bsteps\b/,
};
/** Getting in and out of a car was asked, and not who can drive one. */
const DRIVING = /\bdriv(?:e|es|ing)\b(?: (?:(?:a|the|my|her|his|their) )?cars?\b)?/g;
/** Pain in another place says nothing about the joint: "her back pain is severe", "severe pain in the other hip". */
const HURTS = "(?:pains?|painful|ach(?:es?|ing)|hurts?|hurting|sore)";
const ELSEWHERE = Object.fromEntries(
  [
    ["knee", "hips?"],
    ["hip", "knees?"],
  ].map(([joint, other]) => {
    const place = `(?:back(?! of\\b)|spine|neck|shoulders?|arms?|elbows?|hands?|wrists?|fingers?|thumbs?|foot|feet|ankles?|toes?|chest|stomach|tummy|head|tooth|teeth|other (?:knee|hip|leg)|${other})`;
    return [
      joint,
      new RegExp(
        `\\b${place} (?:(?:is|are|really|very|often|always|\\w+ly) )*${HURTS}\\b|\\b${HURTS} (?:(?:in|from|of|with) )?(?:(?:my|her|his|the|a|an) )?(?:(?:lower|upper|left|right) )?${place}\\b`,
      ),
    ];
  }),
);
const PAINS = new Set(["pain", "stand", "work", "night", "sudden"]);
export const isElsewhere = (text, question) => PAINS.has(kindOf(question)) && ELSEWHERE[question.joint].test(text);
/** Whether a text names the activity that a question asks about. */
export function namesIt(text, question, words) {
  const kind = kindOf(question),
    said = kind === "transport" ? text.replace(DRIVING, "") : text;
  if (isElsewhere(said, question)) return false;
  return words.fit(question.id, said, "en") !== null || (ABOUT[kind]?.test(said) ?? false);
}

/** What the pain and the trouble with it are called, where the question is how bad something is. */
const PAIN =
  "pains?(?! (?:relief|killers?|reliev\\w*|medic\\w*|tablets?|management|clinic))|painful(?:ly)?|hurt\\w*|ach(?:es?|ing|y)|sore(?:ness)?|discomfort|uncomfortable|agony";
const TROUBLE = `${PAIN}|difficult\\w*|trouble|effort|hard|harder|tough|struggl\\w*|bother\\w*`;
const LIMITS =
  "limit\\w*|affect\\w*|restrict\\w*|reduc\\w*|hamper\\w*|hinder\\w*|interfer\\w*|disrupt\\w*|impact\\w*|impair\\w*|way|stop\\w*|prevent\\w*|keeps?|kept";
const JOINT = "bad|knees?|hips?|joints?|legs?";
const wordOf = (...words) => new RegExp(`\\b(?:${words.join("|")})\\b`);
/** By question: words for the trouble, and all words that a degree may belong to. */
const HOW_BAD = {
  pain: { trouble: wordOf(PAIN), its: wordOf(PAIN, JOINT, "nights?") },
  stand: { trouble: wordOf(TROUBLE), its: wordOf(TROUBLE, JOINT, "stand\\w*|get\\w*|ris(?:es?|ing)|chairs?") },
  night: {
    trouble: wordOf(
      PAIN,
      "wak\\w+|woken?|awake|bad\\w*|poor\\w*|restless|disturb\\w*|bother\\w*|(?:cant|cannot|hardly|barely|doesnt|unable to) sleep",
    ),
    its: wordOf(PAIN, JOINT, "bed|nights?|sleep\\w*|wak\\w+|woken?|awake"),
  },
  work: {
    trouble: wordOf(TROUBLE, LIMITS),
    its: wordOf(TROUBLE, LIMITS, JOINT, "(?:house)?work\\w*|chores?|cleaning|cooking|jobs?|tasks?"),
  },
};
const isPlain = (word, kind) =>
  JOINING.has(word) || PLAIN.has(word) || /^\d+\w{0,2}$/.test(word) || (HOW_BAD[kind]?.its.test(word) ?? false);

/** The activity in words that don't name it: after a question about socks "put them on" is "do it". */
const THEM = "(?:them|it|that|those|these|one|ones|either)";
const ENDS = "(?:s|es|ting|ing)?\\b";
const DOES_IT = Object.fromEntries(
  Object.entries({
    kneel: `(?:get|go)${ENDS}(?: back)? down\\b(?: (?:on|onto) ${THEM}\\b)?|get${ENDS}(?: back)? up again\\b`,
    socks: `(?:put|pull|slip|get)${ENDS} ${THEM} (?:on(?: off)?|off)\\b|(?:put|pull)${ENDS} on\\b|get${ENDS} into ${THEM}\\b`,
    stairs: `(?:climb|use|using|manag(?:e|ing))${ENDS} ${THEM}\\b|(?:get|go|walk|come|coming)${ENDS} (?:up down|down up|(?:up|down) ${THEM})\\b|(?:go|walk|come|coming)${ENDS} (?:up|down)\\b`,
    transport: `(?:get|climb|step)${ENDS} (?:in out|on off|in|(?:in out of|into|onto|out of|off|in|on) ${THEM})\\b|(?:use|using|ride|riding|catch|board)${ENDS} ${THEM}\\b`,
    shop: "(?:go|goes|going)(?: there)?\\b(?= (?:alone|by|with|without|any|anymore|now|at all|only|on (?:my|her|his|their|your) own)\\b|$)",
    wash: "dr(?:y|ies|ying) (?:my|her|him|them|your)sel(?:f|ves)\\b",
    walk: `(?:keeps? )?(?:go|goes|going)\\b|lasts?\\b|(?:quarter|hours?|minutes?|roughly)\\b|(?:sit${ENDS} down|rest|pause|(?:take|have) a (?:rest|break))(?= (?:after|every)\\b)|before (?:i|he|she|they) (?:ha(?:s|ve)|needs?) to (?:sit|rest|stop|pause)(?: down)?\\b`,
    work: `(?:get|gets|getting) (?:${THEM}|much|any|anything) done\\b`,
  }).map(([kind, says]) => [kind, new RegExp(`\\b(?:${says})`, "g")]),
);

/** What people do with the thing that was asked about. They climb the stairs, but they carry something else up them. */
const DOING = {
  kneel: "kneel\\w*|get\\w*|go(?:es|ing)?|bend\\w*",
  stairs:
    "climb\\w*|get\\w*|go(?:es|ing)?|walk\\w*|com(?:es?|ing)|us(?:es?|ing)|tak(?:es?|ing)|tackl\\w*|fac(?:es?|ing)|handl\\w*|negotiat\\w*",
  socks: "put\\w*|pull\\w*|get\\w*|slip\\w*",
  wash: "wash\\w*|bath\\w*|shower\\w*|dry\\w*|clean\\w*|ha(?:s|ve|ving)|tak(?:es?|ing)|get\\w*|us(?:es?|ing)",
  transport:
    "get\\w*|us(?:es?|ing)|tak(?:es?|ing)|catch\\w*|rid(?:es?|ing)|travel\\w*|climb\\w*|go(?:es|ing)?|board\\w*|step\\w*",
  shop: "shop\\w*|go(?:es|ing)?|get\\w*",
};

/** After "can't", "hardly" or "very hard to" stands what is hard. Only these words mean what was asked. */
const POINTS_BACK =
  "(?:do|does|doing|did|manage|manages|managed|cope|copes|be|able|to|it|that|this|them|those|these|so|at|any|anymore|because|on|alone|by|without|with|now|before|right|today|yet|currently|either|myself|himself|herself|themselves|and|but|or|though|more|for|as|in|since|possible)";
const STILL = "(?:no longer|longer|only|still|just|even|quite|always|hardly|barely|\\w+ly)";
const HARD_ELSE = new RegExp(
  [
    `\\b(?:cant|cannot|can not|couldnt|could not|unable to|able to|no longer|hardly|barely|scarcely|can)\\b(?: ${STILL})* (?!(?:${POINTS_BACK}|${STILL})\\b)\\w`,
    `\\b(?:hard|harder|difficult|difficulty|trouble|impossible|tricky|awkward|painful|easy|easier)(?: for \\w+)? to (?!${POINTS_BACK}\\b)\\w`,
    "\\b(?:difficulty|difficulties|trouble|problems?|issues?) with (?!(?:it|this|that|them|those|these|doing|both|the same)\\b)\\w",
  ].join("|"),
);
/** The word for it, where a part names the activity, too: "can't carry", "difficulty walking". Unless it goes on with "to put on her socks". */
const VERB_AFTER = new RegExp(
  `\\b(?:(?:cant|cannot|can not|couldnt|could not|unable|not able|no longer|hardly|barely|scarcely)(?: (?:be able|${STILL}))*(?: to)?|(?:hard|difficult|impossible|easy)(?: for \\w+)? to|(?:difficulty|trouble)(?: (?:in|with|when))?(?= \\w+ing\\b)) (\\w+)`,
);
const isIt = (verb, kind) => new RegExp(`^(?:${POINTS_BACK}|${DOING[kind]})$`).test(verb);
const goesOnWithIt = (text, kind) => new RegExp(`(?<!\\bwait) to (?:\\w+ly )?(?:${DOING[kind]})\\b`).test(text);
/** Whoever "can hardly" do something is a person, whatever they are called. */
const SOMEBODY =
  /\b(?!no)\w+(?= (?:can|cant|cannot|could|couldnt|finds|manages|struggles|needs|is (?:unable|not able|no longer able)|has (?:great|some|a little|a lot of|no|much|severe) (?:difficulty|trouble))\b)/g;
/** Why it is so may be anything: "She can't do it due to stiffness." */
const REASON = / (?:due to|owing to|because of|since) .*$/;

/** Whether a part that doesn't name the activity is about it all the same: "She can only do it with great difficulty." */
export function pointsBack(text, kind) {
  const plain = (DOES_IT[kind] ? text.replace(DOES_IT[kind], "do it") : text).replace(SOMEBODY, "she");
  return (
    !HARD_ELSE.test(plain) &&
    plain
      .replace(REASON, "")
      .split(" ")
      .every((word) => isPlain(word, kind))
  );
}

/** Whether what stands before a colon is something else: "Disability", "Fitness", but not "Now" or "Current level". */
export const isOtherLabel = (label) => label.split(" ").some((word) => DISABLED.test(word) || !isPlain(word));

const HOW_MUCH = /^(?:a lot|very much|a great deal|a little|a bit|most of|slight\w*)$/;
/** "She gets on with her work completely" is no trouble, "it gets in the way completely" is. */
const HOW_MUCH_WORK = /^(?:completely|moderately)$/;
/** "A little worse" and "slightly better" only say that it changed. */
const COMPARES = /^ (?:more|less|better|worse|\w{3,}er)\b/;
const HARDLY = /\b(?:cant|cannot|can not|unable|not able|no longer|hardly|barely|scarcely)\b/;
/** Words between a thing and its degree: "her disability is currently rather severe". */
const LINKS = listOf(`is are was were be been being become becomes gets getting remains seems feels happens
  now today current currently presently at the moment right only just still also rather quite very fairly really pretty so too extremely with in on of as
  level status severity degree score yes it its this that says reports describes rates calls`);
/** What stands behind it can change what it says: "no longer needs help with the stairs", "hardly ever climbs them". */
const CHANGED = {
  "no longer": /^ (?:has|have|had|owns?|needs?|wants?|lives?|got)\b/,
  hardly: /^ (?:ever|any)\b/,
  barely: /^ (?:ever|any)\b/,
  scarcely: /^ (?:ever|any)\b/,
  badly: /^ off\b/,
  "gave up": /^ (?:\w+ )?(?:car|driving)\b/,
  "given up": /^ (?:\w+ )?(?:car|driving)\b/,
};
const NIGHT_PAIN = wordOf(PAIN, JOINT);
const CAN_DO = /\b(?:can|could|manages?)\b/;
const CAN_BE = /^(?:able|possible|easy|easily|manageable)$/;

/** The words up to one that only joins others: "left hip pain" of "left hip pain when walking". */
function firstThing(words) {
  const end = words.findIndex((word) => JOINING.has(word));
  return words.slice(0, end < 0 ? words.length : end);
}

/**
 * Whether a degree belongs to what was asked, and not to the word next to it: "severely disabled", "her
 * disability is moderate", "mild painkillers".
 *
 * :param text: a part of a request, folded
 * :param at: the place of the degree in it, as [start, end]
 */
export function isIts(text, [start, end], kind) {
  const degree = text.slice(start, end),
    bad = HOW_BAD[kind];
  if (HOW_MUCH.test(degree) && COMPARES.test(text.slice(end))) return false;
  if (DOING[kind]) {
    const verb = VERB_AFTER.exec(text.slice(start));
    if (verb && !isIt(verb[1], kind) && !goesOnWithIt(text.slice(start), kind)) return false;
  }
  // "She can do hardly any shopping" is about her, "there are hardly any stairs" isn't.
  if (
    CHANGED[degree]?.test(text.slice(end)) &&
    !CAN_DO.test(text.slice(0, start)) &&
    !/\b(?:possible|done)\b/.test(text.slice(end))
  )
    return false;
  if (bad?.trouble.test(degree) || /\bsleep/.test(degree)) return true;
  if (DOING[kind] && HARDLY.test(degree) && VERB_AFTER.exec(text.slice(start))?.index === 0) return true; // "Disability: unable to wash himself"
  const [before, after] = [text.slice(0, start), text.slice(end)].map((side) => side.split(" ").filter(Boolean));
  const isOther = (word) => DISABLED.test(word) || (bad !== undefined && !JOINING.has(word) && !bad.its.test(word));
  // "She works a lot" is no trouble, and neither is "a lot of help" or a tablet every night.
  if (bad && (kind === "night" || HOW_MUCH.test(degree) || (kind === "work" && HOW_MUCH_WORK.test(degree)))) {
    const rest = [...before, ...after];
    // "She wakes every night to go to the toilet" isn't about pain.
    const isElse = kind === "night" && !NIGHT_PAIN.test(text) && !rest.every((word) => isPlain(word, kind));
    const isTrouble =
      (bad.trouble.test(rest.join(" ")) && !isElse) ||
      (kind === "work" && !/little|bit|slight/.test(degree) && HARDLY.test(before.join(" ")));
    if (!isTrouble && !rest.every((word) => LINKS.has(word) || (kind === "night" && bad.its.test(word)))) return false;
    if (kind === "night") return true;
  }
  while (after.length && LINKS.has(after[0])) after.shift(); // "a moderate level of pain"
  const next = firstThing(after);
  if (next.length) {
    if (bad) return bad.trouble.test(next.join(" ")) || !isOther(next.at(-1));
    return degree === "not at all" ? CAN_BE.test(next[0]) : !isOther(next[0]);
  }
  while (before.length && LINKS.has(before.at(-1))) before.pop();
  if (!before.length || !isOther(before.at(-1))) return true;
  // "The pain when she walks is moderate."
  const first = firstThing(before.slice(before.findIndex((word) => !JOINING.has(word) && !LINKS.has(word))));
  return first.length > 0 && !isOther(first.at(-1));
}
