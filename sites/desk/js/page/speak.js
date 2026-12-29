// Opens the guide of a partner site: its message box, the settings for the AI, the list of who was
// asked, and the notice that comes before any answer when somebody describes a sign that needs help now.
//
//   speak({ agents, words, card, onTurn });
//
// The evidence desk, the recovery desk and the hospital desks have the same copy of this file.

import { mountAsked } from "../../ui/asked.js";
import { el } from "../../ui/dom.js";
import { mountGuide } from "../../ui/guide.js";
import { FOR_SETTINGS, mountSetup } from "../../ui/setup.js";
import { t } from "../../ui/translate.js";
import { urgentNotice } from "../../ui/urgent.js";

const SET_UP = t`Set up the AI guide`,
  SETTINGS = t`AI settings`,
  READER = t`An AI reads what you type.`;
const phone = matchMedia("(max-width: 40rem)"),
  low = matchMedia("(max-height: 37.5rem)");
export const isOnPhone = () => phone.matches;
/** On a phone more buttons than these would push the answer, or each other, out of sight. */
const mostWays = () => (!phone.matches ? Infinity : low.matches ? 2 : 3);

/** Whoever has moved the page by this share of the window reads on. */
const READS_ON = 0.12;

const byId = (id) => document.getElementById(id);
const button = (look, onClick, words) => el("button", { class: look, type: "button", onClick }, words);

/**
 * agents      the site's Agents, from its openDesk()
 * words       what the message box and the agents say, as in shared/ui/guide.js
 * asked       what the list of who was asked says, as in shared/ui/asked.js
 * setup       what the settings for the AI say, as in shared/ui/setup.js
 * offersSetup  false where onTurn() names a shorter way to an AI
 * first       a question to begin with, on a button beside the message box
 * card(ref)   what a reference in an answer leads to, as { title, href }
 * onTurn(turn)  hears of every answer and returns links or buttons that belong to it
 */
export function speak({
  agents,
  words,
  asked: askedWords,
  setup: setupWords,
  offersSetup = true,
  first,
  card,
  onTurn,
}) {
  let asked = ""; // the last words of the visitor
  let offers = offersSetup; // the settings are offered once, not after every message

  const toBegin = first && button("btn small to-begin", begin, first);
  const guide = mountGuide(byId("guide"), { agents, words, card, onTurn: follow, waysOn: waysAfter, head: toBegin });
  const setup = mountSetup(byId("ai"), {
    agents,
    words: setupWords,
    tell: (text) => guide.say(text),
    rest: agents.rest ? (off) => agents.rest(off) : null,
  });
  mountAsked(byId("asked"), { agents, words: askedWords });
  const urgent = urgentNotice({
    agents,
    guide,
    goOn: () => guide.send(asked, { with: (text, options) => agents.goOn(options) }),
  });
  agents.on("said", ({ who, text }) => {
    if (who === "visitor") asked = text;
  });

  function begin() {
    guide.element.focus({ preventScroll: true }); // the button is about to go
    guide.send(first, { byButton: true });
  }
  if (first) {
    // On a phone it would cover too much of what comes further down.
    const look = () => toBegin.classList.toggle("passed", scrollY > READS_ON * innerHeight);
    addEventListener("scroll", look, { passive: true });
    look();
    const end = agents.on("said", () => {
      end();
      removeEventListener("scroll", look);
      toBegin.remove();
    });
  }

  // Who reads what somebody types stands above the box while they are at it.
  const box = guide.element.querySelector("textarea"),
    reader = el("p", { class: "reader", id: "guide-reader" }, READER);
  const tellReader = () => {
    reader.hidden = agents.mode === "none";
    if (reader.hidden)
      box.removeAttribute("aria-describedby"); // a screen reader reads out hidden descriptions, too
    else box.setAttribute("aria-describedby", reader.id);
  };
  box.form.before(reader);
  for (const news of ["change", "relay"]) agents.on(news, tellReader);
  tellReader();

  function follow(turn) {
    if (turn.urgent) {
      guide.show(turn.parts, urgent.bar(turn.urgent));
      urgent.open(turn.urgent);
      return;
    }
    if (turn.error) return; // what helps on stands there already, next to "Try again"
    const ways = waysAfter(turn);
    if (ways.length > 0) guide.show(turn.parts, { ways });
  }

  /** What belongs to an answer, the most useful first, and the settings where they help on. */
  function waysAfter(turn) {
    const ways = onTurn(turn).filter(Boolean),
      code = turn.error?.code,
      last = [];
    if (FOR_SETTINGS.includes(code)) last.push(button("btn small line", setup.open, SETTINGS));
    // When an AI has failed, "Try again" stands in front of these.
    const room = mostWays() - last.length - (turn.error && code !== "no-ai" ? 1 : 0);
    if (code === "no-ai" && offers && !agents.off && ways.length < room) {
      offers = false;
      ways.push(button("btn small", setup.open, SET_UP));
    }
    return [...ways.slice(0, room), ...last];
  }

  // The agents are loaded when somebody turns to the guide or its settings, or comes back from signing in to an AI.
  // A failure shows again, in plain words, with the first message.
  const start = () =>
    agents.start().then(
      ({ signIn }) => {
        if (signIn) guide.say(signIn.message);
      },
      () => {},
    );
  if (location.search) start();
  else
    for (const [part, turned] of [
      [guide.element, "focusin"],
      [byId("ai"), "click"],
    ])
      part.addEventListener(turned, start, { once: true });
  guide.element.addEventListener("input", () => agents.getReady(), { once: true });
  return guide;
}
