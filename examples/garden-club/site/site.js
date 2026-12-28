// Shows the beds, starts the assistant, and asks a ready question when somebody taps it.

import { BEDS } from "./site-actions.js";

const add = (parent, name, text = "") =>
  Object.assign(parent.appendChild(document.createElement(name)), { textContent: text });
for (const { bed, work, highInCm, yearly, free } of BEDS) {
  const card = add(document.querySelector(".beds"), "li"),
    drawing = add(card, "div");
  drawing.className = free ? "bed" : "bed taken";
  drawing.style.setProperty("--high", `${highInCm / 20}rem`);
  add(card, "h3", `Bed ${bed}`);
  add(card, "p", work);
  add(card, "p", `${yearly} a year`);
  add(card, "strong", free ? "Free" : "Taken");
}

const status = document.querySelector("#assistant-status"),
  app = document.querySelector("#agent-app");
try {
  const { boot } = await import("./runtime/index.js");
  const { engine } = await boot("#agent-app", {
    originUrl: new URL("./", import.meta.url).href,
    sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", import.meta.url).href,
  });
  const { onConsent } = engine;
  // The card that asks before another website is asked gets the focus, so that a screen reader reads it.
  engine.onConsent = (info) => {
    const answer = onConsent(info),
      title = [...document.querySelectorAll(".ns-consent-title")].at(-1);
    title?.setAttribute("tabindex", "-1");
    title?.focus();
    return answer;
  };
  const messages = app.querySelector("#ns-msgs"),
    line = app.querySelector(".ns-inputbar"),
    isBusy = () => line.dataset.turnActive === "true";
  messages.querySelector(".bot").textContent = "Ask me about our beds, or how others got on after a new hip or knee.";
  // The chat ends with the note from A Hundred Like You and scrolls there. So it goes back to where the answer begins.
  new MutationObserver(() =>
    requestAnimationFrame(() => {
      const answer = [...messages.querySelectorAll(".user ~ .bot:not(.ns-consent, .ns-private-note)")].at(-1);
      if (answer && !isBusy())
        messages.scrollTop += answer.getBoundingClientRect().top - messages.getBoundingClientRect().top;
    }),
  ).observe(line, { attributeFilter: ["data-turn-active"] });
  for (const question of document.querySelectorAll(".question")) {
    question.disabled = false;
    question.addEventListener("click", () => {
      app.scrollIntoView();
      if (isBusy()) return; // with the last one
      app.querySelector("#ns-input").value = question.textContent;
      app.querySelector("#ns-send").click();
    });
  }
  status.textContent =
    engine.publisherFundedLLM || engine.byokKey
      ? "The assistant is ready."
      : "The assistant needs a key for your AI provider. Add it in the settings below.";
} catch (error) {
  status.textContent = "The assistant could not load. You can still use the page.";
  console.error("Assistant startup failed", error);
}
