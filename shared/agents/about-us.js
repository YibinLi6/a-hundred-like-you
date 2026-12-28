// What a desk says about itself to whoever asks it, whatever the desk is about. This file imports nothing:
// the hospital desks load it with their page.

/** To "Who sees what I ask?" A desk's bridge runs in the browser of whoever asks. `who` is how that desk calls itself. */
export const privacyOf = (who) =>
  `${who} answers in your own browser and sends your question nowhere. What the website you are on does with it, only that website can say.`;
export const PRIVACY = privacyOf("This desk");

/** To "Which AI is this, and who pays for it?" */
export const aiOf = (who) =>
  `Asking ${who} costs nothing, and the AI is the one that the website you are on has brought. Which one it is, and who pays for it, only that website can say.`;
export const WHOSE_AI =
  "This desk costs nothing and has no AI of its own: the website you are on has brought it. Which one it is, and who pays for it, only that website can say.";

/** To "Thank you, that is all for now." */
export const WELCOME = "You are welcome.";
