// What this server says about itself. The build puts it in the place of shared/agents/about-us.js, which speaks for a
// bridge: that one runs in the browser of whoever asks, and this one doesn't.

/** To "Who sees what I ask?" */
export const PRIVACY =
  "Your assistant sends its question to the server of A Hundred Like You, which keeps and logs nothing. What the assistant itself keeps, only the company behind it can say.";
export const privacyOf = () => PRIVACY;

/** To "Which AI is this, and who pays for it?" */
export const WHOSE_AI =
  "Asking A Hundred Like You costs nothing, and no AI of ours reads the question: the only AI here is the assistant that you are using. Which one it is, and who pays for it, only the company behind it can say.";
export const aiOf = () => WHOSE_AI;

/** To "Thank you, that is all for now." */
export const WELCOME = "You are welcome.";
