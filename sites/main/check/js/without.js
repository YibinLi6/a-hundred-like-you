// What a missing desk costs: the answer of our example, counted without each of the regions in turn.

import { sayRegion } from "../../count/say.js";
import { answerFrom, ofHundred } from "../../kit/lib/answer.js";
import { el, fill, number } from "../../ui/dom.js";
import { VISITOR } from "./example.js";
import { sayOthers } from "./words.js";

/**
 * :param table: the table to fill
 * :param says: the element for the sentence about all of its lines
 * :param counted: what Count.table returned for the example's question
 */
export function without({ table, says }, { layout, regions }) {
  const missing = regions.filter(({ ok }) => !ok);
  table.hidden = missing.length > 0;
  if (missing.length > 0) {
    // today it can be seen without a table
    says.textContent = `${missing.map(sayRegion).join(" ")} ${sayOthers(regions.length - missing.length)}`;
    return;
  }
  const lines = regions.map((region) => ({ region, ...answerWithout(region, { layout, regions }) }));
  fill(
    table.tBodies[0],
    lines.map(({ region, share, people }) =>
      el(
        "tr",
        {},
        el("th", { scope: "row" }, region.name),
        el("td", {}, el("b", {}, `${ofHundred(share)} of 100`)),
        el("td", {}, number(people)),
      ),
    ),
  );
  const figures = lines.map(({ share }) => ofHundred(share));
  says.textContent = `Whichever region is missing, the answer to our example is ${between(Math.min(...figures), Math.max(...figures))} of 100.`;
}

/** The answer from all regions but one, by the code of the main page. */
function answerWithout(region, { layout, regions }) {
  const others = regions.filter((other) => other !== region);
  const counts = others[0].counts.map((_, cell) => others.reduce((sum, other) => sum + other.counts[cell], 0));
  const { steps, chosen, everyone } = answerFrom(layout, counts, VISITOR);
  return steps[chosen] ?? everyone;
}

const between = (low, high) =>
  low === high ? `${low}` : high - low === 1 ? `${low} or ${high}` : `between ${low} and ${high}`;
