// How far off AIs are that answer from memory, and those of them that could ask this page.

import { el, fill } from "../../ui/dom.js";

/**
 * :param rows: the body of the table
 * :param alone: research/results/ai_alone.json
 * :param asking: research/results/ai_asks_us.json
 */
export function drawChatbots(rows, { alone, asking }) {
  const all = Object.entries(alone.ais).map(([id, { name, made_by: maker, first }]) => ({
    name: `${name} (${maker})`,
    memory: first.off_by,
    asks: asking.ais[id]?.asks_us.off_by,
  }));
  fill(
    rows,
    all
      .sort((one, other) => one.memory - other.memory)
      .map(({ name, memory, asks }) =>
        el(
          "tr",
          {},
          el("th", { scope: "row" }, name),
          el("td", {}, memory.toFixed(1)),
          el("td", {}, asks === undefined ? el("small", {}, "not tried") : asks.toFixed(1)),
        ),
      ),
  );
}
