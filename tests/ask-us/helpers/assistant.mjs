// The walking group's assistant without a browser, up to its first reply. The toolkit's own code builds the network, writes
// the first message and lists the tools. So a model gets here what it gets on the real page.

import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "../../../examples/build.mjs";
import { readJson } from "../../../tools/files.mjs";
import { originsOf } from "../../../tools/origins.mjs";
import { ActionRegistry } from "../../../vendor/skills/agentify-website/runtime/actions.js";
import { parseHocon } from "../../../vendor/skills/agentify-website/runtime/hocon.js";
import { AgentNetwork } from "../../../vendor/skills/agentify-website/runtime/kernel.js";
import { runAgent } from "../../../vendor/skills/agentify-website/runtime/runner.js";
import { TraceBus } from "../../../vendor/skills/agentify-website/runtime/trace.js";

const NAME = "walking_group",
  HOME = "https://walking-group.test";

/** Ends the turn as soon as the model has said what it does first. */
class FirstReply extends Error {
  constructor(reply) {
    super("That is all we want to know.");
    this.reply = reply;
  }
}

/**
 * :param lines: what the assistant is told about asking others
 * :param names: the network's "link_labels" as they stand in docs/ASK-US.md. It may ask everybody who is named there
 * :param chat: asks the model. It gets { messages, tools } as the toolkit has made them
 * :return: a function. It takes a visitor's message and resolves to what `chat` says to it
 */
export async function openAssistant({ lines, names, chat }) {
  const folder = await mkdtemp(path.join(tmpdir(), "walking-group-"));
  try {
    await build({ example: "walking-group", ask: originsOf("prod").main, out: folder });
    const config = await readJson(path.join(folder, `${NAME}.network.json`)),
      [group] = config.tools;
    const [own] = group.tools;
    config.commondefs.replacement_strings.ask_a_hundred = lines;
    config.link_labels = parseHocon(`{${names}}`).link_labels;
    group.tools = [own, ...Object.keys(config.link_labels)];

    const actions = new ActionRegistry();
    const { registerActions } = await import(pathToFileURL(path.join(folder, "site-actions.js")).href);
    registerActions({ register: (action) => actions.register({ base: HOME, network: NAME }, action) });
    const llm = {
      chat: async (call) => {
        throw new FirstReply(await chat(call));
      },
    };
    const page = {
      network: new AgentNetwork(config, NAME),
      manifest: await readJson(path.join(folder, "agent-manifest.json")),
      actions,
      llm,
      baseOrigin: HOME,
      displayOrigin: HOME,
      isTop: true,
      frontMan: group.name,
    };
    return async (message) => {
      try {
        await runAgent({ ...page, trace: new TraceBus() }, group.name, message, null, []);
      } catch (error) {
        if (error instanceof FirstReply) return error.reply;
        throw error;
      }
    };
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}
