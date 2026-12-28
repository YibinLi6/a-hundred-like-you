// What people ask that no figure here can answer. "When can someone drive again?" is not answered by how many
// could get into a car, and "Is it safe to kneel?" not by how many could kneel. An agent copies what it gets
// word for word, so such a figure would stand there as the answer. The reply says instead what is not counted
// here, and leads to the card of the desk that knows it.

import { questionsOf } from "./for-others.js";
import { HOW_MANY, WONDERS } from "./question-start.js";
import { clauses } from "./quotes.js";

const DESKS = {
  recovery: "The recovery desk has advice from the NHS and some of its hospitals",
  evidence: "The evidence desk knows what research found",
};

/** Which card of the recovery desk is about what somebody wants to do. The first line that fits counts, and the last one always does. */
const CARDS = [
  [/\bdriv\w*|\bbehind the wheel\b/i, "H19"],
  [/\b(?:stairs?|staircase|upstairs|downstairs|steps)\b/i, "H08"],
  [/\b(?:fly|flies|flying|flew|flights?|planes?|airports?|abroad|travel\w*|holidays?|journeys?)\b/i, "H24"],
  [/\b(?:in|of|out of|leave|the) hospital\b|\b(?:go(?:es|ing)?|back|sent) home\b|\bdischarge\w*/i, "H06"],
  [/\bkneel\w*|\bfloor\b|\bgarden\w*|\ballotments?\b|\bpray\w*/i, { knee: "H21", hip: "H16" }],
  [/\bsex\w*|\bintima\w*|\bmak\w* love\b/i, "H25"],
  [
    /\b(?:swim\w*|cycl\w*|bikes?|bicycles?|danc\w*|golf\w*|tennis|runs?|running|jog\w*|ski\w*|sports?|gym|horses?|riding|football|hik\w*)\b/i,
    "H26",
  ],
  [/\b(?:chairs?|seats?|sofas?|cross\w* (?:\w+ )?legs|bend\w*)\b/i, { knee: "H03", hip: "H16" }],
  [/\bsleep\w*|\bbeds?\b|\b(?:lie|lying)\b/i, "H13"],
  [/\bwash\w*|\bshower\w*|\bbaths?\b|\bdress\w*|\bsocks\b|\bshoes?\b/i, "H12"],
  [/\bshop\w*|\bhouse ?work\b|\bcarry\w*|\blift\w*|\bhoover\w*|\bcook\w*/i, "H18"],
  [/\bwork\w*|\bjobs?\b/i, "H20"],
  [/\bcars?\b|\btaxis?\b/i, "H07"],
  [/\b(?:sticks?|crutch\w*|canes?|walk\w*|limp\w*)\b/i, "H17"],
  [/\b(?:operation|surgery) (?:itself )?tak\w*/i, "H28"],
  [/\balone\b/i, "H04"],
  [/\b(?:needs?|buy|borrow|prepare|ready|equipment|aids)\b/i, "H03"],
  [/./, "H22"],
];
const cardOn = (text, joint) => {
  const [, ref] = CARDS.find(([about]) => about.test(text));
  return ref[joint] ?? ref.knee ?? ref;
};

const THING = "(?:chairs?|seats?|beds?|sofas?|mattress(?:es)?|toilets?)";
/** One person, and not "people" or "others": whoever asks how they do something wants advice. */
const ONE = "(?:i|we|he|she|you|one|somebody|someone)";
const any = (...patterns) => new RegExp(patterns.join("|"), "i");
/** What a clause can ask for, other than how many could do something: [{ asks, says, desk, ref }]. The first one that fits counts. */
const FORMS = [
  {
    asks: any(
      "\\bhow (?:long|many years)\\b(?=.* lasts?\\b)",
      "\\b(?:life ?span|life expectancy|longevity|wears? out|worn out)\\b",
    ),
    says: "How long a new joint lasts is not counted here.",
    desk: "evidence",
    ref: { knee: "E25", hip: "E26" },
  },
  {
    asks: any(
      "\\bwhen (?:can|could|may|might|will|would|should|do|does|did|is|are|am|to)\\b",
      "\\bwhen (?:\\w+ ){1,4}(?:can|could|may|might|will|should)\\b",
      "\\bhow (?:soon|quickly|fast)\\b",
      "\\bhow many (?:more )?(?:days|weeks|months)\\b",
      "\\bhow long (?!can\\b|a\\b)(?!.*\\bwait(?:ing)?[- ](?:list|times?)\\b)",
    ),
    says: "How long that takes is not counted here.",
    isWhen: true,
  },
  {
    asks: any(
      `\\bhow (?:high|low|tall|firm|soft|hard)\\b.*\\b${THING}\\b`,
      `\\b(?:what|which) (?:\\w+ ){0,3}${THING}\\b`,
    ),
    says: "How high a chair or a bed should be is not counted here.",
  },
  {
    asks: any(
      "\\b(?:is|are|was|be|would) (?:[\\w-]+ ){0,9}(?:safe|dangerous|harmful|risky|advisable|allowed|forbidden)\\b",
      "\\bis it (?:ok|okay|all right|alright)\\b",
      "\\bhow (?:safe|dangerous|risky)\\b",
      "^(?:and |or |but |so )?(?:may|should) (?!(?:[\\w-]+ ){1,8}(?:have|get|go for|undergo|wait|choose|opt)\\b)",
    ),
    says: "Whether that is safe is not counted here.",
    isSafe: true,
  },
  {
    asks: any(
      "\\b(?:what|which|do|does|did|will|would|can)\\b(?=.*\\b(?:exercis\\w*|physio\\w*|therap\\w*|training|lessons?|massage|acupuncture|diets?|pills?|tablets?)\\b)(?=.*\\b(?:help\\w*|work\\w*|proven|best|effective|better|improve\\w*)\\b)",
      "\\bwhat (?:else |really |best )?(?:helps|works|(?:can|could|would|might) help)\\b",
    ),
    says: "What helps is not counted here.",
    desk: "evidence",
  },
  {
    asks: any(
      "\\bhow to\\b",
      `\\bhow (?:do|does|can|could|should|must) ${ONE}\\b(?!.*\\bget on\\b)`,
      "\\bhow should\\b",
      `\\bwhat (?:do|does|should|must|can|could) (?:${ONE}|my|her|his|our|the)\\b(?=.* (?:do|need|bring|pack|buy|avoid|wear|eat|prepare)\\b)`,
    ),
    says: "What to do before and after the operation is not counted here.",
  },
];
/** Of all that begins like "how many people", only these ask how long. */
const HOW_LONG = /\bhow many (?:more )?(?:days|weeks|months|years)\b/i;
/** Nobody was asked about these, and what comes closest is no answer. */
const TOPICS = [
  { about: /\bdriv(?:e|es|ing)\b|\bbehind the wheel\b/i, does: "drive", ref: "E17" },
  { about: /\b(?:fly|flies|flying)\b|\bflights?\b(?! of\b)|\bplanes?\b/i, does: "fly" },
];
/** A clause that begins like this asks something anew. Any other goes on with what the one before it asks. */
const ANEW =
  /^(?:and |or |but |so |then |also )?(?:how|what|when|which|who|where|why|whether|if|can|could|may|might|will|would|should|do|does|did|is|are|was|were|has|have) /i;

/**
 * Finds what in the questions of a request can't be answered with a figure.
 *
 * :param request: what somebody wrote, in English
 * :param joint: "knee", "hip" or null
 * :param goalsIn(text): whether a text names something that people were asked about, just so
 * :return: { rest, left }. `rest` is the request without those questions, and an empty text when nothing else
 *   is asked. `left` is null, or what to say about them: { says, lead, desk, ref, isFirst }. `isFirst` is true
 *   when the figure is about what they ask for, but not about when: "How soon can people kneel again?"
 */
export function notCounted(request, joint, goalsIn) {
  const { asking, sentences } = questionsOf(request);
  let left = null,
    isAsked = false;
  const rest = sentences.map((sentence) => {
    if (asking.length && !asking.includes(sentence)) return sentence;
    let form = null;
    const kept = clauses(sentence).filter(({ text }) => {
      const isShare = HOW_MANY.test(text) && !HOW_LONG.test(text);
      const own = isShare ? null : FORMS.find(({ asks }) => asks.test(text));
      form = own ?? (isShare || ANEW.test(text) || WONDERS.test(text) ? null : form);
      const topic = TOPICS.find(({ about }) => about.test(text));
      const isNamed = goalsIn(text),
        isFirst = Boolean(!topic && form?.isWhen && isNamed);
      if (form || topic) left ??= { ...whatIsLeft({ text, sentence, form, topic, joint, isNamed }), isFirst };
      const stays = isFirst || (!form && !topic);
      isAsked ||= stays && (isShare || isNamed);
      return stays;
    });
    return kept.length ? `${kept.map(({ text }) => text).join(", ")}?` : "";
  });
  return { rest: left && !isAsked ? "" : left ? rest.filter(Boolean).join(" ") : request, left };
}

function whatIsLeft({ text, sentence, form, topic, joint, isNamed }) {
  if (topic) {
    const isShare = HOW_MANY.test(sentence) && !form;
    const desk = isShare && topic.ref ? "evidence" : "recovery";
    return {
      says: `${isShare ? "How many people" : "When people"} ${topic.does} again is not counted here.`,
      lead: DESKS[desk],
      desk,
      ref: isShare && topic.ref ? topic.ref : cardOn(text, joint),
    };
  }
  const { says, desk = "recovery", ref, isSafe } = form;
  // "Is a hip replacement safe?" is about the operation, and not about something that people do.
  if (isSafe && !isNamed && cardOn(text, joint) === "H22")
    return {
      says: "Whether the operation is safe is not counted here. A surgeon can say what the risk is for one person.",
      lead: DESKS.evidence,
      desk: "evidence",
      ref: "E23",
    };
  return {
    says,
    lead: DESKS[desk],
    desk,
    ref: desk === "evidence" ? (ref?.[joint] ?? ref?.knee ?? "") : cardOn(sentence, joint),
  };
}

const NOT_YET_18 = "(?:[1-9]|1[0-7])";
const YOUNG = "(?:child|kid|pupil|teenager|teen|toddler|baby|infant|schoolchild)";
const YOUNG_ONES =
  "(?:children|kids|pupils|teenagers|teens|toddlers|babies|infants|schoolchildren|adolescents|minors|boys|girls)";
/** Somebody who gets a new joint and is not grown up. "Play with her children" and "a knee that is 12 years old" are about others. */
const CHILD = new RegExp(
  [
    `(?<!\\b(?:knees?|hips?|joints?|replacements?|implants?)\\b[^.?!]{0,20})(?<![\\d.,]|\\b(?:for|last|past|about|over) )\\b${NOT_YET_18}[- ]years?[- ]old\\b(?! (?:\\w+ )?(?:knee|hip|joint|replacement|implant))`,
    `\\b(?:son|daughter|grandson|granddaughter|boy|girl|${YOUNG}|he|she) (?:is|was|turned)(?: only| just| now)? ${NOT_YET_18}\\b(?=[.,;!?)]| and\\b|$)`,
    `\\b(?:son|daughter|grandson|granddaughter|boy|girl|${YOUNG})s?,? (?:of|aged) ${NOT_YET_18}\\b`,
    `\\b(?:a|the|my|our|her|his|their) ${YOUNG}\\b(?: \\w+)? (?:(?:is|was) (?:getting|having|due|waiting)|gets?|needs?|has|had|with|can|could|will|walks?|runs?)\\b`,
    `\\bhow (?:many|often|likely)(?: of the| other| young| do| can)? ${YOUNG_ONES}\\b(?! (?:can|could|do|does|did|will) (?:people|patients|others|men|women|they|he|she|you|we|i|a|the)\\b)`,
    `(?:^|[.?!,;] )(?:can|could|will|would|do|does|did|should|are|how do|how did) (?:young )?(?:a )?(?:${YOUNG_ONES}|${YOUNG})\\b`,
    `\\b(?:in|for|of|among) (?:young )?${YOUNG_ONES}\\b(?= (?:after|with|who|under|aged|get|getting|and teen)|[.?!]|$)`,
  ].join("|"),
  "i",
);

/** Whether a request is about a child that gets a new hip or knee. */
export const isAboutChild = (request) => CHILD.test(request);

const SOME = "(?:\\d+|an?|one|two|three|four|five|seven|eight|nine|ten|twelve|fifteen|twenty|a few|several)";
/** "Within ten years", "three weeks after a new hip", but not "20 years of pain" and not "70 years old". */
const ANOTHER_TIME = new RegExp(
  `\\b(?:after|within|in|over|at|by|during|first|next) (?:about |around |only |just |the (?:first|next) )?${SOME}[- ](?:days?|weeks?|months?|years?)\\b(?!['’]? (?:old|of)\\b)|\\b${SOME} (?:days?|weeks?|months?|years?) (?:after|later|on|afterwards|post)\\b|\\b(?:long[- ]term|in the long run)\\b`,
  "i",
);
const SIX_MONTHS = /\b(?:six|6)[- ]months?\b|\bhalf a year\b/i;
/** These could happen on any day since the operation. How well somebody could kneel was asked once. */
const HAPPENED = /-(?:again|readmitted|wound|allergy|bleeding|urinary)$/;

/**
 * What has to be said before a figure, because without it the figure would look like the answer: a list of
 * sentences.
 *
 * :param ids: the questions from the catalogue that the figures are for
 */
export function saysFirst(request, joint, ids) {
  const asked = questionsOf(request).asking.join(" ") || request;
  return [
    /\brobot\w*/i.test(asked) && "Operations with a robot are not counted apart here.",
    joint !== "hip" &&
      /\b(?:partial|unicompartmental|unicondylar|half (?:an? )?(?:new )?knee)\b/i.test(asked) &&
      "Partial and full new knees are not counted apart here.",
    ANOTHER_TIME.test(asked) &&
      !SIX_MONTHS.test(asked) &&
      (ids.some((id) => HAPPENED.test(id))
        ? "Only the first six months are counted here."
        : "People were asked once after the operation, about six months later."),
  ].filter(Boolean);
}

const FIRST_WEEKS = new RegExp(
  `\\b(?:${SOME}|first|next) (?:\\w+ )?(?:days?|weeks?)\\b|\\b(?:first|next|an?|one|two|three|[1-3]) months?\\b`,
  "i",
);
/** Where to read on when somebody asks about another time than ours: a second operation years later, or the first weeks. */
export function onLater(says, joint, request) {
  if (says.some((one) => /first six months/.test(one)))
    return { lead: DESKS.evidence, desk: "evidence", ref: joint === "hip" ? "E26" : "E25" };
  return says.some((one) => /once after the operation/.test(one)) && FIRST_WEEKS.test(request)
    ? { lead: DESKS.recovery, desk: "recovery", ref: cardOn(request, joint) }
    : null;
}
