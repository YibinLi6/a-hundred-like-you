// Two more desks of ours know what this one can't: one what official advice says about getting ready and
// the weeks after, one what research found. This desk asks them on their public bridge, as any website
// may, once the visitor has read the words that go there and said yes.

import { isPersonal } from "../agents/personal.js";
import { askBridge, SEARCH } from "../agents/bridge.js";

/**
 * knows     what this desk says about them
 * label     for a button that asks them something they can help with
 * request   what to ask when the visitor's own words must not go there, or are about something else
 */
export const OTHER_DESKS = {
  recovery: {
    name: "The recovery desk",
    knows: "The recovery desk has official advice on getting ready and on the weeks after.",
    label: "Ask the recovery desk",
    request: (topics, joint) => `What should somebody know about ${topics || "getting ready and the first weeks"} with ${joint}?`,
  },
  evidence: {
    name: "The evidence desk",
    knows: "The evidence desk knows what research found about what helps.",
    label: "Ask the evidence desk",
    request: (topics, joint) => `What helps with ${topics || "daily life"} after ${joint}?`,
  },
};

const LONGEST = 140; // characters, as in shared/agents/agents.js
const MOST_TOPICS = 3;
/** The topics that need other words to stand in a sentence. */
const AS_SAID = {
  "which hospital": "choosing a hospital", "how long in hospital": "how long one stays in hospital", "told not to": "what one is told not to do", "looking after": "looking after somebody",
  "without the operation": "doing without the operation", further: "walking further", "more help": "getting more help", passenger: "riding in a car", "pass water": "passing water", clots: "blood clots",
  "giving way": "a leg giving way", stick: "walking with a stick", groin: "a sharp pain in the groin", approach: "from the front or the side", goals: "setting goals", "how long it lasts": "how long new joints last",
  "partial knee": "a partial knee", "full knee": "a full knee",
};
const NEW_JOINT = { knee: "a new knee", hip: "a new hip" };
// How their replies are made stands in shared/agents/card-replies.js.
const NO_CARD = "There is no card on this.";
const CARD = /^(?<says>.+) Source: (?<source>.+), on \[[^\]]+\]\((?<url>https?:\/\/[^)\s]+)\)\.$/s;
/** What a desk says about itself, or a call for help, with a link at the end. */
const ITSELF = /^(?<says>[^[\]]+) (?:See|More on this:) \[[^\]]+\]\((?<url>https?:\/\/[^)\s]+)\)/;

const oneLine = (text) => text.replace(/\s+/g, " ").trim();

/**
 * What to ask one of them: the visitor's own words, unless these are long or tell who somebody is.
 *
 * :param desk: this desk, with its words and, if it knows them, the names of the other hospitals
 * :param who: "recovery" or "evidence"
 */
export function requestFor(desk, who, typed) {
  const { words, hospitals } = desk, isForBoth = words.asksFor(typed).filter((what) => what in OTHER_DESKS).length > 1;
  const own = oneLine(isForBoth ? words.partFor(who, typed) : typed);
  const isFit = own && own.length <= LONGEST && !isPersonal(own, words.language ?? "en") && !hospitals?.named(own).length;
  return isFit ? own : generalRequest(desk, who, typed, words.topicsIn(typed).slice(0, MOST_TOPICS));
}

/** A question in words of ours. Of the text it takes no more than the joint. */
export const generalRequest = ({ words }, who, typed, topics = []) =>
  OTHER_DESKS[who].request(topics.map((topic) => AS_SAID[topic] ?? topic).join(" and "), NEW_JOINT[words.jointIn(typed)] ?? "a new hip or knee");

/**
 * What a reply of theirs holds, in words for this page: { text, url }, with the card's own sentences,
 * whose they are, and where the card is. The address is null when there is no card on it. Nothing comes
 * back for a reply that can't be read, or that leads elsewhere.
 *
 * :param address: of that desk's site
 */
export function readReply(who, reply, address) {
  const { name } = OTHER_DESKS[who], told = reply.trim();
  if (told.startsWith(NO_CARD)) return { text: `${name} has nothing on that.`, url: null };
  const { says, source, url } = (CARD.exec(told) ?? ITSELF.exec(told))?.groups ?? {};
  if (!says || new URL(url).origin !== new URL(address).origin) return null;
  return { text: `${name} says: ${says}${source ? ` That is from ${source}.` : ""}`, url };
}

/** Asks one of them, and returns what readReply makes of it. This throws when no answer comes. */
export async function askDesk({ who, address, request, signal }) {
  const { replies = [], report = "" } = await askBridge({ address, label: OTHER_DESKS[who].name, action: SEARCH[who], args: { about: request }, signal });
  const answer = readReply(who, replies[0] ?? report, address);
  if (!answer) throw new Error("The answer can't be read.");
  return answer;
}
