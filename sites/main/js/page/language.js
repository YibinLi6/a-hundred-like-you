// The page in the visitor's language. It turns by itself with the first message in a language that we have a
// file for, and with one tap on the button at the top. Which language a message is in, our own code finds
// out (shared/agents/language.js). Somebody who reads English fetches none of these files.

import { el, fill, onResize, turn } from "../../ui/dom.js";
import { speak, t, together } from "../../ui/translate.js";
import { offer, OFFERS, rather } from "../early.js";
import { memory } from "./memory.js";
import { widthOf } from "./widest.js";

const ENGLISH = "en";

/** It stands wherever somebody can write, so no sign has to be found in their words for it. */
const URGENT = t`Chest pain, trouble breathing or a bad fall: call ${999}. Anything else that can't wait: call ${111}.`;

/** How the letters of .t-poster stand, in em. See ui.css. */
const CLOSE = .035;

/** What the stylesheets have to know about a language: its quotation marks, and how wide the headline gets. */
function tellStyles() {
  const { style } = document.documentElement, title = document.getElementById("arrive-title");
  const [before, after] = String(t`“${"|"}”`).split("|");
  style.quotes = `"${before}" "${after}"`;
  // Some screens break the headline in two, others in three. The first word has a little more room (arrive.css).
  for (const breaks of ["two", "three"]) {
    const lines = [...title.childNodes].map((node) => (node.className === breaks ? "|" : node.textContent)).join("").split("|");
    style.setProperty(`--${breaks}`, Math.max(...lines.map((words) => widthOf(words.trim(), CLOSE))) + .1);
  }
}

/** The button at the top has offered another language from the beginning (js/early.js). Returns open(page), which lets it turn the page. */
export function ownLanguage() {
  const root = document.documentElement, button = document.getElementById("language"), line = document.getElementById("turned"), main = document.getElementById("main");
  let now = ENGLISH, other = rather;

  /** The line takes its height from what the first look at a scene can show (--head in ui.css). */
  function keepRoom() {
    if (line.hidden) return main.style.removeProperty("--head");
    const head = getComputedStyle(root).getPropertyValue("--head");
    main.style.setProperty("--head", `calc(${head} + ${main.offsetTop - line.offsetTop}px)`);
  }

  return function open(page) {
    const { visit, places } = page;
    let wanted = ENGLISH;

    // Whoever has tapped the button reads the line right there, and whoever has written a message on the first screen
    // that it leads to. On all others it would only take room from what they came for.
    let isAfterMessage = false, readAt = null; // the place where somebody can read it

    function isRead() {
      line.hidden = true;
      keepRoom();
    }
    function follow() {
      if (line.hidden) return;
      const { now } = places, isOnTheWay = now.view === "listening" || (isAfterMessage && now.scene === "arrive" && !now.view);
      if (!isOnTheWay) readAt ??= now;
      if (readAt && readAt !== now) isRead();
    }

    async function turnTo(code, { byMessage = false, isKnown = false } = {}) {
      wanted = memory.language = code; // from now on no message turns the page
      let language;
      if (code !== ENGLISH) {
        try {
          const { load } = await import("./translation.js");
          language = await load(code, visit.catalogue.questions);
        } catch (error) {
          console.error(error); // the page stays as it is, and works. The next message tries again
          memory.language = null;
          return;
        }
      }
      if (wanted !== code) return; // there was another tap meanwhile
      if (language) other = code;
      now = code;
      speak(language);
      await visit.speak(language);
      root.lang = code;
      turn();
      tellStyles();
      line.hidden = !language || isKnown;
      fill(line, language && together(language.madeBy, el("span", {}, URGENT))); // where it has room for both (arrive.css)
      [isAfterMessage, readAt] = [byMessage, null];
      keepRoom();
      follow();
      places.again(); // now that the line has taken its room
      offer(now === ENGLISH ? other : ENGLISH);
      const urgent = document.getElementById("say-urgent");
      fill(urgent, language && URGENT);
      urgent.hidden = !language;
    }

    button.addEventListener("click", () => turnTo(now === ENGLISH ? other : ENGLISH));
    visit.on("change", ({ what }) => {
      const { language } = visit.finder;
      if (what === "words" && !memory.language && language !== ENGLISH && OFFERS[language]) turnTo(language, { byMessage: true });
      if (what === "words" && !line.hidden) readAt ??= places.now; // whoever writes once more in the same place has had the time
      if (what === "scene") follow();
      if (what === "joint" && readAt && !page.voice.agents.busy) isRead(); // the question which joint it is and the list behind it are one place, but two screens
    });
    onResize(line, keepRoom);
    // After a reload in the middle of a visit nobody has to read that line a second time.
    if (OFFERS[memory.language] && memory.language !== ENGLISH) return turnTo(memory.language, { isKnown: places.now.scene !== "arrive" });
  };
}
