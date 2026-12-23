// The words of a page come first, and its guide on a slow phone seconds later. A press on "Set up the AI
// guide" in between is kept: the button shows that it counts, and is pressed as soon as the guide is
// there. When the guide can't come, the line in its place says so.
//
// The page waits for this file before it shows anything, so it imports nothing. The evidence desk, the
// recovery desk and the hospital desks have the same copy of it.

const COMING = "One moment. The guide is still on its way.";
const LONG = "This takes longer than it should. You can wait, or try again.";
const FAILED = "The guide could not be loaded. Everything on this page can be read without it.";
/** After so many milliseconds somebody who waits hears why, and later that the page may be stuck. */
const SLOW = 600, STUCK = 12000;

const loading = new AbortController();
let opening = false, failed = false, leaving = false, held = null, timers = [];

document.addEventListener("click", (event) => {
  const pressed = event.target.closest("#ai, .no-guide a");
  if (!pressed) return;
  event.preventDefault();
  if (pressed.id !== "ai") return location.reload(); // the link alone would lose the place on the page
  if (failed) return document.querySelector(".no-guide a").focus();
  if (held) return;
  held = pressed;
  held.classList.add("held");
  timers = [setTimeout(say, SLOW, COMING), setTimeout(say, STUCK, LONG, { again: true })];
}, { capture: true, signal: loading.signal });
// By then the page's own script has opened the guide, or it could not be loaded either.
addEventListener("load", () => { if (!opening) giveUp(); });
addEventListener("beforeunload", () => { leaving = true; }, { signal: loading.signal });

/**
 * Opens the guide, and then does what was pressed before.
 *
 * :param load: loads the module that has openVoice()
 */
export async function openGuide(load) {
  opening = true;
  // The names of all its files stand in the page, where tools/preload.mjs has written them. So the browser
  // asks for them at once, and not for each only when another one imports it.
  document.head.append(document.getElementById("rest").content);
  try {
    await (await load()).openVoice();
  } catch (error) {
    return giveUp(error);
  }
  loading.abort();
  const pressed = letGo();
  pressed?.click();
}

/** Firefox and Safari stop what is still loading as soon as somebody leaves the page. That is no fault. */
async function giveUp(error) {
  if (leaving) await stayed();
  if (error) console.error(error);
  failed = true;
  letGo();
  say(FAILED, { again: true });
}

/** Waits until somebody who was about to leave comes back, or is still here: their link may have led to a file. */
const stayed = () => new Promise((resolve) => {
  const timer = setTimeout(resolve, STUCK);
  addEventListener("pagehide", () => clearTimeout(timer), { once: true });
  addEventListener("pageshow", ({ persisted }) => { if (persisted) resolve(); });
});

/** Nobody waits any more. Returns the button that was pressed, if one was. */
function letGo() {
  for (const timer of timers) clearTimeout(timer);
  const pressed = held;
  held = null;
  pressed?.classList.remove("held");
  return pressed;
}

function say(text, { again = false } = {}) {
  const line = document.querySelector(".no-guide"); // the guide takes its place
  line.querySelector("span").textContent = text;
  line.querySelector("a").hidden = !again;
  line.classList.add("now");
}
