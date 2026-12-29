// What a careful eye would find wrong with the page at some size. Each function runs in the page.

/** The layout of a page that is as it should be, as `faults` returns it. */
export const NONE = { scrolls: 0, beyond: [], cut: [], broken: [], over: [] };

/**
 * Finds what goes over the edge of the screen, words that are wider than the button or the link they
 * stand in, words that are broken in two, and lines of text that lie on other ones.
 *
 * :param screen: the width of the screen. The page itself can't be asked: a page that is too wide
 *   makes a phone show more of it.
 */
export function faults(screen) {
  const NOTHING = "rgba(0, 0, 0, 0)"; // the colour of words that are not there yet
  const FOR_EARS = "inset(50%)"; // how words that are only for ears are hidden
  const up = (node) => (node ? [node, ...up(node.parentElement)] : []);
  const shown = (node) =>
    node.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
    !up(node).some((one) => one.matches(".skip, option") || getComputedStyle(one).clipPath === FOR_EARS);
  const placeOf = (node) => node.closest("[id]")?.id;

  const texts = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, ({ data }) =>
    data.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP,
  );
  while (walker.nextNode()) {
    const words = document.createRange();
    words.selectNodeContents(walker.currentNode);
    const node = walker.currentNode.parentElement;
    if (shown(node) && getComputedStyle(node).color !== NOTHING)
      texts.push({ node, words, text: walker.currentNode.data.trim().slice(0, 40) });
  }
  const linesOf = (words) => [...words.getClientRects()].filter(({ width }) => width > 0);

  const cut = texts.filter(({ node, words }) => {
    const holder = node.closest("button, a");
    return holder && words.getBoundingClientRect().width > holder.getBoundingClientRect().width + 1;
  });

  // A fingerprint, a message or a long name of a file is broken on purpose.
  const broken = texts
    .filter(({ node }) => !node.closest("code"))
    .flatMap(({ words: { startContainer: text } }) =>
      [...text.data.matchAll(/\S+/g)]
        .filter(({ 0: word, index }) => {
          const one = document.createRange();
          one.setStart(text, index);
          one.setEnd(text, index + word.length);
          return word.length <= 20 && new Set(linesOf(one).map(({ top }) => Math.round(top))).size > 1;
        })
        .map(([word]) => word),
    );

  // A foot that stays in sight and the words about a square cover the rest on purpose. So each is only compared with itself.
  const layerOf = (node) =>
    up(node).find((one) => one.matches(".tag") || ["sticky", "fixed"].includes(getComputedStyle(one).position));
  const lines = texts
    .flatMap(({ node, words, text }) => {
      const layer = layerOf(node);
      return linesOf(words).map(({ left, right, top, bottom }) => {
        const air = (bottom - top) / 5; // letters are lower than their line
        return { node, text, layer, left, right, top: top + air, bottom: bottom - air };
      });
    })
    .sort((a, b) => a.top - b.top);

  const outside = ({ left, right }) => right > screen + 1 || left < -1;
  // The crowds on the pages of our desks walk on beyond the edge, and a line that ends in "…" is cut off on purpose.
  const beyond = [
    ...[...document.querySelectorAll("body :not(.people canvas, .hundred canvas)")]
      .filter((node) => {
        const box = node.getBoundingClientRect();
        return box.width > 0 && outside(box) && shown(node);
      })
      .map((node) => `${placeOf(node)}: ${node.tagName}.${node.className}`),
    ...lines
      .filter((line) => outside(line) && getComputedStyle(line.node).textOverflow !== "ellipsis")
      .map(({ node, text }) => `${placeOf(node)}: "${text}"`),
  ];

  const over = lines.flatMap((a, i) => {
    const found = [];
    for (let j = i + 1; j < lines.length && lines[j].top < a.bottom - 1; j += 1) {
      const b = lines[j];
      const both = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      if (both > 1 && a.layer === b.layer) found.push(`${placeOf(b.node)}: "${b.text}" lies on "${a.text}"`);
    }
    return found;
  });

  return {
    scrolls: document.documentElement.scrollWidth - screen,
    beyond: [...new Set(beyond)].slice(0, 5),
    cut: cut.map(({ text }) => text),
    broken: broken.slice(0, 10),
    over: [...new Set(over)].slice(0, 5),
  };
}

/** The first picture as it should be, as `picture` returns it. */
export const WHOLE = { squares: true, over: [], apart: true };

/** Whether the first picture is there, with its words over the squares and its people under them. */
export function picture() {
  const boxes = (selector) =>
    [...document.querySelectorAll(`#together ${selector}`)].map((node) => node.getBoundingClientRect());
  const squares = boxes("[role=gridcell]"),
    people = boxes(".desks li");
  const tooHigh = [...document.querySelectorAll("#together [role=columnheader]")].filter(
    (head) => head.firstChild.offsetHeight > head.clientHeight,
  );
  return {
    squares: Math.min(...squares.map(({ height }) => height)) >= 12,
    over: tooHigh.map((head) => head.textContent),
    apart: people.every(
      ({ top, bottom }) =>
        top > Math.max(...squares.map((one) => one.bottom)) || bottom < Math.min(...squares.map((one) => one.top)),
    ), // on a phone people stand above the squares, otherwise below them
  };
}
