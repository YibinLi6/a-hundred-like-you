// What the page answers by itself, without any AI. ANSWERS has the rules in the order in which they are tried, and the
// first one that fits decides. `when` returns what `says` needs, or nothing if the rule doesn't fit. A rule without `says`
// leaves the message to a tool or an AI. One of the rules has a list of its own, BEFORE_THE_DESKS. There a rule without
// `says` only ends that list, and the next one of ANSWERS is tried.

import { joined } from "../../agents/caption.js";
import { isAboutAPage } from "../../agents/on-a-screen.js";
import { fold } from "../../agents/quotes.js";
import { topicsIn } from "../../agents/topics.js";
import { asksOfAScore, sayAgain, sayOfAScore } from "../figure-asked.js";
import { fridgeAnswer } from "../fridge-asks.js";
import { asksAtAPlace, placeNamed, questionForHospital, sayOfAHospital } from "../hospital-desk.js";
import { asksOfOurRange } from "../our-range.js";
import { overallOf, sentencesIn, worriesOf } from "../sentences.js";
import { isARemark } from "../visit/goals.js";
import { whatElse, withWhatElse } from "../what-else.js";
import { byTopic, plainlyWanted } from "./desks.js";
import { comparisonAsked, figureMeant, sayFigure } from "./figures.js";
import { forAnother } from "./for-another.js";
import { findsGoals, isAWish, startsWithGoals } from "./goals-first.js";
import {
  asksAboutThePage,
  asksWhoKnows,
  hasACard,
  isOnlyAWorry,
  namesMore,
  neverAsked,
  wishesMore,
  withoutIsItTrue,
} from "./kinds.js";
import { cardMeant, latestWords, questionBesides, questionIn } from "./last-message.js";

// Our sentence for each thing people ask about the page. Asked "Is this the NHS?", a small model
// said yes.
const ABOUT_THE_PAGE = { ai: "whichAi", owner: "whoseIsIt", source: "whereFrom", guide: "whoAmI", page: "whatThisIs" };

// What the first rule that fits says, or null.
function firstOf(rules, message) {
  for (const { when, says } of Object.values(rules)) {
    const found = when(message);
    if (found) return says ? says(message, found) : null;
  }
  return null;
}

// The hospital's figure for what the visitor asks about, when it is on the page already. Which
// hospital they tapped on stays on the page, until they name it or have its desk asked.
function hospitalFigure(visit, askedAt) {
  const { code } = visit.hospital ?? {};
  const fits = (words) => visit.partners.fits(code, words);
  if (!code || !(askedAt.has(code) || visit.words.some(fits)) || (placeNamed(visit) && !fits(latestWords(visit))))
    return null;
  return visit.figures.find(({ question }) => question === questionForHospital(visit).asked) ?? null;
}

// The hospital's figure that the guide has just named.
const hospitalNamed = ({ visit, named }) => visit.figures.find(({ ref }) => named.includes(ref));
const sayHospital = ({ visit, say }, figure) => say.atHospital(visit.questions.get(figure.question), figure);

const sayRisks = (visit, say) =>
  worriesOf(visit.joint).every((id) => `everyone:${id}` in visit.numbers())
    ? say.risks(visit.joint, visit.leftOutOf(worriesOf(visit.joint)))
    : say.noneReadable;

const sayNeverAsked = ({ questions }, { name, closest }, say) =>
  joined([say.whatWasHeard([], [name]), say.closestTo(questions.get(closest))]);

// How it went overall, for everyone: `sentence` is "worksFor" or "worseAfter".
function sayOverall({ visit, say }, sentence) {
  const ids = overallOf(visit.joint),
    numbers = visit.numbers();
  if (!ids.every((id) => `everyone:${id}` in numbers)) return say.noneReadable;
  return say[sentence](
    ids.map((id) => visit.questions.get(id)),
    visit.leftOutOf(ids),
  );
}

const hasGoals = ({ goals }) => goals.some(({ state }) => state !== "dropped");

function sayAfterTheJoint({ visit, say }) {
  const lost = visit.onlyElsewhere; // kneeling, for somebody who gets a new hip after all
  if (lost.length) return joined([say.notWith(visit.joint, lost), say.whatElse]);
  return hasGoals(visit) ? say.whatNext : say.whatAgain;
}

function sayTooOld({ visit, words, named, say }) {
  const question = figureMeant(visit, words, named);
  return question ? joined([say.choice, say.agesOf(question, visit.hasAges(question.id))]) : say.notOurs;
}

// "Does it work?" right after a card is about what stands on it.
const isAboutACard = ({ visit, finder, words, named }) =>
  finder.isJust("works", words) && visit.cards.some(({ ref }) => named.includes(ref));

// How many hospitals there are, or null as long as the page has not read it.
const hospitals = (visit) => visit.partners?.hospitals().length || null;
const sayWhoRuns = ({ visit, say }) => say.whoRuns(hospitals(visit));

// "Does the AI make things up?" "Which agents are working here?" "Do you use cookies?" See Words.asksHowItWorks.
const THE_LISTENER =
  /\b(?:listener|oyente|ecouteu\w*|zuhorer\w*|ascoltator\w*|ouvinte|sluchacz\w*|ascultator\w*|dinleyici\w*)\b|[倾傾][听聽]/;
const HAS_A_CARD = /anaesthetic|pain/; // for a worry
const AN_ASSISTANT = /\b(?:mcp|chatgpt|claude|gemini|copilot|siri|alexa|perplexity)\b|豆包|文心/iu; // and not a website's agent
const ON_HOW_IT_WORKS = {
  crossedOut: ({ say }) => joined([say.crossesOut, say.neverCounts]),
  // "Can you show me the code that stops the AI making up numbers?"
  madeUp: ({ say, asks }) => joined([asks("openCode") ? say.codeIsOpen : "", say.neverCounts, say.crossesOut]),
  withoutAi: ({ say }) => say.withoutAi,
  hiding: (message) => joined([message.say.hidesTables, sayWhoRuns(message)]),
  agents: ({ visit, say }) => joined([say.whatAgentsAre, say.otherSites(hospitals(visit))]),
  talking: ({ say }) => say.howAgentsTalk,
  askUs: ({ words, say }) => (AN_ASSISTANT.test(words) ? say.assistants : say.othersCanAsk),
  checking: ({ say }) => say.checkIt,
  openCode: ({ say }) => say.codeIsOpen,
  fixing: ({ say }) => say.changeAnswers,
  startAgain: ({ say }) => say.howToStartAgain,
  aloud: ({ say }) => say.howToListen,
  bigger: ({ say }) => say.howToEnlarge,
  tongue: ({ say }) => say.anyLanguage,
  addOne: ({ say }) => say.oneMoreGoal,
  picture: ({ say }) => say.thePicture,
  purpose: ({ say }) => say.whatThisIs,
  special: ({ say }) => joined([say.neverCounts, say.hidesTables]),
  hundred: ({ say }) => say.whyAHundred,
  dropOne: ({ say }) => say.leaveOneOut,
  tapWhere: ({ visit, say }) => (hasGoals(visit) ? say.whatNext : say.whatThisIs),
  device: ({ say }) => say.anyDevice,
  otherSites: ({ visit, say }) => say.otherSites(hospitals(visit)),
  tracks: ({ say }) => joined([say.noCookies, say.whoSees]),
};
const HOW_IT_WORKS = {
  when: ({ finder, words }) => finder.asksHowItWorks(words),
  says: (message, what) => ON_HOW_IT_WORKS[what](message),
};

// What no desk knows more about, and then what is for the page as long as no desk has a card on it: see kinds.js.
const BEFORE_THE_DESKS = {
  "hello, or what comes next": {
    when: ({ finder, words }) => finder.isOnly("hello", words) || finder.isOnly("next", words),
    says: ({ visit, say }) => (hasGoals(visit) ? say.whatNext : say.whatThisIs),
  },
  "help, and nothing else": {
    when: ({ finder, words }) => finder.isOnly("help", words),
    says: ({ say }) => joined([say.nothingHeard, say.ifHelpIsNeeded]),
  },
  "they don't know what to do": {
    when: ({ finder, words }) => finder.isOnly("lost", words),
    says: ({ visit, say }) => joined(hasGoals(visit) ? [say.choice, say.whatNext] : [say.notOurs, say.whatAgain]),
  },
  "which joint it is": { when: ({ finder, words }) => finder.isOnlyTheJoint(words), says: sayAfterTheJoint },
  "what can go wrong, and nothing else": {
    when: ({ finder, words }) => finder.isJust("wrong", words),
    says: ({ visit, say }) => sayRisks(visit, say),
  },
  "how the page works": HOW_IT_WORKS,
  "which hospital is best": {
    when: ({ visit, words, asks }) => asks("ranking") || (asks("worse") && visit.partners?.countPlaces?.(words) > 1),
    says: ({ say }) => say.noRanking,
  },
  "what a desk is": { when: ({ asks }) => asks("desks"), says: ({ say }) => say.aboutDesks },
  "who runs the desks": { when: ({ asks }) => asks("whoRuns") && !asks("behindPage"), says: sayWhoRuns },
  "a desk has a card on it, so not what follows": { when: ({ visit, words }) => hasACard(visit, words) },
  "whether they are too old": {
    when: ({ visit, words, asks }) => asks("tooOld") && !asksAtAPlace(visit, words),
    says: sayTooOld,
  },
  "who was worse off, at the hospital just named": {
    when: (message) => message.asks("worseOff") && !message.asks("fails") && hospitalNamed(message),
    says: sayHospital,
  },
  "who was worse off, by the figure they mean": {
    when: ({ visit, words, named, asks }) => asks("worseOff") && !asks("fails") && figureMeant(visit, words, named),
    says: ({ say }, question) => say.behind(question),
  },
  // "How many operations fail?" is about all of it.
  "who was worse off, of all": {
    when: ({ asks }) => asks("fails") || asks("worseOff"),
    says: (message) => sayOverall(message, "worseAfter"),
  },
  // "What are my chances?" is about the figure on the page, and about all of it as long as there is none.
  "whether it works": {
    when: (message) => {
      const { visit, words, named, asks } = message;
      if (asks("chances") && !figureMeant(visit, words, named) && !hospitalNamed(message)) return true;
      return asks("works") && !isAboutACard(message);
    },
    says: (message) => sayOverall(message, "worksFor"),
  },
};

// "What would you do?" And not "Should I lose weight first?", or "Should I give up hope when it still hurts after two months?"
function isAboutTheChoice(finder, words) {
  if (!finder.isAboutTheChoice(words) || isAboutAPage(words)) return false; // "Why do you need to know if I'm disabled?"
  const { things, uncounted } = finder.named(words);
  return whatElse(finder, words).choice || !(topicsIn(words).length || things.length || uncounted);
}

// What the page says to a remark or a question about a figure that is on it.
function aboutTheFigure(message) {
  const { visit, finder, words, named, say, asks } = message;
  if (cardMeant(visit, named)) return null;
  const there = hospitalNamed(message);
  const [behind, alike, compare] = ["behind", "alike", "compare"].map(asks),
    { how, isBare } = finder.asksForAFigure(words) ?? {};
  const meaning = asks("meaning") || asks("chances") || (isBare && ["howMany", "willI"].includes(how));
  // "Do people sleep better after?"
  const isTheFigure = asks("went") && finder.readRequest(words, visit.joint ?? undefined).asked.length === 1;
  if (there && (behind || compare || meaning)) return sayHospital(message, there);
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

// "Have any real patients tried the site?" is no question where our numbers come from. The words are folded.
const TRIED =
  /\b(?:tested|tried|getestet|ausprobiert|probado|probasteis|testee?s?|essayee?s?|provat[oa]|testat[oaie]?|testad[oa]|testaram|testowa\w+|denedi\w*|test etti\w*)\b|[测測]试过?|[测測]試過?|试用|試用/;

// What they ask about the page. "My neighbour says … Is that true?" is about the neighbour, and "… Is that true, and where
// are your numbers from?" about us.
function askedOfThePage({ visit, finder, words }) {
  const about = asksAboutThePage(visit, words);
  const isOnTheirs =
    about === "source" &&
    whatElse(finder, words).told &&
    finder.asksAboutThePage(withoutIsItTrue(finder, words)) !== "source";
  return isOnTheirs || (about === "source" && TRIED.test(fold(words).text)) ? null : about;
}

// "Da dove arrivano questi numeri?" is about the data, and "Da dove arrivano?" about the people. The words are folded.
const OF_THE_DATA =
  /\b(?:numbers?|figures?|data|stat(?:istic)?s|percentages?|numeros?|cifras?|datos?|estadisticas?|porcentajes?|chiffres?|donnees?|statistiques?|pourcentages?|zahl(?:en)?|daten|statistik(?:en)?|numer[oi]|cifr[ae]|dat[io]|statistic(?:a|he)|percentual[ei]|dados?|percentage[mn]s?|porcentage[mn]s?|liczb\w*|dane|danych|statystyk\w*|cifr\w*|numerele|datele|statisticile|rakam\w*|sayi\w*|veri\w*|istatistik\w*)\b|数[字据]|數[字據]/;
const isOnTheData = (finder, words) =>
  finder.asksAboutThePage(words) === "source" && OF_THE_DATA.test(fold(words).text);

const WHO_SEES = { when: ({ asks }) => asks("privacy"), says: ({ say }) => say.whoSees },
  WHAT_IT_IS = { when: askedOfThePage, says: ({ say }, about) => say[ABOUT_THE_PAGE[about]] };
// What our own sentences say of this page and its desks.
const OF_THE_PAGE = {
  // "Can I trust these numbers if only one in four answered?" A figure itself says nothing of the page, and that patients
  // speak for themselves is no answer to "What does your program do if a hospital lies?"
  "what is known about all figures": {
    when: ({ visit, words, say }) => {
      const said = sayFigure(visit, words);
      return said && said !== say.ownWords && !/\[\w+:/.test(said) && said;
    },
    says: (_, said) => said,
  },
  "how the page works": HOW_IT_WORKS,
  "what a desk is": BEFORE_THE_DESKS["what a desk is"],
  "who runs the desks": BEFORE_THE_DESKS["who runs the desks"],
  "which hospital is best": BEFORE_THE_DESKS["which hospital is best"],
  "who sees what they tap": WHO_SEES,
  "what this page is": WHAT_IT_IS,
};

// "Can you summarise what you found?" The figure once more, and before there is one, what the page does.
function inShort({ visit, say }) {
  const question = visit.question && visit.shown(visit.question) && visit.questions.get(visit.question);
  return question ? sayAgain(visit, question) : say.whatThisIs;
}

const ANSWERS = {
  // A patient who lies is what "ownWords" is about. A hospital that does is ours to answer.
  "a hospital that gives a false table": {
    when: ({ asks }) => asks("placeLies") && !asks("notPlaceLies"),
    says: ({ say }) => joined([say.falseTable, say.checkIt]),
  },
  // "How many points will I gain?" Goals that come with it are heard first.
  "a score, which this page does not add up": {
    when: ({ finder, words, isFirst }) => !isFirst && asksOfAScore(finder, words),
    says: ({ visit, finder, words }, { ofTheirs }) => sayOfAScore(finder.jointIn(words) ?? visit.joint, ofTheirs),
  },
  "the range around the figure": {
    when: ({ visit, words }) => asksOfOurRange(visit, words),
    says: ({ say }) => say.itsRange,
  },
  "the figure once more, in short": { when: ({ asks }) => asks("sumUp"), says: inShort },
  "the plan for the fridge": {
    when: ({ visit, words }) => {
      const plan = fridgeAnswer(words);
      return plan && !(visit.goals.length ? wishesMore(visit, words) : findsGoals(visit)) && plan;
    },
    says: (_, plan) => plan,
  },
  // "Can I trust the AI?" is no doubt about a figure.
  "how the page works, and nothing else": {
    ...HOW_IT_WORKS,
    when: (message) => !message.isFirst && message.finder.asksOneThing(message.words) && HOW_IT_WORKS.when(message),
  },
  // "How often does the listener miss an emergency?"
  "what the listener does": {
    when: ({ finder, words }) => THE_LISTENER.test(fold(words).text) && finder.asksSomething(words),
    says: ({ say }) => joined([say.whatAgentsAre, say.ifHelpIsNeeded]),
  },
  "how a hospital joins": { when: ({ asks }) => asks("joining"), says: ({ say }) => say.howToJoin },
  "whether the hospitals are real": { when: ({ asks }) => asks("areReal"), says: ({ say }) => say.areReal },
  // "What does your program do if a hospital lies?" No figure and no desk tells. What has no sentence of ours is for the AI.
  "what speaks of this page": {
    when: ({ words, isFirst }) => !isFirst && isAboutAPage(words),
    says: (message) => firstOf(OF_THE_PAGE, message),
  },
  // "Who will I talk to if I'm worried?" But "Who can I talk to about my swollen leg?" is for a desk.
  "whom they can talk to": {
    when: ({ words, asks }) => asks("talkTo") && topicsIn(words).every((topic) => topic === "warning signs"),
    says: ({ say }) => say.whoToTalkTo,
  },
  // With a goal on the page, the recovery desk is asked for its card on the anaesthetic or on pain. See showReply, too.
  "a worry, and no wish": {
    when: ({ visit, words }) =>
      isOnlyAWorry(visit, words) &&
      !(HAS_A_CARD.test(topicsIn(words).join()) && byTopic(visit, words).includes("recovery")),
    says: ({ say }) => say.afraid,
  },
  // Whoever has lost hope gets an answer here. The rest is for the tool that counts it.
  "the figure for other people": {
    when: ({ visit, named }) => comparisonAsked(visit, named),
    says: ({ visit }, { hope, question }) => (hope ? visit.comparison.hopeFor(question) : null),
  },
  "a figure": {
    when: ({ visit, words, isFirst }) =>
      !(isFirst && (questionBesides(visit) || isAWish(visit))) && sayFigure(visit, words),
    // "Can my mum kneel after it?" gets no figure for people like the one who asks.
    says: ({ visit }, figure) => (figure.includes("[count:") && forAnother(visit)) || figure,
  },
  "goals of somebody else, in the middle of a visit": {
    when: ({ visit, isFirst }) => isFirst && forAnother(visit),
    says: (_, other) => other,
  },
  "their goals come first": { when: ({ isFirst }) => isFirst },
  // "What would the surgeon say about my tablets?" is for a desk.
  "what their surgeon would say": {
    when: ({ words, asks }) => asks("surgeonSays") && !topicsIn(words).length,
    says: ({ say }) => say.notOurs,
  },
  // "Are they from my hospital, too?" is no question for its desk.
  "who the hundred people are": {
    when: ({ visit, finder, words, named, asks }) =>
      asks("alike") &&
      !isOnTheData(finder, words) &&
      !["compare", "desks", "whoRuns", "privacy"].some(asks) &&
      !asksAtAPlace(visit, words) &&
      figureMeant(visit, "", named),
    says: ({ visit, say }, question) => say.alike(question, visit.hasAges(question.id)),
  },
  "a desk has a card on what it is about": {
    when: ({ visit, words, wanted }) => !wanted.length && byTopic(visit, words).length > 0,
  },
  // One of several questions may be for a desk.
  "what no desk knows more about": {
    when: (message) =>
      (!message.wanted.length || message.finder.asksOneThing(message.words)) && firstOf(BEFORE_THE_DESKS, message),
    says: (_, own) => own,
  },
  // A kind word first, and the rest only where the operation comes up. No desk knows more.
  "somebody has died": {
    when: ({ finder, words }) => finder.tellsOfADeath(words),
    says: ({ finder, words, say }) => joined([say.sorry, finder.namesTheOperation(words) ? say.nobodyCounted : ""]),
  },
  "how many die": { when: ({ finder, words }) => finder.asksAboutDying(words), says: ({ say }) => say.nobodyCounted },
  // "So nobody knows about riding?" "Is that the same as riding, though?"
  "whether anybody knows of what nobody was asked about": {
    when: ({ visit, finder, words }) => (asksWhoKnows(words) || isARemark(words, finder)) && neverAsked(visit, words),
    says: ({ visit, say }, topic) => sayNeverAsked(visit, topic, say),
  },
  "how something went that nobody was asked about": {
    when: ({ visit, words, asks, wanted: [tool] }) =>
      asks("went") && (!tool || tool === "my_hospital_desk") && neverAsked(visit, words),
    says: ({ visit, say }, topic) => sayNeverAsked(visit, topic, say),
  },
  "how it went at their hospital, when its figure is on the page": {
    when: ({ visit, askedAt, wanted }) =>
      wanted.length === 1 && wanted[0] === "my_hospital_desk" && hospitalFigure(visit, askedAt),
    says: ({ visit, words, say }, figure) => sayOfAHospital(visit, words, say, figure),
  },
  "a desk or the sheet": { when: ({ wanted }) => wanted.length > 0 },
  // The page knows how it went for everyone, and not for somebody with their illness.
  "what only a doctor can tell": {
    when: ({ finder, words, asks }) => finder.asksADoctor(words) || (asks("wrong") && asks("ill")),
    says: ({ say }) => say.nobodyCounted,
  },
  "what can go wrong": { when: ({ asks }) => asks("wrong"), says: ({ visit, say }) => sayRisks(visit, say) },
  "who sees what they tap": WHO_SEES,
  "whether it is safe": { when: ({ asks }) => asks("safe"), says: ({ say }) => say.nobodyCounted },
  "whether to have it": {
    when: ({ finder, words }) => finder.asksWhetherToOperate(words),
    says: ({ say }) => say.notOurs,
  },
  "what this page is": WHAT_IT_IS,
  "one more goal": { when: ({ visit, words }) => namesMore(visit, words) },
  "whether they are a coward": { when: ({ asks }) => asks("coward"), says: ({ say }) => say.noCoward },
  "they are afraid": { when: ({ asks }) => asks("afraid"), says: ({ say }) => say.afraid },
  "a remark about the figure on the page": { when: aboutTheFigure, says: (_, answer) => answer },
  "what we would do": { when: ({ finder, words }) => isAboutTheChoice(finder, words), says: ({ say }) => say.notOurs },
};

/**
 * What the rules get:
 *   words    what the last message asks
 *   say      our sentences in its language
 *   asks     tells whether the words ask for something, by the names in shared/agents/asks.js
 *   wanted   the tools that they plainly ask for
 *   isFirst  whether goals in the message come first
 * The others are as in knownAnswer().
 */
function messageOf(visit, { named, askedAt, whichAi }) {
  const { finder } = visit,
    words = questionIn(visit);
  return {
    visit,
    finder,
    words,
    named,
    askedAt,
    say: { ...sentencesIn(finder.language), whichAi },
    asks: (kind) => finder.asks(kind, words),
    wanted: plainlyWanted(visit, words),
    isFirst: startsWithGoals(visit),
  };
}

/**
 * What the page can answer by itself, as sentences with references, or null. It is the same for
 * every visitor, whatever they tapped: see sentences.js.
 *
 * :param named: the references in its last answer, unless the visitor has moved on
 * :param askedAt: a Set of the codes of the hospitals whose desks the guide has asked
 * :param whichAi: which AI answers and who pays for it, if they ask that: see Agents.aboutTheAi
 */
export const knownAnswer = (visit, context) =>
  withWhatElse(firstOf(ANSWERS, messageOf(visit, context)), visit, questionIn(visit));
