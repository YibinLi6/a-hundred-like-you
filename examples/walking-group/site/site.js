// Puts the assistant into the page. This is the official template's site.js without its
// confirmation dialogs, because this site has nothing to book or order.

export class AssistantMount {
  /** The first message in the chat: what the assistant can do here. */
  static GREETING = "Ask me about our walks, or how others got on after a new hip or knee.";

  /** Starts the assistant and says in the status line how that went. */
  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      const { boot } = await import("./runtime/index.js");
      const { engine } = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      AssistantMount.engine = engine;
      AssistantMount.defaultConsent = engine.onConsent;
      engine.onConsent = AssistantMount.consent;
      const needsKey = AssistantMount.needsKey(engine);
      status.textContent = needsKey
        ? "The assistant needs a key for your AI provider. Add it in AI model settings below."
        : "The assistant is ready.";
      if (!needsKey) AssistantMount.greet();
      return engine;
    } catch (error) {
      // The page must keep working without the assistant.
      status.textContent = "The assistant could not load. You can still use the page.";
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  static needsKey(engine) {
    return !engine.mockLLM && !engine.publisherFundedLLM && (!engine.byokKey || engine.byokKey === "demo");
  }

  static greet() {
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (first) first.textContent = AssistantMount.GREETING;
  }

  /**
   * Asks the visitor, with the runtime's card, whether to contact another website. It moves the
   * focus to the card and back to the chat, so that a screen reader reads it.
   */
  static async consent(info) {
    const answer = AssistantMount.defaultConsent(info);
    const card = [...document.querySelectorAll("#ns-msgs .ns-consent")].at(-1);
    const title = card?.querySelector(".ns-consent-title");
    if (title) {
      card.setAttribute("role", "group");
      card.setAttribute("aria-label", title.textContent);
      const active = document.activeElement;
      if (!active || active === document.body || active.closest("#agent-app")) {
        // Enter does nothing on a title, so a stray Enter answers nothing.
        title.tabIndex = -1;
        title.focus();
      }
    }
    const decision = await answer;
    if (!document.activeElement || document.activeElement === document.body)
      document.querySelector("#ns-input")?.focus();
    return decision;
  }
}

if (typeof window !== "undefined") await AssistantMount.start();
