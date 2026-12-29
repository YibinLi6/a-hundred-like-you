// What the guide asks a hospital's desk, and which desk that is. Code words the request, from
// the question the visitor means: a small model asks "How did it go?" and gets no answer.

import { inShort } from "../agents/match-goals.js";
import { joined, sentencesOf } from "../agents/caption.js";
import { namesAGroup } from "../agents/named-groups.js";
import { topicsIn, TROUBLES } from "../agents/topics.js";

const LONGEST_REQUEST = 140; // characters, as in shared/agents/step-tools.js
const NEW_JOINT = { knee: "a new knee", hip: "a new hip" };
const ABOUT_ALL = "How did it go overall for people operated on here, about six months after the operation?";

const latestWords = (visit) => visit.words.at(-1) ?? "";

/** The place the visitor's last words name, such as "Epsom", or null. */
export const placeNamed = (visit) => visit.partners?.placeIn?.(latestWords(visit)) ?? null;

// "How many still have pain there?" is about a knee.
const HURTS = ["pain", "sudden", "wound"];
/** Whether words speak of the hospital that the visitor has picked as "there". "Will I walk there?" is about a place to go to. */
function meansThere({ hospital, finder }, words) {
  if (!hospital || !finder.saysThere(words)) return false;
  const { how } = finder.asksForAFigure(words) ?? {},
    { things } = finder.named(words);
  return (
    !["willI", "canI"].includes(how) &&
    !things.some((thing) => HURTS.includes(thing)) &&
    !topicsIn(words).some((topic) => TROUBLES.includes(topic))
  );
}

/**
 * Whether "How did people get on?" is about a place that the last message names. Beside a wish, where they live is only
 * something they tell, as long as nobody says "there": "I live in York and want to kneel. How did people get on?"
 */
function meansThePlace(visit, words) {
  const { finder, partners } = visit,
    message = latestWords(visit),
    all = sentencesOf(message);
  const isAWish =
    finder.wordsFor("wish", message) || ["knee", "hip"].some((one) => finder.match(message, one).goals.length);
  if (finder.saysThere(words) || (!isAWish && all.length > 1)) return placeNamed(visit) !== null;
  const others = all.filter((one) => !finder.wordsFor("lives", one));
  return (partners?.placeIn?.(others.join(" ")) ?? null) !== null;
}

/** The sentences that ask, or all when none looks like a question: "of 100 women how many knelt there after six months" */
export const askingIn = (finder, words) => {
  const asking = finder.asking(words);
  return asking.length ? asking : sentencesOf(words);
};

/** Whether a question is about the people of one hospital: it names one, or says "there". */
export function isAboutAHospital(visit, question) {
  const { finder, partners, hospital } = visit;
  const isNamed = partners?.placeIn?.(question) || (hospital && partners?.mentions?.(hospital.code, question));
  if (isNamed && (!finder.wordsFor("lives", question) || finder.saysThere(question))) return true;
  return meansThere(visit, question);
}

const FOR_A_FIGURE = ["went", "worse", "alike", "chances", "behind", "compare", "itsFigure"];
const asksForOne = ({ finder, comparison }, words) =>
  finder.asksForAFigure(words) || comparison?.asked(words) || FOR_A_FIGURE.some((kind) => finder.asks(kind, words));

/**
 * Whether words ask for a figure of one hospital, which they name in the same sentence: "How many could kneel at Wigan?" "And
 * for women like me at Wigan?" But "I live in York. How many could kneel?" is about everyone. Whoever asks how it went may
 * have named it before: "I'm having it done at Wigan. How did it go for women?"
 */
export const asksAtAPlace = (visit, words) =>
  askingIn(visit.finder, words).some((one) => isAboutAHospital(visit, one) && asksForOne(visit, one)) ||
  (["went", "worse"].some((kind) => visit.finder.asks(kind, words)) && meansThePlace(visit, words));

/**
 * What the page says of a figure from a hospital's desk, as Visit.showHospital returned it. "And for women at Wigan?" No desk
 * tells that, and the figure must not look as if it did. learnGroups() has to have read the words before.
 *
 * :param say: our sentences in the visitor's language
 */
export function sayOfAHospital(visit, words, say, figure) {
  const { finder, questions, comparison } = visit;
  // "I'm having it done at Wigan. How did it go for women?" But in "I'm a woman. How did it go at Wigan?" the first asks nothing.
  const isOnSome = (one) =>
    namesAGroup(one, finder.language) &&
    (finder.asks("hospital", one) || isAboutAHospital(visit, one) || asksForOne(visit, one));
  const isAboutSome =
    finder.asks("alike", words) ||
    !["why", undefined].includes(comparison?.asked(words)?.by) ||
    askingIn(finder, words).some(isOnSome);
  const said = say.atHospital(questions.get(figure.question), figure);
  if (!figure.ok || !figure.figure) return said;
  const [itself, ...onChance] = sentencesOf(said);
  // The guide's bar shows two sentences. Whoever asks why it is so low knows the figure, and wants the reason first.
  if (isAboutSome) return joined([itself, say.everybodyThere, ...onChance]);
  return finder.asks("itsFigure", words) ? joined([...onChance, itself]) : said;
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
