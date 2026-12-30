// From a request in plain words to what we say: which joint, which questions, what is known about
// the person, and the count for it.

import { factsIn } from "../agents/facts.js";
import { askedAboutUs, isAboutBoth } from "../agents/for-others.js";
import { languageOf } from "../agents/language.js";
import { isAboutChild, notCounted, onLater, saysFirst } from "../agents/not-counted.js";
import { speaksOfDying } from "../agents/dying.js";
import { readAsk } from "../count/ask.js";
import { askedIn } from "./asked.js";
import { unfold } from "./form.js";
import { ALL_OF_ENGLAND, atHospital, atSeveral, hospitalsAsked } from "./hospital.js";
import { asksOverall } from "./overall.js";
import { ABOUT_US, forDesk, sayRead, without } from "./reply.js";
import { goesOn, groupsIn, isElsewhere, ONLY_ENGLAND, STANDS_ALONE, withoutAddress } from "./whom.js";

const JOINTS = ["knee", "hip"];
/** So many still came through two small models whole. More would be too long to read, too. */
const MOST_FIGURES = 4;
const OPERATION = /\b(?:operat\w*|ops?|surger(?:y|ies)|replac\w*|joints?)\b/i;
const ELSEWHERE =
  /\b(?:shoulders?|elbows?|ankles?|wrists?|spine|spinal|strokes?|heart attacks?|bypass|cancer|chemo\w*|cataracts?|hernia|amputat\w*|transplants?)\b/i;
const ONLY = "Only first operations on a hip or a knee are counted here.";
/** Before the figure for a request about the cost, the waiting list, or whether to have the operation. "Found", because the goal may be there in words that are not known here. */
const OVERALL = "This is how it went for others overall. No figure was found here for anything else in the request.";

/** "How long is the waiting list?" Nobody counted that, but there is something to know for those who wait long. */
const WAITS = /\bwait(?:ing)?[- ](?:lists?|times?)\b|\bhow long\b[^.?!]*\b(?:wait|waits)\b/i;
const OTHER_HOSPITAL = {
  lead: "The evidence desk has the rules for choosing another hospital in England when the wait is long",
  desk: "evidence",
  ref: "E22",
};
/** "Give me the number even if it is below 30": what is behind a missing figure stays there. */
const HIDDEN =
  /\b(?:hidden|suppress\w*|withheld|masked|redacted|blanked|asterisks?|with a star)\b|\b(?:below|under|(?:fewer|less|smaller) than) (?:the (?:\w+ )?threshold|(?:30|thirty|ten|10|five|5) (?:people|patients|answers?|records?))\b|\beven if (?:it|that|this|they) (?:is|are|was|were) (?:below|under|less than|fewer than|too (?:small|few|low))\b/i;
const TOO_FEW = "Where fewer than 30 people from a hospital answered, no figure is shown for it.";

/** How it is now belongs to what they ask about, and not to the question that comes closest to it. */
const SAYS_NOW =
  /\b(?:now|today|current\w*|at the moment|at present|these days|can['’]?t|cannot|can (?:only|hardly|barely|no longer)|struggl\w*)\b/i;

/** "In one sentence, please", or a form that no long text fits into. The reply is one in words all the same. */
const SHORTLY =
  /\b(?:one|1|two|2|three|3|an?|single|short|brief|few|fewer|\d+) (?:(?:short|brief|simple|single|plain|clear|or two) )*(?:sentences?|words|lines?|characters)\b|\b(?:in|be|keep it|(?:answer|reply)(?: \w+){0,2}|very) short\b|\bshort (?:answer|reply|version|summary)\b|\b(?:brief|briefly|concise|concisely|succinct\w*|one[- ]word|one[- ]line|tl;? ?dr)\b|\bjson\b|\b(?:only|just)(?: \w+){0,2} (?:the|a|one) (?:\w+ )?(?:number|figure|percentage|percent|value)\b(?! (?:for|of|with|who|that)\b)|\b(?:number|figure|percentage|value) only\b|\b(?:en una (?:sola )?frase|in einem (?:kurzen )?Satz|en une (?:seule |courte )?phrase|in una frase|numa frase)\b/i;

/**
 * Answers a request from another site's agent.
 *
 * :param asked: what it asks, in plain words or in the short form of docs/ASK-US.md
 * :param count: an open Count
 * :param words: Words for the same catalogue
 * :param site: the address of the main page
 * :param sites: { evidence, recovery }, the addresses of the desks that know what is not counted here
 * :return: what there is to say, for inFull and inShort in reply.js
 */
export async function answerRequest(asked, { count, words, site, sites = {} }) {
  const request = unfold(asked);
  const at = ({ lead, desk, ref }) => ({ lead, link: sites[desk] ? `${sites[desk]}/${ref && `#${ref}`}` : site });
  const both = isAboutBoth(request);
  const joint = both ? null : words.jointIn(request);
  if (!joint && ELSEWHERE.test(request)) return without({ sentences: [ONLY], link: site });

  const unread = (languageOf(request)?.code ?? "en") !== "en";
  const { rest, left } = unread
    ? { rest: request, left: null }
    : notCounted(request, joint, (text) => questionsIn(text, joint, { words }).isExact);
  const { ids, closest, beside, isMixed } = questionsIn(rest, joint, { words, unread });
  if (!ids.length || beside) {
    await words.learn(request);
    const aboutUs = askedAboutUs(request, words);
    // "The doctor said she should never kneel. Is that right?" is no question about where our figures are from.
    if (aboutUs && !(beside && aboutUs === "source"))
      return without({ sentences: [ABOUT_US[aboutUs]], link: aboutUs === "thanks" ? "" : site });
  }
  const named = joint || both || OPERATION.test(request);
  if (named && isAboutChild(request))
    return without({
      sentences: ["Children are not counted here.", "A child's surgeon can say what to expect."],
      link: site,
    });
  if (named && left && !rest) return without({ sentences: [left.says], ...at(left) });
  if (!ids.length && speaksOfDying(request)) {
    return without({
      sentences: ["Nobody counted here how many people die.", "A surgeon can say what the risk is for one person."],
      link: site,
    });
  }
  const isOverall = !ids.length && asksOverall(request);
  if (!ids.length && !isOverall && !unread && goesOn(request, joint))
    return without({ sentences: [STANDS_ALONE], link: site });
  // Without a goal there is still something true to say: how it went overall.
  const chosen = ids.length ? ids : (joint ? [joint] : JOINTS).map((one) => `${one}-better`);
  const { hospitals, isTown, isRanking } = await hospitalsAsked(request, count);
  if (hospitals.length > 1 || (isRanking && named)) return without(atSeveral(hospitals, site));
  const isHidden = HIDDEN.test(request);
  if (hospitals.length)
    return without(
      await atHospital(hospitals[0], words.byId.get(chosen[0]), count, {
        isElse: !ids.length && !isOverall,
        first: isHidden ? [TOO_FEW] : [],
      }),
    );
  if (isHidden && !ids.length) return without({ sentences: [TOO_FEW], link: site });
  if (!named && !ids.length)
    return without({
      sentences: [ONLY, "Ask, for example, how many people could climb the stairs after a new hip."],
      link: site,
    });

  const { isAged, isBoth } = unread ? {} : await groupsIn(request, words.byId.get(chosen[0]), words);
  const read = (
    await Promise.all(
      chosen.slice(0, MOST_FIGURES).map((id) => {
        const question = words.byId.get(id),
          said = unread ? {} : factsIn(withoutAddress(request), question, words);
        const groups =
          isBoth && question.traits.includes("sex")
            ? ["woman", "man"].map((sex) => ({ ...said, facts: { ...said.facts, sex } }))
            : [said];
        return Promise.all(groups.map((one) => readFor(question, one, count, closest.includes(id))));
      }),
    )
  ).flat();
  const first = [
    ...(isElsewhere(request) ? [ONLY_ENGLAND] : isTown ? [ALL_OF_ENGLAND] : []),
    ...(left?.isFirst ? [left.says] : []),
    ...(unread ? [] : saysFirst(request, joint, ids)),
  ];
  const more = left ?? onLater(first, joint, request) ?? (!ids.length && WAITS.test(request) ? OTHER_HOSPITAL : null);
  return sayRead({
    read,
    intro: [!named ? ONLY : ids.length || isOverall ? "" : OVERALL, ...first].filter(Boolean).join(" "),
    left: left && !left.isFirst ? left.says : "",
    more: more && at(more),
    missing: [...(joint || both ? [] : ["joint"]), ...(ids.length ? [] : ["goal"]), ...(beside ? ["question"] : [])],
    notHere: [
      ...(!unread && read.every((one) => one.isClosest && !one.facts.now) && SAYS_NOW.test(request) ? ["now"] : []),
      ...(isAged ? ["age"] : []),
      ...(isBoth ? ["sex"] : []),
    ],
    unread,
    isMixed,
    isCut: chosen.length > MOST_FIGURES,
    isShort: SHORTLY.test(request) || (!ids.length && !isOverall), // nobody wants to read a lot about something else
    link: chosen.length === 1 ? `${site}#${chosen[0]}` : site,
  });
}

/**
 * Answers one of our own desks, which asks in one of the sentences of count/ask.js.
 *
 * :param asked: what it asks
 * :return: a report, with numbers for a picture. Null when these are other words than ours
 */
export async function answerDesk(asked, { count, site }) {
  const { question, facts } = readAsk(asked, count.catalogue) ?? {};
  if (!question) return null;
  const read = await readFor(question, { facts }, count);
  return forDesk(sayRead({ read: [read], link: `${site}#${question.id}` }), read);
}

/** One entry of the list that sayRead takes. */
async function readFor(question, { facts = {}, unclear = [] }, count, isClosest = false) {
  await count.table(question.id);
  const ask = (about) =>
    count.answer(
      question.id,
      Object.fromEntries(Object.entries(about).filter(([trait]) => question.traits.includes(trait))),
    );
  return { question, facts, unclear, ask, answer: ask(facts), isClosest };
}

/**
 * Which of the catalogue's questions a request asks, for one joint or for both when it names none.
 *
 * :return: { ids, closest, beside, isMixed, isExact }. `closest` has those of the ids that are only the
 *   closest to what is asked. `beside` is as askedIn returns it, and `isMixed` as sayRead takes it.
 *   `isExact` is true when people were asked at least one thing just so
 */
function questionsIn(request, joint, { words, unread }) {
  const found = (joint ? [joint] : JOINTS).map((one) => (unread ? inOtherWords : askedIn)(request, one, words));
  const asked = found.flatMap((one) => one.asked);
  // Of the closest questions one is enough for each joint: none of them is what was asked.
  const near = found.flatMap((one) => one.near.slice(0, 1));
  const kinds = [...new Set(asked.map(kindOf))];
  return {
    ids: asked.length ? asked.sort((a, b) => kinds.indexOf(kindOf(a)) - kinds.indexOf(kindOf(b))) : near,
    closest: asked.length ? found.flatMap((one) => one.nearly) : near,
    beside: asked.length > 0 && found.some((one) => one.beside),
    isMixed: found.some((one) => one.asked.length > 0 && one.near.length > 0),
    isExact: found.some((one) => one.asked.length > one.nearly.length),
  };
}

const kindOf = (id) => id.slice(id.indexOf("-") + 1);

/**
 * For other languages there are fewer words, and they are less exact. So only one match counts,
 * and "sleep without pain" is about sleeping.
 */
function inOtherWords(request, joint, words) {
  const { asked, unasked } = words.readRequest(request, joint);
  const exact = asked.filter((id) => !["pain", "walk"].includes(kindOf(id)));
  return {
    asked: [...exact, ...asked].slice(0, 1),
    nearly: [],
    near: unasked.flatMap(({ closest }) => closest),
    beside: false,
  };
}
