// The guide's bar covers the end of the window, and so does the row of buttons above it that stays in sight below a long
// list. When a scene opens, a line of words that lies across their edge looks like a fault. So the part of the page that
// this line belongs to moves down until the line begins behind them. Above everything is whole then, and the paper goes
// on behind, so everybody sees that there is more. Nothing moves farther than what was cut is high. And nothing moves
// for somebody who has begun to scroll.

import { onResize } from "../../ui/dom.js";

/** So many pixels can be missing before anybody sees that a line is cut. */
const SPARE = 2;
/** What moves can bring something else to the edge, such as a line in the column beside it. */
const TRIES = 6;
/** These arrange their own first look (answer.css, scenes.css, arrive.css), but not what waits below the people or below the switch on a low phone. */
const BY_THEMSELVES =
  ".arrive, .listening, .about .first > :not(.same, .promise), #answer .look > :not(.also, .pain), .stand, .ears";
/** Nobody should take the first answers to a question for all there are. So they are in sight together, or not at all. */
const TOGETHER = ".btn, .degrees";
/** These move as a whole: what gets printed as it stands, and a list with its title. Where people stand above a question, they get the room instead (answer.css). */
const AS_ONE = ".paper, .fridge-paper, .signs section, #pain .look";
/** A button of words is as high as a finger, and reaches so many pixels over what stands above and below it. */
const REACH = 18;
/** So many milliseconds without a new word have to pass. While a number counts up, nothing is measured. */
const QUIET = 100;
/** Letters as high as this many pixels are a picture. "999" says what it says when its foot is missing, and must not go. */
const HUGE = 56;

const pen = document.createElement("canvas").getContext("2d"),
  range = document.createRange();

/** Where the letters of a line begin and end. Its box is higher, because a font has room above and below them. */
function lettersIn(text, box) {
  const { fontStyle, fontWeight, fontSize, fontFamily } = getComputedStyle(text.parentElement);
  pen.font = `${fontStyle} ${fontWeight} ${fontSize} ${fontFamily}`;
  const {
    fontBoundingBoxAscent: over,
    fontBoundingBoxDescent: under,
    actualBoundingBoxAscent: up,
    actualBoundingBoxDescent: down,
  } = pen.measureText(text.data);
  return { top: box.top + over - up, bottom: box.bottom - under + down };
}

const liesAcross = ({ top, bottom }, edge) => top < edge - SPARE && bottom > edge + SPARE;
/** What is folded up has a place, too, and so has what only keeps it for later. */
const isSeen = (element) =>
  !element.matches("details:not([open]) > :not(summary)") && getComputedStyle(element).visibility === "visible";

/** All that lies across the edge in an element, lines of words and buttons: [{ element, top }]. */
function across(edge, element) {
  if (element.matches(BY_THEMSELVES)) return [];
  return [...element.childNodes].flatMap((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      range.selectNodeContents(node);
      return [...range.getClientRects()]
        .filter((box) => liesAcross(box, edge))
        .map((box) => lettersIn(node, box))
        .filter((letters) => liesAcross(letters, edge) && letters.bottom - letters.top < HUGE)
        .map(({ top }) => ({ element, top }));
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return [];
    const box = node.getBoundingClientRect(),
      isBox = box.height > 0; // display: contents has none, but its parts have
    if (isBox && !(liesAcross(box, edge) && isSeen(node))) return [];
    return isBox && node.matches(TOGETHER) ? [{ element: node, top: box.top }] : across(edge, node);
  });
}

/** Whether an element has a place of its own among the others, and is not laid over them. */
const isInLine = (element) => !element.matches(".foot") && !/absolute|fixed/.test(getComputedStyle(element).position);
const areBesideEachOther = (one, other) => {
  const a = one.getBoundingClientRect(),
    b = other.getBoundingClientRect();
  return Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > REACH && isInLine(other);
};

/** What can move down for an element without leaving something behind that stands beside it. */
function partOf(element, scene) {
  let part = element.closest(AS_ONE) ?? element;
  while (part !== scene) {
    const next = part.parentElement,
      isBlock = !/^(?:inline|contents|table-)/.test(getComputedStyle(part).display);
    if (
      isBlock &&
      isInLine(part) &&
      [...next.children].every((other) => other === part || !areBesideEachOther(part, other))
    )
      return part;
    part = next;
  }
  return null;
}

/** Returns open(scene), to be called with every scene that opens at its top, or with null. */
export function edge(bar) {
  const moved = new Map(); // each part that has moved, and how far
  let scene = null,
    isAtTop = false;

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
    for (const cover of [...scene.querySelectorAll(".foot"), bar]) clear(cover);
  }

  function clear(cover) {
    const { top } = cover.getBoundingClientRect(),
      stays = /sticky|fixed/.test(getComputedStyle(cover).position);
    if (!stays || top >= innerHeight) return; // on a phone on its side the bar stands at the end of the page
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

  let due = 0;
  /** Words can change or come without the scene becoming any higher, such as those beside a longer column. */
  const words = new MutationObserver(() => {
    clearTimeout(due);
    if (isAtTop) due = setTimeout(settle, QUIET);
  });

  addEventListener(
    "scroll",
    () => {
      if (scrollY > SPARE) isAtTop = false;
    },
    { passive: true },
  );
  addEventListener("resize", settle);
  onResize([bar, ...document.querySelectorAll(".top, #turned, .scene")], settle);

  return (opened) => {
    scene = opened;
    isAtTop = scrollY <= SPARE;
    words.disconnect();
    if (scene)
      words.observe(scene, { childList: true, characterData: true, attributeFilter: ["hidden"], subtree: true });
    settle();
  };
}
