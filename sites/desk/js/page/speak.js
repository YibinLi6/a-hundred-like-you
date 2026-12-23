// Opens the guide of a partner site: its message box, the settings for the AI, the list of who was
// asked, and the notice that comes before any answer when somebody describes a sign that needs help now.
//
//   speak({ agents, words, card, onTurn });
//
// The evidence desk, the recovery desk and the hospital desks have the same copy of this file.

import { mountAsked } from "../../ui/asked.js";
import { el, fill } from "../../ui/dom.js";
import { mountGuide } from "../../ui/guide.js";
import { panel } from "../../ui/panel.js";
import { mountSetup } from "../../ui/setup.js";

const SET_UP = "Set up the AI guide";
const GO_ON = "It is not happening now. Go on";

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
export function speak({ agents, words, asked: askedWords, setup: setupWords, offersSetup = true, first, card, onTurn }) {
  let asked = ""; // the last words of the visitor
  let offers = offersSetup; // the settings are offered once, not after every message

  const toBegin = first && button("btn small to-begin", begin, first);
  const guide = mountGuide(byId("guide"), { agents, words, card, onTurn: follow, head: toBegin });
  const setup = mountSetup(byId("ai"), { agents, words: setupWords, tell: (text) => guide.say(text) });
  mountAsked(byId("asked"), { agents, words: askedWords });
  const notice = panel({ name: "urgent", title: "", close: "" });

  function begin() {
    guide.element.focus({ preventScroll: true }); // the button is about to go
    guide.send(first);
  }
  if (first) {
    agents.on("said", () => toBegin.remove());
    // On a phone it would cover too much of what comes further down.
    new IntersectionObserver(([{ isIntersecting }]) => toBegin.classList.toggle("passed", !isIntersecting)).observe(document.querySelector("h1"));
  }

  function goOn() {
    notice.close();
    guide.send(asked, { with: (text, options) => agents.send(text, { ...options, goOn: true }) });
  }

  function follow(turn, text) {
    asked = text;
    if (turn.urgent) {
      const { call, say } = turn.urgent;
      guide.show(turn.parts, { ways: [button("btn small", goOn, GO_ON)] });
      fill(notice.title, `Call ${call} now`);
      fill(notice.body, el("p", { class: "t-head" }, say),
        el("div", { class: "row" }, el("a", { class: "btn", href: `tel:${call}` }, `Call ${call}`), button("btn line", goOn, GO_ON)));
      notice.open();
      return;
    }
    const ways = onTurn(turn);
    if (turn.error?.code === "no-ai" && offers) {
      offers = false;
      ways.push(button("btn small", setup.open, SET_UP));
    }
    if (ways.length > 0) guide.show(turn.parts, { ways });
  }

  // The agents are loaded when somebody turns to the guide, or comes back from signing in to an AI.
  // A failure shows again, in plain words, with the first message.
  const start = () => agents.start().then(({ signIn }) => { if (signIn) guide.say(signIn.message); }, () => {});
  if (location.search) start();
  else guide.element.addEventListener("focusin", start, { once: true });
  return guide;
}
