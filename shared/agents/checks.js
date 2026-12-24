// What reads an AI's words before the visitor does: the guard, and the check for advice. They know the words of ten
// languages, so a page opens without them. They come when somebody begins to write, or with the first message, and no word
// of an AI is shown before they are here.
//
// They look for thousands of phrases. A slow phone needs seconds to make the patterns for them, and in one go it would
// follow no finger for so long. So that is done in small steps, while the visitor writes and while the AI thinks.

import { breathe } from "./language-files.js";
import { firstGuess, languagesOf } from "./language.js";
import { learnAdvice } from "./no-advice.js";

export let guard = null;
export let why = null; // the reasons it gives, by their kind
export let hasTheSameNumbers = null;
export let leavesAlone = null;
let practise = null;

/** Fetches them, with the words of the language of a text. Before there is one, the language of the browser is a good guess. */
export async function fetchChecks(text = "") {
  const codes = text ? languagesOf(text) : [firstGuess()];
  const [checks, { CLAIMS }] = await Promise.all([import("../guard/guard.js"), import("../guard/claims.js"), learnAdvice(codes)]);
  await CLAIMS.learn(codes);
  ({ guard, hasTheSameNumbers, leavesAlone, practise, WHY: why } = checks);
}

const SLICE = 15; // ms of work, then the page has its turn
const PAUSE = 30; // ms for the page while nobody waits for the checks
let ready = Promise.resolve(), waiting = 0, busy = 0;

/** Makes them ready for the languages that are here, a little at a time. */
export function getReady() {
  busy += 1;
  ready = ready.then(async () => {
    const steps = practise?.();
    for (let from = performance.now(); steps && !steps.next().done;) {
      if (performance.now() - from < SLICE) continue;
      await (waiting ? breathe() : new Promise((resolve) => { setTimeout(resolve, PAUSE); }));
      from = performance.now();
    }
  }).catch(console.error).finally(() => { busy -= 1; }); // whatever isn't made yet is made when a text needs it
}

/** Whether they can read a text at once. */
export const areReady = () => practise !== null && busy === 0;

/** Waits until they are ready for every language that is here. Somebody waits for that now, so it goes on without a pause. */
export async function whenReady() {
  getReady();
  waiting += 1;
  await ready;
  waiting -= 1;
}
