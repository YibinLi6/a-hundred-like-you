// What a page needs that looks like the usual one and is not: a drawer of its own for its visit, and a white line that says
// so all the time. js/pulled.js has one thing cut off, and js/example.js shows somebody else's answer.

/** What the page keeps of a visit in this tab (page/memory.js), and that somebody wants no AI (agents/card-desk.js). */
const OF_THE_VISIT = /^hundred-(?:visit|shown|written|to-send|no-ai)$/;

/** All of that has another name here. So the usual page finds nothing of this visit, however somebody gets there. */
export function keepApart(name) {
  for (const way of ["getItem", "setItem", "removeItem"]) {
    const asEver = Storage.prototype[way];
    Storage.prototype[way] = function (item, ...value) {
      return asEver.call(this, OF_THE_VISIT.test(item) ? `${item} ${name}` : item, ...value);
    };
  }
}

/**
 * The line at the top of the page, and what leads out of it to the usual one.
 *
 * :param kind: a class for what stands before its words, see css/apart.css
 * :param wordsFor: (language) => { what, more, back, away }: the line, what else it says where there is room (css/apart.css),
 *   the words of its link, and a sentence for paper and for words that are copied
 */
export function sayAlways(kind, wordsFor) {
  const root = document.documentElement;
  const words = () => wordsFor(root.lang);
  document.head.append(
    Object.assign(document.createElement("link"), {
      rel: "stylesheet",
      href: new URL("../css/apart.css", import.meta.url).href,
    }),
  );
  const lines = new Set();
  const write = () => {
    const { what, more = "", back, away } = words();
    for (const line of lines) {
      const [says, paper, link] = line.children;
      says.replaceChildren(what, Object.assign(document.createElement("i"), { textContent: more && ` ${more}` }));
      paper.textContent = away;
      link.textContent = back;
    }
  };
  const lineIn = (place) => {
    const line = document.createElement("div"),
      link = Object.assign(document.createElement("a"), { href: "./" });
    line.className = `apart ${kind}`;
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
    root.style.setProperty("--apart", `${height}px`);
  };
  const begin = () => {
    const line = lineIn(document.body);
    const keep = () => keepRoom(line.offsetHeight);
    keep();
    new ResizeObserver(() => requestAnimationFrame(keep)).observe(line); // its letters may come later
    addEventListener("resize", keep);
  };
  if (document.body) begin();
  else document.addEventListener("DOMContentLoaded", begin);

  new MutationObserver((changes) => {
    for (const { target, attributeName } of changes) {
      if (attributeName === "lang") write();
      // A panel lies over the page, so it gets a line of its own. Only a call for help has none: nobody may read "only a
      // test" or "an example" above "Call 999 now".
      else if (target.matches(".panel[open]:not(.urgent)") && !target.querySelector(":scope > .apart")) lineIn(target);
    }
  }).observe(root, { attributeFilter: ["lang", "open"], subtree: true });
  sayItInCopies(words);
}

/** Words that leave the page by the clipboard or a phone's own menu begin with the line, too. */
function sayItInCopies(words) {
  const marked = (text) => {
    const { what, more, away } = words();
    return `${[what, more, away].filter(Boolean).join(" ")}\n\n${text}`;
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
