// The page's own short phrases. Results are never phrased here: they come from shared/count/say.js.

const first = (text, change) => change(text.charAt(0)) + text.slice(1);
/** "Kneel down and get up again" in the middle of a sentence. */
export const lower = (text) => first(text, (letter) => letter.toLowerCase());

/**
 * What people were asked about a goal: { when, what }. Most questions were asked before and after, and
 * the visitor will be asked them about now. Worries and the overall result came up only afterwards.
 */
export function askedOthers({ nowQuestion, name }) {
  if (!nowQuestion) return { when: "People were asked about this only afterwards", what: name };
  return { when: "People were asked, before and after", what: inTwo(nowQuestion).ask.replace(/,? now\b/, "") };
}

/** "Can you wash now? Count only trouble because of your knee.": the question, and what goes with it. */
export function inTwo(text) {
  const [, ask, rest] = /^(.*?\?)\s*(.*)$/s.exec(text) ?? [text, text, ""];
  return { ask, rest };
}

/** A goal in two or three words, for "Next: sleep", by what its id says after the joint. */
const IN_SHORT = {
  kneel: "kneeling", pain: "pain", sudden: "sudden pain", night: "sleep", wash: "washing", transport: "getting about",
  walk: "walking", stand: "standing up", limp: "limping", work: "everyday work", giveway: "a knee that gives way",
  shop: "shopping", stairs: "stairs", socks: "socks", better: "was it better?", result: "were they pleased?",
  again: "another operation", readmitted: "back in hospital", wound: "the wound", urine: "passing water",
  bleeding: "bleeding", allergy: "reactions to drugs",
};
const topic = (id) => id.slice(id.indexOf("-") + 1);
export const short = ({ id, name }) => IN_SHORT[topic(id)] ?? lower(name);

/** What went wrong for some, for a line with their number. */
const WRONG = {
  wound: "Trouble with the wound", urine: "Trouble passing water", allergy: "A reaction to a drug", bleeding: "Bleeding",
  readmitted: "Back in hospital", again: "Another operation on the same",
};
export const wentWrong = (id) => (topic(id) === "again" ? `${WRONG.again} ${id.split("-")[0]}` : WRONG[topic(id)]);

/** What all the answers together tell, as a heading above them. */
const TOLD = {
  pain: "How much pain?", sudden: "How often?", night: "How often?", walk: "How long?", stand: "How painful?", limp: "How often?",
  giveway: "How often?", work: "How much?", better: "How much better?", result: "How good?",
};
export const told = ({ id, answers }) => TOLD[topic(id)] ?? (answers.length > 2 ? "How easily?" : "How many?");

/** Our sentences speak to the visitor. On the sheet the visitor speaks. */
export const asMe = (text) => text.replace(/\bYou can\b/g, "I can").replace(/\byou said\b/g, "I said").replace(/\byou\b/g, "me");

/** What the page says in more than one place. */
export const SAY = {
  promise: ["Your tap stays on this page.", "The guide doesn't see it, the desks don't, and neither do we."],
  forecast: "These are other people's results, not a forecast for me.",
  risks: "What is my own risk of these?",
};
