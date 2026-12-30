// Which questions go on the sheet. An appointment is short, so a goal gets at most three, best
// first: what makes it more or less likely, the piece of research that fits it best, and one
// for the hospital or the first weeks. What is left over can still be added by hand.

import { findCards } from "../agents/cards.js";
import { isEnglish, languageOf } from "../agents/language.js";
import { contentWords, findExact, fold, hasWord } from "../agents/quotes.js";
import { topicsIn } from "../agents/topics.js";
import { toldIn } from "../agents/questions.js";
import { readReference } from "../guard/references.js";
import { sentencesIn, speaks } from "./sentences.js";

const MOST = 9;
// The place of a question among the three of its goal.
const PLACE = { goal: 0, evidence: 1, hospital: 2, weeks: 2 };

// The question of a line in our own words, or null where we have none: a card brings its own, and
// that is English.
function ownWords({ kind, asked, about }, language) {
  if (!speaks(language)) return null;
  const say = sentencesIn(language);
  if (kind === "hospital") return say.askHospital;
  if (kind !== "goal") return null;
  return asked ? say.askGoal : say.askNever(`"${about}"`);
}

// Two goals should not get the same question, so each card goes to one of them. First every goal
// gets the card that fits it best. Of those for no goal, the first is about what the visitor told:
// for "My mum lives alone" it is the one for people who live alone.
function shareOut(cards, goals, finder, told) {
  const left = [...cards].sort((one, other) => (one.when === "urgent") - (other.when === "urgent"));
  const shared = [];
  const give = (card, goal) => {
    left.splice(left.indexOf(card), 1);
    shared.push({ card, goal });
  };
  const isFor = (card, goal) => card.goals?.includes(goal.question);
  for (const goal of goals) {
    const { joint } = finder.byId.get(goal.question);
    const [best] = findCards(
      left.filter((card) => isFor(card, goal)),
      finder,
      { joint, about: goal.question },
    );
    if (best) give(best, goal.id);
  }
  const loose = left.filter((card) => card.when !== "urgent" && !goals.some((goal) => isFor(card, goal)));
  for (const card of new Set([...findCards(loose, finder, { about: told }), ...left]))
    give(card, goals.find((goal) => isFor(card, goal))?.id ?? null);
  return shared;
}

/** Whether somebody tells that only half their knee is new, or will be. "Is a half knee better?" tells nothing. */
export function hasHalf(text) {
  const told = topicsIn(toldIn(text).join(" "));
  return told.includes("partial knee") && !told.includes("full knee");
}

/**
 * Every question that is ready, in English, best first within its kind:
 * [{ id, kind, goal, source, about, asked, ask }].
 *
 * id     what an agent calls the line: "g1", "E07" or "hospital:knee-kneel", which does not say
 *        which hospital it is
 * goal   the goal it belongs to, or null
 * asked  false for a goal nobody was asked about
 *
 * :param told: what the visitor typed
 */
export function readyQuestions({ goals, cards, figures, finder, told }) {
  const name = (id) => finder.byId.get(id).name;
  const inEnglish = (line) => ({ ...line, ask: ownWords(line, "en") });
  const asked = goals.filter((goal) => goal.question);
  // "I will be helping at home" is a question of those who help, and not of somebody who has a helper.
  const helps = Boolean(finder.english && finder.openly?.askedFor(told)) || topicsIn(told).includes("looking after");
  const half = hasHalf(told);
  const isTheirs = ({ ask, situations, topics }) =>
    ask && (helps || !situations?.includes("carer")) && !(half && topics?.includes("full knee"));
  const fromCards = (desk, kind) =>
    shareOut(
      cards.filter((card) => card.desk === desk && isTheirs(card)),
      asked,
      finder,
      told,
    ).map(({ card, goal }) => ({
      id: card.ref,
      kind,
      goal,
      source: card.ref,
      about: card.title,
      asked: true,
      ask: card.ask,
    }));
  return [
    ...goals.map(({ id, quote, question }) =>
      inEnglish({
        id,
        kind: "goal",
        goal: id,
        source: question ? `count:${question}` : "words",
        about: quote ?? name(question),
        asked: question !== null,
      }),
    ),
    ...fromCards("evidence", "evidence"),
    ...figures.map(({ ref, question }) =>
      inEnglish({
        id: `hospital:${question}`,
        kind: "hospital",
        goal: asked.find((goal) => goal.question === question)?.id ?? null,
        source: ref,
        about: name(question),
        asked: true,
      }),
    ),
    ...fromCards("recovery", "weeks"),
  ];
}

/**
 * Splits the ready questions into { questions, more }: what goes on the sheet and what is left over.
 *
 * :param wishes: a Map from the id of a question to true or false, for what the visitor added
 *   or took off by hand
 */
export function pickQuestions(ready, goals, wishes = new Map()) {
  const rows = [...goals.map(({ id }) => id), null].map((goal) => {
    const row = [];
    for (const line of ready) if (line.goal === goal && wishes.get(line.id) !== false) row[PLACE[line.kind]] ??= line;
    return row;
  });
  // All goals get their first question before one gets a second. What belongs to no goal, such
  // as living alone, comes before the general advice for the first weeks.
  const inTurn = [0, 1, 2]
    .flatMap((place) => (place === 2 ? [rows.at(-1), ...rows.slice(0, -1)] : rows).map((row) => row[place]))
    .filter(Boolean);
  const chosen = new Set([...inTurn.slice(0, MOST), ...ready.filter(({ id }) => wishes.get(id))]);
  const byGoal = [...goals.map(({ id }) => id), null].flatMap((goal) => ready.filter((line) => line.goal === goal));
  return { questions: byGoal.filter((line) => chosen.has(line)), more: byGoal.filter((line) => !chosen.has(line)) };
}

const isSame = (one, other) => fold(one).text === fold(other).text;

// Something to ask, in the language of the sheet, and not the visitor's own words sent back.
function isQuestion(ask, { english, typed, line }) {
  const repeated = contentWords(ask).length > 0 && findExact(ask.replace(/[?？]\s*$/, ""), typed);
  const isTranslated = english || !(isEnglish(ask) || fold(ask).text.includes(fold(line.ask).text));
  return !repeated && isTranslated && /[?？؟;՞]/.test(ask);
}

// What any question to a surgeon may be made of. The rest of an AI's question has to come from the visitor or from
// its source. The sheet speaks in the visitor's name, and an AI could write there: "Why did you kill my mother?"
const ORDINARY = contentWords(`
  what which who whom whose when where why how much many long often soon far kind type sort way thing part make help start begin try learn practise practice
  exercise physiotherapy physiotherapist physio therapist advise advice recommend suggest think tell know show explain check look ask call number worry problem trouble
  happen expect realistic likely unlikely chance possible safe safely sure better best worse easier harder easy hard difficult difference change affect depend matter
  good right first next last day week month year time morning night early late later before after during until while once end home hospital surgeon operation surgery
  recovery recover heal pain hurt sore stiff swelling strong strength weak muscle leg foot joint knee hip replacement implant body age case else other special extra
  more less most least few little bit enough full fully partial normal usual usually avoid stop careful take give use aid equipment wait plan prepare ready back
  return activity movement move position weight support goal realistically improve reach manage alone cause reason some
`);
// Every question may have these, so they don't show what it is about.
const ANY = contentWords("knee hip joint operation surgery surgeon hospital replacement leg likely chance possible");
const ASKS =
  /^(?:(?:and|or|but|so|then|also|please)\s+)*(?:(?:if|once|when|after|before|until|as|since|for|at|in|on|with|given|by|to|from|about|of)\b|(?:what|which|who|whom|whose|where|why|how|will|would|can|could|should|shall|may|might|must|do|does|did|is|are|am|was|were|has|have|had)\b)/i;
const SAYS_NO = /\b(?:no|not|never|nothing|nobody|without)\b|n['’]t\b/i;

// Whether an AI's question is about what its source is about, and says nothing of the visitor that they never said:
// "I have stopped my tablets, is that all right?" In another language than English we have no list of ordinary words.
// There it has to have the subject of its source, no more.
function isAbout(ask, { line, own, english, typed, finder }) {
  const question = /^count:(.+)$/.exec(line.source)?.[1],
    names = question ? finder.byId.get(question)?.name : "";
  const source = [line.ask, line.about, own, names].filter(Boolean).join(" "),
    its = contentWords(source),
    theirs = contentWords(typed),
    words = contentWords(ask);
  const topics = topicsIn(source),
    { asked, unasked } = finder.readRequest(ask);
  const isOnIt =
    words.some((word) => hasWord(its, word) && !hasWord(ANY, word)) ||
    topicsIn(ask).some((topic) => topics.includes(topic)) ||
    asked.includes(question) ||
    (line.kind === "goal" && unasked.length > 0 && !question);
  if (!isOnIt || !english) return isOnIt;
  const isTheirs = (clause) =>
    contentWords(clause).every((word) => hasWord(theirs, word) || hasWord(its, word)) &&
    (!SAYS_NO.test(clause) || SAYS_NO.test(typed) || SAYS_NO.test(source));
  const clauses = ask
    .split(/[.!?;:,–—]+/)
    .map((clause) => clause.trim())
    .filter(Boolean);
  return (
    words.every((word) => hasWord(ORDINARY, word) || hasWord(its, word) || hasWord(theirs, word)) &&
    clauses.every((clause) => ASKS.test(clause) || isTheirs(clause))
  );
}

// "How did it go for people like her?" The page has said how it went across England. The surgeon is asked about their own hospital.
const ON_OTHERS = /\b(?:people|others|someone|somebody|anyone|women|men)\b/i;
const HERE =
  /\b(?:here|(?:at|in|of) (?:this|your) (?:\w+ )?(?:hospital|ward|unit|clinic|trust)|you(?:['’]ve| have| and your team)? (?:\w+ )?(?:operated|treated|operate|treat|see|saw|seen))\b/i;
const leavesOutHere = (ask, { kind }) => kind === "hospital" && ON_OTHERS.test(ask) && !HERE.test(ask);

// The language the sheet is in: the visitor's, unless they wanted another one. Small models give
// the wrong code, so what they wrote decides.
function languageFor({ language, questions }, theirs) {
  const code = /^[a-z]{2}(?![a-z])/i.exec(String(language ?? "").trim())?.[0].toLowerCase();
  const written = languageOf(questions.map((item) => item?.ask ?? "").join(" "))?.code;
  if (theirs) return written === code && code !== "en" ? (code ?? theirs) : theirs;
  return code ?? written ?? "en";
}

// An agent's text without references, or null when it holds a statistic.
function plain(text, { typed, guard }) {
  const parts = guard(text, { visitorText: typed });
  if (parts.some((part) => part.type === "struck")) return null;
  return parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("")
    .replace(/\s+([?.!,])/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();
}

// The line a source stands for: "g1", "E07", "[count:knee-kneel]", "hospital:knee-kneel".
function lineFor(raw, ready) {
  const source = String(raw ?? "")
    .trim()
    .replace(/^\[|\]$/g, "");
  const ref = readReference(source)?.ref;
  return (
    ready.find(({ id }) => id.toLowerCase() === source.toLowerCase()) ??
    ready.find((line) => ref && line.source === ref) ??
    null
  );
}

/** The sheet as it was written: an agent's words for the ready questions, and the visitor's wishes. */
export class Paper {
  #language = "en";
  #texts = new Map(); // id of a question > { ask, askEn }
  #byPage; // the ids of the wishes that nobody has tapped

  /** Takes a snapshot() back. */
  constructor({ language = "en", texts = [], wishes = [], byPage = [] } = {}) {
    this.#language = language;
    this.#texts = new Map(texts);
    /** The id of a question > whether the visitor wants it on the sheet. */
    this.wishes = new Map(wishes);
    this.#byPage = new Set(byPage);
  }

  snapshot() {
    return { language: this.#language, texts: [...this.#texts], wishes: [...this.wishes], byPage: [...this.#byPage] };
  }

  /**
   * :param byPage: the visitor has not tapped on this one. The page keeps it as it was when they tapped on another. What had
   *   room on the paper depends on their figures, so no agent may read that: see `tapped`
   */
  wish(id, wanted, { byPage = false } = {}) {
    if (!byPage) this.#byPage.delete(id);
    else if (!this.wishes.has(id)) this.#byPage.add(id);
    this.wishes.set(id, wanted);
  }

  /** Those of the wishes that the visitor has tapped. */
  get tapped() {
    return new Map([...this.wishes].filter(([id]) => !this.#byPage.has(id)));
  }

  /** The goals are other ones now, and an agent wrote about those before. What the visitor put on or took off stays. */
  unwrite() {
    this.#texts.clear();
  }

  /**
   * Takes what an agent wrote: { language, questions: [{ ask, ask_en, source }] }, one question
   * for each source and no statistic in it. In another language each has its English beside it.
   * A question that is not about its source is replaced by our own words for it.
   * Returns { accepted: [{ ask, askEn, source, goal }], refused: [{ ask, why }] }.
   *
   * :param ready: what readyQuestions gave
   * :param typed: everything the visitor typed
   * :param theirs: the code of the language they write in, or null while it is not known
   * :param guard: the function of shared/guard/guard.js
   * :param finder: the Words of the visit
   */
  write({ language, questions = [] }, ready, { typed, theirs = null, guard, finder }) {
    const items = Array.isArray(questions) ? questions : [questions];
    const code = languageFor({ language, questions: items }, theirs);
    const english = code === "en";
    const texts = new Map();
    const refused = [];
    for (const item of items) {
      const refuse = (why) => refused.push({ ask: String(item?.ask ?? "").slice(0, 80), why });
      const line = lineFor(item?.source, ready);
      if (!line) {
        refuse(`The source is not on the page. Use one of: ${ready.map(({ id }) => id).join(", ") || "none yet"}.`);
        continue;
      }
      let ask = plain(item?.ask ?? "", { typed, guard });
      // One question copied for two lines is wrong for one of them.
      const isCopy = ask && !isSame(ask, line.ask) && [...texts.values()].some((one) => isSame(ask, one.ask));
      const own = english ? line.ask : (ownWords(line, code) ?? ""),
        about = { line, typed, finder };
      const inEnglish = english ? null : plain(item?.ask_en ?? "", { typed, guard });
      const isGoodEnglish = Boolean(inEnglish) && isAbout(inEnglish, { ...about, english: true });
      // Where we have no words of ours for a card, its English shows what the question is about. Without that it stands
      // unless it is about something else: honest questions in nine languages have words that we don't know.
      const isUnread = () => !inEnglish && !topicsIn(ask).length && !finder.readRequest(ask).asked.length;
      const fits = () => isAbout(ask, { ...about, own, english }) || (!own && (isGoodEnglish || isUnread()));
      const isOurs = () =>
        isCopy || !isQuestion(ask, { english, typed, line }) || !fits() || (english && leavesOutHere(ask, line));
      if (ask && !isSame(ask, own) && isOurs()) ask = own;
      const askEn = english ? ask : isGoodEnglish ? inEnglish : line.ask;
      if (ask === null) refuse("Leave out numbers and shares.");
      else if (!ask) refuse("Write a question for the surgeon in the visitor's language, not what the visitor said.");
      else if (ask.length > 300) refuse("Keep it to one sentence.");
      else if (texts.has(line.id)) refuse("There is a question for this source already.");
      else texts.set(line.id, { ask, askEn });
    }
    if (texts.size) {
      this.#texts = new Map([...(code === this.#language ? this.#texts : []), ...texts]);
      this.#language = code;
    }
    return {
      accepted: ready
        .filter(({ id }) => texts.has(id))
        .map(({ id, source, goal }) => ({ ...texts.get(id), source, goal })),
      refused,
    };
  }

  /**
   * The sheet for the questions that are ready now. In another language, a card's question that
   * nobody has put into it yet waits in `more`. What nobody was asked about is on the sheet all
   * the same, because only the surgeon can answer it.
   *
   * :param spoken: the language of the page (ui/translate.js), which has our cards' questions in it,
   *   or null for English
   */
  layOut(ready, goals, spoken = null) {
    if (!this.#texts.size) this.#language = spoken?.code ?? "en";
    const own = (line) =>
      ownWords(line, this.#language) ?? (this.#language === spoken?.code ? (spoken.sentences[line.ask] ?? null) : null);
    const canStand = (line) =>
      this.#language === "en" ||
      this.#texts.has(line.id) ||
      !line.asked ||
      own(line) !== null ||
      this.wishes.get(line.id) === true;
    const said = (line) => {
      const { id, kind, goal, source, ask } = line;
      return { id, kind, goal, source, ask: own(line) ?? ask, askEn: ask, ...this.#texts.get(id) };
    };
    const { questions } = pickQuestions(ready.filter(canStand), goals, this.wishes);
    const best = pickQuestions(ready, goals, this.wishes);
    return {
      language: this.#language,
      by: this.#texts.size ? "agent" : "page",
      questions: questions.map(said),
      more: [...best.questions, ...best.more].filter((line) => !questions.includes(line)).map(said),
    };
  }
}
