// Which tool the guide may use next, which one it has to use, and what it says without any.
// Small models use whatever they are offered, or say what they are about to do and leave it at
// that. The visitor's own words mostly settle it, so code reads them first.

import { knownAsks } from "../agents/asks.js";
import { joined, sentencesOf } from "../agents/caption.js";
import { breathe } from "../agents/language-files.js";
import { isPersonal } from "../agents/personal.js";
import { contentWords, fold } from "../agents/quotes.js";
import { desksOn, topicsIn, TROUBLES } from "../agents/topics.js";
import { PAINS } from "../agents/everyday-words.js";
import { suffixOf } from "../agents/match-goals.js";
import { readReference, referencesIn } from "../guard/references.js";
import { OTHER_PEOPLE } from "./action-list.js";
import { halvesOf } from "./besides.js";
import { countWhatIsAsked, figureAsked, isAForecast, sayWhatIsAsked } from "./figure-asked.js";
import { fridgeAnswer } from "./fridge-asks.js";
import { placeNamed, questionForHospital } from "./hospital-desk.js";
import { hasBeenDone } from "./life.js";
import { overallOf, sentencesIn, worriesOf } from "./sentences.js";
import { inHalves, isATrouble, isInTroubleToday, questionsIn } from "./told-and-asked.js";
import { learnWhatElse, OTHER_JOINT, sayWhoAnswered, whatElse, withWhatElse } from "./what-else.js";

// Who can answer what finder.asksFor() tells apart.
const TOOL_FOR = { sheet: "sheet_writer", hospital: "my_hospital_desk", recovery: "recovery", evidence: "evidence" };
const PARTNERS = ["evidence", "recovery", "my_hospital_desk"];
// Our sentence for each thing people ask about the page. Asked "Is this the NHS?", a small model
// said yes.
const ABOUT_THE_PAGE = { ai: "whichAi", owner: "whoseIsIt", source: "whereFrom", guide: "whoAmI", page: "whatThisIs" };

// "Thank you", "Hello" and the like need an answer and no tool.
const COURTESY =
  /^(?:ok|okay|great|good|lovely|brilliant|perfect|cheers|hello|hi|hey|bye|goodbye|thanks?|thank you|many thanks|gracias|muchas gracias|hola|merci|bonjour|danke|vielen dank|hallo|grazie|ciao|obrigad[oa]|ola|dziekuje|dzieki|czesc|multumesc|buna|tesekkur\w*|merhaba)\b|^(?:谢谢|謝謝|你好)/;
// "How did walking go there?" is about the hospital they picked.
const THERE = /\b(?:there|alli|alla|la bas|dort|li|la|tam|acolo|orada)$|那(?:[里裡儿边邊])$/;
// The sheet comes in place of what is on the screen, so it needs a word that may mean it. Told to
// ignore its rules, a small model wrote one.
const MAY_MEAN_THE_SHEET =
  /\b(?:sheet|paper|list|letter|notes?|questions?|ask|appointment|consultation|print|write|prepare|hoja|papel|cita|consulta|pregunt\w*|imprim\w*|escrib\w*|feuille|papier|rendez|demander|ecri\w*|blatt|zettel|termin|frag\w*|druck\w*|schreib\w*|foglio|appuntamento|visita|domand\w*|chied\w*|stamp\w*|scriv\w*|folha|pergunt\w*|escrev\w*|kart\w*|wizyt\w*|pyta\w*|druk\w*|napis\w*|zapyta\w*|foai\w*|programar\w*|intreb\w*|tipar\w*|scri\w*|kagid\w*|randevu\w*|soru\w*|yaz\w*)\b|[问問][题題]|[预預][约約]|打印|列印|[写寫]|[清单單]{2}/;
const isCourtesy = (words) => !/[?？]/.test(words) && words.length <= 40 && COURTESY.test(fold(words).text);

export const latestWords = (visit) => visit.words.at(-1) ?? "";

const read = new WeakMap(); // visit > { key, halves } of its last message. A turn asks for them ten times, and a phone needs a while for them
function halves(visit) {
  const words = latestWords(visit),
    key = [visit.joint, visit.finder.language, knownAsks().length, words].join(" ");
  if (read.get(visit)?.key !== key)
    read.set(visit, {
      key,
      halves: halvesOf(
        visit,
        words,
        (piece) => toolsFrom(visit, piece, piece, mayBeAskedApart(visit, piece, words)).length > 0,
      ),
    });
  return read.get(visit).halves;
}

/** What may hold a goal in the visitor's last message, without a question that came next to it: see besides.js. */
export const wishIn = (visit) => halves(visit).wish;
/** The question that came next to a goal in the last message, or nothing. */
export const questionBesides = (visit) => halves(visit).question;
/** What the last message asks: that question, or else all of it. */
export const questionIn = (visit) => questionBesides(visit) || latestWords(visit);

/**
 * Whether key words alone find a goal in the visitor's last message, or a wish nobody was asked
 * about. A word such as "hurts" is a weak sign of a goal. onlyStrong leaves those out.
 */
export function findsGoals(visit, { onlyStrong = false } = {}) {
  const { goals, unasked } = visit.finder.match(wishIn(visit), visit.joint || "knee");
  return goals.some(({ strong }) => strong || !onlyStrong) || unasked.length > 0;
}

const isOnPage = (visit, id) => visit.goals.some(({ question, state }) => question === id && state !== "dropped");

// "What do you want to do again?", asks the page, and "Walk the dog" answers that, as the first wish and as the next one.
// It asks no desk for what it knows about walking. Once there are figures, "Stairs, please" does. Null when it is no such
// answer, or the wish has been there since an earlier message.
const LONGEST_LETTER = 140; // characters, as in requests.js
export const WHERE_IT_ASKS = ["arrive", "heard"];
const THINGS = ["clots", "the anaesthetic", "aids", "crutches", "stick", "painkillers", "sick note", "car insurance"]; // cards are on them, and nobody does them
const A_THING = 2; // words, at most, that only name one
function shortAnswer({ finder, joint, scene, goals: there }, words) {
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
const tellsAGoal = ({ finder, joint }, words) =>
  Boolean(finder.english && finder.openly?.tellsAGoal(words, joint || "knee"));

// What they ask about the page itself. "The nurse said never cross your legs again. Is that right?" asks about the
// nurse, as long as nothing stands on the page yet: our source would read like a yes.
const IS_IT_TRUE = /\bis (?:it|this|that) (?:really |actually )?(?:true|right|correct)\b/i;
function asksAboutThePage({ finder, goals, words: { length } }, words) {
  const rest = length > 1 || goals.length ? words : words.replace(IS_IT_TRUE, " ");
  return finder.asksAboutThePage(/\p{L}/u.test(rest) ? rest : words);
}

// "What if I never walk again?" How it went for others says more to that than what helps in the first weeks.
const NEVER_AGAIN = /\bnever\b.*\bagain\b/;
const fearsForAGoal = (visit, words) =>
  visit.finder.english && NEVER_AGAIN.test(fold(words).text) && findsGoals(visit, { onlyStrong: true });

// Whether the goal finder may find something that is not on the page yet. In English our words
// tell when somebody only speaks about their goals. In other languages they know too little.
function mayHoldAGoal(visit, words) {
  const { goals, unasked } = visit.finder.match(words, visit.joint || "knee");
  return (
    !visit.finder.english ||
    !goals.length ||
    unasked.length > 0 ||
    goals.some(({ question }) => !isOnPage(visit, question)) ||
    visit.finder.asks("wish", words)
  );
}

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

// "My other knee is just as bad." "My hip hurts too. Does that matter?" Next to goals that is about their figures, and no new one.
function isOnAnotherJoint({ finder, joint, goals: there }, words) {
  const { goals, unasked } = finder.match(words, joint || "knee");
  return (
    there.length > 0 &&
    whatElse(finder, words).notTold === OTHER_JOINT &&
    !unasked.length &&
    goals.every(({ question }) => PAINS.has(suffixOf(question)))
  );
}

// The goal finder comes first when somebody says what they want and it is not on the page yet. As
// long as there is no goal at all, it is enough that there may be something for it to find. For
// languages with few words in our lists only an AI can tell.
function startsWithGoals(visit) {
  const { finder } = visit;
  const words = wishIn(visit);
  if (isCourtesy(words) || finder.isOnly("hello", words) || finder.isOnlyTheJoint(words)) return false;
  // "I want to dance again. Can I lie on my side after two weeks?" The question waits until the wish is on the page.
  if (
    (!questionBesides(visit) && asksForLeave(visit, words)) ||
    (finder.isRequest(words) && tellingTopic(visit, words) && !finder.isAboutTheChoice(words)) ||
    isOnAnotherJoint(visit, latestWords(visit))
  )
    return false;
  if (wishesMore(visit, words)) return true;
  if (visit.goals.length) return false;
  if (tellsAGoal(visit, words) || fearsForAGoal(visit, words)) return true;
  if (finder.asksFor(words).some((what) => what in TOOL_FOR)) return false;
  if (
    finder.asks("wrong", words) ||
    finder.asks("privacy", words) ||
    finder.asksAboutDying(words) ||
    asksAboutThePage(visit, words)
  )
    return false;
  if (asksOnAWorry(visit, words) && byTopic(visit, words).length) return false;
  if (findsGoals(visit)) return true;
  if (finder.tellsOfADeath(words)) return false;
  return (
    !finder.english &&
    !isForThePage(visit, words) &&
    !byTopic(visit, words).length &&
    (words.match(/\p{L}/gu) || []).length >= 8
  );
}

const hasACard = ({ finder }, words) => desksOn(finder.topicsIn(words)).length > 0;
// "I want to fly in June. Is that too soon?" A card tells, and no figure.
// The same goes for the first weeks: "How many people can walk without a stick after a month?"
const asksEarly = (finder, words) =>
  finder.isPutAsAQuestion(words) && finder.asks("early", words) && !finder.asksForAFigure(words);
const asksForLeave = (visit, words) =>
  (visit.finder.asks("leave", words) || asksEarly(visit.finder, words)) && hasACard(visit, words);

// What can go wrong is a goal for whoever names it, and not for whoever asks: "Do the stitches hurt?"
function asksOnAWorry({ finder, joint }, words) {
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
const asksForAFigure = ({ finder }, words) => ["went", "wrong", "able"].some((kind) => finder.asks(kind, words));
function tellingTopic(visit, words) {
  const { finder } = visit,
    topic = finder.topicsIn(words).find((one) => TELLING.includes(one));
  if (topic === "crutches" && asksForAFigure(visit, words)) return undefined;
  // "I'll never kneel again" they have been told. "Will I ever kneel again?" is what they want to know.
  return topic === "told not to" && isAForecast(finder.asksForAFigure(words)) && !finder.wordsFor("saidSo", words)
    ? undefined
    : topic;
}

function isForThePage(visit, words) {
  const { finder, joint } = visit,
    asks = (kind) => finder.asks(kind, words);
  if (finder.asksWhetherToOperate(words) || finder.asksOnlyTheChoice(words) || FOR_THE_PAGE.some(asks)) return true;
  if (!hasACard(visit, words)) return finder.isAboutTheChoice(words) || [...ON_A_FIGURE, ...WITHOUT_A_CARD].some(asks);
  const isTrouble = [...TROUBLES, "groin", "lasting pain"].includes(finder.topicsIn(words)[0]); // "My knee clicks when I walk. Is that normal?"
  return !isTrouble && finder.match(words, joint || "knee").goals.length > 0 && ON_A_FIGURE.some(asks);
}

// Whoever tells one of these asks for help, without a question. But a knee swells before the operation, too. And
// "I live alone" only tells about them when it stands next to what they want to do again.
const ASKS_FOR_HELP = [...TROUBLES.filter((topic) => topic !== "swelling"), "told not to", "more help"];
const ASKS_ALONE = ["living alone", "a fall"];
// "I limp" is what should change. "I still limp after eight weeks" asks what to do, and no study says that.
const STILL =
  /\b(?:still|todavia|aun|sigo|sigue|encore|toujours|noch|ancora|ainda|continuo|nadal|wciaz|ciagle|inca|tot|hala|halen)\b|[还還仍]/;
const FOR_WEEKS =
  /\b(?:weeks?|months?|semanas?|mes(?:es)?|semaines?|mois|wochen?|monaten?|settiman\w*|mesi|tygodni\w*|miesi\w*|saptaman\w*|luni|hafta\w*|ay(?:dir|lar\w*)?)\b|[周週]|星期|[礼禮]拜|[个個]月/;
const isStillThere = (words, topic) => {
  const { text } = fold(words);
  return topic === "limping" && STILL.test(text) && FOR_WEEKS.test(text);
};
function asksByTelling(visit, words, topics) {
  const { goals, unasked } = visit.finder.match(words, visit.joint || "knee"),
    isAlone = !goals.length && !unasked.length;
  const asksForHelp = (topic) => ASKS_FOR_HELP.includes(topic) || isStillThere(words, topic);
  return topics.some(
    (topic) => (asksForHelp(topic) && (isAlone || visit.goals.length > 0)) || (isAlone && ASKS_ALONE.includes(topic)),
  );
}

// "Can I get sick pay?" "Can mum be left alone?" "My leg is swollen." No line of asks/ knows these ways to ask, but
// there are cards on it. Whether they will be able to do something, and how it went for others, has a figure, and that
// comes first, and so does a goal as long as none is on the page, but for "My doctor said never kneel".
function byTopic(visit, words) {
  const { finder, joint, goals } = visit,
    topics = finder.topicsIn(words);
  if (
    ((!finder.isRequest(words) || shortAnswer(visit, words)) && !asksByTelling(visit, words, topics)) ||
    finder.tellsOfADeath(words)
  )
    return [];
  if (
    isForThePage(visit, words) ||
    asksAboutThePage(visit, words) ||
    finder.asks("privacy", words) ||
    finder.asksADoctor(words) ||
    finder.asksAboutDying(words)
  )
    return [];
  const telling = tellingTopic(visit, words),
    isAFigure = !asksForLeave(visit, words) && (!goals.length || asksForAFigure(visit, words));
  if (
    !telling &&
    isAFigure &&
    !asksOnAWorry(visit, words) &&
    finder.match(finder.subjectsIn(words).question, joint || "knee").goals.some(({ strong }) => strong)
  )
    return [];
  if (finder.asks("went", words) && neverAsked(visit, words)) return [];
  // "How big is the scar?" "Is a half knee better?" The desk for such things says itself that it has nothing on this,
  // if it may read these words. In ours it would tell of the scar what nobody asked.
  const instead = finder.asksWhatNoCardTells(words) && !isPersonal(words, finder.language) ? topicsIn(words) : [];
  const [desk = topics.length ? "evidence" : undefined] = desksOn(telling ? [telling] : [...topics, ...instead]);
  if (isStillThere(words, topics[0])) return ["recovery"];
  return desk ? [desk] : [];
}

// "What helps?" and "Who can I ask?" are open. "Is it the answer for me?" and "Is that how it goes?" are not.
const BEFORE_IT =
  "and but so then or to for with in on at from by y pero o a de con por para en hasta desde et mais ou avec par pour dans sur und aber oder mit auf fur zu bei an von ab bis um e ma di da per su mas com em i ale z na w do po dla od si dar pe cu la din pentru ve ama"
    .split(" ")
    .join("|");
const OPEN = new RegExp(
  `^(?:(?:${BEFORE_IT}) ){0,2}(?:what|whats|how|who|where|which|when|que|como|quien|donde|cual|cuales|cuando|quoi|comment|qui|ou|quel\\w*|quand|qu|was|wie|wer|wem|wo|welche\\w*|wann|wohin|cosa|che|come|chi|dove|quali?|quando|quem|onde|quais|co|jak|kto|gdzie|jaki\\w*|kiedy|ce|cum|cine|unde|care|cand|ne|kim)\\b|\\b(?:nasil|nerede\\w*|hangi\\w*|neler|kime|kimden|ne yap\\w*)\\b|[什怎谁誰哪啥]|如何`,
);

const IS_NORMAL = /\bnormal\w*|\busual\b|正常/;

/**
 * Whether some words ask a desk for something. Whoever says what they want to do again may tell much else that there
 * are cards on: "I live alone", "I can't sleep". So next to goals only a question counts, and none about whether to
 * operate. When it names nothing of its own, it has to be an open one, such as "What helps?", or about something that a
 * card tells: "I can't sleep. Is that normal?" "My doctor said never kneel. Is he right?"
 *
 * :param message: the whole message that the words are from
 */
function mayBeAskedApart(visit, words, message) {
  const { finder, joint } = visit;
  const told = sentencesOf(message)
      .map((one) => inHalves(one)[0])
      .join(" "),
    asked = sentencesOf(words)
      .map((one) => inHalves(one)[1])
      .filter(Boolean);
  const { goals, unasked } = finder.match(message, joint || "knee"),
    isCounted = goals.some(({ strong }) => strong);
  if (!asked.length || !(isCounted || unasked.length)) return true;
  // "We've booked a trip, how often should we stop?" "My bedroom's upstairs. Is that a problem?" What they tell besides their
  // wishes is what such a question is about.
  const hasASubject = sentencesOf(told).some(
    (one) => !finder.wordsFor("wish", one) && topicsIn(one).some((topic) => topic !== "living alone"),
  );
  const isOpen = (one) => OPEN.test(fold(one).text),
    isOnThat = (one) => hasASubject && finder.asksFor(one).length > 0;
  const isOnTheChoice = (one) =>
    finder.asksWhetherToOperate(one) ||
    (finder.asksWhetherItHelps(one) && !isOpen(one)) ||
    (!topicsIn(one).length &&
      !isOnThat(one) &&
      (finder.isAboutTheChoice(one) || ["tooOld", "opinion"].some((kind) => finder.asks(kind, one))));
  const rest = asked.filter((one) => !isOnTheChoice(one));
  if (
    rest.some(
      (one) =>
        topicsIn(one).some((topic) => topic !== "expectations") ||
        finder.match(one, joint || "knee").goals.length > 0 ||
        isOpen(one),
    )
  )
    return true;
  const isNormal = rest.some((one) => IS_NORMAL.test(fold(one).text)),
    tells = topicsIn(told).some((topic) => TROUBLES.includes(topic) || (isNormal && topic !== "living alone"));
  return (
    rest.length > 0 &&
    (tells || hasASubject || Boolean(tellingTopic(visit, told)) || (!isCounted && asksForLeave(visit, message)))
  );
}

// While the page asks what they want to do again, a message without a question brings a letter only if it tells of a
// trouble that they have now, and names no wish. With a question, the letter is about that.
function mayBeForADesk(visit, words, message) {
  if (WHERE_IT_ASKS.includes(visit.scene) && !asksForSomething(visit, message))
    return isInTroubleToday(visit.finder, message) && !namesAWish(visit, message);
  if (
    isAStoryOfTheirs(visit, message) &&
    sentencesOf(message).some((one) => inHalves(one)[1]) &&
    !besides(visit, words, message).length
  )
    return false;
  if (tellsAWish(visit, message) && !besides(visit, words, message).length) return false;
  return mayBeAskedApart(visit, words, message);
}

// "Show me the ones who regret it" asks, too, and so does "crutches", which nobody wants to do again.
const SHOW_ME =
  /^(?:(?:please|can you|just) )?(?:tell|show|give|send|explain|find|help) (?:me|us)\b|^(?:info|information|advice|tips|anything) (?:on|about)\b/;
function asksForSomething(visit, message) {
  const { finder } = visit;
  if (sentencesOf(message).some((one) => inHalves(one)[1] || SHOW_ME.test(fold(one).text))) return true;
  return (
    contentWords(message).length <= A_THING &&
    finder.isRequest(message) &&
    finder.topicsIn(message).some((topic) => THINGS.includes(topic))
  );
}
// "Again" and "too" also stand where nobody wants anything: "It weeps again."
const NO_WISH_ALONE = /\b(?:again|also|too)\b/gi;
const namesAWish = (visit, message) =>
  tellsAWish(visit, message) ||
  sentencesOf(message).some(
    (one) => WOULD_LIKE.test(fold(one).text) || Boolean(visit.finder.wordsFor("wish", one.replace(NO_WISH_ALONE, ""))),
  );

const WOULD_LIKE = /\b(?:id|would|wud|youd) (?:like|love)\b/;
// As long as the page asks what they want to do again, most messages tell a wish. Pain after the operation is none, nor is
// "My knee clicks when I walk" or "I was told never to kneel", and "When can I kneel again?" only asks.
function tellsAWish(visit, message) {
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
// More than a letter has room for. What it is to be about has to be found first.
const isAStoryOfTheirs = ({ scene }, message) => WHERE_IT_ASKS.includes(scene) && message.length > LONGEST_LETTER;
// What a message asks next to all that it tells, as questionsIn() has it. `words` are a part of the message, or a question that stands for one.
function besides({ finder }, words, message) {
  if (!message.includes(words)) return questionsIn(finder, words);
  return questionsIn(finder, message).filter(({ question }) => words.includes(question) || question.includes(words));
}

/** What a letter to one of our desks is about: what the last message asks, without the story around it. */
export function wordsForADesk(visit, words = questionIn(visit), message = latestWords(visit)) {
  const about =
    isAStoryOfTheirs(visit, message) || tellsAWish(visit, message)
      ? besides(visit, words, message).map((one) => one.about)
      : [];
  return about.join(" ") || words;
}

/**
 * The tools that answer what the visitor asks for, as far as their words tell.
 *
 * :param message: the whole message that the words are from
 */
export function toolsWanted(
  visit,
  words = questionIn(visit),
  message = words === questionIn(visit) ? latestWords(visit) : words,
) {
  return toolsFrom(visit, words, wordsForADesk(visit, words, message), mayBeForADesk(visit, words, message));
}
function toolsFrom(visit, words, about, isForOne) {
  if (visit.finder.onlyLeadsUp(words) || whatElse(visit.finder, words).notTold === OTHER_JOINT || !isForOne) return [];
  const tools = plainlyWanted(visit, about);
  return tools.length ? tools : byTopic(visit, about);
}

// The same, by the ways to ask alone.
function plainlyWanted(visit, words) {
  const tools = visit.finder
    .asksFor(words)
    .filter((what) => what in TOOL_FOR)
    .map((what) => TOOL_FOR[what]);
  if (tools.includes("my_hospital_desk") || !["went", "worse"].some((kind) => visit.finder.asks(kind, words)))
    return tools;
  const meansThere = placeNamed(visit) !== null || (visit.hospital !== null && THERE.test(fold(words).text));
  return meansThere ? ["my_hospital_desk", ...tools] : tools;
}

// A question next to a goal that has a topic of its own: "I still can't do my laces. Who sends me back to physio?"
function byItsOwnTopic(visit, words) {
  const { finder, joint } = visit,
    { asked, question } = finder.subjectsIn(words);
  const isApart =
    question.length < words.trim().length &&
    finder.asksSomething(question) &&
    !finder.match(question, joint || "knee").goals.length;
  return isApart && !asksForAFigure(visit, question) ? desksOn(asked).slice(0, 1) : [];
}

/** The desk of ours that some words of the visitor ask for and that has not been asked yet: { tool, input }, or null. */
export function deskAskedFor(visit, words, used) {
  const wanted = words ? plainlyWanted(visit, words) : [];
  const tool = (wanted.length || !words ? wanted : byItsOwnTopic(visit, words)).find(
    (one) => PARTNERS.includes(one) && !used.has(one),
  );
  return tool ? { tool, input: { request: words } } : null;
}

/** Whether the visitor's last message asks something that only a desk can answer, and brings no goal first. */
export const isForADesk = (visit) =>
  !startsWithGoals(visit) && toolsWanted(visit).some((tool) => PARTNERS.includes(tool));

// The hospital's figure for what the visitor asks about, when it is on the page already. Which
// hospital they tapped on stays on the page, until they name it or have its desk asked.
function hospitalFigure(visit, askedAt) {
  const { code } = visit.hospital ?? {};
  const fits = (words) => visit.partners.fits(code, words);
  if (!code || !(askedAt.has(code) || visit.words.some(fits)) || (placeNamed(visit) && !fits(latestWords(visit))))
    return null;
  return visit.figures.find(({ question }) => question === questionForHospital(visit).asked) ?? null;
}

// "What does that mean?" right after the guide named a card is about that card.
const cardMeant = (visit, named) =>
  (visit.finder.asksFor(latestWords(visit)).includes("meaning") &&
    visit.cards.find((card) => named.includes(card.ref))) ||
  null;

// A message that is none of the things we know may be about the page: "Did a hospital check this?"
function fitsNothing(visit, words) {
  return !visit.finder.asksFor(words).length && !visit.finder.asks("went", words) && !findsGoals(visit);
}

/**
 * The tools the guide is offered now.
 *
 * :param tools: the names of all its tools
 * :param used: the names of those it already used for this message
 * :param named: the references in its last answer, unless the visitor has moved on
 */
export function toolsFor(visit, tools, { used, named }) {
  const words = latestWords(visit);
  const wanted = toolsWanted(visit).filter((tool) => !used.has(tool));
  const only = (name) => tools.filter((tool) => tool === name);
  if (used.size) {
    // One thing at a time. After it, only a desk they asked for may have something to add.
    return tools.filter((tool) => wanted.includes(tool) || (tool === "website_show_answer" && used.has(tool)));
  }
  if (startsWithGoals(visit)) return only("goal_finder");
  if (toCompare(visit, named)) return only("website_compare");
  if (isCourtesy(words)) return [];
  if (cardMeant(visit, named)) return only("website_look");
  // What they ask for is plain, so no model has to choose.
  if (PARTNERS.includes(wanted[0]) || (wanted[0] === "sheet_writer" && visit.material().length)) return only(wanted[0]);
  const isUseful = {
    goal_finder: () => mayHoldAGoal(visit, words),
    website_look: () => visit.cards.length > 0 || fitsNothing(visit, words),
    website_show_answer: () => visit.goals.some((goal) => goal.question && goal.state !== "dropped"),
    website_compare: () => visit.counted().length > 0,
    my_hospital_desk: () => !wanted.length && visit.goals.length > 0,
    sheet_writer: () => visit.material().length > 0 && MAY_MEAN_THE_SHEET.test(fold(words).text),
  };
  return tools.filter((tool) => isUseful[tool]?.() ?? true);
}

/** The tool that has to be used now, for a guide that answered without one: { tool, input }, or null. */
export function toolNeeded(visit, { used, named, said }) {
  const words = questionIn(visit);
  if (!used.size && startsWithGoals(visit)) return { tool: "goal_finder", input: { request: "Find the goals." } };
  const other = used.size ? null : toCompare(visit, named);
  if (other) {
    // for what nobody was asked about there is no way of its own, and the tool goes by the words anyway
    const ways = Object.keys(OTHER_PEOPLE),
      by = ways.find((way) => OTHER_PEOPLE[way] === other.by) ?? ways.find((way) => OTHER_PEOPLE[way] === "why");
    return { tool: "website_compare", input: { by, question: other.question.id } };
  }
  const card = used.size ? null : cardMeant(visit, named);
  if (card) return { tool: "website_look", input: { card: card.ref } };
  const wanted = toolsWanted(visit).find((tool) => !used.has(tool));
  if (wanted) return { tool: wanted, input: { request: PARTNERS.includes(wanted) ? words : "Write the sheet." } };
  // It named a number that nobody has counted yet.
  const [uncounted] = used.size
    ? []
    : referencesIn(said).filter(
        ({ kind, question }) => kind === "number" && visit.questions.has(question) && !visit.shown(question),
      );
  return uncounted ? { tool: "website_show_answer", input: { question: uncounted.question } } : null;
}

// What the visitor asks about when nobody was ever asked about that: { name, closest }, or null.
function neverAsked({ finder, joint }, words) {
  const { asked, unasked } = finder.readRequest(words, joint ?? undefined);
  return asked.length || !unasked.length ? null : { name: unasked[0].topic, closest: unasked[0].closest[0] };
}

// The question a remark such as "Only 12?" is about: one they name, or the guide just named, or
// the one on stage. Null when its figure is not on the page.
function figureMeant(visit, words, named) {
  const { asked } = visit.finder.readRequest(words, visit.joint ?? undefined);
  const ids = [
    ...asked,
    ...(asked.length ? [] : named.map((ref) => readReference(ref)?.question)),
    ...(asked.length || visit.scene !== "answer" ? [] : [visit.question]),
  ];
  return visit.questions.get(ids.find((id) => id && visit.shown(id))) ?? null;
}

/**
 * "Will I ever kneel again?" is what somebody wants before it is a question. So as long as nothing is on the page, an
 * agent hears it like any other wish, and the figure stands right behind what it heard. "Will I, at 82?" asks for others.
 */
export const isAWish = (visit) =>
  !visit.goals.length &&
  !questionBesides(visit) &&
  startsWithGoals(visit) &&
  figureAsked(visit, latestWords(visit))?.isForecast === true &&
  !visit.comparison?.asked(latestWords(visit))?.by;

/**
 * Counts what the last message asks the figures for, so that knownAnswer() can say them. `named` is as in knownAnswer().
 * Once the signal `stopping` aborts, nothing more of it comes onto the page.
 */
export async function prepareFigure(visit, named = [], stopping = null) {
  const { finder, joint } = visit,
    latest = latestWords(visit);
  await learnWhatElse(finder, latest); // it tells a question from what stands next to it
  // What reads a message makes its patterns for it, and a phone needs a while for them. So this takes one step after the other.
  for (const read of [
    () => whatElse(finder, latest),
    () => finder.match(latest, joint || "knee"),
    () => toolsWanted(visit, latest),
    () => halves(visit),
  ]) {
    read();
    await breathe();
  }
  const words = questionIn(visit),
    asks = (kind) => finder.asks(kind, words);
  if (asks("wrong")) await visit.countEveryone(worriesOf(joint));
  if (["works", "chances", "worseOff", "fails"].some(asks)) await visit.countEveryone(overallOf(joint));
  if (visit.counted().length || figureAsked(visit, words)) await visit.compared().catch(() => {}); // "How many men can?" Without it, nobody hears about men alone
  const about = comparisonAsked(visit, named)?.about ?? words; // "Do men get on better?" asks nobody who felt better
  stopping?.throwIfAborted();
  await countWhatIsAsked(visit, about, {
    besides: questionBesides(visit) && wishIn(visit),
    isHeardLater: isAWish(visit),
    stopping,
  });
}

/**
 * Whom the last message wants a figure counted again for (compare/asks.js), with the `question` that is meant. Null when it
 * asks for something else, brings goals first, or no figure is on the page.
 */
export function comparisonAsked(visit, named) {
  const words = questionIn(visit),
    asked = visit.comparison?.asked(words);
  if (
    !asked ||
    startsWithGoals(visit) ||
    ["asksADoctor", "asksAboutDying", "asksWhetherToOperate"].some((kind) => visit.finder[kind](words))
  )
    return null;
  const { ids = [] } = figureAsked(visit, asked.about) ?? {};
  const question =
    figureMeant(visit, asked.about, named) ?? (ids.length === 1 && !asked.hope ? visit.questions.get(ids[0]) : null);
  return question ? { ...asked, question } : null;
}
/** The same, but only what the tool for it counts. Lost hope is none of that. */
const toCompare = (visit, named) => {
  const asked = comparisonAsked(visit, named);
  return asked?.by ? asked : null;
};

// What nobody counted, one of our desks may still know something about: "How many still have a numb knee?" And of the
// numb skin beside a scar no figure tells, though there is one on wounds.
const NOT_COUNTED = [
  "swelling",
  "bruising",
  "constipation",
  "feeling sick",
  "numb skin",
  "clicking",
  "a warm joint",
  "groin",
  "the anaesthetic",
];
const LASTING = "how long it lasts";
const HOLDS_ON = /\bhold(?:s|ing)? on\b(?! (?:for|another|till|until|a bit|a while|longer|off)\b)/; // to a rail
function sayFigure(visit, words) {
  const { finder } = visit,
    asked = figureAsked(visit, words),
    { ids = [], never } = asked ?? {},
    { notTold, theirs, doubt, years } = whatElse(finder, words);
  const say = sentencesIn(finder.language),
    [topic] = finder.topicsIn(words),
    wanted = plainlyWanted(visit, words),
    isForThem = asked || !wanted.length;
  // "When can I drive with a partial knee?" is for a desk all the same, and so is which one lasts longer. "How many need it
  // redone?" is a figure we have, and "Should I wait another year?" is for them to decide.
  const isForAnother =
    topic === LASTING ||
    {
      redone: () => finder.asksForAFigure(words)?.how === "howMany",
      waiting: () => finder.asksWhetherToOperate(words) || HOLDS_ON.test(fold(words).text),
      partial: () => ["kneeling", "physiotherapy"].every((one) => finder.topicsIn(words).includes(one)),
    }[notTold]?.(); // there is a card on kneeling lessons for a partial knee
  if (notTold === OTHER_JOINT) return isOnAnotherJoint(visit, words) ? say[notTold] : null;
  const isForTheRecords =
    isForThem || (["partial", "abroad"].includes(notTold) && wanted.every((tool) => tool === "evidence")); // "Is a partial knee better?"
  if (notTold && isForTheRecords && !isForAnother) return say[notTold];
  const isCounted = ids.length > 0 && !NOT_COUNTED.includes(topic) && !(topic === LASTING && years); // "Will they have to do it again in a few years?"
  const said =
    isCounted || never?.instead || (!doubt && !toolsWanted(visit, words).length) ? sayWhatIsAsked(visit, words) : null;
  if (said) return said;
  const onStage = figureMeant(visit, "", []);
  if (doubt) return sayWhoAnswered(finder, onStage);
  if (finder.wordsFor("whySix", words) && isForThem) return say.onlyThen;
  return theirs && onStage && !never ? say.figureOf(onStage, visit.shown(onStage.id).asked) : null;
}

/** The figure that the last message asks for, as a sentence. Null when it asks for none, or names goals that come first. */
export const figureSaid = (visit) =>
  questionBesides(visit) && startsWithGoals(visit)
    ? null
    : withWhatElse(sayFigure(visit, questionIn(visit)), visit, questionIn(visit));

/**
 * What the page can answer by itself, as sentences with references, or null. It is the same for
 * every visitor, whatever they tapped: see sentences.js.
 *
 * :param named: the references in its last answer, unless the visitor has moved on
 * :param askedAt: a Set of the codes of the hospitals whose desks the guide has asked
 * :param whichAi: which AI answers and who pays for it, if they ask that: see Agents.aboutTheAi
 */
export const knownAnswer = (visit, context) => withWhatElse(answerByCode(visit, context), visit, questionIn(visit));

function answerByCode(visit, { named, askedAt, whichAi }) {
  const { finder, questions } = visit;
  const words = questionIn(visit);
  const asks = (kind) => finder.asks(kind, words);
  const say = { ...sentencesIn(finder.language), whichAi };
  const fridge = fridgeAnswer(words);
  if (fridge && !(visit.goals.length ? wishesMore(visit, words) : findsGoals(visit))) return fridge;
  const other = comparisonAsked(visit, named);
  if (other) return other.hope ? visit.comparison.hopeFor(other.question) : null; // its tool says the rest
  const isFirst = startsWithGoals(visit),
    figure = isFirst && (questionBesides(visit) || isAWish(visit)) ? null : sayFigure(visit, words);
  if (figure) return figure;
  if (isFirst) return null;
  const who = asks("alike") && !["compare", "desks", "whoRuns"].some(asks) && figureMeant(visit, "", named);
  if (who) return say.alike(who, visit.hasAges(who.id)); // "Are they from my hospital, too?" is no question for its desk
  const [wanted, ...others] = plainlyWanted(visit, words);
  if (!wanted && byTopic(visit, words).length) return null;
  // One of several questions may be for a desk.
  const own = (!wanted || finder.asksOneThing(words)) && beforeTheDesks(visit, { words, named, say, asks });
  if (own) return own;
  // Whoever tells of a death gets a kind word first, and the rest only where the operation comes up. No desk knows more.
  if (finder.tellsOfADeath(words)) return joined([say.sorry, finder.namesTheOperation(words) ? say.nobodyCounted : ""]);
  if (finder.asksAboutDying(words)) return say.nobodyCounted;
  const topic = asks("went") && neverAsked(visit, words);
  if (topic && (!wanted || wanted === "my_hospital_desk")) return sayNeverAsked(visit, topic, say);
  if (wanted) {
    const figure = wanted === "my_hospital_desk" && !others.length ? hospitalFigure(visit, askedAt) : null;
    return figure && say.atHospital(questions.get(figure.question), figure);
  }

  // The page knows how it went for everyone, and not for somebody with their illness.
  if (finder.asksADoctor(words) || (asks("wrong") && asks("ill"))) return say.nobodyCounted;
  if (asks("wrong")) return sayRisks(visit, say);
  if (asks("privacy")) return say.whoSees;
  if (asks("safe")) return say.nobodyCounted;
  if (finder.asksWhetherToOperate(words)) return say.notOurs;
  const about = asksAboutThePage(visit, words);
  // "My neighbour says … Is that true?" is about the neighbour, and "… Is that true, and where are your numbers from?" about us.
  const isOnTheirs =
    about === "source" &&
    whatElse(finder, words).told &&
    finder.asksAboutThePage(words.replace(IS_IT_TRUE, " ")) !== "source";
  if (about && !isOnTheirs) return say[ABOUT_THE_PAGE[about]];
  if (namesMore(visit, words)) return null;
  if (asks("coward")) return say.noCoward;
  if (asks("afraid")) return say.afraid;
  return aboutTheFigure(visit, { words, named, say, asks }) ?? (isAboutTheChoice(finder, words) ? say.notOurs : null);
}

// "What would you do?" And not "Should I lose weight first?", or "Should I give up hope when it still hurts after two months?"
function isAboutTheChoice(finder, words) {
  if (!finder.isAboutTheChoice(words)) return false;
  const { things, uncounted } = finder.named(words);
  return whatElse(finder, words).choice || !(topicsIn(words).length || things.length || uncounted);
}

const sayRisks = (visit, say) =>
  worriesOf(visit.joint).every((id) => `everyone:${id}` in visit.numbers())
    ? say.risks(visit.joint, visit.leftOutOf(worriesOf(visit.joint)))
    : say.noneReadable;

// What no desk knows more about: see FOR_THE_PAGE.
function beforeTheDesks(visit, { words, named, say, asks }) {
  const { finder, joint, questions } = visit;
  const hasGoals = visit.goals.some(({ state }) => state !== "dropped"),
    isOnly = (kind) => finder.isOnly(kind, words);
  if (isOnly("hello") || isOnly("next")) return hasGoals ? say.whatNext : say.whatThisIs;
  if (isOnly("help")) return joined([say.nothingHeard, say.ifHelpIsNeeded]);
  if (isOnly("lost")) return joined(hasGoals ? [say.choice, say.whatNext] : [say.notOurs, say.whatAgain]);
  if (finder.isOnlyTheJoint(words)) {
    const lost = visit.onlyElsewhere; // kneeling, for somebody who gets a new hip after all
    if (lost.length) return joined([say.notWith(joint, lost), say.whatElse]);
    return hasGoals ? say.whatNext : say.whatAgain;
  }
  if (finder.isJust("wrong", words)) return sayRisks(visit, say);
  if (asks("ranking") || (asks("worse") && visit.partners?.countPlaces?.(words) > 1)) return say.noRanking;
  if (asks("desks")) return say.aboutDesks;
  if (asks("whoRuns")) return say.whoRuns(visit.partners?.hospitals().length || null);
  if (hasACard(visit, words)) return null;
  if (asks("tooOld")) {
    const question = figureMeant(visit, words, named);
    return question ? joined([say.choice, say.agesOf(question, visit.hasAges(question.id))]) : say.notOurs;
  }
  const isFailure = asks("fails"),
    isWorse = isFailure || asks("worseOff"); // "How many operations fail?" is about all of it
  if (isWorse && !isFailure) {
    const there = visit.figures.find(({ ref }) => named.includes(ref)),
      question = figureMeant(visit, words, named);
    if (there) return say.atHospital(questions.get(there.question), there);
    if (question) return say.behind(question);
  }
  // "Does it work?" right after a card is about what stands on it.
  const isAboutACard = finder.isJust("works", words) && visit.cards.some(({ ref }) => named.includes(ref));
  // "What are my chances?" is about the figure on the page, and about all of it as long as there is none.
  const isOnChances =
    asks("chances") && !figureMeant(visit, words, named) && !visit.figures.some(({ ref }) => named.includes(ref));
  if (!isWorse && !isOnChances && (!asks("works") || isAboutACard)) return null;
  const ids = overallOf(joint),
    numbers = visit.numbers();
  if (!ids.every((id) => `everyone:${id}` in numbers)) return say.noneReadable;
  return say[isWorse ? "worseAfter" : "worksFor"](
    ids.map((id) => questions.get(id)),
    visit.leftOutOf(ids),
  );
}

const sayNeverAsked = ({ questions }, { name, closest }, say) =>
  joined([say.whatWasHeard([], [name]), say.closestTo(questions.get(closest))]);

// "I'm scared I'll never walk again" names a goal that is not on the page yet.
function namesMore(visit, words) {
  const { goals } = visit.finder.match(words, visit.joint || "knee");
  return goals.some(({ question, strong }) => strong && !visit.goals.some((goal) => goal.question === question));
}

// What the page says to a remark or a question about a figure that is on it.
function aboutTheFigure(visit, { words, named, say, asks }) {
  const { finder } = visit;
  if (cardMeant(visit, named)) return null;
  const there = visit.figures.find(({ ref }) => named.includes(ref));
  const [behind, alike, compare] = ["behind", "alike", "compare"].map(asks),
    { how, isBare } = finder.asksForAFigure(words) ?? {};
  const meaning = asks("meaning") || asks("chances") || (isBare && ["howMany", "willI"].includes(how));
  // "Do people sleep better after?"
  const isTheFigure = asks("went") && finder.readRequest(words, visit.joint ?? undefined).asked.length === 1;
  if (there && (behind || compare || meaning)) return say.atHospital(visit.questions.get(there.question), there);
  // "My neighbour was dancing after 6 weeks. Is that normal?"
  const topic = (behind || compare) && neverAsked(visit, words);
  if (topic) return sayNeverAsked(visit, topic, say);
  const question = figureMeant(visit, words, named);
  if (!question) return alike ? say.whereFrom : null;
  if (behind) return say.behind(question);
  const isAboutThem = !visit.toAsk(question.id).length; // before their own answers nobody is like them
  if (compare && isAboutThem) return say.comparisonOf(question);
  // "How did everyone get on with kneeling?" With both figures nobody hears the wrong one.
  if (isTheFigure && isAboutThem) return joined([say.comparisonOf(question), say.notAForecast]);
  if (!compare && !meaning && !isTheFigure) return null;
  const onlyEveryone = named.includes(`everyone:${question.id}`) && !named.includes(`count:${question.id}`);
  return joined([say.figureOf(question, onlyEveryone ? "everyone" : visit.shown(question.id).asked), say.notAForecast]);
}
