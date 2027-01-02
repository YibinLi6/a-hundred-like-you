// Asks Sow Clock, another team's website, for its list of plants. Code asks and code answers, so it works without an AI,
// too. Nothing of that website is loaded before somebody has tapped for it. All that goes out is the request for the
// list, and "Who did what" shows it.

import { askBridge } from "../../agents/bridge.js";
import { ACTION, linesOf, listIn, readList } from "../sow-clock.js";

const PATIENCE = 10_000; // ms. It mostly takes a third of a second, and much longer on a computer that is busy
/** What the log says of a site without an answer, as for all others. */
const NO_ANSWER = "The site did not answer.";

export function sowClock(page) {
  const listeners = new Set();
  let round = null; // a promise, as long as it is asked
  let isSilent = false;
  const changed = () => listeners.forEach((listener) => listener());
  const known = () => listIn(page.voice.agents.log);

  async function look() {
    const { agents, asked } = page.voice;
    let entry = null,
      plants = [];
    try {
      const partners = await page.partners(),
        { site } = await partners.sowClock();
      entry = agents.notes(site, ACTION);
      asked.update();
      plants = readList(
        await askBridge({
          address: site.url,
          label: site.name,
          action: ACTION,
          args: {},
          signal: AbortSignal.timeout(PATIENCE),
        }),
      );
    } catch {
      /* there is no answer */
    }
    isSilent = plants.length === 0;
    if (entry)
      Object.assign(entry, isSilent ? { failed: NO_ANSWER } : { reply: { text: linesOf(plants), shown: [], plants } });
    asked.update();
  }

  return {
    /** Asks for the list, unless it is here already, and returns it as readList() gives it, or null. It never fails. */
    async ask() {
      if (!known()) {
        if (!round) {
          round = look().finally(() => {
            round = null;
          });
          changed();
          round.then(changed);
        }
        await round;
      }
      return known();
    },
    /** The list, once it is here. */
    get plants() {
      return known();
    },
    get isAsked() {
      return round !== null;
    },
    /** Whether it was asked last without an answer. */
    get isSilent() {
      return isSilent;
    },
    /** Calls `listener` whenever it is asked and when that is over. */
    onChange(listener) {
      listeners.add(listener);
    },
  };
}
