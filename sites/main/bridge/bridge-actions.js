// What other sites' agents may do here: ask how it went for people like someone. This is the
// one place where a number goes into an agent's text, because the caller has no page of ours
// to put it on. So it comes as finished sentences, with source, limits and link.
//
// The tool has one field, the request itself. With a field for every fact, small models filled in
// what nobody had said. Here code reads the facts from the words, and says which ones it lacks.

import { Words } from "../agents/words.js";
import { Count } from "../count/count.js";
import { answerRequest } from "./answer.js";
import { inFull, inShort } from "./reply.js";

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
      properties: { request: { type: "string", description: "The whole request, word for word, every sentence.", minLength: 1, maxLength: 4000 } },
      required: ["request"],
      additionalProperties: false,
    },
    execute: async ({ request }) => {
      const count = await Count.open({ base: SITE });
      const said = await answerRequest(request, { count, words: new Words(count.catalogue), site: SITE });
      return { reply: inFull(said), sly_data: { [PRIVATE]: inShort(said) } };
    },
  });
}
