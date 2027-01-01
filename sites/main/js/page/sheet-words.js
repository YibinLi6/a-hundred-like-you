// What the sheet for the appointment says, from top to bottom. `paper.js` draws it, and `take.js`
// writes the same as plain text.

import { cardFor } from "../../agents/cards.js";
import { PERIOD, sayAnswer, sayChange } from "../../count/sentences.js";
import { canSay, capital, inEnglish, moment, ours, SPACE, spokenNow, t, together } from "../../ui/translate.js";
import { forEveryone } from "./facts.js";
import { aboutOnePoint } from "./notes.js";
import { onPaper, sayGone } from "./studies-words.js";
import { asMe, fromMe, lower, onlyClosest, SAY, short, wentWrong } from "./wording.js";

/** The id of the one question that is the page's own: it is about what went wrong for some. */
export const RISKS = "risks";
/** The answer that says somebody has no pain now. */
export const NO_PAIN = "4";

/** The goals on the sheet. Those without a number come last. */
const goalsOf = (visit) =>
  visit.goals
    .filter(({ state }) => state !== "dropped")
    .sort((one, other) => (one.question === null) - (other.question === null));

/** How many had less pain than before, and how many had more. False when nobody said. */
function changeOf(question, change) {
  const said = sayChange(question, change);
  return said.length > 0 && together(...said);
}

/** How it went for people like the visitor, or like whom they ask for, whatever the switch on the stage shows. */
export function figure(visit, question, whose) {
  const answer = visit.shown(question.id)?.answer;
  if (!answer?.everyone.people) return null;
  const mine = sayAnswer(question, answer),
    group = answer.steps[answer.chosen] ?? answer.everyone;
  const all =
    answer.chosen === "everyone"
      ? ""
      : mine.close || t`Everyone: ${sayAnswer(question, { ...answer, chosen: "everyone" }).number}.`;
  const hadPain = question.id.endsWith("-pain") && answer.about.now !== NO_PAIN;
  return {
    counted: Math.round(group.share * 100),
    partly: mine.partly,
    of: asMe(mine.among, whose),
    did: together(t`${mine.did}.`, ...mine.others.map(({ text }) => text)),
    change: hadPain && changeOf(question, visit.count.change(question.id, answer.about)),
    range: together(
      t`Give or take a few: ${Math.floor(group.low * 100)} to ${Math.ceil(group.high * 100)} of 100.`,
      all,
    ),
    // What became of those who could do it already is said above. Here it is enough that the visitor can.
    from: asMe(together(mine.from, mine.already), whose),
    note: aboutOnePoint(question) ? "" : mine.note, // the range beside it is wider than that, and the page says it
  };
}

/** What a question is about, when it belongs to no goal with a number. */
const LOOSE = { [RISKS]: t`What can go wrong`, weeks: t`The first weeks`, hospital: t`This hospital` };
/** What the page says of the new joint, or of one that nobody has named yet. */
const ABOUT = { knee: t`About a new knee`, hip: t`About a new hip` };
const EVERYONE = { knee: t`Everyone with a new knee`, hip: t`Everyone with a new hip` };

/**
 * Every question there is to ask, in the order of the sheet:
 * [{ id, ids, kind, on, goals, topic, ask, askEn, lang, card }]. `on` says whether the visit wants it on
 * the sheet, and `lang` what language `ask` is in. Goals with the very same question share it, so `ids`
 * can be several. `whose` says for whom the sheet is, as page.whose does: "mum", or null.
 */
export function linesOf(visit, whose) {
  const goals = goalsOf(visit),
    { questions, more, language } = visit.sheet,
    { code } = spokenNow(),
    lines = [];
  for (const one of [...questions, ...more]) {
    const { id, kind, goal, source } = one,
      on = questions.includes(one),
      isEnglish = one.ask === one.askEn;
    const askEn = inEnglish(fromMe(one.askEn, whose)),
      ask = isEnglish ? askEn : language === code ? String(fromMe(ours(one.ask), whose)) : one.ask;
    const card = visit.cards.find(({ ref }) => ref === source);
    const same = kind === "goal" && lines.find((line) => line.kind === kind && line.ask === ask && line.on === on);
    if (same) {
      same.ids.push(id);
      same.goals.push(goal);
    } else
      lines.push({
        id,
        ids: [id],
        kind,
        on,
        goals: goal ? [goal] : [],
        ask,
        askEn,
        lang: isEnglish ? "en" : language,
        card: card ? cardFor(card, visit.joint) : null,
      });
  }
  const wish = new Map(visit.snapshot().sheet.wishes).get(RISKS),
    risks = fromMe(SAY.risks, whose);
  lines.push({
    id: RISKS,
    ids: [RISKS],
    kind: RISKS,
    on: wish !== false,
    goals: [],
    ask: String(risks),
    askEn: inEnglish(risks),
    lang: code,
    card: null,
  });

  const nameOf = (id) => {
    const { question } = goals.find((goal) => goal.id === id);
    return question && short(visit.questions.get(question));
  };
  for (const line of lines) {
    const names = line.goals.map(nameOf).filter(Boolean);
    line.topic =
      names.length > 2
        ? t`All of these`
        : names.length > 0
          ? capital(names.reduce((all, name) => t`${all}, ${name}`))
          : (LOOSE[line.kind] ?? t`Also`);
  }
  // First what is about the goals themselves, then what belongs to each, then the rest.
  const place = ({ kind, goals: [first] }) =>
    kind === "goal" ? 0 : first ? 1 + goals.findIndex(({ id }) => id === first) : kind === RISKS ? 90 : 91;
  return lines.sort((one, other) => place(one) - place(other));
}

/**
 * The first sentence of the recovery desk's advice, for one question of those on the sheet: the one that
 * is about how the visitor lives, or else the first.
 */
export function withAdvice(lines) {
  const theirs = lines.filter(({ kind, card }) => kind === "weeks" && card?.says);
  return theirs.find(({ goals }) => goals.length === 0) ?? theirs[0] ?? null;
}
/** Without a translation it would be of no use to somebody who reads another language. */
function advice({ card }) {
  const [first] = card.says.match(/^.*?[.?](?=\s|$)/s);
  return canSay(first) ? t(first) : "";
}

/**
 * Who wrote the questions that came with a card, and from what, as one line, or "". The paper has no room for one more line:
 * with a longer sentence here one of the questions would have to wait.
 */
function sources(lines) {
  const names = lines.filter(({ card }) => card).map(({ card }) => [card.source, card.year].filter(Boolean).join(", "));
  return names.length > 0 ? t`Questions by an AI, from: ${[...new Set(names)].join("; ")}.` : "";
}

/** The cards behind some questions. */
export const cardsOf = (lines) => lines.map(({ card }) => card).filter(Boolean);
/** What the paper says of where these questions come from: { sources, looked }. When one of them goes, it is something else. */
export const fromWhere = (visit, lines) => ({ sources: sources(lines), looked: onPaper(visit, cardsOf(lines)) });

/**
 * :param lines: the questions on the sheet, from linesOf()
 * :param known: what facts() gave, or null while it is not there
 * :param pain: how people's pain changed, from count.change(), or null
 * :param whose: for whom it is: "mum", or null for the visitor
 */
export function saySheet(visit, { lines, known = null, pain = null, whose = null }) {
  const { joint } = visit,
    goals = goalsOf(visit),
    asked = goals.filter(({ question }) => question).map(({ question }) => visit.questions.get(question));
  const figures = new Map(asked.map((question) => [question.id, figure(visit, question, whose)]));
  const counted = [...figures.values()].filter(Boolean);
  const all = known && joint && forEveryone(known, joint);
  const advised = withAdvice(lines);
  return {
    space: SPACE, // what the paper puts between two of these sentences
    title: fromMe(t`For my appointment`, whose),
    about: ABOUT[joint] ?? t`About a new joint`,
    date: moment(new Date(), { day: "numeric", month: "long", year: "numeric" }),
    gist: fromMe(
      counted.length > 0
        ? t`What matters to me, and how it went for others after about six months`
        : t`What matters to me`,
      whose,
    ),
    goals: goals.map(({ quote, question }) => {
      const name = question && t(visit.questions.get(question).name);
      return {
        quote: quote && t`“${quote}”`,
        name,
        title: quote ? "" : name,
        figure: figures.get(question) ?? null,
        closest: (question && onlyClosest(visit.standsFor(question))?.paper) ?? "",
        uncounted: question ? "" : t`Nobody has counted this, so I am asking you.`,
      };
    }),
    everyone: all && {
      title: EVERYONE[joint],
      pain: pain && changeOf(visit.questions.get(`${joint}-pain`), pain),
      some: t`What people said went wrong, of 100 (one person can have several):`,
      aside: t`It can be something small or something serious. Ask the surgeon which of these matter most.`,
      wrong: all.wrong.map(({ id, count }) => ({ count, what: lower(wentWrong(id)) })),
    },
    toAsk: t`What I want to ask`,
    asks: lines.map((line) => ({ ...line, advice: line === advised ? advice(line) : "" })),
    forecast: fromMe(SAY.forecast, whose),
    key:
      counted.length === 0
        ? ""
        : counted.some(({ partly }) => partly > 0)
          ? t`In the drawings, black is the first number, grey the next, and empty the rest.`
          : t`In the drawings, black is the first number, and empty the rest.`,
    source:
      counted.length > 0
        ? t`Counted from answers NHS England publishes about first operations ${PERIOD}. Only people who answered both times are in it.`
        : "",
    gone: visit.withdrawnBehind(visit.takenOff).map(sayGone),
    ...fromWhere(visit, lines),
    made: t`Made with A Hundred Like You, ${location.host}.`,
  };
}

/** The same sheet in English, for the surgeon of somebody who reads another language. It has the name of a goal beside the visitor's own words. */
export const forSurgeon = (says) =>
  inEnglish({
    ...says,
    goals: says.goals.map((goal) => ({ ...goal, title: goal.name ?? "", lang: spokenNow().code })),
    asks: says.asks.map((one) => ({ ...one, ask: one.askEn, lang: "en", advice: "" })),
  });
