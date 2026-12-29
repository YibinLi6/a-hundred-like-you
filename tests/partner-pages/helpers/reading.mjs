// Runs in a page and finds words that somebody could not read.

/**
 * Runs in the page. Words that come too near to the edge of the window or go past it. The names on a map
 * count, too: they show when somebody points at a patch. Only a name in a picture may reach the edge.
 */
export function cutOff() {
  const found = [],
    words = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT),
    range = document.createRange();
  while (words.nextNode()) {
    const text = words.currentNode,
      node = text.parentElement;
    if (
      !text.data.trim() ||
      !node.checkVisibility() ||
      node.closest(".ears, .skip, script, style") ||
      node.getBoundingClientRect().width <= 1
    )
      continue; // what only a screen reader says is one pixel wide
    range.selectNodeContents(text);
    const { left, right } = range.getBoundingClientRect(),
      room = node.closest(".hundred, .map") ? 0 : 16;
    if (left < room || right > innerWidth - room)
      found.push(`${text.data.trim().slice(0, 40)}: ${Math.round(left)} to ${Math.round(right)}`);
  }
  return found;
}

/**
 * Runs in the page. Words that are longer than their line, so that they break somewhere inside. Between two Chinese
 * signs a line may end anywhere. What only a screen reader says is one pixel wide.
 */
export function brokenWords() {
  const found = [],
    words = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (words.nextNode()) {
    const text = words.currentNode,
      node = text.parentElement;
    if (
      !node.checkVisibility() ||
      node.closest(".ears, .skip, script, style, thead") ||
      node.getBoundingClientRect().width <= 1
    )
      continue;
    for (const { 0: word, index } of text.data.matchAll(/(?:(?![\p{Script=Han}，。、：；？（）“”])[^\s/-])+/gu)) {
      const range = document.createRange();
      range.setStart(text, index);
      range.setEnd(text, index + word.length);
      if (
        new Set([...range.getClientRects()].filter(({ width }) => width > 0).map(({ top }) => Math.round(top))).size > 1
      )
        found.push(word);
    }
  }
  return found;
}

/**
 * Runs in the page. Large words on more than one line whose lines are so near that a "g" can touch the "h" below it. In
 * our display font a "g" goes .25 of the letters' size down and an "h" .78 up.
 */
export function touching() {
  const found = [];
  for (const node of document.body.querySelectorAll("*")) {
    const text = [...node.childNodes].find((one) => one.nodeType === Node.TEXT_NODE && one.data.trim());
    if (!text || !node.checkVisibility() || node.closest(".ears, .skip, script, style")) continue;
    const { fontSize, lineHeight } = getComputedStyle(node),
      range = document.createRange();
    if (parseFloat(fontSize) < 28) continue;
    range.selectNodeContents(node);
    const lines = new Set([...range.getClientRects()].map(({ bottom }) => Math.round(bottom / 8)));
    const apart = parseFloat(lineHeight) / parseFloat(fontSize);
    if (lines.size > 1 && apart < 1.035) found.push(`${text.data.trim().slice(0, 40)}: ${apart.toFixed(2)}`);
  }
  return found;
}

/** Runs in the page. Words smaller than `least` pixels, or without enough contrast to what is behind them. */
export function hardToRead(least) {
  const numbers = (colour) => colour.match(/[\d.]+/g).map(Number);
  const light = ([r, g, b]) =>
    [r, g, b]
      .map((c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
      .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
  const behind = (node) => {
    for (let at = node; at; at = at.parentElement) {
      const colour = numbers(getComputedStyle(at).backgroundColor);
      if (colour[3] !== 0) return colour;
    }
    return [255, 255, 255];
  };
  const found = [],
    words = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (words.nextNode()) {
    const node = words.currentNode.parentElement;
    if (
      !words.currentNode.data.trim() ||
      !node.checkVisibility({ visibilityProperty: true, opacityProperty: true }) ||
      node.closest(".ears, .skip, script, style, svg, .map")
    )
      continue;
    const { fontSize, color } = getComputedStyle(node),
      size = parseFloat(fontSize);
    const [a, b] = [light(numbers(color)), light(behind(node))].sort((x, y) => y - x),
      contrast = (a + 0.05) / (b + 0.05);
    if (size < least || contrast < (size >= 24 ? 4.5 : 7))
      found.push(`${node.textContent.trim().slice(0, 40)}: ${size}px, ${contrast.toFixed(2)}`);
  }
  return [...new Set(found)];
}
