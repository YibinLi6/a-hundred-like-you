// What to say when the same people may be counted a second time. An edition is safe on its own. But
// whoever keeps two of them can take one total away from the other.

import { folderOf } from "../lib/region.js";
import { listed } from "../lib/text.js";

/** What people call an edition: its name without the random part. */
export const labelOf = ({ epoch }) => epoch.split(".")[0];

/**
 * Why a second edition is not made, and what is safe instead.
 *
 * :param found: how the kit knows of the first one, as a whole sentence or two
 * :param ways: what else can be done here, a list of sentences that each begin with a question
 */
export const aboutAgain = (found, ways) => `${found}
If the same people are counted in two editions, anybody can take one total away from the other, and
what changed is left: the table of a hospital that joined or left, or the answers of one patient.

- Are these the same people? Then let the old edition stand. Whoever wants to join or leave does so
  with the next period. If all of you want to count them again, use noise, such as --noise 10 for the
  new list. Then one patient hardly shows any more, but the results of a whole hospital still do.
${ways.map((way) => `- ${way}`).join("\n")}`;

/** Which desks are in one list and not in the other, by their codes. */
export function changedDesks(last, now) {
  const missingIn =
    (other) =>
    ({ code }) =>
      other.desks.every((desk) => folderOf(desk.code) !== folderOf(code));
  return { joined: now.desks.filter(missingIn(last)), gone: last.desks.filter(missingIn(now)) };
}

/** The same in words, or "" if the desks are the same ones. */
export function aboutDesks({ joined, gone }) {
  const named = (what, desks) =>
    desks.length === 0 ? [] : [`${what}: ${listed(desks.map(({ name, code }) => `${name} (${code})`))}.`];
  return [...named("New in the list", joined), ...named("Not in the list any more", gone)].join(" ");
}
