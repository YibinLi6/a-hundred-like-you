// What the sheet for the appointment says, from top to bottom. `paper.js` draws it, and `take.js`
// writes the same as plain text.

import { PERIOD, sayAnswer, sayChange } from "../../count/say.js";
import { forEveryone } from "./facts.js";
import { asMe, fromMe, lower, SAY, short, wentWrong } from "./wording.js";

/** The id of the one question that is the page's own: it is about what went wrong for some. */
export const RISKS = "risks";
/** The answer that says somebody has no pain now. */
const NO_PAIN = "4";

const today = () => new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const together = (...sentences) => sentences.filter(Boolean).join(" ");

/** The goals on the sheet. Those without a number come last. */
const goalsOf = (visit) => visit.goals.filter(({ state }) => state !== "dropped").sort((one, other) => (one.question === null) - (other.question === null));

/** How it went for people like the visitor, or like whom they ask for, whatever the switch on the stage shows. */
function figure(visit, question, whose) {
  const answer = visit.shown(question.id)?.answer;
  if (!answer?.everyone.people) return null;
  const mine = sayAnswer(question, answer), group = answer.steps[answer.chosen] ?? answer.everyone;
  const all = answer.chosen === "everyone" ? "" : mine.close || `Of everyone, it was ${sayAnswer(question, { ...answer, chosen: "everyone" }).number}.`;
  const change = question.id.endsWith("-pain") && answer.about.now !== NO_PAIN ? sayChange(question, visit.count.change(question.id, answer.about)) : "";
  return {
    counted: Math.round(group.share * 100),
    partly: mine.partly,
    of: asMe(`${mine.number} ${mine.of}`, whose),
    did: together(`${mine.did}.`, ...mine.others.map(({ text }) => text)),
    change,
    range: together(`Give or take: ${Math.floor(group.low * 100)} to ${Math.ceil(group.high * 100)}.`, all),
    // What became of those who could do it already is said above. Here it is enough that the visitor can.
    from: asMe(together(mine.from, mine.still.split(/(?<=\.) /)[0]), whose),
    note: mine.note,
  };
}

/** What a question is about, when it belongs to no goal with a number. */
const LOOSE = { [RISKS]: "What can go wrong", weeks: "The first weeks", hospital: "This hospital" };

/**
 * Every question there is to ask, in the order of the sheet:
 * [{ id, ids, kind, on, goals, topic, ask, askEn, card }]. `on` says whether the visit wants it on the
 * sheet. Goals with the very same question share it, so `ids` can be several. `whose` says for whom the
 * sheet is, as page.whose does: "mum", or null.
 */
export function linesOf(visit, whose) {
  const goals = goalsOf(visit), { questions, more } = visit.sheet, lines = [];
  for (const one of [...questions, ...more]) {
    const { id, kind, goal, source } = one, on = questions.includes(one);
    const askEn = fromMe(one.askEn, whose), ask = one.ask === one.askEn ? askEn : one.ask;
    const same = kind === "goal" && lines.find((line) => line.kind === kind && line.ask === ask && line.on === on);
    if (same) {
      same.ids.push(id);
      same.goals.push(goal);
    } else lines.push({ id, ids: [id], kind, on, goals: goal ? [goal] : [], ask, askEn, card: visit.cards.find(({ ref }) => ref === source) ?? null });
  }
  const wish = new Map(visit.snapshot().sheet.wishes).get(RISKS);
  lines.push({ id: RISKS, ids: [RISKS], kind: RISKS, on: wish !== false, goals: [], ask: fromMe(SAY.risks, whose), askEn: fromMe(SAY.risks, whose), card: null });

  const nameOf = (id) => {
    const { question } = goals.find((goal) => goal.id === id);
    return question && short(visit.questions.get(question));
  };
  for (const line of lines) {
    const names = line.goals.map(nameOf).filter(Boolean);
    line.topic = names.length > 2 ? "All of these" : names.length > 0 ? capital(names.join(", ")) : LOOSE[line.kind] ?? "Also";
  }
  // First what is about the goals themselves, then what belongs to each, then the rest.
  const place = ({ kind, goals: [first] }) => (kind === "goal" ? 0 : first ? 1 + goals.findIndex(({ id }) => id === first) : kind === RISKS ? 90 : 91);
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
const advice = ({ card }) => card.says.match(/^.*?[.?](?=\s|$)/s)[0];

/** Where questions and advice come from, as one line, or "". */
export function sources(lines) {
  const names = lines.filter(({ card }) => card).map(({ card }) => [card.source, card.year].filter(Boolean).join(", "));
  return names.length > 0 ? `Questions and advice from: ${[...new Set(names)].join("; ")}.` : "";
}

/**
 * :param lines: the questions on the sheet, from linesOf()
 * :param known: what facts() gave, or null while it is not there
 * :param pain: how people's pain changed, from count.change(), or null
 * :param note: a line that has to stand above everything else
 * :param whose: for whom it is: "mum", or null for the visitor
 */
export function saySheet(visit, { lines, known = null, pain = null, note = "", whose = null }) {
  const { joint } = visit, goals = goalsOf(visit), asked = goals.filter(({ question }) => question).map(({ question }) => visit.questions.get(question));
  const figures = new Map(asked.map((question) => [question.id, figure(visit, question, whose)]));
  const counted = [...figures.values()].filter(Boolean);
  const all = known && joint && forEveryone(known, joint);
  const advised = withAdvice(lines);
  return {
    note,
    title: fromMe("For my appointment", whose),
    about: `About a new ${joint ?? "joint"}`,
    date: today(),
    gist: fromMe(counted.length > 0 ? "What matters to me, and how it went for others after about six months" : "What matters to me", whose),
    goals: goals.map(({ quote, question }) => ({ quote, name: quote ?? visit.questions.get(question).name, figure: figures.get(question) ?? null, asked: Boolean(question) })),
    everyone: all && {
      title: `Everyone with a new ${joint}`,
      pain: pain ? sayChange(visit.questions.get(`${joint}-pain`), pain) : "",
      wrong: all.wrong.map(({ id, count }) => ({ count, what: lower(wentWrong(id)) })),
    },
    asks: lines.map((line) => ({ ...line, advice: line === advised ? advice(line) : "" })),
    forecast: fromMe(SAY.forecast, whose),
    source: counted.length > 0 ? `Counted from answers NHS England publishes about first operations ${PERIOD}. Only people who answered both times are in it.` : "",
    sources: sources(lines),
    made: `Made with A Hundred Like You, ${location.host}.`,
  };
}
