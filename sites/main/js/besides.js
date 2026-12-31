// One message can hold two things: what somebody wants to be able to do again, and a question about something else.
// "Can I get back to my allotment? Also, who pays for this page?" The first half is for the goal finder. The second
// one gets its answer as if it had come alone: from the page, from a desk or from the guide.

import { sentencesOf } from "../agents/caption.js";
import { clauses, contentWords, fold } from "../agents/quotes.js";
import { topicsIn } from "../agents/topics.js";
import { PAINS } from "../agents/everyday-words.js";
import { speaksOfDying } from "../agents/dying.js";
import { suffixOf } from "../agents/match-goals.js";
import { OTHER_JOINT, whatElse } from "./what-else.js";

// What the page can answer by itself, by the names in shared/agents/asks.js. No desk knows more about the first ones.
const BEFORE_THE_DESKS = ["works", "worseOff", "fails", "ranking", "desks"],
  AFTER_THEM = ["wrong", "safe"];
// These are about what stands next to them, so they are no question of their own: "I danced at six weeks. Is that normal?"
const ABOUT_THE_REST = ["compare", "meaning", "chances", "behind", "alike", "help", "lost", "next", "hello", "thanks"];
// "Can you help me?" is no question, but "Can you help me to get an appointment sooner?" is.
const CAN_YOU_HELP =
  /^(?:\w+ ){0,5}(?:help|ayud\w*|m?aid(?:er|ez|e)|helfen|hilfe|aiut\w*|ajud\w*|pomo[cz]\w*|pomag\w*|ajut\w*|yardim\w*)(?: \w+){0,2}$|^\S{0,6}[帮幫]\S{0,3}$/;
// "My legs have no strength since then, how do I train?" is about the legs.
const ON_THE_REST = "physiotherapy";
const ENOUGH = 3; // so many words of its own let a question stand alone: "Will it set off the alarm at the airport?"
const POINTS_BACK = {
  en: /\b(?:that|this|it|its|those|these|them)\b/,
  es: /\b(?:eso|esto|ello)\b/,
  fr: /\b(?:ca|cela|ceci|cest)\b/,
  de: /\b(?:das|dies|es)\b/,
  it: /\b(?:questo|quello|cio)\b/,
  pt: /\b(?:isso|isto)\b/,
  pl: /\bto\b/,
  ro: /\b(?:asta|aceasta)\b/,
  tr: /\b(?:bu|bunu|bunun|buna)\b/,
  zh: /[这這那]/,
};
// Next to a goal, "it" is the new joint. Said alone, nobody could tell. In the other languages the same words mean how
// long the operation takes.
const LASTS = {
  en: [
    /\bhow (?:long|many years) (?:does|do|will|would|should) (?:it|they|these|one) last$/,
    "How many years does a new joint last?",
  ],
  de: [/\bwie lange halt (?:das|es|sie|so etwas|sowas)$/, "Wie lange hält eine Prothese?"],
  pl: [/\bjak dlugo (?:to )?(?:wytrzyma|wytrzymuje|posluzy|starczy)$/, "Jak długo wytrzymuje endoproteza?"],
  tr: [/^(?:bu )?(?:ne kadar|kac yil|kac sene) (?:sure )?(?:dayanir|dayaniyor)$/, "Protez ne kadar dayanır?"],
};
// "My worst fear is dying during it" asks nothing, and wants the same answer as a question.
const IS_AFRAID =
  /\b(?:afraid|scared|frighten\w*|terrif\w*|worr(?:y|ied|ies)|fears?|miedo|asusta|peur|crains|angst|paura|medo|boje|strach|teama|frica|kork\w*)\b|[怕担擔]/;
const isAFear = (piece) => speaksOfDying(piece) && IS_AFRAID.test(fold(piece).text);
// "My knee hurts and is swollen" asks nothing, and neither does "… and when I walk it gives way".
const BEGINS_TO_ASK =
  /^(?:whats|(?:what|how|where|why|when(?! (?:the|my|i|we|he|she|it|they|im|its)\b))(?: \w+){0,3}? (?:can|could|may|must|is|are|was|am|do|does|did|has|have|will|would|should)\b|(?:can|could|may|must|is|are|am|do|does|did|has|have|will|would|should) (?:i|we|you|he|she|it|they|this|that|the|there|my|your|people|somebody|someone|anyone|anybody)\b)/;

/** Whether a question only points to what stands before it: "Does that go away?" */
export const pointsBack = ({ language }, text) => Boolean(POINTS_BACK[language ?? "en"]?.test(fold(text).text));

/**
 * The halves of a text: { wish, question }. When it is all one thing, wish is the whole text and question is empty.
 * A question with a goal in it belongs to both: "When can I kneel again?" And one that says nothing of what it is about
 * is the whole text again: "Stairs are agony with my knee. What helps?"
 *
 * :param asksADesk: tells whether a piece of the text is a question that one of our desks can answer
 */
export function halvesOf({ finder, joint, partners, goals: there }, text, asksADesk) {
  const work = joint || finder.jointIn(text) || "knee";
  // What went wrong after the operation is no goal: "My wound is leaking."
  const isAGoal = ({ question }) => finder.byId.get(question).kind !== "worry",
    isStrong = (goal) => goal.strong && isAGoal(goal);
  // "How long before I'm back at work?" And a worry in a question that no desk can answer: "Does the joint wear out already?"
  const holdsAGoal = (piece) =>
    finder
      .match(piece, work)
      .goals.some((goal) =>
        isAGoal(goal) ? goal.strong || !PAINS.has(suffixOf(goal.question)) : goal.strong && !asksADesk(piece),
      );

  const isClear = (piece) =>
    topicsIn(piece).some((topic) => topic !== ON_THE_REST) ||
    (finder.english && contentWords(piece).length >= ENOUGH) ||
    Boolean(partners?.placeIn?.(piece));
  const isForThePage = (piece) => BEFORE_THE_DESKS.some((kind) => finder.asks(kind, piece));
  const isAboutUs = (piece) =>
    (finder.asksAboutThePage(piece) ?? finder.asksHowItWorks(piece)) !== null || finder.asks("privacy", piece);
  const [lasts, howLong] = LASTS[finder.language ?? "en"] ?? [];
  const isOnHowLong = (piece) => Boolean(lasts?.test(fold(piece).text));
  const { told: isTold, notTold } = whatElse(finder, text);
  const isOnAnotherJoint = (piece) =>
    notTold === OTHER_JOINT && finder.asks("matters", piece) && !finder.wordsFor(OTHER_JOINT, piece); // "My hip hurts too. Does that matter?"

  const asksHowMany = (piece) => {
    const { how } = finder.asksForAFigure(piece) ?? {};
    return Boolean(how) && how !== "andX";
  }; // "And stairs?" is one more goal
  const isAQuestion = (piece) => {
    if (isOnHowLong(piece) || isOnAnotherJoint(piece) || asksHowMany(piece) || isAFear(piece)) return true;
    const asks = (kind) => finder.asks(kind, piece),
      { text: folded } = fold(piece),
      own = contentWords(piece).length;
    if (CAN_YOU_HELP.test(folded) && !asksADesk(piece)) return false; // but "Does physio help?"
    const about = finder.asksAboutThePage(piece);
    if ((about && (about !== "source" || own > 1)) || asks("privacy") || finder.asksHowItWorks(piece)) return true; // "also what does it cost to run you" has no mark, and "Is that true?" is about their friend
    if (!finder.isPutAsAQuestion(piece) || finder.asksWhetherToOperate(piece)) return false;
    if (
      isForThePage(piece) ||
      AFTER_THEM.some(asks) ||
      finder.asksAboutDying(piece) ||
      (asksADesk(piece) && isClear(piece))
    )
      return true;
    if (ABOUT_THE_REST.some(asks)) return false;
    if (asksADesk(piece) || finder.asksADoctor(piece)) return true;
    const { goals, unasked } = finder.match(piece, work);
    return (
      !goals.length && !unasked.length && !finder.onlyAsks(piece) && own >= (pointsBack(finder, piece) ? ENOUGH : 1)
    );
  };

  // "I want to walk to the shops again, and is it safe at 82?" From the first clause on that asks, all of it does.
  const cut = (sentence) => {
    const parts = clauses(sentence),
      isMarked = /[?？؟]\s*$/.test(sentence);
    const begins = ({ text: part }, i) =>
      i === 0 || isMarked || isAFear(part) || finder.asksAboutThePage(part) || BEGINS_TO_ASK.test(fold(part).text);
    const from = parts.findIndex((part, i) => begins(part, i) && isAQuestion(part.text));
    const isCut = from > 0 && !parts.slice(0, from).some((part) => isAQuestion(part.text)); // and not "What helps with kneeling, and what do I need at home?"
    const isOnIt =
      isCut &&
      pointsBack(finder, parts[from].text) &&
      topicsIn(sentence.slice(0, parts[from - 1].end)).includes(ON_THE_REST); // "Gait training, does it work?"
    if (isCut && !isOnIt) return [sentence.slice(0, parts[from - 1].end), sentence.slice(parts[from].start)];
    return from >= 0 || isAQuestion(sentence) ? ["", sentence] : [sentence, ""];
  };

  // "My surgeon says 9 out of 10 can kneel again. Is that right?" is one question. "My doctor said never to. Is he
  // right?" names nothing that we have a figure for.
  const hasAFigure = (sentence) => {
    const { things, uncounted } = finder.named(sentence);
    return things.length > 0 || Boolean(uncounted || finder.asksForAFigure(sentence));
  };
  const isPartOfIt = isTold
    ? (sentence) => Boolean(finder.wordsFor("saidSo", sentence)) && hasAFigure(sentence)
    : () => false;
  const told = [],
    asked = [],
    wish = [],
    context = []; // context: the question, and what they tell besides
  for (const sentence of sentencesOf(text)) {
    const [before, question] = isPartOfIt(sentence) ? ["", sentence] : cut(sentence);
    if (before) told.push(before);
    if (question || !finder.isPutAsAQuestion(before)) context.push(sentence);
    if (question) asked.push(isOnHowLong(question) ? howLong : question);
    wish.push(...[before, holdsAGoal(question) && question].filter(Boolean));
  }
  const { goals, unasked } = finder.match(told.join(" "), work),
    question = asked.join(" ");
  const isForADesk = asksADesk(question) && !isForThePage(question) && !isAboutUs(question);
  // "My knee hurts. When can I drive?" is about driving, and "My knee hurts. Is this the NHS?" about both.
  if (!question || !(unasked.length || goals.some((goal) => isStrong(goal) || !isForADesk)))
    return { wish: text, question: "" };
  // "Three steps and no rail, how do I do them on crutches?" is about the steps, too. And who lives alone asks as somebody who does.
  const isForUs =
    isForThePage(question) ||
    isAboutUs(question) ||
    AFTER_THEM.some((kind) => finder.asks(kind, question)) ||
    finder.asksAboutDying(question);
  const isAbout = finder.topicsIn(question),
    isAlone = told.some((piece) => topicsIn(piece).includes("living alone"));
  const isLeftOut =
    question !== howLong && (isAlone || finder.topicsIn(context.join(" ")).some((topic) => !isAbout.includes(topic)));
  const isClearAlone =
    !isOnAnotherJoint(question) &&
    !finder.asksForAFigure(question)?.isBare &&
    (isForUs || (!isLeftOut && (!isForADesk || isClear(question)))); // "Kneeling, please. How many can?"
  if (isClearAlone) return { wish: wish.join("\n"), question };
  // "I want to fly in June. Is that too soon?" is one thing. And once there are goals, what they tell before such a question
  // is what it is about: "It swells by the evening. Is that bad?"
  const hasGoals = there.some(({ quote }) => !quote || !text.includes(quote)),
    isOnlyTold = hasGoals && !told.some((piece) => finder.asks("wish", piece));
  const isOneThing = finder.asks("leave", question) && goals.length + unasked.length === 1;
  return isOneThing || isOnlyTold ? { wish: text, question: "" } : { wish: wish.join("\n"), question: text };
}
