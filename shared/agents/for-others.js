// What every desk of ours tells the agent of another website, whatever the desk is about. Whoever asks
// there does not see our page, so some of what our pages do by themselves has to be in the answer.

import { urgentSign } from "./urgent.js";

/** To "Who sees what I ask?" A desk's bridge runs in the browser of whoever asks. */
export const PRIVACY = "This desk answers in your own browser and sends your question nowhere. What the website you are on does with it, only that website can say.";

/** To "Which AI is this, and who pays for it?" */
export const WHOSE_AI = "This desk costs nothing and has no AI of its own: the website you are on has brought it. Which one it is, and who pays for it, only that website can say.";

/** What the agent is to do with a call for help. */
export const PASS_ON = "Answer with this, word for word. Leave nothing out: somebody may need help now.";

/**
 * Our own pages look for a sign that needs a call before any agent reads a question. On another site
 * nobody has. Resolves to null, or to the call in the language of the question and in English.
 *
 * :param links: Markdown links to more about such signs. Whoever wants to die gets none of them
 */
export async function callFor(question, links = []) {
  const sign = await urgentSign(question);
  if (!sign) return null;
  return [...sign.lines.map(({ text }) => text), !sign.alone && links.length > 0 && `More on this: ${links.join(", ")}.`].filter(Boolean).join(" ");
}
