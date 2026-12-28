// Puts the guard into a website that was built with the agentify-website toolkit. In your site.js:
//
//   import { guardAnswers } from "./guard/page.js";
//   guardAnswers(booted.engine); // right after boot(), with your own name for what it gives back
//
// Then every answer of your assistant is checked before the visitor sees it. Only this small file is loaded with your
// page. The others come with the first question.

const guarded = new WeakSet();
/** The other files. The browser asks for them only once. */
const load = () =>
  Promise.all([import("./check.js"), import("./show.js")]).then((files) => Object.assign({}, ...files));
const IS_RECEIPT = /^Browser action receipts/; // the toolkit's note of what a booking or an order came to
const isStruck = ({ type }) => type === "struck";
/** The name under which the toolkit offers an agent to another one. */
const toolName = (name) => name.replace(/[^A-Za-z0-9_]/g, "_");

/**
 * Checks every answer of the assistant.
 *
 * :param engine: what boot() gives you
 * :param told: what else is true, such as the text of your page. What your .hocon file tells the assistant counts already
 */
export function guardAnswers(engine, { told = "" } = {}) {
  if (!engine?.runTurn)
    throw new Error("The guard needs the engine that boot() gave back: guardAnswers(booted.engine)");
  if (guarded.has(engine)) return;
  guarded.add(engine);
  const watched = new WeakSet(),
    results = new Set(),
    instructions = new Set();
  let isDrawing = false;

  // Whatever a tool returns, the AI has to read. So all of it goes by here, in full. What another agent of your own
  // site says is not a result: an AI wrote that, too.
  const watch = (llm) => {
    if (watched.has(llm)) return;
    watched.add(llm);
    const ask = llm.chat.bind(llm),
      own = engine.top.network.config.tools ?? [];
    const agents = new Set(own.filter((one) => one.instructions).map(({ name }) => toolName(name)));
    llm.chat = (call) => {
      for (const { role, name, content } of call.messages) {
        if (role === "system") instructions.add(content);
        if (role === "tool" && !agents.has(name)) results.add(content);
      }
      // To read a long list takes a moment. The AI has to think now, so nobody waits for it.
      load().then(
        ({ check }) => check("", { results: [...results] }),
        () => {},
      );
      return ask(call);
    };
  };

  const answer = engine.runTurn.bind(engine);
  engine.runTurn = async (...question) => {
    if (!engine.history.length) results.clear(); // a new chat
    if (!engine.top) await engine.loadTop();
    watch(engine.top.llm);
    const result = await answer(...question);
    try {
      result.text = checked(result.text, await load());
    } catch (error) {
      console.error("The guard failed", error);
      result.text += "\n\nThe figures in this answer could not be checked.";
    }
    return result;
  };

  const checked = (text, { check, drawLines, noteIn }) => {
    const chat = document.querySelector("#ns-msgs"),
      language = document.documentElement.lang || "en";
    if (chat && !isDrawing)
      new MutationObserver(() => drawLines(chat, language)).observe(chat, { childList: true, subtree: true });
    isDrawing = Boolean(chat);
    const written = engine.history.filter(({ role }) => role === "user").map(({ content }) => content);
    const parts = check(text, {
      results: [...results, ...written.filter((one) => IS_RECEIPT.test(one))],
      visitor: written.filter((one) => !IS_RECEIPT.test(one)).join("\n"),
      told: [told, ...instructions, location.origin].join("\n"),
      language,
    });
    if (!parts.some(isStruck)) return text;
    // Markdown strikes a word like this: "~~£11.99~~". The toolkit's chat would show the signs, so drawLines() makes
    // lines of them.
    const marked = parts.map((part) => (isStruck(part) ? `~~${part.text}~~` : part.text)).join("");
    return `${marked}\n\n${noteIn(language, parts.filter(isStruck))}`;
  };
}
