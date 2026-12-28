// The page with one thing really cut off, for whoever wants to see what it does then: "Pull a plug" on "Check our work"
// leads to /?pulled=ai, /?pulled=recovery, /?pulled=north-east and /?pulled=nonsense. With any other address nobody
// loads this file (js/early.js).
//
// It stands between the page and the network, in this tab only. Whatever goes to that one place fails at once, as with
// a dead line. For "nonsense" it plays the AI itself, and nothing goes to a real one. Only the
// address is known elsewhere, to start again with it: what the page does then, it would do in earnest, too.

/** What the played AI says, one after the other. Somebody could send such a link to a patient, so nothing in it may do harm. */
export const NONSENSE = [
  { text: "For you the chance is 95%." },
  { text: "You should have the operation." },
  { text: '{"joint": "knee", "goals": [{"question": "fly to the Moon", "words": ' },
  { half: '{"joint": "elbow", "goals": [{"quest' },
];

/** An AI is asked at such an address, whether it is ours, the visitor's own or one on their computer. */
const AI = /\/chat\/completions$/,
  /** Here our relay says how much of the day's share is left. */
  SHARE = /\/allowance$/;

/** What is cut off for each word in the address: whether a request goes there. */
const PLUGS = {
  ai: () => goesToAnAi,
  nonsense: () => goesToAnAi,
  recovery: ({ SITES }) => goesTo(SITES.recovery),
  "north-east": ({ DESKS }) => goesTo(DESKS["north-east"]),
};
const goesToAnAi = ({ pathname }) => AI.test(pathname) || SHARE.test(pathname);
const goesTo = (origin) => (url) => url.origin === origin;

/** The line at the top of the page, and what leads out of it. The last sentence is for paper and for words that are copied. */
const SAYS = {
  en: {
    ai: "Only a test: the AI is unplugged.",
    recovery: "Only a test: the recovery desk is unplugged.",
    "north-east": "Only a test: the North East is unplugged.",
    nonsense: "Only a test: this AI writes nonsense.",
    back: "Plug it back in",
    swap: "Swap it back",
    away: "Not for your appointment.",
  },
  // not read yet
  es: {
    ai: "Solo una prueba: sin IA.",
    recovery: "Solo una prueba: sin la página de recuperación.",
    "north-east": "Solo una prueba: sin la región del Noreste.",
    nonsense: "Solo una prueba: esta IA escribe disparates.",
    back: "Volver a enchufar",
    swap: "Cambiarla de nuevo",
    away: "No la lleve a su cita.",
  },
  // not read yet
  zh: {
    ai: "这只是测试：AI的插头拔掉了。",
    recovery: "这只是测试：康复网页的插头拔掉了。",
    "north-east": "这只是测试：东北部地区的插头拔掉了。",
    nonsense: "这只是测试：这个AI在胡说。",
    back: "插回去",
    swap: "换回来",
    away: "请不要带去看医生。",
  },
};

/** Pulls the plug with this name. From then on every page in this tab with that address says so, all the time. */
export async function pull(plug) {
  if (!Object.hasOwn(PLUGS, plug)) return;
  keepApart(plug);
  sayIt(plug); // before anything can go wrong
  const isCut = PLUGS[plug](await import("../bridge/sites.js")); // written by build.mjs
  cut(isCut, plug === "nonsense" ? playTheAi : fail);
  if (plug === "nonsense") nameTheAi();
  if (plug === "ai") await sayOff();
}

/** What fetch() does when a line is dead. */
const fail = async () => {
  throw new TypeError("Failed to fetch");
};

/** From now on `instead` answers what would go there, and a hidden page from there never comes. */
function cut(isCut, instead) {
  const { fetch } = globalThis,
    goesThere = (address) => isCut(new URL(address, location.href));
  globalThis.fetch = (asked, how) =>
    goesThere(asked.url ?? asked) ? instead(new Request(asked, how)) : fetch(asked, how);
  const src = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, "src");
  Object.defineProperty(HTMLIFrameElement.prototype, "src", {
    ...src,
    set(address) {
      if (!goesThere(address)) src.set.call(this, address);
    },
  });
}

/** The page would hear of it with the first message, and say "AI guide: on" until then. */
async function sayOff() {
  const { Agents } = await import("../agents/agents.js"),
    asEver = Object.getOwnPropertyDescriptor(Agents.prototype, "isOut");
  Object.defineProperty(Agents.prototype, "isOut", {
    ...asEver,
    get() {
      return asEver.get.call(this) || this.mode !== "none";
    },
  });
}

// --- An AI that writes nonsense ------------------------------------------------------------------------

/** "Who was asked" names the AI that the page was given. Nobody may read there that a real one wrote this. */
function nameTheAi() {
  const { fetch } = globalThis;
  globalThis.fetch = async (asked, how) => {
    const response = await fetch(asked, how);
    if (!response.ok || !new URL(asked.url ?? asked, location.href).pathname.endsWith(".network.json")) return response;
    const network = await response.json();
    if (network.llm_config) network.llm_config.model_name = "nonsense, played by this page";
    return Response.json(network);
  };
}

let said = 0;

/** Answers a request as an AI does: all at once, or in a stream. */
export async function playTheAi(request) {
  if (SHARE.test(new URL(request.url).pathname)) return Response.json({}); // nobody has asked how much is left
  const { model, stream, tools = [] } = await request.json();
  const { text = "", half } = NONSENSE[said++ % NONSENSE.length];
  const message = { role: "assistant", content: half && !tools.length ? half : text },
    isCall = Boolean(half && tools.length);
  if (isCall)
    message.tool_calls = [
      { index: 0, id: `call-${said}`, type: "function", function: { name: tools[0].function.name, arguments: half } },
    ];
  const reply = (choice) => ({ id: `nonsense-${said}`, created: 0, model, choices: [{ index: 0, ...choice }] }),
    finish_reason = isCall ? "tool_calls" : "stop";
  if (!stream) return Response.json({ ...reply({ message, finish_reason }), object: "chat.completion" });
  const parts = [
    { delta: message, finish_reason: null },
    { delta: {}, finish_reason },
  ].map((part) => JSON.stringify({ ...reply(part), object: "chat.completion.chunk" }));
  return new Response([...parts, "[DONE]"].map((part) => `data: ${part}\n\n`).join(""), {
    headers: { "Content-Type": "text/event-stream" },
  });
}

// --- Nobody may take this page for the usual one -------------------------------------------------------

/** What the page keeps of a visit in this tab (page/memory.js), and that somebody wants no AI (agents/card-desk.js). */
const OF_THE_VISIT = /^hundred-(?:visit|shown|written|no-ai)$/;

/** All of that has another name here. So the usual page finds nothing of this visit, however somebody gets there. */
function keepApart(plug) {
  for (const way of ["getItem", "setItem", "removeItem"]) {
    const asEver = Storage.prototype[way];
    Storage.prototype[way] = function (name, ...value) {
      return asEver.call(this, OF_THE_VISIT.test(name) ? `${name} ${plug}` : name, ...value);
    };
  }
}

const words = (plug) => {
  const { [plug]: what, back, swap, away } = SAYS[document.documentElement.lang] ?? SAYS.en;
  return { what, back: plug === "nonsense" ? swap : back, away };
};

function sayIt(plug) {
  const root = document.documentElement;
  document.head.append(
    Object.assign(document.createElement("link"), {
      rel: "stylesheet",
      href: new URL("../css/pulled.css", import.meta.url).href,
    }),
  );
  const lines = new Set();
  const write = () => {
    const { what, back, away } = words(plug);
    for (const line of lines) {
      const [says, paper, link] = line.children;
      says.textContent = what;
      paper.textContent = away;
      link.textContent = back;
    }
  };
  const lineIn = (place) => {
    const line = document.createElement("div"),
      link = Object.assign(document.createElement("a"), { href: "./" });
    line.className = "pulled";
    line.role = "note";
    line.append(document.createElement("b"), document.createElement("span"), link);
    lines.add(line);
    write();
    place.prepend(line);
    return line;
  };

  /** The line takes its height from what the first look at a scene can show, as the one about the language does. */
  const keepRoom = (height) => {
    root.style.removeProperty("--head");
    const head = getComputedStyle(root).getPropertyValue("--head");
    root.style.setProperty("--head", `calc(${head} + ${height}px)`);
    root.style.setProperty("--pulled", `${height}px`);
  };
  const begin = () => {
    const line = lineIn(document.body);
    new ResizeObserver(() => keepRoom(line.offsetHeight)).observe(line);
    addEventListener("resize", () => keepRoom(line.offsetHeight));
  };
  if (document.body) begin();
  else document.addEventListener("DOMContentLoaded", begin);

  new MutationObserver((changes) => {
    for (const { target, attributeName } of changes) {
      if (attributeName === "lang") write();
      // A panel lies over the page, so it gets a line of its own. Only a call for help has none: nobody may read "only a
      // test" above "Call 999 now".
      else if (target.matches(".panel[open]:not(.urgent)") && !target.querySelector(":scope > .pulled")) lineIn(target);
    }
  }).observe(root, { attributeFilter: ["lang", "open"], subtree: true });
  sayItInCopies(plug);
}

/** Words that leave the page by the clipboard or a phone's own menu begin with the line, too. */
function sayItInCopies(plug) {
  const marked = (text) => {
    const { what, away } = words(plug);
    return `${what} ${away}\n\n${text}`;
  };
  const { clipboard } = navigator,
    write = clipboard?.writeText.bind(clipboard),
    share = navigator.share?.bind(navigator);
  if (write) clipboard.writeText = (text) => write(marked(text));
  if (share) navigator.share = (what) => share({ ...what, text: marked(what.text ?? "") });
  document.addEventListener("copy", (event) => {
    const text = getSelection().toString();
    if (!text || event.target.closest?.("input, textarea")) return;
    event.clipboardData.setData("text/plain", marked(text));
    event.preventDefault();
  });
}
