// What the first screen can do before everything else is there. On a slow phone its words come seconds
// before the scripts that answer. So a tap waits here: its button shows that it counts, and is pressed as
// soon as js/main.js has made the page whole. Of several taps the last one counts.

const NOT_LOADED = "The page could not load all of its parts. Please check your connection.";
/** After so many milliseconds somebody who waits hears why, and later that the page may be stuck. */
const SLOW = 600, STUCK = 12000;

const loading = new AbortController();
const meanwhile = { capture: true, signal: loading.signal };
let held = null, timers = [], leaving = false;

addEventListener("beforeunload", () => { leaving = true; });
addEventListener("pageshow", () => { leaving = false; });

document.addEventListener("click", (event) => {
  const tapped = event.target.closest("a, #arrive button, #language, #ai"), box = document.getElementById("say");
  if (!tapped) return;
  if (tapped.matches("a")) return forget(); // it needs no script
  event.preventDefault();
  event.stopPropagation();
  if (tapped.type === "submit" && !box.value.trim()) { // there is nothing to send yet
    forget();
    return box.focus();
  }
  held?.classList.remove("held");
  tapped.classList.add("held");
  if (!held) {
    timers = [
      setTimeout(say, SLOW, "One moment. The rest of the page is still on its way."),
      setTimeout(say, STUCK, "This takes longer than it should. You can wait, or try again.", { again: true }),
    ];
  }
  held = tapped;
}, meanwhile);
document.addEventListener("error", ({ target }) => { if (target.localName === "script") giveUp(); }, meanwhile);

// Enter sends, as in every search box. Shift and Enter make a new line. While somebody writes Japanese, say, Enter
// may only choose a word: a browser marks that with isComposing, Safari with 229 instead.
document.addEventListener("keydown", (event) => {
  if (event.target.id !== "say" || event.key !== "Enter" || event.shiftKey || event.isComposing || event.keyCode === 229) return;
  event.preventDefault();
  event.target.form.querySelector("[type=submit]").click();
});

/** The page is whole: what was tapped last happens now. */
export function release() {
  const tapped = held;
  loading.abort();
  forget();
  tapped?.click();
}

/** Something could not be loaded, for whoever looks for the reason. */
export async function report(error) {
  if (leaving) await stayed();
  console.error(error);
}

/** The page will not become whole. `why` is one sentence for the visitor. */
export async function giveUp(why = NOT_LOADED) {
  if (leaving) await stayed();
  loading.abort();
  forget();
  say(why, { again: true });
}

/**
 * Firefox and Safari stop what is still loading as soon as somebody leaves the page. That is no fault. So
 * this waits until they come back, or are still here after a while: their link may have led to a file.
 */
const stayed = () => new Promise((resolve) => {
  const timer = setTimeout(resolve, STUCK);
  addEventListener("pagehide", () => clearTimeout(timer), { once: true });
  addEventListener("pageshow", ({ persisted }) => { if (persisted) resolve(); });
});

function forget() {
  for (const timer of timers) clearTimeout(timer);
  held?.classList.remove("held");
  held = null;
  say("");
}

function say(text, { again = false } = {}) {
  const strip = document.getElementById("trouble");
  strip.hidden = !text;
  strip.querySelector("span").textContent = text;
  strip.querySelector("a").hidden = !again;
}
