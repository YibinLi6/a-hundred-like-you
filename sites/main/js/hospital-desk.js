// What the guide asks a hospital's desk, and which desk that is. Code words the request, from
// the question the visitor means: a small model asks "How did it go?" and gets no answer.

import { inShort } from "../agents/match-goals.js";
import { joined, sentencesOf } from "../agents/caption.js";
import { namesAGroup } from "../agents/named-groups.js";
import { fold } from "../agents/quotes.js";

const LONGEST_REQUEST = 140; // characters, as in shared/agents/step-tools.js
const NEW_JOINT = { knee: "a new knee", hip: "a new hip" };
const ABOUT_ALL = "How did it go overall for people operated on here, about six months after the operation?";

const latestWords = (visit) => visit.words.at(-1) ?? "";

/** The place the visitor's last words name, such as "Epsom", or null. */
export const placeNamed = (visit) => visit.partners?.placeIn?.(latestWords(visit)) ?? null;

// "How did walking go there?" is about the hospital they picked.
const THERE =
  /\b(?:there|alli|alla|la bas|dort|li|la|tam|acolo|orada)$|在那[里裡儿邊边]|^(?:那么?)?那[里裡儿邊边]的|那[里裡儿邊边]$/;
const NOT_THERE = /\b(?:get|gets|getting|got|in|down|up|under|back|round) there$/; // "How many get there?"
const HURTS = ["pain", "sudden", "wound"]; // "How many still have pain there?" is about a knee
/** Whether words speak of the hospital that the visitor has picked as "there". */
export const meansThere = ({ hospital }, words) => Boolean(hospital) && THERE.test(fold(words).text);

const LIVES =
  /\b(?:live|lives|living|vivo|vive|vivimos|habit(?:e|o|a|ons|ent)|vis|vit|wohn(?:e|t|en)|lebe|lebt|moro|mora|moramos|mieszka\w*|locui\w*|oturuyor\w*|yasiyor\w*)\b|住在/;
/**
 * Whether "How did people get on?" is about a place that the last message names. Beside a wish, where they live is only
 * something they tell, as long as nobody says "there": "I live in York and want to kneel. How did people get on?"
 */
export function meansThePlace(visit, words) {
  const { finder, partners } = visit,
    message = latestWords(visit);
  if (!finder.wordsFor("wish", message) || THERE.test(fold(words).text)) return placeNamed(visit) !== null;
  const others = sentencesOf(message).filter((one) => !LIVES.test(fold(one).text));
  return (partners?.placeIn?.(others.join(" ")) ?? null) !== null;
}

/** Whether a question is about the people of one hospital: it names one, or says "there". "Will I walk there?" is about them. */
export function isAboutAHospital(visit, question) {
  const { finder, partners } = visit;
  if (partners?.placeIn?.(question)) return true;
  if (!meansThere(visit, question) || NOT_THERE.test(fold(question).text)) return false;
  const { how, things = [] } = finder.asksForAFigure(question) ?? {};
  return !["willI", "canI"].includes(how) && !things.some((thing) => HURTS.includes(thing));
}

/**
 * Whether words ask for a figure of one hospital, which they name in the same sentence: "How many could kneel at Wigan?" "And
 * for women like me at Wigan?" But "I live in York. How many could kneel?" is about everyone.
 */
export function asksAtAPlace(visit, words) {
  const { finder, comparison } = visit;
  const forAFigure = (one) =>
    finder.asksForAFigure(one) ||
    comparison?.asked(one) ||
    ["went", "worse", "alike", "chances"].some((kind) => finder.asks(kind, one));
  return finder.asking(words).some((one) => isAboutAHospital(visit, one) && forAFigure(one));
}

/**
 * What the page says of a figure from a hospital's desk, as Visit.showHospital returned it. "And for women at Wigan?" No desk
 * tells that, and the figure must not look as if it did. learnGroups() has to have read the words before.
 *
 * :param say: our sentences in the visitor's language
 */
export function sayOfAHospital(visit, words, say, figure) {
  const { finder, questions, comparison } = visit;
  const isOnSomeThere = (one) => (finder.asks("hospital", one) || isAboutAHospital(visit, one)) && namesAGroup(one);
  const isAboutSome =
    finder.asks("alike", words) || comparison?.asked(words)?.by || finder.asking(words).some(isOnSomeThere);
  return joined([
    say.atHospital(questions.get(figure.question), figure),
    figure.ok && figure.figure && isAboutSome ? say.everybodyThere : "",
  ]);
}

/** What the visitor wrote that may be their hospital, the last mention first. */
export function hospitalHint(visit, { notMeant = new Set() } = {}) {
  const place =
    [...visit.words]
      .reverse()
      .map((words) => visit.partners?.placeIn?.(words))
      .find(Boolean) ?? "";
  const named = place ? visit.partners.named(place) : [];
  return named.length && named.every(({ code }) => notMeant.has(code)) ? "" : place;
}

/**
 * What to ask there: { asked: id } or { unasked: "dancing" }. It is what the visitor's own words
 * name, or the agent's request, or what is on the page.
 */
export function questionForHospital(visit, request = "") {
  const { finder, joint } = visit;
  for (const words of [latestWords(visit), request]) {
    const { asked, unasked } = finder.readRequest(words, joint ?? undefined);
    if (asked.length) return { asked: asked[0] };
    if (unasked.length) return { unasked: unasked[0].topic };
  }
  const open = visit.goals.find((goal) => goal.question && goal.state !== "dropped");
  const onStage = visit.scene === "answer" ? visit.question : null;
  return { asked: onStage ?? open?.question ?? (joint && `${joint}-better`) };
}

// "How did "dancing" go for people operated on here, about six months after a new hip?"
function requestNamed(goal, joint) {
  const rest = `go for people operated on here, about six months after ${NEW_JOINT[joint] ?? "the operation"}?`;
  const room = LONGEST_REQUEST - `How did "" ${rest}`.length;
  return `How did "${goal.length > room ? `${goal.slice(0, room - 1).trimEnd()}…` : goal}" ${rest}`;
}

function requestAbout(question) {
  const { kind, joint, name } = question;
  const long = `How many people operated on here ${inShort(question)}, ${kind === "worry" ? "asked " : ""}about six months after ${NEW_JOINT[joint]}?`;
  return long.length <= LONGEST_REQUEST ? long : requestNamed(name, joint);
}

/** The request to a hospital's desk, in the catalogue's words. The visitor reads it before it goes. */
export function requestForHospital(visit, request) {
  const { asked, unasked } = questionForHospital(visit, request);
  if (asked) return requestAbout(visit.questions.get(asked));
  return unasked ? requestNamed(unasked, visit.joint) : ABOUT_ALL;
}

/**
 * The hospital to ask about: the one the visitor picked, or the only one that fits what they wrote.
 * Null when the page has to ask which one.
 *
 * :param asked: true right after the visitor was asked for it
 * :param notMeant: a Set of the codes of hospitals they said they did not mean
 */
export function hospitalMeant(visit, { asked = false, notMeant = new Set() } = {}) {
  const { hospital, partners, words } = visit;
  const isNamedNow = placeNamed(visit) !== null;
  if (hospital && (asked || !isNamedNow || partners.fits(hospital.code, latestWords(visit)))) return hospital;
  const text = isNamedNow ? latestWords(visit) : words.findLast((one) => partners?.placeIn?.(one));
  const named = text && !asked ? partners.named(text).filter(({ code }) => !notMeant.has(code)) : [];
  return named.length === 1 ? named[0] : null;
}

/** Whose desk the guide asks in this visit, and what has come of it. */
export class HospitalAsked {
  #visit;
  #guessed = null; // the code of the hospital that only their words named so far
  #notMeant = new Set(); // hospitals they said they did not mean
  /** The codes of the hospitals whose desks the guide has asked. */
  askedAt = new Set();

  constructor(visit) {
    this.#visit = visit;
  }

  get hint() {
    return hospitalHint(this.#visit, { notMeant: this.#notMeant });
  }

  isGuess = (code) => code === this.#guessed;

  /**
   * The address of the desk for the hospital they mean, or null when the page has to ask for it. If only their words name
   * it, the page shows it as their hospital from then on.
   */
  address({ asked }) {
    const meant = hospitalMeant(this.#visit, { asked, notMeant: this.#notMeant });
    if (!meant) return null;
    if (asked) this.#guessed = null;
    if (meant.code !== this.#visit.hospital?.code) {
      this.#visit.setHospital(meant.code);
      this.#guessed = meant.code;
    }
    return this.#visit.partners.deskNetwork(meant);
  }

  /** What came of a request. A hospital that was only guessed is the right one when they send something there. */
  settle({ site: { code }, declined, another }) {
    if (!declined) this.askedAt.add(code);
    if (another) {
      this.#notMeant.add(code);
      this.#visit.setHospital(null);
    }
    if (another || !declined) this.#guessed = null;
  }

  /** The message that named it counts as not said. `before` is the hospital from before that. */
  takeBack(before) {
    const visit = this.#visit,
      isGuess = visit.hospital?.code === this.#guessed;
    if (isGuess && this.#guessed !== before?.code) visit.setHospital(before?.code ?? null);
  }
}
