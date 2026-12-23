// Which tool the guide may use next, which one it has to use, and what it says without any.
// Small models use whatever they are offered, or say what they are about to do and leave it at
// that. The visitor's own words mostly settle it, so code reads them first.

import { fold } from "../agents/quotes.js";
import { readReference, referencesIn } from "../guard/references.js";
import { placeNamed, questionForHospital } from "./hospital-desk.js";
import { sentencesIn } from "./sentences.js";

// Who can answer what finder.asksFor() tells apart.
const TOOL_FOR = { sheet: "sheet_writer", hospital: "my_hospital_desk", recovery: "recovery", evidence: "evidence" };
const PARTNERS = ["evidence", "recovery", "my_hospital_desk"];
// Our sentence for each thing people ask about the page. Asked "Is this the NHS?", a small model
// said yes.
const ABOUT_THE_PAGE = { owner: "whoseIsIt", source: "whereFrom", guide: "whoAmI", page: "whatThisIs" };

// "Thank you", "Hello" and the like need an answer and no tool.
const COURTESY = /^(?:ok|okay|great|good|lovely|brilliant|perfect|cheers|hello|hi|hey|bye|goodbye|thanks?|thank you|many thanks|gracias|muchas gracias|hola|merci|bonjour|danke|vielen dank|hallo|grazie|ciao|obrigad[oa]|ola|dziekuje|dzieki|czesc|multumesc|buna|tesekkur\w*|merhaba)\b|^(?:谢谢|謝謝|你好)/;
// "How did walking go there?" is about the hospital they picked.
const THERE = /\b(?:there|alli|alla|la bas|dort|li|la|tam|acolo|orada)$|那(?:[里裡儿边邊])$/;
// The sheet comes in place of what is on the screen, so it needs a word that may mean it. Told to
// ignore its rules, a small model wrote one.
const MAY_MEAN_THE_SHEET = /\b(?:sheet|paper|list|letter|notes?|questions?|ask|appointment|consultation|print|write|prepare|hoja|papel|cita|consulta|pregunt\w*|imprim\w*|escrib\w*|feuille|papier|rendez|demander|ecri\w*|blatt|zettel|termin|frag\w*|druck\w*|schreib\w*|foglio|appuntamento|visita|domand\w*|chied\w*|stamp\w*|scriv\w*|folha|pergunt\w*|escrev\w*|kart\w*|wizyt\w*|pyta\w*|druk\w*|napis\w*|zapyta\w*|foai\w*|programar\w*|intreb\w*|tipar\w*|scri\w*|kagid\w*|randevu\w*|soru\w*|yaz\w*)\b|[问問][题題]|[预預][约約]|打印|列印|[写寫]|[清单單]{2}/;
const isCourtesy = (words) => !/[?？]/.test(words) && words.length <= 40 && COURTESY.test(fold(words).text);

export const latestWords = (visit) => visit.words.at(-1) ?? "";

/**
 * Whether key words alone find a goal in the visitor's last message, or a wish nobody was asked
 * about. A word such as "hurts" is a weak sign of a goal. onlyStrong leaves those out.
 */
export function findsGoals(visit, { onlyStrong = false } = {}) {
  const { goals, unasked } = visit.finder.match(latestWords(visit), visit.joint || "knee");
  return goals.some(({ strong }) => strong || !onlyStrong) || unasked.length > 0;
}

// Whether the goal finder may find something that is not on the page yet. In English our words
// tell when somebody only speaks about their goals. In other languages they know too little.
const WISH = /\b(?:want|wish|hope|would (?:like|love)|id (?:like|love)|able to|miss|dream|long to|again|also|too)\b/;
function mayHoldAGoal(visit, words) {
  const { goals, unasked } = visit.finder.match(words, visit.joint || "knee");
  const known = visit.goals.filter(({ state }) => state !== "dropped").map(({ question }) => question);
  return !visit.finder.english || !goals.length || unasked.length > 0 || goals.some(({ question }) => !known.includes(question)) || WISH.test(fold(words).text);
}

// As long as there is no goal, the goal finder comes first, if there is something for it to
// find. For languages with few words in our lists only an AI can tell.
function startsWithGoals(visit) {
  const { finder } = visit;
  const words = latestWords(visit);
  const asks = finder.asksFor(words);
  if (visit.goals.length || isCourtesy(words) || asks.some((what) => what in TOOL_FOR)) return false;
  if (findsGoals(visit)) return true;
  const isForTheGuide = asks.length > 0 || finder.asksAboutThePage(words) || finder.asksAboutPrivacy(words) || finder.asksAboutDying(words) || finder.isAboutTheChoice(words);
  return !finder.english && !isForTheGuide && (words.match(/\p{L}/gu) || []).length >= 8;
}

/** The tools that answer what the visitor asks for, as far as their words tell. */
export function toolsWanted(visit) {
  const words = latestWords(visit);
  const tools = visit.finder.asksFor(words).filter((what) => what in TOOL_FOR).map((what) => TOOL_FOR[what]);
  if (tools.includes("my_hospital_desk") || !visit.finder.asksHowItWent(words)) return tools;
  const meansThere = placeNamed(visit) !== null || (visit.hospital !== null && THERE.test(fold(words).text));
  return meansThere ? ["my_hospital_desk", ...tools] : tools;
}

// The hospital's figure for what the visitor asks about, when it is on the page already. Which
// hospital they tapped on stays on the page, until they name it or have its desk asked.
function hospitalFigure(visit, askedAt) {
  const { code } = visit.hospital ?? {};
  const fits = (words) => visit.partners.fits(code, words);
  if (!code || !(askedAt.has(code) || visit.words.some(fits)) || (placeNamed(visit) && !fits(latestWords(visit)))) return null;
  return visit.figures.find(({ question }) => question === questionForHospital(visit).asked) ?? null;
}

// "What does that mean?" right after the guide named a card is about that card.
const cardMeant = (visit, named) => (visit.finder.asksFor(latestWords(visit)).includes("meaning") && visit.cards.find((card) => named.includes(card.ref))) || null;

// A message that is none of the things we know may be about the page: "Did a hospital check this?"
function fitsNothing(visit, words) {
  return !visit.finder.asksFor(words).length && !visit.finder.asksHowItWent(words) && !findsGoals(visit);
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
  if (isCourtesy(words)) return [];
  if (cardMeant(visit, named)) return only("website_look");
  if (wanted[0] === "my_hospital_desk" || (wanted[0] === "sheet_writer" && visit.material().length)) return only(wanted[0]);
  const isUseful = {
    goal_finder: () => mayHoldAGoal(visit, words),
    website_look: () => visit.cards.length > 0 || fitsNothing(visit, words),
    website_show_answer: () => visit.goals.some((goal) => goal.question && goal.state !== "dropped"),
    // Whoever asks what helps wants no hospital and no sheet.
    my_hospital_desk: () => !wanted.length && visit.goals.length > 0,
    sheet_writer: () => !wanted.length && visit.material().length > 0 && MAY_MEAN_THE_SHEET.test(fold(words).text),
  };
  return tools.filter((tool) => isUseful[tool]?.() ?? true);
}

/** The tool that has to be used now, for a guide that answered without one: { tool, input }, or null. */
export function toolNeeded(visit, { used, named, said }) {
  const words = latestWords(visit);
  if (!used.size && startsWithGoals(visit)) return { tool: "goal_finder", input: { request: "Find the goals." } };
  const card = used.size ? null : cardMeant(visit, named);
  if (card) return { tool: "website_look", input: { card: card.ref } };
  const wanted = toolsWanted(visit).find((tool) => !used.has(tool));
  if (wanted) return { tool: wanted, input: { request: PARTNERS.includes(wanted) ? words : "Write the sheet." } };
  // It named a number that nobody has counted yet.
  const [uncounted] = used.size ? [] : referencesIn(said).filter(({ kind, question }) => kind === "number" && visit.questions.has(question) && !visit.shown(question));
  return uncounted ? { tool: "website_show_answer", input: { question: uncounted.question } } : null;
}

// What the visitor asks about when nobody was ever asked about that: { name, closest }, or null.
function neverAsked({ finder, joint }, words) {
  const { asked, unasked } = finder.readRequest(words, joint ?? undefined);
  return asked.length || !unasked.length ? null : { name: unasked[0].topic, closest: unasked[0].closest[0] };
}

/**
 * What the page can answer by itself, as sentences with references, or null. The guide then only
 * puts it in the visitor's words. It is the same for every visitor, whatever they tapped.
 *
 * :param named: the references in its last answer, unless the visitor has moved on
 * :param askedAt: a Set of the codes of the hospitals whose desks the guide has asked
 */
export function knownAnswer(visit, { named, askedAt }) {
  const { finder, questions } = visit;
  const words = latestWords(visit);
  const say = sentencesIn(finder.language);
  if (startsWithGoals(visit)) return null;
  const [wanted, ...others] = toolsWanted(visit);
  const topic = finder.asksHowItWent(words) && neverAsked(visit, words);
  if (topic && (!wanted || wanted === "my_hospital_desk")) return `${say.whatWasHeard([], [topic.name])} ${say.closestTo(questions.get(topic.closest))}`;
  if (wanted) {
    const figure = wanted === "my_hospital_desk" && !others.length ? hospitalFigure(visit, askedAt) : null;
    return figure && say.atHospital(questions.get(figure.question), figure);
  }
  if (finder.asksAboutPrivacy(words)) return say.whoSees;
  if (finder.asksAboutDying(words)) return say.nobodyCounted;
  if (finder.isAboutTheChoice(words)) return say.notOurs;
  const about = finder.asksAboutThePage(words);
  if (about) return say[ABOUT_THE_PAGE[about]];
  const asks = finder.asksFor(words);
  if (!asks.length || cardMeant(visit, named)) return null;
  // "What does that mean?" is about what the guide just named, or else what is on stage.
  const figure = visit.figures.find(({ ref }) => named.includes(ref));
  if (figure) return `${say.atHospital(questions.get(figure.question), figure, false)} ${say.notAForecast}`;
  const [other] = named.map((ref) => readReference(ref)?.question).filter((id) => id && visit.shown(id));
  const shown = other ?? (visit.scene === "answer" && visit.shown(visit.question) ? visit.question : null);
  if (!shown) return null;
  const question = questions.get(shown);
  if (asks.includes("compare")) return say.comparisonOf(question);
  const onlyEveryone = named.includes(`everyone:${shown}`) && !named.includes(`count:${shown}`);
  return `${say.figureOf(question, onlyEveryone ? "everyone" : visit.shown(shown).asked)} ${say.notAForecast}`;
}
