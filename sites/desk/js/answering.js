// Everything that reads a question to this desk and answers it. The page has enough to load without it,
// so it comes when somebody turns to the desk: js/page/early.js asks for all of it at once.

import { Words } from "../agents/words.js";
import { openHospitals } from "./hospitals.js";
import { readJson } from "./outcome.js";

export { WHY } from "./about-some.js";
export { answerTo, sayAnswer } from "./answers.js";
export { askDesk, OTHER_DESKS, readReply } from "./other-desks.js";
export { aboutDesk, NO_VERDICT, ONLY_HERE } from "./sentences.js";
export { tell } from "./tell.js";
export { askAll, sayTogether } from "./together.js";
export { asksAboutPeople } from "./reading.js";

/**
 * Gives a desk what it needs to read a question and to answer it: its words, what would be usual there
 * (usual.json, see js/page/build/usual.mjs), and the other hospitals. What it has already stays.
 *
 * :param desk: what openOutcome returned
 */
export async function learn(desk) {
  desk.words ??= new Words(desk.catalogue);
  desk.learned ??= Promise.all([
    desk.usual ?? readJson(new URL("usual.json", desk.url)),
    desk.hospitals === undefined ? openHospitals(desk.url) : desk.hospitals,
  ]);
  try {
    [desk.usual, desk.hospitals] = await desk.learned;
  } catch (error) {
    desk.learned = null; // the next question tries again
    throw error;
  }
}
