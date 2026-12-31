// What the first screen can do before everything else is there. On a slow phone its words come seconds
// before the scripts that answer. So a tap waits here: its button shows that it counts, and is pressed as
// soon as js/main.js has made the page whole. Of several taps the last one counts.

import { memory } from "./page/memory.js";

const NOT_LOADED = "The page could not load all of its parts. Please check your connection.";
/** Loading again doesn't help here, so this has no link for it. It says it in the language the browser asks for. */
const TOO_OLD = {
  en: "This browser is too old for this page. Please try another one, or a newer phone or computer.",
  es: "Este navegador es demasiado antiguo para esta página. Pruebe con otro, o con un teléfono o un ordenador más nuevo.",
  zh: "这个浏览器太旧，无法使用本页。请换一个浏览器，或者用一台较新的手机或电脑。",
};
/** Safari before 16.4 can't read our scripts because of "(?<!", and older ones of the others lack the rest. */
const isTooOld = (() => {
  try {
    return !(new RegExp("(?<!a)b") && [].findLast && AbortSignal.timeout);
  } catch {
    return true;
  }
})();
/** Whoever has pulled a plug on "Check our work" gets the page without that one thing, and /?example opens somebody else's answer. */
export const [, plug] = /[?&]pulled=([\w-]+)/.exec(location.search) ?? [];
export const isExample = !plug && /[?&]example\b/.test(location.search);
if (plug || isExample) import("./apart.js").catch(() => {}); // both need it, and so it comes at the same time as they do
/** js/main.js waits for this before it asks for anything. It is the visit that the example opens, or nothing. */
export const apart = plug
  ? import("./pulled.js").then(({ pull }) => pull(plug))
  : isExample && import("./example.js").then(({ openExample }) => openExample());
if (isExample) document.documentElement.dataset.example = ""; // the first screen is only on the way there, see css/arrive.css
/** After so many milliseconds somebody who waits hears why, and later that the page may be stuck. */
const SLOW = 600,
  STUCK = 12000;

document.documentElement.dataset.awake = ""; // css/arrive.css has words for when this script never comes
const loading = new AbortController();
const meanwhile = { capture: true, signal: loading.signal };
let held = null,
  timers = [],
  leaving = false;

addEventListener("beforeunload", () => {
  leaving = true;
});
addEventListener("pageshow", () => {
  leaving = false;
});

document.addEventListener(
  "click",
  (event) => {
    const tapped = event.target.closest("a, #arrive button, #language, #ai"),
      box = document.getElementById("say");
    // Whoever goes to the box after a tap wants to write, and nothing may take them away from it later.
    if (event.target === box && held && !held.matches("[type=submit], #language")) forget();
    if (!tapped) return;
    if (tapped.matches("a")) return forget(); // it needs no script
    event.preventDefault();
    event.stopPropagation();
    if (tapped.type === "submit" && !box.value.trim()) {
      forget();
      return nothingToSend();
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
  },
  meanwhile,
);
// A script that did not come is its element's error. One that came and can't be read, only the window hears of.
addEventListener(
  "error",
  ({ target, error }) => {
    if (target.localName === "script" || error instanceof SyntaxError) giveUp();
  },
  meanwhile,
);

// Enter sends, as in every search box. Shift and Enter make a new line. While somebody writes Japanese, say, Enter
// may only choose a word: a browser marks that with isComposing, Safari with 229 instead.
document.addEventListener("keydown", (event) => {
  if (
    event.target.id !== "say" ||
    event.key !== "Enter" ||
    event.shiftKey ||
    event.isComposing ||
    event.keyCode === 229
  )
    return;
  event.preventDefault();
  event.target.form.querySelector("[type=submit]").click();
});

/** The box is empty. What to do stands right below it, in the place of the line there, until somebody writes. */
export function nothingToSend() {
  const box = document.getElementById("say"),
    [usual, instead] = ["say-help", "say-nothing"].map((id) => document.getElementById(id));
  const isEmpty = (empty) => {
    usual.hidden = empty;
    instead.hidden = !empty;
    box.setAttribute("aria-describedby", `${(empty ? instead : usual).id} say-urgent`);
  };
  isEmpty(true);
  box.addEventListener("input", () => isEmpty(false), { once: true });
  box.focus();
}

/** The languages with a file in page/languages/, and how the button at the top offers them: in full, and on a phone. */
export const OFFERS = { en: ["English", "EN"], es: ["En español", "ES"], zh: ["中文", "中文"] };

/** The one that this visitor may rather read than English: what this tab has turned into before, or what their browser asks for. */
export const rather = [memory.language, ...navigator.languages.map((one) => one.slice(0, 2))].find(
  (code) => code !== "en" && OFFERS[code],
);

// The tab reads our own Spanish, say. The browser must not translate that once more, nor the English that comes first.
if (memory.language in OFFERS && memory.language !== "en") document.documentElement.translate = false;

/** Offers a language at the top of the page, or none. */
export function offer(code) {
  const button = document.getElementById("language");
  button.hidden = !code;
  if (!code) return;
  const [full, brief] = OFFERS[code],
    words = [full, brief].map((text) => Object.assign(document.createElement("span"), { textContent: text }));
  words[1].className = "brief";
  button.lang = code;
  // On a phone one sees only the brief one. Whoever speaks to the phone says what they see, and whoever listens needs the full one.
  button.setAttribute("aria-label", brief === full ? full : `${brief}, ${full}`);
  button.replaceChildren(...words);
}

/** Where our free AI answers, the page is built with "AI guide: on". Whoever turned it off never reads that, nor that an AI reads what they type. */
function sayOff() {
  const button = document.getElementById("ai");
  if (button.hasAttribute("data-on") && memory.read()?.agents?.off) {
    button.removeAttribute("data-on");
    button.textContent = "Set up the AI\u00A0guide";
  }
  document.documentElement.classList.toggle("no-ai", !button.hasAttribute("data-on")); // which of two lines stands below the box, see arrive.css
}

// Both buttons are there with the first picture. If one came later, our name beside it would break in two, and push down everything below.
const fillHeader = () => {
  offer(rather);
  sayOff();
};
if (document.getElementById("language")) fillHeader();
else document.addEventListener("DOMContentLoaded", fillHeader);

// In a browser that is too old, waiting helps nobody.
if (isTooOld && document.getElementById("trouble")) giveUp();
else if (isTooOld) document.addEventListener("DOMContentLoaded", () => giveUp());

// Whoever loads the page again, or comes back to it, finds what they had not sent yet in the box. Nobody writes it twice.
// Whoever has started again with new words has sent them already (page/again.js), so their tap waits here like any other.
addEventListener("pagehide", () => memory.putAside(document.getElementById("say").value));
const putBack = async () => {
  if (isExample) return; // it waits for them on the usual page
  if (plug) await apart.catch(() => {}); // there they have another name
  const box = document.getElementById("say");
  box.value ||= memory.takeBack();
  if (memory.isToSend && box.value) box.form.querySelector("[type=submit]").click();
};
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", putBack);
else putBack();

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
  if (!isTooOld) return say(why, { again: true });
  const code = memory.language ?? navigator.language.slice(0, 2),
    lang = TOO_OLD[code] ? code : "en";
  say(TOO_OLD[lang], { lang });
}

/**
 * Firefox and Safari stop what is still loading as soon as somebody leaves the page. That is no fault. So
 * this waits until they come back, or are still here after a while: their link may have led to a file.
 */
const stayed = () =>
  new Promise((resolve) => {
    const timer = setTimeout(resolve, STUCK);
    addEventListener("pagehide", () => clearTimeout(timer), { once: true });
    addEventListener("pageshow", ({ persisted }) => {
      if (persisted) resolve();
    });
  });

function forget() {
  for (const timer of timers) clearTimeout(timer);
  held?.classList.remove("held");
  held = null;
  say("");
}

function say(text, { again = false, lang = "en" } = {}) {
  const strip = document.getElementById("trouble");
  strip.lang = lang;
  strip.hidden = !text;
  strip.querySelector("span").textContent = text;
  strip.querySelector("a").hidden = !again;
}
