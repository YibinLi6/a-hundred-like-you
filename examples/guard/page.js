// Puts the guard into a website that was built with the agentify-website toolkit. In your site.js:
//
//   import { guardAnswers } from "./guard/page.js";
//   guardAnswers(engine); // right after boot(), which gives you the engine
//
// Then every answer of your assistant is checked before the visitor sees it.

import { check } from "./check.js";

const STRUCK = /~~([^~]+)~~/;
const IS_RECEIPT = /^Browser action receipts/; // the toolkit's note of what a booking or an order came to
const isStruck = ({ type }) => type === "struck";
/** The name under which the toolkit offers an agent to another one. */
const toolName = (name) => name.replace(/[^A-Za-z0-9_]/g, "_");

/** What stands under an answer in which something was struck. Not everybody can see a line through a word. */
const noteFor = (struck) => `Crossed out: ${struck.map(({ text, why }) => `${text}, ${why}`).join("; ")}.`;

/**
 * Checks every answer of the assistant.
 *
 * :param engine: what boot() gives you
 * :param told: what else is true, such as the text of your page. What your .hocon file tells the assistant counts already
 * :param note: gets the struck parts, [{ text, why }], and gives the sentence under the answer, for a page that is not
 *   in English
 */
export function guardAnswers(engine, { told = "", note = noteFor } = {}) {
  const watched = new WeakSet(), results = new Set(), instructions = new Set();

  // Whatever a tool returns, the AI has to read. So all of it goes by here, in full. What another agent of your own
  // site says is not a result: an AI wrote that, too.
  const watch = (llm) => {
    if (watched.has(llm)) return;
    watched.add(llm);
    const ask = llm.chat.bind(llm), own = engine.top.network.config.tools ?? [];
    const agents = new Set(own.filter((one) => one.instructions).map(({ name }) => toolName(name)));
    llm.chat = (call) => {
      for (const { role, name, content } of call.messages) {
        if (role === "system") instructions.add(content);
        if (role === "tool" && !agents.has(name)) results.add(content);
      }
      return ask(call);
    };
  };

  const answer = engine.runTurn.bind(engine);
  engine.runTurn = async (...question) => {
    if (!engine.history.length) results.clear(); // a new chat
    watch(engine.top.llm);
    const result = await answer(...question);
    const written = engine.history.filter(({ role }) => role === "user").map(({ content }) => content);
    const parts = check(result.text, {
      results: [...results, ...written.filter((text) => IS_RECEIPT.test(text))],
      visitor: written.filter((text) => !IS_RECEIPT.test(text)).join("\n"),
      told: [told, ...instructions, location.origin].join("\n"),
    });
    const struck = parts.filter(isStruck);
    if (struck.length) result.text = `${parts.map((part) => (isStruck(part) ? `~~${part.text}~~` : part.text)).join("")}\n\n${note(struck)}`;
    return result;
  };

  // Markdown strikes a word like this: "~~£11.99~~". The toolkit's chat shows the signs instead of a line, so draw it.
  const chat = document.querySelector("#ns-msgs");
  if (chat) new MutationObserver(() => drawLines(chat)).observe(chat, { childList: true, subtree: true });
}

function drawLines(chat) {
  for (const texts = document.createTreeWalker(chat, NodeFilter.SHOW_TEXT); texts.nextNode();) {
    const text = texts.currentNode, found = STRUCK.exec(text.data);
    if (!found || text.parentElement.closest(".ns-msg.user")) continue;
    const rest = text.splitText(found.index);
    rest.data = rest.data.slice(found[0].length);
    rest.before(lineThrough(found[1]));
  }
}

function lineThrough(text) {
  const line = document.createElement("s");
  line.textContent = text;
  return line;
}

/**
 * Shows a checked text anywhere on your page.
 *
 * :param element: what holds it. What was there before is gone
 * :param parts: what check() gave you
 */
export function show(element, parts, { note = noteFor } = {}) {
  const struck = parts.filter(isStruck);
  element.replaceChildren(...parts.map((part) => (isStruck(part) ? lineThrough(part.text) : part.text)));
  if (struck.length) element.append(document.createElement("br"), note(struck));
}
