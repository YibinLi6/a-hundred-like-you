// Only our copy of the club that stands online has this file. There a visitor needs no key: the free AI of
// A Hundred Like You answers. It has a share for each day, for everybody together, and what it says when that
// is used up is meant for its own page. Here the club says it. site.js starts the assistant through this file.

import { findsKey } from "./keys.js";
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
const KEY_IN_MESSAGE =
  "That looks like it holds a key or a password, so it was not sent. Keys belong in the AI model settings only, below the chat.";

/** The toolkit shows a reply that is no answer as it stands, if it comes from an AI that the page pays for. */
const noAnswer = (words) => new Response(words, { status: 503, headers: { "Content-Type": "text/plain" } });
/** There is the place for a key of one's own. */
const openSettings = () => {
  document.querySelector(".ns-settings").open = true;
};
let isFree = false;

// The free AI sends its excuse like any answer, and says in a header what it is. Both assistants would take it
// for one. So it becomes a reply that is no answer. And a key that somebody typed by mistake stays on the page.
const { fetch } = window;
window.fetch = async (address, options) => {
  if (isFree && findsKey(options?.body)) return (openSettings(), noAnswer(KEY_IN_MESSAGE));
  const response = await fetch(address, options),
    what = response.headers.get("X-Relay-Status"),
    words = WORDS[what];
  if (what === "used-up") openSettings();
  return words ? noAnswer(words()) : response;
};

export async function boot(mount, options) {
  const started = await start(mount, options);
  isFree = started.engine.publisherFundedLLM;
  if (isFree) lookWhatIsLeft();
  return started;
}

/** Nobody should ask first and then hear that there is nothing left. */
async function lookWhatIsLeft() {
  try {
    const {
      llm_router: { base_url: address },
    } = await (await fetch("agent-manifest.json")).json();
    const { percent_left: left, back_at: begins } = await (await fetch(`${address}/allowance`)).json();
    next = new Date(begins).toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true });
    if (left !== 0) return;
    document.querySelector("#assistant-status").textContent = WORDS["used-up"]();
    openSettings();
  } catch {
    /* then the first question shows it */
  }
}
