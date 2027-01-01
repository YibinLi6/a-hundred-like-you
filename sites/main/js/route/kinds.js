// What kind of thing some words of the visitor are: whether they ask the page itself, want to know if they may, tell of a
// worry, or tell what they want to do again. All of these only read. What follows from it is decided in the other files.

import { sentencesOf } from "../../agents/caption.js";
import { PAINS } from "../../agents/everyday-words.js";
import { suffixOf } from "../../agents/match-goals.js";
import { isAboutAPage } from "../../agents/on-a-screen.js";
import { contentWords, fold } from "../../agents/quotes.js";
import { DANGERS, desksOn, TROUBLES } from "../../agents/topics.js";
import { withoutWorries } from "../../agents/worries.js";
import { isAForecast } from "../figure-asked.js";
import { hasBeenDone } from "../life.js";
import { inHalves, isATrouble } from "../told-and-asked.js";
import { isInTheFirstWeeks } from "../what-else.js";

// --- What they ask -------------------------------------------------------------------------------

// "Thank you", "Hello" and the like need an answer and no tool.
const COURTESY =
  /^(?:ok|okay|great|good|lovely|brilliant|perfect|cheers|hello|hi|hey|bye|goodbye|thanks?|thank you|many thanks|gracias|muchas gracias|hola|merci|bonjour|danke|vielen dank|hallo|grazie|ciao|obrigad[oa]|ola|dziekuje|dzieki|czesc|multumesc|buna|tesekkur\w*|merhaba)\b|^(?:谢谢|謝謝|你好)/;
export const isCourtesy = (words) => !/[?？]/.test(words) && words.length <= 40 && COURTESY.test(fold(words).text);

// "Right, I'm off. Thanks for everything, goodbye!" A wish or a trouble that stands in front of the goodbye goes first.
const GOODBYE =
  /(?:\b(?:good ?bye|bye|see you(?: later| soon)?|so long|cheerio|take care|have a (?:nice|good|lovely) (?:day|evening|weekend)|adios|hasta (?:luego|pronto)|chao|au revoir|adieu|a bientot|bonne (?:journee|soiree)|auf wiedersehen|tschus{1,2}|schonen (?:tag|abend)(?: noch)?|ciao|arrivederci|arrivederla|addio|buona (?:giornata|serata)|adeus|tchau|ate (?:logo|breve)|do widzenia|zegnaj\w*|milego dnia|la revedere|o zi buna|hosca ?kal\w*|gorusuruz|iyi gunler)|再[见見]|拜拜)$/;
export function isGoodbye({ finder }, words) {
  const { text } = fold(words),
    rest = text.replace(GOODBYE, "");
  return words.length <= 120 && rest !== text && !finder.wordsFor("wish", rest) && !finder.topicsIn(rest).length;
}

// What they ask about the page itself. "The nurse said never cross your legs again. Is that right?" asks about the
// nurse, as long as nothing stands on the page yet: our source would read like a yes.
const IS_IT_TRUE = /\bis (?:it|this|that) (?:really |actually )?(?:true|right|correct)\b/i;
export const withoutIsItTrue = (finder, words) => finder.withoutIsItTrue(words.replace(IS_IT_TRUE, " "));

export function asksAboutThePage({ finder, goals, words: { length } }, words) {
  const rest = length > 1 || goals.length ? words : withoutIsItTrue(finder, words);
  return finder.asksAboutThePage(/\p{L}/u.test(rest) ? rest : words);
}

/** The same, and also who reads along and how the page works. No desk knows more about that, and it is no wish. */
export const asksAboutUs = (visit, words) =>
  Boolean(asksAboutThePage(visit, words) ?? visit.finder.asksHowItWorks(words)) || visit.finder.asks("privacy", words);

/**
 * Whether they ask about this page and want nothing else, also in words that no sentence of ours fits: "Was the garden club
 * a real exchange or a recording?" names a garden, and nobody wants to go there. See shared/agents/of-us.js.
 */
export const onlyAsksOfUs = ({ finder }, words) =>
  finder.isRequest(words) && isAboutAPage(words) && !finder.wordsFor("wish", words);

// What the page itself can say something to, by its words in shared/agents/asks. No desk knows more about the first
// ones. Those about a figure are for a desk when it has a card on their subject and the page has no figure on it:
// "Is it normal that my scar itches?" The others are for any desk that has a card: "Is a sock aid a waste of money?"
const FOR_THE_PAGE = ["ranking", "whoRuns", "desks"];
const ON_A_FIGURE = ["behind", "alike", "compare", "meaning"];
const WITHOUT_A_CARD = [
  "hello",
  "help",
  "lost",
  "next",
  "tooOld",
  "worseOff",
  "fails",
  "works",
  "chances",
  "safe",
  "coward",
  "afraid",
];

export function isForThePage(visit, words) {
  const { finder, joint } = visit,
    asks = (kind) => finder.asks(kind, words);
  if (finder.asksWhetherToOperate(words) || finder.asksOnlyTheChoice(words) || FOR_THE_PAGE.some(asks)) return true;
  if (!hasACard(visit, words)) return finder.isAboutTheChoice(words) || [...ON_A_FIGURE, ...WITHOUT_A_CARD].some(asks);
  // "My knee clicks when I walk. Is that normal?" "The calf is swollen and it hurts. Is this usual?"
  const isTrouble = [...DANGERS, ...TROUBLES, "groin", "lasting pain"].includes(finder.topicsIn(words)[0]);
  return !isTrouble && finder.match(words, joint || "knee").goals.length > 0 && ON_A_FIGURE.some(asks);
}

export const hasACard = ({ finder }, words) => desksOn(finder.topicsIn(words)).length > 0;
// "I want to fly in June. Is that too soon?" A card tells, and no figure.
// The same goes for the first weeks: "How many people can walk without a stick after a month?"
// In English our own line knows enough ways to say it, and elsewhere the time itself tells.
const asksEarly = (finder, words) =>
  finder.isPutAsAQuestion(words) &&
  (finder.asks("early", words) || (!finder.english && isInTheFirstWeeks(finder, words))) &&
  !finder.asksForAFigure(words);
export const asksForLeave = (visit, words) =>
  (visit.finder.asks("leave", words) || asksEarly(visit.finder, words)) && hasACard(visit, words);

// What can go wrong is a goal for whoever names it, and not for whoever asks: "Do the stitches hurt?"
export function asksOnAWorry({ finder, joint }, words) {
  const { goals, unasked } = finder.match(words, joint || "knee");
  return (
    finder.isPutAsAQuestion(words) &&
    goals.length > 0 &&
    !unasked.length &&
    goals.every(({ question }) => finder.byId.get(question).kind === "worry")
  );
}

// With one of these a question is not about whether they will be able to: "Do I put the crutch or the leg down first?"
const TELLING = ["told not to", "without the operation", "crutches"];
export const asksForAFigure = ({ finder }, words) => ["went", "wrong", "able"].some((kind) => finder.asks(kind, words));
export function tellingTopic(visit, words) {
  const { finder } = visit,
    topic = finder.topicsIn(words).find((one) => TELLING.includes(one));
  if (topic === "crutches" && asksForAFigure(visit, words)) return undefined;
  // "I'll never kneel again" they have been told. "Will I ever kneel again?" is what they want to know.
  return topic === "told not to" && isAForecast(finder.asksForAFigure(words)) && !finder.wordsFor("saidSo", words)
    ? undefined
    : topic;
}

// What the visitor asks about when nobody was ever asked about that: { name, closest }, or null.
export function neverAsked({ finder, joint }, words) {
  const { asked, unasked } = finder.readRequest(words, joint ?? undefined);
  return asked.length || !unasked.length ? null : { name: unasked[0].topic, closest: unasked[0].closest[0] };
}

// "So nobody knows?" "Was anybody asked about it?" In ten languages, without the marks above their letters.
const WHO_KNOWS = new RegExp(
  [
    "\\b(?:nobody|no ?one|anybody|anyone) (?:\\w+ ){0,3}(?:knows?|knew|asked|counted)\\b|\\b(?:was|were|has|have) (?:nobody|no ?one|anybody|anyone)\\b|\\byou (?:really )?(?:dont|do not|cant|cannot) (?:know|say|tell)\\b|\\b(?:not|anything|nothing) known\\b",
    "\\b(?:nadie|alguien) (?:\\w+ ){0,3}(?:sabe|sepa|pregunt\\w*)\\b|\\bno se sabe\\b",
    "\\b(?:personne|quelqu ?un) (?:\\w+ ){0,3}(?:sait|demande\\w*)\\b|\\bon (?:ne |n en )?sait (?:donc )?(?:pas|rien)\\b",
    "\\b(?:niemand\\w*|keiner|jemand\\w*) (?:\\w+ ){0,4}(?:weiss|gefragt)\\b|\\bweiss (?:\\w+ ){0,3}(?:niemand|keiner|jemand|man)\\b|\\b(?:wurde|hat) (?:\\w+ )?(?:niemand|keiner|jemand)\\b",
    "\\b(?:nessuno|qualcuno) (?:\\w+ ){0,3}(?:sa|chiest\\w*)\\b|\\bnon si sa\\b",
    "\\b(?:ninguem|alguem) (?:\\w+ ){0,3}(?:sabe|pergunt\\w*)\\b|\\bnao se sabe\\b",
    "\\b(?:nikt|ktos|nikogo) (?:\\w+ ){0,3}(?:wie|pytal|pytano|zapytal|zapytano)\\b|\\bnie wiadomo\\b",
    "\\b(?:nimeni|cineva) (?:\\w+ ){0,3}(?:stie|intreb\\w*)\\b|\\bnu se stie\\b",
    "\\bkimse\\w* (?:\\w+ ){0,3}(?:bil\\w*|sorul\\w*|sorma\\w*)\\b",
    "(?:没人|沒人|没有人|沒有人|有人|谁|誰).{0,8}(?:知道|问过|問過|被问|被問|清楚)",
  ].join("|"),
);
export const asksWhoKnows = (text) => WHO_KNOWS.test(fold(text).text);

// --- What they want to do again -------------------------------------------------------------------

/** The scenes in which the page asks what they want to do again. */
export const WHERE_IT_ASKS = ["arrive", "heard"];
/** There are cards on these, and nobody wants to do them. */
export const THINGS = [
  "clots",
  "the anaesthetic",
  "aids",
  "crutches",
  "stick",
  "painkillers",
  "sick note",
  "car insurance",
];
export const A_THING = 2; // words, at most, that only name one

// "What if I never walk again?" How it went for others says more to that than what helps in the first weeks.
export const NEVER_AGAIN = /\bnever\b.*\bagain\b/;

// "What do you want to do again?", asks the page, and "Walk the dog" answers that, as the first wish and as the next one.
// It asks no desk for what it knows about walking. Once there are figures, "Stairs, please" does. Null when it is no such
// answer, or the wish has been there since an earlier message.
export function shortAnswer({ finder, joint, scene, goals: there }, words) {
  if (!WHERE_IT_ASKS.includes(scene) || !finder.isRequest(words) || finder.asksSomething(words)) return null;
  const { goals, unasked } = finder.match(words, joint || "knee"),
    { text } = fold(words),
    isAThing = finder.topicsIn(words).some((topic) => THINGS.includes(topic));
  const wasThere = (id) =>
    there.some(({ question, quote }) => question === id && !(quote && text.includes(fold(quote).text)));
  const isAWish = ({ question, strong }) =>
    (strong || !isAThing) && finder.byId.get(question).kind !== "worry" && !wasThere(question);
  const wishes = { goals: goals.filter(isAWish), unasked: isAThing ? [] : unasked };
  return wishes.goals.length || wishes.unasked.length ? wishes : null;
}

const isOnPage = (visit, id) => visit.goals.some(({ question, state }) => question === id && state !== "dropped");

// "I also want to dance again", when dancing is not on the page yet.
export function wishesMore(visit, words) {
  const { goals, unasked } = shortAnswer(visit, words) ?? visit.finder.wishesIn(words, visit.joint || "knee");
  const quotes = visit.goals.map(({ quote }) => fold(quote ?? "").text);
  return (
    goals.some(({ question }) => !isOnPage(visit, question)) ||
    unasked.some(({ quote }) => !quotes.includes(fold(quote).text))
  );
}

// "She cannot sit cross-legged for her prayers. Will the operation give this back?" The desks answer the
// question, and only the page can take the goal.
export const tellsAGoal = ({ finder, joint }, words) =>
  Boolean(finder.english && finder.openly?.tellsAGoal(withoutWorries(words), joint || "knee"));

// Whether the goal finder may find something that is not on the page yet. In English our words
// tell when somebody only speaks about their goals. In other languages they know too little.
export function mayHoldAGoal(visit, words) {
  const { goals, unasked } = visit.finder.match(words, visit.joint || "knee");
  return (
    !visit.finder.english ||
    !goals.length ||
    unasked.length > 0 ||
    goals.some(({ question }) => !isOnPage(visit, question)) ||
    visit.finder.asks("wish", words)
  );
}

// "I'd like to dance as well" names a goal that is not on the page yet.
export function namesMore(visit, words) {
  const { goals } = visit.finder.match(words, visit.joint || "knee");
  return goals.some(({ question, strong }) => strong && !visit.goals.some((goal) => goal.question === question));
}

/** Whether they tell a worry about the operation and nothing else: no wish, no goal and no question. */
export function isOnlyAWorry({ finder, joint }, words) {
  const rest = withoutWorries(words);
  if (rest === words || finder.asksSomething(words) || finder.asksAboutDying(words)) return false;
  const { goals, unasked } = finder.match(rest, joint || "knee");
  return !finder.wordsFor("wish", rest) && !goals.length && !unasked.length;
}

const WOULD_LIKE = /\b(?:id|would|wud|youd) (?:like|love)\b/;

// As long as the page asks what they want to do again, most messages tell a wish. Pain after the operation is none, nor is
// "My knee clicks when I walk" or "I was told never to kneel", and "When can I kneel again?" only asks.
export function tellsAWish(visit, message) {
  const { finder, joint, scene } = visit;
  if (!WHERE_IT_ASKS.includes(scene)) return false;
  const wishes = (told) =>
      WOULD_LIKE.test(fold(told).text) ||
      Boolean(finder.wordsFor("wish", NEVER_AGAIN.test(fold(told).text) ? told.replace(/\bagain\b/gi, "") : told)),
    names = (topics) => finder.topicsIn(message).some((topic) => topics.includes(topic));
  if (names(THINGS) && !wishes(message) && contentWords(message).length <= A_THING) return false; // "crutches" asks for a card
  const isNone = (told) =>
    !wishes(told) &&
    (isATrouble(told) || Boolean(finder.wordsFor("saidSo", told)) || tellingTopic(visit, told) === "told not to");
  const told = sentencesOf(message)
      .map((one) => inHalves(one)[0])
      .filter((one) => one && !isNone(one))
      .join(" "),
    isDone = hasBeenDone(finder, message);
  const { goals, unasked } = finder.match(told, joint || "knee");
  return (
    unasked.length > 0 ||
    goals.some(
      ({ question }) => finder.byId.get(question).kind !== "worry" && !(isDone && PAINS.has(suffixOf(question))),
    )
  );
}

// "Again" and "too" also stand where nobody wants anything: "It weeps again."
const NO_WISH_ALONE = /\b(?:again|also|too)\b/gi;
export const namesAWish = (visit, message) =>
  tellsAWish(visit, message) ||
  sentencesOf(message).some(
    (one) => WOULD_LIKE.test(fold(one).text) || Boolean(visit.finder.wordsFor("wish", one.replace(NO_WISH_ALONE, ""))),
  );
