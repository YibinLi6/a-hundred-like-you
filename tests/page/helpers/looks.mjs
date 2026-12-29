// Looks at a scene the way a careful reader does, and tells what is wrong with it.

/** Goes to another place of the visit, the way the browser's back button does. */
export async function goTo(page, place) {
  await page.evaluate((place) => {
    history.pushState({ place }, "");
    dispatchEvent(new PopStateEvent("popstate", { state: { place } }));
  }, place);
}

/** The visitor has set the letters of their browser to `size` pixels. 16 is what everybody begins with. */
export async function lettersOf(page, size) {
  await (await page.context().newCDPSession(page)).send("Page.setFontSizes", { fontSizes: { standard: size } });
}

/** The visitor has more room between letters, words and lines, as WCAG 1.4.12 has it. Some need that to read at all. */
export const spaceOut = (page) =>
  page.evaluate(() => {
    const spacing = new CSSStyleSheet();
    spacing.replaceSync(
      "* { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important; }",
    );
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, spacing];
  });

/**
 * What a reader would complain about in the window as it is now: { fault, words } each.
 *
 *   wide    the page can be moved sideways
 *   over    words go over the edge of the window, or of the part that can be scrolled up and down
 *   broken  a word is torn in two, its end stands on the next line
 *   hit     words stand on other words
 *   thin    a sentence stands in a column that holds one or two words
 *   cut     the words of a button do not fit into it, or a button does not fit into its frame
 *   pale    words with less contrast than 7 to 1
 *   small   a control that is hard to hit with a finger: under 56 pixels high, or 48 wide
 */
export const faultsOf = (page) =>
  page.evaluate(() => {
    const out = [];
    const tell = (fault, words) => out.push({ fault, words });
    const root = document.documentElement;
    if (root.scrollWidth > root.clientWidth) tell("wide", `by ${root.scrollWidth - root.clientWidth} pixels`);

    const open = document.querySelector("dialog[open]");
    /** Only a screen reader gets to know it. Some of the page's words are like that in one window and not in another. */
    const isForEars = (one) =>
      Boolean(one) && (getComputedStyle(one).clipPath === "inset(50%)" || isForEars(one.parentElement));
    const seen = (one) =>
      one.checkVisibility({ visibilityProperty: true, opacityProperty: true }) &&
      !isForEars(one) &&
      !one.closest('dialog:not([open]), .trial, #how, script, style, svg, [aria-hidden="true"]') &&
      (!open || open.contains(one));
    const short = (text) => text.replace(/\s+/g, " ").trim().slice(0, 40);

    const places = (node, from, to) => {
      const range = document.createRange();
      range.setStart(node, from);
      range.setEnd(node, to);
      return [...range.getClientRects()].filter(({ width }) => width > 1);
    };
    /** Where whatever holds these words cuts them off at the right. */
    const edges = (parent) => {
      const out = [];
      for (let at = parent; at && at !== document.body; at = at.parentElement)
        if (getComputedStyle(at).overflowX !== "visible") out.push(at.getBoundingClientRect().right);
      return out;
    };
    const lines = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node; (node = walker.nextNode());) {
      const parent = node.parentElement;
      if (!node.textContent.trim() || !seen(parent)) continue;
      const size = parseFloat(getComputedStyle(parent).fontSize);
      // Lines may end at a space and behind a hyphen, a dash or a slash, and in Chinese between any two signs.
      for (const { 0: word, index } of node.data.matchAll(
        /[^\s\-\u00AD\u2010-\u2014/\p{Script=Han}\u3000-\u303F\uFF00-\uFFEF]+/gu,
      )) {
        const [first, last] = [
          places(node, index, index + 1).at(-1),
          places(node, index + word.length - 1, index + word.length)[0],
        ];
        // The websites of a test are at "localhost:42675". A real address has dots to break at (handed.mjs looks at those).
        if (first && last && last.top - first.top > size / 2 && !/^localhost:\d+$/.test(word)) tell("broken", word);
      }
      for (const { left, right, top, bottom } of places(node, 0, node.length)) {
        const middle = (top + bottom) / 2; // the height of small letters, not of the line
        lines.push({
          left,
          right,
          top: middle - size * 0.36,
          bottom: middle + size * 0.36,
          words: short(node.textContent),
          parent,
          block: parent.closest("h1, h2, h3, h4, p, li, button, a, label, summary, figcaption") ?? parent,
          layer:
            [parent.closest(".offer .row")].find((row) => row && getComputedStyle(row).position === "sticky") ??
            parent.closest("#guide, .foot, .yes-no"), // these stay in place while the rest moves under them
          edge: Math.min(innerWidth, ...edges(parent)),
        });
      }
    }
    for (const { left, right, edge, words } of lines) if (right > edge + 1 || left < -1) tell("over", words);
    lines.forEach((a, i) => {
      for (const b of lines.slice(i + 1)) {
        if (a.layer !== b.layer || a.block.contains(b.block) || b.block.contains(a.block)) continue;
        if (
          Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
          Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1
        )
          tell("hit", `${a.words} / ${b.words}`);
      }
    });

    for (const one of document.querySelectorAll(":is(main, dialog) :is(p, h1, h2, h3)")) {
      if (
        seen(one) &&
        one.textContent.trim().length > 14 &&
        one.getBoundingClientRect().width < 4 * parseFloat(getComputedStyle(one).fontSize)
      )
        tell("thin", short(one.textContent));
    }

    const rgb = (colour) => (colour.match(/[\d.]+/g) ?? []).map(Number);
    const light = (colour) => {
      const [r, g, b] = rgb(colour).map((part) =>
        part / 255 <= 0.04045 ? part / 255 / 12.92 : ((part / 255 + 0.055) / 1.055) ** 2.4,
      );
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const behind = (one) => {
      for (let at = one; at; at = at.parentElement) {
        const colour = getComputedStyle(at).backgroundColor,
          [, , , alpha = 1] = rgb(colour);
        if (alpha === 1) return colour;
      }
      return "rgb(255, 255, 255)";
    };
    for (const parent of new Set(lines.map((line) => line.parent))) {
      const [a, b] = [light(getComputedStyle(parent).color), light(behind(parent))].sort((a, b) => b - a);
      const contrast = (a + 0.05) / (b + 0.05);
      if (contrast < 7) tell("pale", `${contrast.toFixed(1)} ${short(parent.textContent)}`);
    }

    for (const one of document.querySelectorAll("button, a[href], input, select, textarea, summary")) {
      if (!seen(one)) continue;
      // Some links reach over all of what they stand on (::after).
      const reaches =
        getComputedStyle(one).position === "static" && getComputedStyle(one, "::after").position === "absolute";
      const { width, height } = (one.closest("label") ?? (reaches ? one.offsetParent : one)).getBoundingClientRect();
      if (one.scrollWidth > one.clientWidth + 1 && one.matches("button, .btn")) tell("cut", short(one.textContent));
      // A link in the middle of a sentence is as high as its line.
      if ((height < 55.5 || width < 48) && getComputedStyle(one).display !== "inline")
        tell("small", `${Math.round(width)}x${Math.round(height)} ${short(one.textContent)}`);
    }
    for (const frame of document.querySelectorAll(".switch, .ballot, .choices:not(.names)")) {
      // a list of names has no frame
      const edge = frame.getBoundingClientRect();
      for (const one of frame.children) {
        const { left, right } = one.getBoundingClientRect();
        if (seen(one) && (right > edge.right + 0.5 || left < edge.left - 0.5))
          tell("cut", `the frame around ${short(one.textContent)}`);
      }
    }
    return out;
  });

/**
 * The lines of words and the buttons that are cut in two when a scene opens, by the guide's bar or by the row of buttons that
 * stays above it on a large screen. A picture may go on behind them, and so may "999".
 */
export const cutByBar = (page) =>
  page.evaluate(() => {
    const out = [],
      seen = (one) => one.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !one.closest(".ears");
    for (const cover of document.querySelectorAll("main > section:not([hidden]) .foot, #guide")) lookAt(cover);
    return out;

    function lookAt(cover) {
      const edge = cover.getBoundingClientRect().top;
      if (!/sticky|fixed/.test(getComputedStyle(cover).position) || edge >= innerHeight) return; // on a phone on its side the bar stands at the end of the page
      const isCut = (top, bottom) => top < edge - 3 && bottom > edge + 3;
      const tell = (what, words, top, bottom) =>
        out.push(
          `${what} "${words.replace(/\s+/g, " ").trim().slice(0, 40)}", ${Math.round(edge - top)} of ${Math.round(bottom - top)} pixels are in sight`,
        );
      const walker = document.createTreeWalker(document.querySelector("main"), NodeFilter.SHOW_TEXT);
      for (let node; (node = walker.nextNode());) {
        if (!node.data.trim() || !seen(node.parentElement)) continue;
        const range = document.createRange(),
          size = parseFloat(getComputedStyle(node.parentElement).fontSize),
          half = size * 0.36;
        if (size > 64) continue;
        range.selectNodeContents(node);
        for (const { top, bottom, width } of range.getClientRects()) {
          const middle = (top + bottom) / 2; // the height of small letters, not of the line
          if (width > 1 && isCut(middle - half, middle + half)) tell("the line", node.data, top, bottom);
        }
      }
      for (const one of document.querySelectorAll("main .btn")) {
        const { top, bottom } = one.getBoundingClientRect();
        if (seen(one) && isCut(top, bottom)) tell("the button", one.textContent, top, bottom);
      }
    }
  });
