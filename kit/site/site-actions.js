// The one thing this website's assistant can do: look up how it went. agent-manifest.json names this file.

import { NONE, replyFor, URGENT } from "./count.js";

let hear = () => {};
/** The page shows what the assistant looked up, not what the assistant says. It hears it here. */
export const listen = (listener) => {
  hear = listener;
};

export async function countAction() {
  const figures = await (await fetch(new URL("figures.json", import.meta.url))).json();
  const traits = Object.fromEntries(
    Object.entries(figures.traits).map(([name, { bins }]) => [name, { type: "string", enum: bins }]),
  );
  return {
    name: "count_people_like",
    description:
      "Looks up how many of 100 people could do it afterwards. Give the question, and only what the person said about themselves.",
    effect: "read",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["question"],
      properties: {
        question: { type: "string", enum: [...figures.questions.map(({ id }) => id), NONE, URGENT] },
        ...traits,
      },
    },
    execute(asked) {
      const reply = replyFor(figures, asked);
      if (!reply) return { ok: false, reason: "There is no such question." };
      hear(asked);
      return { reply };
    },
  };
}

export async function registerActions({ register }) {
  register(await countAction());
}
