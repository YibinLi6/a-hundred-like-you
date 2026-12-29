// What somebody gets who does not see the page, or has no mouse. Chrome tells which role and which name
// it gives a screen reader for an element. This writes both down whenever the focus moves, and also what
// is new in the parts of the page that speak by themselves. There is no voice here: a real one would stop
// in the middle of a sentence when the next line comes too soon, so a test looks at the order.

import assert from "node:assert/strict";

/** The browser has to be started with this. Without it Chrome doesn't tell a test what it tells a screen reader. */
export const FOR_EARS = "--enable-blink-features=ComputedAccessibilityInfo";

/** Has to be called before the page opens. */
export const listen = (page) =>
  page.addInitScript(() => {
    const REGIONS = '[role="log"], [role="status"], [role="alert"]';
    const said = (globalThis.said = []);
    const say = (role, words) => said.push(`${role}: ${words.replace(/\s+/g, " ").trim()}`);
    addEventListener("focusin", ({ target }) => say(target.computedRole, target.computedName));

    let there = new Set(); // the regions so far. What one brings along when it appears is not heard
    new MutationObserver((records) => {
      const whole = new Set();
      for (const { target, addedNodes } of records) {
        const region = (target.closest ? target : target.parentElement)?.closest(REGIONS);
        if (!there.has(region)) continue;
        if (region.role === "log") for (const node of addedNodes) say("says", node.textContent);
        else whole.add(region);
      }
      for (const region of whole) if (region.textContent) say("says", region.textContent);
      there = new Set([...document.querySelectorAll(REGIONS)].filter((region) => region.checkVisibility()));
    }).observe(document, { subtree: true, childList: true, characterData: true, attributeFilter: ["hidden", "open"] });
  });

/** A line as a pattern: "#" stands for any number and "…" for any words. */
const patternOf = (line) =>
  new RegExp(
    `^${line
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      .replaceAll("#", "[\\d,]+")
      .replaceAll("…", ".+")}$`,
  );

/** Waits until this was said since the last time: every line once, in this order, and nothing else. */
export async function hears(page, ...lines) {
  assert.ok(
    await page.evaluate(() => "computedName" in Element.prototype),
    "this browser was not started with FOR_EARS",
  );
  await page.waitForFunction((count) => said.length >= count, lines.length).catch(() => {}); // the comparison says what is missing
  await page.waitForTimeout(900); // for a line too many
  const said = await page.evaluate(() => globalThis.said.splice(0));
  assert.deepEqual(
    said.map((line, i) => (lines[i] && patternOf(lines[i]).test(line) ? lines[i] : line)),
    lines,
  );
}

/** What a screen reader says after the name of the control that has the focus. */
export const saidAfterName = (page) =>
  page.evaluate(() =>
    (document.activeElement.getAttribute("aria-describedby") ?? "")
      .split(" ")
      .map((id) => document.getElementById(id)?.innerText ?? "")
      .join(" ")
      .replace(/\s+/g, " ")
      .trim(),
  );

/** The control that has the focus: its name, and what somebody who looks for it would complain about. Null for none. */
export async function atFocus(page) {
  for (let tries = 0; ; tries += 1) {
    const at = await lookAtFocus(page);
    if (!at?.faults.length || tries === 3) return at;
    await page.waitForTimeout(300); // when the guide's bar grows, the page moves up in one of the next pictures
  }
}
const lookAtFocus = (page) =>
  page.evaluate(() => {
    const one = document.activeElement,
      bar = document.getElementById("guide");
    if (one === document.body) return null;
    const { outlineStyle, outlineWidth, outlineOffset, outlineColor, boxShadow } = getComputedStyle(one),
      box = one.getBoundingClientRect(),
      lines = [];
    const reach = parseFloat(outlineOffset) + parseFloat(outlineWidth);
    const isAround =
      box.left - reach < 0 && box.top - reach < 0 && box.right + reach > innerWidth && box.bottom + reach > innerHeight;
    // How light a colour is, or null for one that lets through what is behind it.
    const pen = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", {
      willReadFrequently: true,
    });
    const lightOf = (color) => {
      pen.clearRect(0, 0, 1, 1);
      pen.fillStyle = color;
      pen.fillRect(0, 0, 1, 1);
      const [red, green, blue, alpha] = pen.getImageData(0, 0, 1, 1).data,
        linear = (part) => (part / 255 <= 0.04045 ? part / 255 / 12.92 : ((part / 255 + 0.055) / 1.055) ** 2.4);
      return alpha < 255 ? null : 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);
    };
    // A ring inside a control lies on its own ground, and one around it on what holds it.
    const [, frame] = /^(.*\)) .* inset$/.exec(boxShadow) ?? []; // what is chosen has a frame, and the ring lies in it
    let ground = frame ? lightOf(frame) : null;
    for (let at = parseFloat(outlineOffset) < 0 ? one : one.parentElement; at && ground === null; at = at.parentElement)
      ground = lightOf(getComputedStyle(at).backgroundColor);
    const [darker, lighter] = [ground ?? 1, lightOf(outlineColor) ?? 0].sort((a, b) => a - b),
      contrast = (lighter + 0.05) / (darker + 0.05);
    const texts = document.createTreeWalker(one, NodeFilter.SHOW_TEXT),
      range = new Range();
    while (texts.nextNode()) {
      if (texts.currentNode.parentElement.closest(".ears") || one.matches("dialog")) continue; // nobody sees these, or not all at once
      range.selectNodeContents(texts.currentNode);
      lines.push(...range.getClientRects());
    }
    const isSeen = ({ left, top, width, height }) => {
      const hit = document.elementFromPoint(left + width / 2, top + height / 2);
      return Boolean(hit) && (one.contains(hit) || hit.contains(one));
    };
    const isUnder =
      !bar.contains(one) &&
      !one.closest("dialog") &&
      bar.checkVisibility() &&
      box.bottom > bar.getBoundingClientRect().top + 1;
    return {
      name: (one.computedName ?? one.getAttribute("aria-label") ?? one.labels?.[0]?.textContent ?? one.textContent)
        .replace(/\s+/g, " ")
        .trim(), // only Chrome knows the first
      faults: [
        (outlineStyle === "none" || parseFloat(outlineWidth) < 3 || isAround) && "has no ring in sight",
        contrast < 3 && `has a ring of ${contrast.toFixed(2)} to 1 against what is behind it`,
        !(lines.length > 0 ? lines : [box]).every(isSeen) && "is covered or out of sight",
        isUnder && "is under the guide's bar",
      ].filter(Boolean),
    };
  });

// On a Mac the Tab key alone goes only to text fields in Safari, unless its owner has chosen otherwise.
const isSafariOnMac = (page) =>
  process.platform === "darwin" && page.context().browser()?.browserType().name() === "webkit";

/** Goes with the Tab key to a control, by its whole name or a pattern. On the way every control has to be in sight. */
export async function tabTo(page, name, { back = false } = {}) {
  const key = [isSafariOnMac(page) && "Alt", back && "Shift", "Tab"].filter(Boolean).join("+");
  for (let i = 0; i < 90; i++) {
    await page.keyboard.press(key);
    const at = await atFocus(page);
    assert.deepEqual(at?.faults ?? [], [], at?.name);
    if (at && (typeof name === "string" ? at.name === name : name.test(at.name)))
      return page.evaluate(() => void globalThis.said?.splice(0));
  }
  assert.fail(`"${name}" can't be reached with the Tab key`);
}

/**
 * What is wrong with the open scene for somebody who gets it line by line:
 *
 *   titles    it has no title or several, or a heading leaves out a level
 *   name      a control or a picture has no name
 *   joined    two words of a name are read out as one, because the space between them got lost
 *   spoken    the words on a control are not in its name, so nobody can press it by saying them
 *   pictures  the drawn people are read out one by one
 *   order     on a phone something stands above what is read out before it
 *
 * `elsewhere` is a selector for the parts that stand somewhere else on a phone for a good reason.
 */
export const faultsByEar = (page, elsewhere) =>
  page.evaluate((elsewhere) => {
    const faults = [],
      scene = document.querySelector("main > section:not([hidden])");
    const wordsOf = (text) => text.trim().split(/\s+/),
      start = (one) => wordsOf(one.textContent).join(" ").slice(0, 40) || one.computedName;
    const plain = (text) => wordsOf(text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, "")).join(" ");
    const seenOn = (one) => {
      const nodes = document.createTreeWalker(one, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT),
        seen = [];
      while (nodes.nextNode()) {
        const { data, parentElement: at, localName } = nodes.currentNode;
        if (localName === "wbr")
          seen.push(" "); // where an address may break, its name has a space
        else if (data && !at.closest(".ears") && at.checkVisibility({ visibilityProperty: true })) seen.push(data);
      }
      return seen.join("");
    };
    const isRead = (one) =>
      one.checkVisibility({ visibilityProperty: true }) && !one.closest('[aria-hidden="true"], [inert], .trial');
    const all = (selector) => [...scene.querySelectorAll(selector)].filter(isRead);
    const HEADINGS = "h1, h2, h3, h4",
      CONTROLS = "button, a[href], input, textarea, select, summary",
      PICTURES = 'svg, canvas, img:not([alt=""]), [role="img"]';
    const JOINED = /\p{Ll}\p{Lu}|\d\p{L}|[.,?”]\p{L}/u, // "12of 100", "like you.Next"
      ONE_WORD = "CiteGuard"; // that team writes its name so

    const levels = all(HEADINGS).map((one) => Number(one.localName[1]));
    if (levels[0] !== 1 || levels.lastIndexOf(1) !== 0 || levels.some((level, i) => i > 0 && level > levels[i - 1] + 1))
      faults.push({ fault: "titles", levels: levels.join(" ") });

    const pictures = [...document.querySelectorAll(PICTURES)].filter(isRead); // also the crowd, which stands behind all scenes
    for (const one of [...all(`${HEADINGS}, ${CONTROLS}`), ...pictures]) {
      const name = wordsOf(one.computedName),
        text = wordsOf(one.textContent);
      if (!name[0]) faults.push({ fault: "name", html: one.outerHTML.slice(0, 120) });
      if (
        text.some((word, i) => i > 0 && name.includes(text[i - 1] + word)) ||
        JOINED.test(one.computedName.replaceAll(ONE_WORD, ""))
      )
        faults.push({ fault: "joined", name: one.computedName });
      if (one.matches(CONTROLS) && !plain(one.computedName).includes(plain(seenOn(one))))
        faults.push({ fault: "spoken", name: one.computedName, words: seenOn(one) });
    }
    if (pictures.length > 10) faults.push({ fault: "pictures", count: pictures.length });

    let before = null;
    for (const one of all(`${HEADINGS}, p, li, ${CONTROLS}`)) {
      if (one.closest(elsewhere) || before?.contains(one) || !(one.textContent.trim() || one.matches(CONTROLS)))
        continue;
      if (before && one.getBoundingClientRect().bottom <= before.getBoundingClientRect().top + 1)
        faults.push({ fault: "order", first: start(before), above: start(one) });
      before = one;
    }
    return faults;
  }, elsewhere);
