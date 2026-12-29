// What this desk says to a message by itself. It knows how it went for people operated on here, and
// nothing else. So it has to notice what a question is about: often another site of ours knows it, or
// the surgeon, or nobody. The word lists are those of the main page's guide, in ten languages.
//
// An answer has
//   say      what it says first, or all of it
//   figure   the id of the question whose figure comes then, or null
//   rest     what it says after that
//   shown    the ids of the questions whose figures belong to it, the most fitting one first
//   place    another part of this page that belongs to it, such as "knee-worries"
//   ask      what all desks together can be asked, and left and more: see aboutSome
//   ways     what one can do next: each has a label, perhaps a short one for phones, and one of
//              text              a question for this desk
//              place             a part of this page
//              url               a page of another hospital's desk
//              people            a page of A Hundred Like You, by what stands behind its address
//              desk, request     one of the other desks, and what to ask it
//   isSure   false where an AI may understand more than our word lists do

import { fold } from "../agents/quotes.js";
import { desksOn } from "../agents/topics.js";
import { readAsk } from "../count/ask.js";
import { aboutSome } from "./about-some.js";
import { labelOf, sayFigure, shortOf } from "./figures.js";
import { generalRequest, OTHER_DESKS, requestFor } from "./other-desks.js";
import { asksForVerdict, asksHowTheyFelt, isDisappointed, jointIn, overallOf, questionsFor } from "./reading.js";
import { aboutDesk, ASK_YOUR_SURGEON, BLURRED, NO_VERDICT, NOT_ASKED, NOTHING, ONLY_HERE } from "./sentences.js";

const MOST_HOSPITALS = 4;
const ANAESTHETIC = /an(?:a)?esth|anest|narkos|narkoz|麻醉/; // the word list about dying has it, too
const INFECTION = /infe[ck]|zakaz|enfeks|iltihap|感染/;
const CLOTS = /\bclot|\bdvt\b|thromb|trombo|coagul|caillot|phlebit|gerinnsel|zakrzep|skrzep|cheag|pihti|血栓|血块|血塊/;
const BACK_IN_HOSPITAL = /readmi|back (?:in|into|to) (?:the )?hospital/;
/** Problems that the forms have no question for, besides clots. */
const NOT_COUNTED =
  /\bnerve|paralys|\bstrokes?\b|heart attack|disloca|fractur|sepsis|pneumonia|amputat|\bloosen|\bnumb(?!er)|\bstiff/;
const WILL_IT_WORK =
  /\b(?:will|would|does|could|might) (?:it|this|that) (?:all )?(?:work|help|be (?:ok|okay|alright|all right|a success))\b|\bmy (?:chances?|odds)\b|\bend up (?:worse|better)\b|\bwhat if it (?:doesnt|does not|fails)\b/;
const HOW_LIKELY =
  /\bhow (?:likely|often|common)\b|\bchances? (?:of|that)\b|\bwill i (?:need|get|have) (?:another|a second|any)\b/;
const NO_FIGURE =
  /\b(?:no|without|missing|hidden|blank|why (?:are|is) there (?:not|no)(?: any)?) (?:figures?|numbers?|data|answers|results)\b|\bfewer than 30\b|\btoo few\b/;
const HOW_MANY_OPERATIONS =
  /\bhow many (?:new )?(?:operations|replacements|surgeries|procedures|knees|hips|joints)\b(?!.*\bcould\b)/;

const AFRAID = "Being afraid of an operation is nothing to be ashamed of.";
const COWARD = "It is not cowardly to think hard about an operation.";

/** The first of these that has something to say answers. */
const READERS = [
  smallTalk,
  offered,
  forOnePerson,
  aboutItself,
  verdict,
  elsewhere,
  problems,
  howManyOperations,
  howToRead,
  theOthers,
  asAWhole,
  otherDesks,
  someOfThem,
  figure,
  whoTheyWere,
  theChoice,
];
/** Somebody who is afraid gets no lesson about figures. */
const LESSONS = new Set([howToRead, theOthers, whoTheyWere]);

/**
 * What this desk answers to a message.
 *
 * :param desk: what openOutcome returned and `learn` has added to. With a `joint`, "knee" or "hip", if
 *     somebody said one apart from the message
 */
export async function answerTo(desk, typed) {
  desk.words.hear(typed);
  await desk.words.learn(typed);
  const kind = desk.words.asks("afraid", typed) ? AFRAID : desk.words.asks("coward", typed) ? COWARD : "";
  let answer = null;
  for (const read of READERS) if (!(kind && LESSONS.has(read)) && (answer = await read(desk, typed))) break;
  if (!answer && kind)
    answer = { say: "Here you can see how it went for others, and your surgeon can answer what worries you." };
  const full = {
    say: "",
    figure: null,
    rest: "",
    shown: [],
    place: null,
    ask: null,
    left: [],
    more: [],
    ways: [],
    isSure: true,
    ...(answer ?? nothing(desk, typed)),
  };
  return kind && !full.ask ? { ...full, say: `${kind} ${full.say}`.trim(), isSure: true } : full;
}

/** All the sentences of an answer, for the desk's own page. */
export const sayAnswer = (desk, { say, figure, rest }) =>
  [say, figure && sayFigure(desk, figure), rest].filter(Boolean).join(" ");

const listWay = (joint) => ({
  label: `Problems people reported, after a new ${joint}`,
  short: `Problems after a new ${joint}`,
  place: `${joint}-worries`,
});
const askWay = (desk, who, typed) => ({
  label: OTHER_DESKS[who].label,
  desk: who,
  request: requestFor(desk, who, typed),
});
const peopleWay = (label = "Look on A Hundred Like You", people = "") => ({ label, people });
/** The way to another figure of this page, next to the one of `beside`. */
const wayTo = (desk, id, beside) => ({
  label: labelOf(desk, id),
  short: shortOf(desk.words.byId.get(id), desk.words.byId.get(beside)),
  place: id,
});
const othersFor = ({ words }, typed) => words.asksFor(typed).filter((who) => who in OTHER_DESKS);
const ownFigures = ({ figures }, joint) => Object.keys(figures).some((id) => id.startsWith(joint));
/** The joint of a question, else the one that people were operated on here, else knees, which come first on the page. */
const jointOf = (desk, typed) =>
  jointIn(desk, typed) ?? ["knee", "hip"].find((joint) => ownFigures(desk, joint)) ?? "knee";

function smallTalk(desk, typed) {
  if (desk.words.isOnly("hello", typed)) return { say: `Hello. ${aboutDesk(desk).page}` };
  return desk.words.isOnly("thanks", typed) ? { say: "You are welcome." } : null;
}

/** One of the questions that this desk has offered itself. */
function offered(desk, typed) {
  return readAsk(typed, desk.catalogue) ? someOfThem(desk, typed) : null;
}

/** Women, people with a disability, people over 80. */
async function someOfThem(desk, typed) {
  const plan = await aboutSome(desk, typed);
  if (!plan || plan.ask) return plan;
  const others = plan.shown.slice(1).map((id) => wayTo(desk, id, plan.shown[0]));
  return {
    ...plan,
    ways: [...(plan.ways.length || plan.more.length ? plan.ways : others), peopleWay(undefined, `#${plan.shown[0]}`)],
  };
}

/** "Will it work for me?" "What are my chances?" */
function forOnePerson(desk, typed) {
  if (!WILL_IT_WORK.test(fold(typed).text) || isAboutAGoal(desk, typed)) return null;
  const [id] = overallOf(desk, jointIn(desk, typed)),
    whole = "Nobody can say that for one person.";
  if (!desk.figures[id])
    return {
      say: `${whole} But all the hospitals added up can say how it went for people like you.`,
      ways: [peopleWay("People like you")],
    };
  return {
    ...figureOf(desk, [id]),
    say: `${whole} This is how it went as a whole:`,
    ways: [peopleWay("People like you")],
    isSure: true,
  };
}

/** Whose desk this is, where its figures come from, who reads along, and whether to have the operation. */
async function aboutItself(desk, typed) {
  const { words } = desk,
    about = aboutDesk(desk);
  if (words.asksWhetherToOperate(typed)) return { say: about.notOurs, ways: [peopleWay("What to ask your surgeon")] };
  const what = words.asksAboutThePage(typed) ?? (words.asks("privacy", typed) ? "privacy" : null);
  if (!what) return null;
  if (what === "ai" && desk.aboutTheAi) return { say: await desk.aboutTheAi() };
  return {
    say: about[what],
    ways:
      what === "source"
        ? [{ label: "What these figures can't say", place: "limits-title" }, peopleWay("Check our work", "check/")]
        : [],
  };
}

function verdict(desk, typed) {
  if (!asksForVerdict(desk, typed)) return null;
  // "Which hospital is best for a new knee?" The evidence desk has a card on choosing one.
  return {
    say: NO_VERDICT,
    ways: desk.words.asksFor(typed).includes("evidence") ? [askWay(desk, "evidence", typed)] : [],
  };
}

/** "What can go wrong?", in all its wordings. The page has a list of six problems for each joint. */
function problems(desk, typed) {
  const { words } = desk,
    text = fold(typed).text,
    joint = jointOf(desk, typed),
    other = joint === "knee" ? "hip" : "knee";
  if (words.asksAboutDying(typed)) {
    if (ANAESTHETIC.test(text)) return { say: `${NOT_ASKED} Your surgeon can tell you.` };
    return { say: `These records can't say how many people died. ${ASK_YOUR_SURGEON}`, ways: [listWay(joint)] };
  }
  // "How do I avoid an infection?" asks for advice.
  const isAboutWhatToDo = ["howTo", "may"].some((kind) => words.asks(kind, typed));
  const named = new Set(words.readRequest(typed, jointIn(desk, typed)).asked.map((id) => id.replace(/^\w+-/, "")));
  if (!isAboutWhatToDo && CLOTS.test(text))
    return {
      say: `Nobody was asked about blood clots. ${ASK_YOUR_SURGEON}`,
      ways: [askWay(desk, "recovery", typed), listWay(joint)],
    };
  if (!isAboutWhatToDo && INFECTION.test(text) && [...named].every((what) => what === "wound")) {
    const wound = figureOf(
      desk,
      (jointIn(desk, typed) ? [joint] : [joint, other]).map((one) => `${one}-wound`),
    );
    return {
      ...wound,
      say: "Nobody was asked about infections alone.",
      ways: [...wound.ways, listWay(joint)],
      isSure: true,
    };
  }
  if (!isAboutWhatToDo && !named.size && NOT_COUNTED.test(text))
    return { say: `${NOT_ASKED} ${ASK_YOUR_SURGEON}`, ways: [listWay(joint)] };
  const isSafe = words.asks("safe", typed);
  if (!isSafe && !words.asks("wrong", typed)) return null;
  // "Complications" is a word for going back into hospital in the catalogue. Alone it means all of them.
  if ([...named].some((what) => what !== "readmitted" || BACK_IN_HOSPITAL.test(text))) return null;
  const isOwn = desk.catalogue.questions.some(
    ({ id, joint: one, kind }) => kind === "worry" && one === joint && desk.figures[id],
  );
  const whose = isOwn ? "operated on here" : "across England",
    beside = isOwn && !desk.usual.notCompared ? ", and what is usual" : "";
  return {
    say: `${isSafe ? "How safe it is for you, only your surgeon can say. " : ""}These are the problems that people ${whose} reported after a new ${joint}${beside}.`,
    place: `${joint}-worries`,
    ways: [
      ...(jointIn(desk, typed) ? [] : [listWay(other)]),
      ...othersFor(desk, typed).map((who) => askWay(desk, who, typed)),
    ],
  };
}

/** Another hospital, or an operation on another part of the body. */
function elsewhere(desk, typed) {
  const { words, code, hospitals } = desk;
  const named = hospitals?.named(typed) ?? [],
    { ids, asked } = questionsFor(desk, typed);
  // "I'm Bob from Leeds, when can I drive?" is not about the hospital there.
  if (named.length > 0 && !named.some((one) => one.code === code) && !othersFor(desk, typed).length) {
    const [{ name }] = named,
      at = asked ? `#${ids[0]}` : "",
      lists = [...new Set(named.map(({ url }) => new URL("/", url).href))];
    return {
      say: `This desk only has the answers of people operated on here. ${named.length === 1 ? `${name.replace(/^the /, "The ")} has a desk of its own.` : "The hospitals there have desks of their own."}`,
      ways:
        named.length <= MOST_HOSPITALS
          ? named.map((one) => ({
              label: named.length === 1 ? `The desk for ${name}` : one.name.replace(/^the /, "The "),
              url: `${one.url}${at}`,
            }))
          : [lists.length === 1 ? { label: "The list of desks there", url: lists[0] } : peopleWay("Find a hospital")],
    };
  }
  return words.asks("elsewhere", typed) && !jointIn(desk, typed) ? { ...nothing(desk, typed), isSure: true } : null;
}

/** How many operations there are. */
function howManyOperations(desk, typed) {
  return HOW_MANY_OPERATIONS.test(fold(typed).text)
    ? { say: "How many operations there were stands at the start of this page.", place: "main" }
    : null;
}

const LIMITS = { label: "What these figures can't say", place: "limits-title" };
const THE_REST = "This desk can't say what became of the others. All the hospitals added up can.";
const isAboutAGoal = (desk, typed) => {
  const { asked, unasked } = desk.words.readRequest(typed, jointIn(desk, typed));
  return unasked.length > 0 || asked.some((id) => desk.words.byId.get(id).kind !== "overall");
};

/** "What does usual mean?" "Is 28 a lot?" "What does give or take mean?" "How does it compare with other hospitals?" */
function howToRead(desk, typed) {
  const { words } = desk;
  if (NO_FIGURE.test(fold(typed).text))
    return {
      say: "A figure from here needs at least 30 answers. With fewer, it would say more about chance than about how people got on. That is why we add up all the hospitals.",
      ways: [LIMITS],
    };
  const isBlurred = Object.values(desk.figures).some(({ giveOrTake }) => giveOrTake),
    asksWhyBlurred = isBlurred && /\bgive or take\b|\bblur/.test(fold(typed).text);
  if (
    isAboutAGoal(desk, typed) ||
    !(
      asksWhyBlurred ||
      ["compare", "meaning"].some((kind) => words.asks(kind, typed)) ||
      (words.english && /\bcompare/i.test(typed))
    )
  )
    return null;
  const beside = isBlurred
    ? `${BLURRED} “Give or take” says how far off the number can be.`
    : "Next to it stands what would be usual for people who were much the same before the operation.";
  return {
    say: `The large number is how many of 100 people operated on here could do it with little or no difficulty. ${beside}`,
    ways: [LIMITS],
  };
}

/** "Only 28?" "And the others?" But "Did anyone get worse?" has a figure, and "Do exercises help?" is for others. */
function theOthers(desk, typed) {
  if (
    isAboutAGoal(desk, typed) ||
    isDisappointed(typed) ||
    asksHowTheyFelt(typed, desk) ||
    othersFor(desk, typed).length ||
    !desk.words.asks("behind", typed)
  )
    return null;
  return {
    say: `The large number counts those who could do it with little or no difficulty. ${THE_REST}`,
    ways: [LIMITS, peopleWay()],
  };
}

/** "How did it go for people here?" */
function asAWhole(desk, typed) {
  const { ids, asked } = questionsFor(desk, typed);
  return asked && ids.every((id) => desk.words.byId.get(id).kind === "overall") ? figureOf(desk, ids, typed) : null;
}

const whatWentHere = (desk, id) => ({
  label: `How it went here: ${labelOf(desk, id)}`,
  short: "How it went here",
  place: id,
});

/** What helps, and getting ready and the weeks after. */
function otherDesks(desk, typed) {
  const { ids, asked } = questionsFor(desk, typed),
    who = othersFor(desk, typed);
  // "How many had trouble with the wound?" "How likely is it that I can kneel?" These figures are here.
  const isWorry =
    asked &&
    desk.words.byId.get(ids[0]).kind === "worry" &&
    !["howTo", "may"].some((kind) => desk.words.asks(kind, typed));
  if (!who.length || isWorry || (asked && HOW_LIKELY.test(fold(typed).text))) return null;
  const ours = asked ? [whatWentHere(desk, ids[0])] : [];
  return {
    say: `${ONLY_HERE} ${who.map((one) => OTHER_DESKS[one].knows).join(" ")}`,
    ways: [...who.map((one) => askWay(desk, one, typed)), ...ours],
  };
}

/** One thing that people were asked about, or what comes closest to it. */
function figure(desk, typed) {
  const { ids, asked } = questionsFor(desk, typed);
  if (!ids.length) return null;
  const answer = figureOf(desk, ids, typed),
    advice = othersFor(desk, typed)
      .filter((who) => who === "recovery")
      .map((who) => askWay(desk, who, typed));
  if (asked) return { ...answer, ways: [...answer.ways, ...advice] };
  const who = desksOn(desk.words.topicsIn(typed)).find((one) => one === "recovery"),
    known = who ? [askWay(desk, who, typed)] : [];
  // "Can I drive soon?" is about themselves, and "How many could drive?" is not.
  if (who && desk.words.asks("us", typed))
    return { say: `${ONLY_HERE} ${OTHER_DESKS[who].knows}`, ways: [...known, whatWentHere(desk, ids[0])] };
  return {
    ...answer,
    say: `${NOT_ASKED} ${desk.figures[ids[0]] ? "This comes closest:" : "Something close to it was asked."}`,
    ways: [...answer.ways, ...known],
  };
}

/** One figure. Who asks "How many could not kneel?" hears that this desk can't say it. */
function figureOf(desk, [id, ...more], typed = "") {
  const isAboutTheOthers =
    desk.figures[id] && (isDisappointed(typed) || (desk.words.asks("behind", typed) && !asksHowTheyFelt(typed, desk)));
  const { kind, joint } = desk.words.byId.get(id),
    [best] = overallOf(desk, joint);
  // Where nobody can use the answers to one of the two questions about how it went, the other may do.
  const instead = kind === "overall" && best !== id && desk.figures[best] && !more.includes(best) ? [best] : [];
  return {
    figure: id,
    rest: isAboutTheOthers ? THE_REST : "",
    shown: [id, ...more],
    ways: [
      ...(isAboutTheOthers ? [peopleWay("What became of the others", `#${id}`)] : []),
      ...[...instead, ...more].map((other) => wayTo(desk, other, id)),
    ],
    isSure: false,
  };
}

/** "How old were they?" "How many people did you ask?" */
function whoTheyWere({ words }, typed) {
  if (!words.asks("alike", typed)) return null;
  return {
    say: "They had a first new hip or knee here that the NHS paid for, and answered before and about six months after. How many they were stands with each figure.",
    ways: [peopleWay("People like you")],
  };
}

/** What is not for a desk: whether it will be worth it, and what to ask the surgeon. */
function theChoice(desk, typed) {
  if (desk.words.asksFor(typed).includes("sheet"))
    return {
      say: "This desk only has figures. A Hundred Like You writes a page of questions for your surgeon.",
      ways: [peopleWay("Write my questions")],
    };
  return desk.words.isAboutTheChoice(typed)
    ? { say: aboutDesk(desk).notOurs, ways: [peopleWay("What to ask your surgeon")] }
    : null;
}

/** Whatever it was: what this desk knows, and who knows the rest. */
function nothing(desk, typed) {
  const [knows] = desksOn(desk.words.topicsIn(typed)); // "What anaesthetic do they use?" There is a card on that.
  if (knows)
    return { say: `${ONLY_HERE} ${OTHER_DESKS[knows].knows}`, ways: [askWay(desk, knows, typed)], isSure: false };
  const ask = (who, label, short) => ({ label, short, desk: who, request: generalRequest(desk, who, typed) });
  return {
    say: `${NOTHING} Others know more:`,
    ways: [
      ask("recovery", "Getting ready and the first weeks", "The first weeks at home"),
      ask("evidence", "What helps"),
      peopleWay("People like you", `#hospital=${desk.code.toLowerCase()}`),
    ],
    isSure: false,
  };
}
