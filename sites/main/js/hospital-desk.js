// What the guide asks a hospital's desk, and which desk that is. Code words the request, from
// the question the visitor means: a small model asks "How did it go?" and gets no answer.

import { inShort } from "../agents/words.js";

const LONGEST_REQUEST = 140; // characters, as in shared/agents/agents.js
const NEW_JOINT = { knee: "a new knee", hip: "a new hip" };
const ABOUT_ALL = "How did it go overall for people operated on here, about six months after the operation?";

const latestWords = (visit) => visit.words.at(-1) ?? "";

/** The place the visitor's last words name, such as "Epsom", or null. */
export const placeNamed = (visit) => visit.partners?.placeIn?.(latestWords(visit)) ?? null;

/** What the visitor wrote that may be their hospital, the last mention first. */
export const hospitalHint = (visit) => visit.words.toReversed().map((words) => visit.partners?.placeIn?.(words)).find(Boolean) ?? "";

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

/** The address of the chosen hospital's desk, or null when the page has to ask which one. */
export function hospitalLink(visit, partners, { asked }) {
  const { hospital } = visit;
  const place = placeNamed(visit);
  const isAnother = hospital && !asked && place && !visit.partners.fits(hospital.code, place);
  return hospital && !isAnother ? partners.deskNetwork(hospital) : null;
}
