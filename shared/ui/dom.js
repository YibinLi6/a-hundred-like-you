// A few words for building pieces of a page. Text always goes in as text, never as HTML.
//
// A sentence from translate.js can stand wherever a text can. The page remembers where it shows one, so
// that turn() can write it there in another language, while everything around it stays as it is.

import { beside, Sentence, spokenNow } from "./translate.js";

/**
 * Where letters are large, a line ends between two words. A language without spaces says where that is, and ui.css lets
 * it end nowhere else. The last is for a part of a headline that is an element of its own, and for the buttons of a switch.
 */
const LARGE = "h1, h2, h3, h4, .t-title, .btn, .whole-words";

const isText = (child) => typeof child === "string" || child instanceof Sentence;

/**
 * What there is to show. Texts right beside each other become one, because a space of its own can get lost:
 * if something hidden comes after it, Chrome tells a screen reader "And the pain?88 of 100".
 */
function useful(children) {
  const all = [];
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false || child === "") continue;
    all.push(isText(child) && isText(all.at(-1)) ? beside(all.pop(), child) : child);
  }
  return all;
}

/**
 * Makes an element: el("p", { class: "note" }, "Some ", el("b", {}, "words")).
 * A property that starts with "on" is a listener, `dataset` and `style` take objects, true and
 * false set or leave out an attribute, and empty children are skipped.
 */
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (name.startsWith("on")) node.addEventListener(name.slice(2).toLowerCase(), value);
    else if (name === "dataset") Object.assign(node.dataset, value);
    else if (name === "style") for (const [key, set] of Object.entries(value)) node.style.setProperty(key, set);
    else label(node, name, value === true ? "" : value);
  }
  node.append(...nodesOf(children, node));
  return node;
}

/** Puts new content into an element and returns it. */
export function fill(node, ...children) {
  node.replaceChildren(...nodesOf(children, node));
  return node;
}

/**
 * Calls `act` whenever one of these elements has got another size, in the next frame. What it changes there may
 * change sizes, too. A browser that is just handing out sizes keeps those back, and Safari complains about it.
 */
export function onResize(elements, act) {
  const sizes = new ResizeObserver(() => requestAnimationFrame(() => act()));
  for (const element of [elements].flat()) sizes.observe(element);
}

/** Whether it has a place on the page now. Safari before 17.4 has no checkVisibility(), which would say the same. */
export const isShown = (node) => node.getClientRects().length > 0;

/**
 * When the bar at the foot of the window rises over what the visitor needs next, the page moves up with it. Where they have
 * scrolled away from that, it stays, and also while that is only fading, with a scene that has gone (page/turning.js).
 *
 * :param find: () => the element that has to be in sight now, or nothing
 */
export function keepAbove(bar, find) {
  let was = 0;
  onResize(bar, () => {
    const { top, height } = bar.getBoundingClientRect(),
      hasGrown = height > was,
      one = find();
    was = height;
    if (!hasGrown || !one || !isShown(one) || one.closest("[inert]")) return;
    const at = one.getBoundingClientRect();
    if (at.bottom > top && at.top < innerHeight) one.scrollIntoView({ block: "nearest", behavior: "instant" });
  });
}

/** Sets an attribute that can be a sentence, such as aria-label. */
export function label(node, name, value) {
  if (value instanceof Sentence) return remember(node, name, () => node.setAttribute(name, value));
  delete writes.get(node)?.[name];
  node.setAttribute(name, value);
}

const shown = new Set(); // weak references to whatever shows a sentence. What is gone can be forgotten
const writes = new WeakMap(); // the same nodes, each with { text, or the name of an attribute: writes it }

function remember(node, what, write) {
  if (!writes.has(node)) shown.add(new WeakRef(node));
  writes.set(node, { ...writes.get(node), [what]: write });
  write();
}

/** Whether a node shows a sentence, and not a text of its own. */
export const shows = (node) => writes.has(node);

/** Writes every sentence again where it stands, in the language that the page speaks now. */
export function turn() {
  for (const reference of shown) {
    const node = reference.deref();
    if (node) for (const write of Object.values(writes.get(node))) write();
    else shown.delete(reference);
  }
}

/** Here a line may end. If it weren't hidden, Chrome would tell a screen reader of a space. */
const lineEnd = () => el("wbr", { "aria-hidden": "true" });

function nodesOf(children, node) {
  const isLarge = node.matches?.(LARGE);
  const inWords = (piece) => {
    const { atWords } = spokenNow();
    return isLarge && atWords && typeof piece === "string"
      ? atWords(piece).flatMap((words, i) => (i > 0 ? [lineEnd(), words] : words))
      : piece;
  };
  return useful(children).flatMap((child) => (child instanceof Sentence ? inNodes(child, inWords) : inWords(child)));
}

/** A sentence as nodes. The first is always a text, if only an empty one, and stays where it is for good. */
function inNodes(sentence, inWords) {
  const start = document.createTextNode("");
  let rest = [];
  remember(start, "text", () => {
    for (const node of rest) node.remove();
    const pieces = sentence.pieces.flatMap(inWords);
    start.data = typeof pieces[0] === "string" ? pieces.shift() : "";
    rest = pieces.map((piece) =>
      piece.pieces
        ? el("span", { lang: piece.lang }, piece.pieces)
        : piece.nodeType
          ? piece
          : document.createTextNode(piece.text ?? piece),
    );
    start.after(...rest);
  });
  return [start, ...rest];
}

/** Makes a box for text as high as what is written in it. Its style sheet says how low and how high it may be. */
export function fitToText(box) {
  box.style.height = "";
  box.style.height = `${box.scrollHeight + box.offsetHeight - box.clientHeight}px`; // with its borders
}

/** "7,430": numbers the way people in England write them. In a sentence of translate.js they need no help. */
export const number = (value) => Number(value).toLocaleString("en-GB");

/** "one, two and three" */
export const list = (words, last = "and") =>
  words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} ${last} ${words.at(-1)}`;

/** Whether the visitor asked their computer for less movement. */
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
