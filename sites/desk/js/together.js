// Asks all hospital desks together, about people that one desk can't speak for. The words go to the
// bridge of A Hundred Like You after the visitor has read them. It adds up what all desks publish and
// answers with numbers. No AI has a part in it.

import { sayDid } from "../count/ask.js";
import { describeGroup } from "../count/groups.js";

const BRIDGE = "bridge/action-bridge.html";
const PATIENCE = 40_000; // ms. A region that does not answer is given up long before that

const isShare = (value) => Number.isInteger(value) && value >= 0 && value <= 100;

/**
 * Sends one question and returns the answer. Its numbers are those that forDesk explains in
 * sites/main/bridge/reply.js, and `report` is all it said. This throws when no answer comes, when it
 * doesn't fit the question, or when the signal stops it.
 *
 * :param address: of our main site
 * :param ask: { question, facts, text }, from aboutSome
 * :param traits: those of the catalogue
 */
export async function askAll({ address, ask, traits, signal }) {
  const { ActionBridgeClient } = await import("../runtime/action-transport.js");
  const client = new ActionBridgeClient(new URL(BRIDGE, address).href, "A Hundred Like You");
  const enough = AbortSignal.any([signal, AbortSignal.timeout(PATIENCE)]), stop = () => client.dispose();
  enough.addEventListener("abort", stop, { once: true });
  try {
    enough.throwIfAborted();
    await client.connect();
    const reply = await client.request("execute", { name: "count_people_like", args: { request: ask.text }, requestId: crypto.randomUUID(), slyData: {} });
    return { ...checked(reply?.counted, ask, traits), report: String(reply.report) };
  } catch (error) {
    signal.throwIfAborted(); // the visitor stopped it
    throw error;
  } finally {
    enough.removeEventListener("abort", stop);
    client.dispose();
  }
}

/** The numbers, if they are about what was asked and add up. The page words them itself. */
function checked(answer, { question, facts }, traits) {
  const { group, of100, others, people, range, everyone, next, desks, missing } = answer ?? {};
  const isGroup = (one) => Object.entries(one).every(([trait, value]) => question.traits.includes(trait) && traits[trait].bins.includes(value));
  const fits = answer?.question === question.id
    && Object.entries(group).every(([trait, value]) => facts[trait] === value)
    && [of100, everyone, ...others, ...range].every(isShare) && others.length === question.others.length && range.length === 2
    && of100 + others.reduce((sum, some) => sum + some, 0) === 100
    && [people, desks].every((count) => Number.isInteger(count) && count > 0)
    && next.length <= 2 && next.every((one) => isGroup(one.group) && isShare(one.of100));
  if (!fits) throw new Error("The answer does not fit the question.");
  return { question, group, of100, others, people, range, everyone, next, desks, missing: missing.length, isWider: Object.keys(group).length < Object.keys(facts).length };
}

const some = (of100) => of100 || "fewer than 1";
const lower = (text) => text.charAt(0).toLowerCase() + text.slice(1);
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);

/**
 * Everything about an answer, as sentences. `caption` is what the desk says, and the rest is for the
 * page. Who counted it and the figure come first in the caption, because its end is cut where there is
 * little room.
 */
export function sayTogether({ question, group, of100, others, people, range, everyone, next, desks, missing, isWider }) {
  const whom = (match) => describeGroup(question, { match });
  const rest = question.others.map(({ text }, i) => text.replace("{n}", others[i] || "fewer than 1 of 100").replace(/\.$/, ""));
  const counted = missing ? `The ${desks} desks that answered` : `All ${desks} desks`;
  return {
    // Two sentences, because an agent's words are cut after them. "17 of 100 could" alone would sound as if the others could not.
    caption: `${counted} together: ${some(of100)} of 100 ${whom(group)} ${[sayDid(question, group), ...rest.map(lower)].join("; ")}. They counted it because this desk asked, for about six months after a new ${question.joint}.`,
    whom: capital(whom(group)),
    others: rest.map((one) => `${capital(one)}.`),
    counted: `${counted} counted this together from ${people.toLocaleString("en-GB")} people, because this one asked. With many more people the figure would most likely land between ${range[0]} and ${range[1]}.`,
    everyone: `Of everyone who had a new ${question.joint}, it was ${some(everyone)} of 100.`,
    wider: isWider ? "Even in all of England too few people were like that in everything, so this is a wider group." : "",
    missing: missing ? `${missing === 1 ? "One region" : `${missing} regions`} did not answer.` : "",
    next: next.map((one) => `For ${whom(one.group)}, it was ${some(one.of100)} of 100.`),
  };
}
