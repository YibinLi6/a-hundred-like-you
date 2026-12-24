// Only our copy of the club that stands online has this file. There a visitor needs no key: the free AI of
// A Hundred Like You answers. It has a share for each day, for everybody together, and what it says when that
// is used up is meant for its own page. Here the club says it. site.js starts the assistant through this file.

import { boot as start } from "./runtime/index.js";

const OWN_KEY = "With a key of your own you can ask now. Put it into the AI model settings, below the chat.";
/** When the next share begins, by the visitor's own clock as soon as we know it. */
let next = "midnight, Greenwich time";
const WORDS = {
  "used-up": () => `Today's free AI is used up. The next share begins at ${next}. ${OWN_KEY}`,
  busy: () => "The free AI is busy just now. Please ask again in a minute.",
  "slow-down": () => "That was a lot in a short time. Please wait a minute, then ask again.",
  "no-answer": () => "The free AI gave no answer that time. Please ask again.",
  unavailable: () => `The free AI is not working just now. ${OWN_KEY}`,
};

// The free AI sends its excuse like any answer, and says in a header what it is. The toolkit shows a reply that
// is no answer as it stands, and our partner's assistant then takes nothing for an answer that is none.
const { fetch } = window;
window.fetch = async (...request) => {
  const response = await fetch(...request), what = response.headers.get("X-Relay-Status"), say = WORDS[what];
  if (what === "used-up") openSettings();
  return say ? new Response(say(), { status: 503, headers: { "Content-Type": "text/plain" } }) : response;
};
/** There is the place for a key of one's own. */
const openSettings = () => { document.querySelector(".ns-settings").open = true; };

export async function boot(mount, options) {
  const started = await start(mount, options);
  if (started.engine.publisherFundedLLM) lookWhatIsLeft();
  return started;
}

/** Nobody should ask first and then hear that there is nothing left. */
async function lookWhatIsLeft() {
  try {
    const { llm_router: { base_url: address } } = await (await fetch("agent-manifest.json")).json();
    const { percent_left: left, back_at: begins } = await (await fetch(`${address}/allowance`)).json();
    next = new Date(begins).toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true });
    if (left !== 0) return;
    document.querySelector("#assistant-status").textContent = WORDS["used-up"]();
    openSettings();
  } catch { /* then the first question shows it */ }
}
