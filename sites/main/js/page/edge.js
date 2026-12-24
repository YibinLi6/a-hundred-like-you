// The guide's bar covers the end of the window. When a scene opens, a line of words that lies across the bar's edge
// looks like a fault. So the part of the page that this line belongs to moves down until the line begins behind the bar.
// Above it everything is whole then, and the paper goes on behind it, so everybody sees that there is more. Nothing
// moves farther than one line or one button is high. And nothing moves for somebody who has begun to scroll.

import { onResize } from "../../ui/dom.js";

/** So many pixels can be missing before anybody sees that a line is cut. */
const SPARE = 2;
/** What moves can bring something else to the edge, such as a line in the column beside it. */
const TRIES = 4;
/** These arrange their own first look (answer.css, scenes.css, arrive.css). */
const BY_THEMSELVES = ".arrive, .pictures, .listening, .about, .look, .stand, .ears";
/** What gets printed as it stands moves as a whole. */
const AS_ONE = ".paper, .fridge-paper";

const pen = document.createElement("canvas").getContext("2d"), range = document.createRange();

/** Where the letters of a line begin and end. Its box is higher, because a font has room above and below them. */
function lettersIn(text, box) {
  const { fontStyle, fontWeight, fontSize, fontFamily } = getComputedStyle(text.parentElement);
  pen.font = `${fontStyle} ${fontWeight} ${fontSize} ${fontFamily}`;
  const { fontBoundingBoxAscent: over, fontBoundingBoxDescent: under, actualBoundingBoxAscent: up, actualBoundingBoxDescent: down } = pen.measureText(text.data);
  return { top: box.top + over - up, bottom: box.bottom - under + down };
}

const liesAcross = ({ top, bottom }, edge) => top < edge - SPARE && bottom > edge + SPARE;
/** What is folded up has a place, too, and so has what only keeps it for later. */
const isSeen = (element) => !element.matches("details:not([open]) > :not(summary)") && getComputedStyle(element).visibility === "visible";

/** All that lies across the edge in an element, lines of words and buttons: [{ element, top }]. */
function across(edge, element) {
  if (element.matches(BY_THEMSELVES)) return [];
  return [...element.childNodes].flatMap((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      range.selectNodeContents(node);
      return [...range.getClientRects()].filter((box) => liesAcross(box, edge)).map((box) => lettersIn(node, box))
        .filter((letters) => liesAcross(letters, edge)).map(({ top }) => ({ element, top }));
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return [];
    const box = node.getBoundingClientRect(), isBox = box.height > 0; // display: contents has none, but its parts have
    if (isBox && !(liesAcross(box, edge) && isSeen(node))) return [];
    return isBox && node.matches(".btn") ? [{ element: node, top: box.top }] : across(edge, node);
  });
}

const areBesideEachOther = (one, other) => {
  const a = one.getBoundingClientRect(), b = other.getBoundingClientRect();
  return a.height > 0 && b.height > 0 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
};

/** What can move down for an element without leaving something behind that stands beside it. */
function partOf(element, scene) {
  let part = element.closest(AS_ONE) ?? element;
  while (part !== scene) {
    const { display, position } = getComputedStyle(part), next = part.parentElement;
    const isOnItsOwn = !/^(?:inline|contents|table-)/.test(display) && !/absolute|fixed/.test(position);
    if (isOnItsOwn && [...next.children].every((other) => other === part || !areBesideEachOther(part, other))) return part;
    part = next;
  }
  return null;
}

/** Returns open(scene), to be called with every scene that opens at its top, or with null. */
export function edge(bar) {
  const moved = new Map(); // each part that has moved, and how far
  let scene = null, isAtTop = false;

  function move(part, by) {
    if (!moved.has(part)) part.style.setProperty("--was", getComputedStyle(part).marginTop);
    moved.set(part, (moved.get(part) ?? 0) + by);
    part.style.setProperty("--down", `${moved.get(part)}px`);
    part.dataset.down = "";
  }

  function goBack() {
    for (const part of moved.keys()) {
      for (const name of ["--was", "--down"]) part.style.removeProperty(name);
      delete part.dataset.down;
    }
    moved.clear();
  }

  function settle() {
    if (!isAtTop || !scene || scene.hidden) return;
    goBack();
    const { top } = bar.getBoundingClientRect();
    if (top >= innerHeight) return; // on a phone on its side it stands at the end of the page
    for (let i = 0; i < TRIES; i += 1) {
      const far = new Map(); // of two lines in one part, the higher one says how far
      for (const { element, top: from } of across(top, scene)) {
        const part = partOf(element, scene);
        if (part) far.set(part, Math.max(far.get(part) ?? 0, Math.ceil(top - from)));
      }
      if (!far.size) return;
      for (const [part, by] of far) move(part, by);
    }
  }

  addEventListener("scroll", () => { if (scrollY > SPARE) isAtTop = false; }, { passive: true });
  addEventListener("resize", settle);
  onResize([bar, ...document.querySelectorAll(".scene")], settle);

  return (opened) => {
    scene = opened;
    isAtTop = scrollY <= SPARE;
    settle();
  };
}
