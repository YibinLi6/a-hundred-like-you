// What the guide asks a hospital's desk, and which desk that is. Code words the request, from
// the question the visitor means: a small model asks "How did it go?" and gets no answer.

import { inShort } from "../agents/match-goals.js";

const LONGEST_REQUEST = 140; // characters, as in shared/agents/step-tools.js
const NEW_JOINT = { knee: "a new knee", hip: "a new hip" };
const ABOUT_ALL = "How did it go overall for people operated on here, about six months after the operation?";

const latestWords = (visit) => visit.words.at(-1) ?? "";

/** The place the visitor's last words name, such as "Epsom", or null. */
export const placeNamed = (visit) => visit.partners?.placeIn?.(latestWords(visit)) ?? null;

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
