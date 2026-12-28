// What a question to this desk is about, as far as its words tell: one thing that people were asked,
// how it went as a whole, or whether the hospital is any good. No figure here answers that last one.

import { contentWords, fold } from "../agents/quotes.js";
import { isLeftOut } from "./figures.js";

const JOINTS = ["knee", "hip"];

// What a question about the hospital as a whole is made of: "How did it go for people here?"
const IN_GENERAL = new Set(
  contentWords(`
  how what which who when where why many much good well better best worse worst badly bad fine success successful overall general generally whole
  people patients person others everyone everybody anyone anybody someone women men things thing turn turned out went going goes happen happened feel felt say said report reported
  get gets got getting satisfied happy pleased disappointed unhappy improve improved improvement quality life
  operation operations operated surgery surgeries replacement replacements replaced joint joints knee knees hip hips hospital hospitals desk desks nhs trust
  result results outcome outcomes experience experiences figure figures data answer answers question questions tell show compare
  six months month year years later afterwards since after before about percentage percent proportion share
`),
);
const DISAPPOINTED = /\b(?:disappointed|unhappy)\b/i;

// Asking whether the hospital, its care or its surgeons are good. The first list is for English,
// where Words has too many ways to ask how it went.
const JUDGES =
  /\b(good|bad|better|best|worse|worst|safe|safer|safest|lower|lowest|higher|highest|fewest|least|below|above|excellent|quality|reputation|recommend\w*|trustworthy|skilled|experienced|competent|rated|ranked|known for|(can|could|should|do) (i|we|you) trust|(would|should) (i|we|you) (go|choose|pick))\b/;
const THE_CARE =
  /\b(hospital\w*|clinics?|surgeons?|doctors?|consultants?|nurses?|staff|care|hopita\w*|cliniqu\w*|clinica\w*|krankenh\w*|klinik\w*|ospedal\w*|szpital\w*|spital\w*|hastane\w*|cirujan\w*|chirurg\w*|cirurgi(?:ao|oes)|cerrah\w*|arzt|arzte|lekarz\w*|doktor\w*)\b|医院|醫院|医生|醫生|外科/;
const HOW_IT_WENT = /\b(people|patients|results?)\b/;

/** "knee", "hip" or undefined: the joint that a text is about, or the one that somebody named besides. */
export const jointIn = ({ words, joint }, text) => words.jointIn(text) ?? joint;

/**
 * Whether a text asks how it went as a whole, because it is made of nothing but words for that.
 *
 * :param mayHave: (word) => whether another word may be in it, too
 */
export function isGeneral(text, { name }, mayHave = () => false) {
  const here = new Set(contentWords(name)),
    words = contentWords(text);
  return words.length > 0 && words.every((word) => IN_GENERAL.has(word) || here.has(word) || mayHave(word));
}

/**
 * Whether somebody asks for a verdict on a hospital or on those who work there. Nobody gets one here.
 *
 * :param desk: with `hospitals`, if it knows the names of the others: see hospitals.js
 */
export function asksForVerdict({ words, hospitals }, text) {
  const { text: folded } = fold(text);
  if (HOW_IT_WENT.test(folded) || !(THE_CARE.test(folded) || hospitals?.named(text).length)) return false;
  return JUDGES.test(folded) || (!words.english && words.asks("worse", text));
}

/** The ids of questions in the order in which this desk has something to say to them: a figure, too few answers, answers left out. */
const bestFirst = (desk, ids) => {
  const rank = (id) => (desk.figures[id] ? 0 : isLeftOut(desk, id) ? 2 : 1);
  return [...ids].sort((one, other) => rank(one) - rank(other));
};

/** The questions that ask how it went as a whole: those of one joint, or one for each. */
export function overallOf(desk, joint) {
  const overall = (one) =>
    bestFirst(
      desk,
      desk.catalogue.questions.filter(({ kind, joint: its }) => kind === "overall" && its === one).map(({ id }) => id),
    );
  return joint
    ? overall(joint)
    : bestFirst(
        desk,
        JOINTS.map((one) => overall(one)[0]),
      );
}

/**
 * What a request is about: { ids, asked }. asked is false when nobody was asked about it. Then ids
 * has the closest question there is, or nothing when none comes close.
 *
 * :param desk: what openOutcome returned, with its words
 * :param joint: "knee", "hip" or undefined
 */
export function questionsFor(desk, about, joint = jointIn(desk, about)) {
  // This is how our main page asks: "How many people operated on here could kneel down and ..., after a new knee?"
  const ours = desk.catalogue.questions.find((question) => about.includes(question.can) && question.joint === joint);
  if (ours) return { ids: [ours.id], asked: true };
  const { words } = desk,
    { asked, unasked } = words.readRequest(about, joint);
  // "Is keyhole surgery better?" has a word for how it went overall, but is about something else.
  const isElse = words.english && !isGeneral(about, desk) && asked.every((id) => words.byId.get(id).kind === "overall");
  if (asked.length && !isElse) return { ids: bestFirst(desk, asked).slice(0, 2), asked: true };
  if (unasked.length) return { ids: unasked.flatMap(({ closest }) => closest).slice(0, 1), asked: false };
  if (!isGeneral(about, desk)) return { ids: [], asked: false };
  const ids = overallOf(desk, joint);
  return { ids: DISAPPOINTED.test(about) ? ids.map((id) => id.replace("-better", "-result")) : ids, asked: true };
}

/** Whether somebody asks how many were worse off, or not happy with it. */
export const isDisappointed = (text) => DISAPPOINTED.test(text) || /\bwors/i.test(text);

/** Whether somebody asks how people felt about it: "Did many feel better?" But not "Is 28 good or bad?" */
export const asksHowTheyFelt = (text, desk) =>
  /\b(?:better|happy|pleased|satisfied)\b/i.test(text) && !/\d/.test(text) && isGeneral(text, desk);

/** Whether a text asks about the people operated on here, as far as its words tell. */
export function asksAboutPeople(desk, text) {
  const { ids, asked } = questionsFor(desk, text);
  return (asked || ids.length > 0) && !asksForVerdict(desk, text);
}
