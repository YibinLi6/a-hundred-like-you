// A few words for building pieces of a page. Text always goes in as text, never as HTML.

const useful = (children) => children.flat(Infinity).filter((child) => child !== null && child !== undefined && child !== false && child !== "");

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
    else node.setAttribute(name, value === true ? "" : value);
  }
  node.append(...useful(children));
  return node;
}

/** Puts new content into an element and returns it. */
export function fill(node, ...children) {
  node.replaceChildren(...useful(children));
  return node;
}

/** "7,430": numbers the way people in England write them. */
export const number = (value) => Number(value).toLocaleString("en-GB");

/** "one, two and three" */
export const list = (words, last = "and") => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} ${last} ${words.at(-1)}`);

/** Whether the visitor asked their computer for less movement. */
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
