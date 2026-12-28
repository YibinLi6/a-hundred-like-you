// What other sites' agents may do here: ask how it went for people like someone. This is the
// one place where a number goes into an agent's text, because the caller has no page of ours
// to put it on. So it comes as finished sentences, with source, limits and link.
//
// The tool has one field, the request itself. With a field for every fact, small models filled in
// what nobody had said. Here code reads the facts from the words, and says which ones it lacks.

import { callFor, MOST_CHARACTERS, PASS_ON } from "../agents/for-others.js";
import { Words } from "../agents/words.js";
import { readAsk } from "../count/ask.js";
import { Count } from "../count/count.js";
import { answerDesk, answerRequest } from "./answer.js";
import { inFull, inShort } from "./reply.js";
import { SITES } from "./sites.js"; // written by build.mjs

const SITE = new URL("../", import.meta.url).href;
/** Under this name the figure also goes past all models, to callers that accept it. */
export const PRIVATE = "a_hundred_like_you";

export function registerActions({ register }) {
  register({
    name: "count_people_like",
    description: "Counts how it went for people like someone after a first hip or knee replacement in England.",
    effect: "read",
    availability: "bridge",
    callerOrigins: ["*"],
    slyData: { writes: [PRIVATE] },
    inputSchema: {
      type: "object",
      properties: {
        request: {
          type: "string",
          description: "The whole request, word for word, every sentence.",
          minLength: 1,
          maxLength: MOST_CHARACTERS,
        },
      },
      required: ["request"],
      additionalProperties: false,
    },
    execute: async ({ request }, { callerOrigin } = {}) => {
      // Somebody may need help now. That can't wait for our tables, or fail with them.
      const call = await callFor(request);
      if (call) return { reply: call, next: PASS_ON, sly_data: { [PRIVATE]: call } };
      const count = await Count.open({ base: SITE });
      const isOurs = count.regions.some(({ origin }) => new URL(origin).origin === callerOrigin);
      // Our desks ask in sentences that code can read, and show the answer on their own page.
      const asked = isOurs && readAsk(request, count.catalogue);
      if (asked) return answerDesk(asked, { count, site: SITE });
      const said = await answerRequest(request, { count, words: new Words(count.catalogue), site: SITE, sites: SITES });
      const reply = inFull(said);
      // A report ends the work of the agent that asked, so on our own pages no model has to repeat it.
      return { ...(isOurs ? { report: reply } : { reply }), sly_data: { [PRIVATE]: inShort(said) } };
    },
  });
}
