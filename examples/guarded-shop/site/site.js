// Fills the shelf, shows the stand-in's answers, and starts the assistant with the guard in front of it.

import { check } from "./guard/check.js";
import { guardAnswers } from "./guard/page.js";
import { show } from "./guard/show.js";
import { SHELF } from "./site-actions.js";

for (const { name, price, left } of SHELF.pots) {
  const row = document.querySelector("#shelf").insertRow();
  for (const text of [name, `£${price.toFixed(2)}`, left || "Sold out"]) row.insertCell().textContent = text;
}

// Without an AI: each answer goes through the same check as one of the assistant's.
const STAND_IN = {
  "a price that is wrong": "The speckled mug is down to £11.99 this week, and we have 3 left.",
  "a price that is right, and a sum": "The speckled mug costs £14.50. Two of them come to £29.",
  "a delivery nobody promised": "The tall vase is 28 cm high. Order today and it arrives in 2 days.",
  "stars and customers": "Our mugs have 4.8 stars from 213 customers.",
  "an hour when we are closed": "We are open on Saturday from 10 to 1, and on Tuesday until 7 pm.",
};
const choice = document.querySelector("#says");
const showIt = () => show(document.querySelector("#shown"), check(STAND_IN[choice.value], { results: [SHELF] }));
for (const about of Object.keys(STAND_IN)) choice.append(new Option(about));
choice.addEventListener("change", showIt);
showIt();

const status = document.querySelector("#assistant-status");
try {
  const { boot } = await import("./runtime/index.js");
  const { engine } = await boot("#agent-app", {
    originUrl: new URL("./", import.meta.url).href,
    sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", import.meta.url).href,
  });
  guardAnswers(engine);
  document.querySelector("#ns-msgs .ns-msg.bot").textContent = "Ask me what is on the shelf.";
  status.textContent =
    engine.publisherFundedLLM || engine.byokKey
      ? "The assistant is ready."
      : "The assistant needs a key for your AI provider. Add it in the settings below.";
} catch (error) {
  status.textContent = "The assistant could not load. You can still use the page.";
  console.error("Assistant startup failed", error);
}
