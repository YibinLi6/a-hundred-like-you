// Fills the table of beds and starts the assistant.

import { BEDS } from "./site-actions.js";

for (const { bed, work, yearly, free } of BEDS) {
  const row = document.querySelector("#beds").insertRow();
  for (const text of [bed, work, yearly, free ? "Yes" : "No"]) row.insertCell().textContent = text;
}

const status = document.querySelector("#assistant-status");
try {
  const { boot } = await import("./runtime/index.js");
  const { engine } = await boot("#agent-app", { originUrl: new URL("./", import.meta.url).href, sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", import.meta.url).href });
  const { onConsent } = engine;
  // The card that asks before another website is asked gets the focus, so that a screen reader reads it.
  engine.onConsent = (info) => {
    const answer = onConsent(info), title = [...document.querySelectorAll(".ns-consent-title")].at(-1);
    title?.setAttribute("tabindex", "-1");
    title?.focus();
    return answer;
  };
  document.querySelector("#ns-msgs .ns-msg.bot").textContent = "Ask me about our beds, or how others got on after a new hip or knee.";
  status.textContent = engine.publisherFundedLLM || engine.byokKey ? "The assistant is ready." : "The assistant needs a key for your AI provider. Add it in the settings below.";
} catch (error) {
  status.textContent = "The assistant could not load. You can still use the page.";
  console.error("Assistant startup failed", error);
}
