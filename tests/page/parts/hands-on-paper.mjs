// Whoever holds a paper has their hands at its edge: none in the air beside it, and no fingers over words.

import assert from "node:assert/strict";
import test from "node:test";
import { THEIRS, visitWith } from "../helpers/visits.mjs";
import { openPage, scene, write } from "../helpers/window.mjs";

const NUMBER = { scene: "answer", question: "knee-kneel" };
const WINDOWS = [
  [1440, 900],
  [390, 844],
  [320, 568],
];

/**
 * Where the hand is at which each picture ends, found in what is drawn there, and where the papers and their words are.
 *
 * :param side: "left" or "right", the side of the picture where the hand is
 * :return: { hands: [{ edge, top, bottom, feet }], papers: [{ left, right, top, bottom, words: [left, right] }] }
 */
const holding = (page, pictures, side, papers) =>
  page.evaluate(
    async ([pictures, side, papers]) => {
      // On a busy computer the panel may still be on its way up when the first thing in it is measured.
      const moves = document.getAnimations().filter((one) => one.effect.getComputedTiming().endTime < 5000);
      await Promise.all(moves.map((one) => one.finished.catch(() => {})));
      const shown = (selector) => [...document.querySelectorAll(selector)].filter((one) => one.checkVisibility());
      const hand = async (img) => {
        await img.decode();
        const { naturalWidth: width, naturalHeight: height } = img,
          pen = new OffscreenCanvas(width, height).getContext("2d");
        pen.drawImage(img, 0, 0);
        const strip = Math.ceil(width * 0.04), // the tips of the fingers
          { data } = pen.getImageData(side === "left" ? 0 : width - strip, 0, strip, height);
        const rows = Array.from({ length: height }, (_, y) => y).filter((y) =>
          data.subarray(y * strip * 4, (y + 1) * strip * 4).some((value, i) => i % 4 === 3 && value > 99),
        );
        const box = img.getBoundingClientRect(),
          at = (y) => box.top + (y / height) * box.height;
        return { edge: box[side], top: at(rows[0]), bottom: at(rows.at(-1) + 1), feet: box.bottom };
      };
      const paper = (one) => {
        const { left, right, top, bottom } = one.getBoundingClientRect(),
          range = document.createRange(),
          walk = document.createTreeWalker(one, NodeFilter.SHOW_TEXT),
          words = [];
        while (walk.nextNode()) {
          if (walk.currentNode.parentElement.closest(".ears")) continue; // only for screen readers
          range.selectNodeContents(walk.currentNode);
          words.push(...[...range.getClientRects()].filter(({ width }) => width > 0));
        }
        return {
          left,
          right,
          top,
          bottom,
          words: [Math.min(...words.map((word) => word.left)), Math.max(...words.map((word) => word.right))],
        };
      };
      return { hands: await Promise.all(shown(pictures).map(hand)), papers: shown(papers).map(paper) };
    },
    [pictures, side, papers],
  );

/** Whether a hand is at the edge of a paper: it may reach a little behind it or onto it, but not as far as the words. */
const isAt = ({ edge, top, bottom }, side, paper) => {
  const onto = side === "left" ? paper.right - edge : edge - paper.left,
    margin = side === "left" ? paper.right - paper.words[1] : paper.words[0] - paper.left;
  return onto > -1 && onto < Math.min(14, margin) && bottom > paper.top && top < paper.bottom;
};

export function handsOnPaper(world) {
  for (const [width, height] of WINDOWS) {
    const size = `${width}x${height}`,
      isWide = width === 1440;

    test(`hands are at the papers that came back, at ${size}`, async (t) => {
      const page = await openPage(t, world.sites, {
        width,
        height,
        kept: visitWith(["knee-kneel", "knee-night"], { cards: ["H04", "E01"], log: [THEIRS] }),
        place: { ...NUMBER, view: "found", refs: ["H04", "E01"] },
      });
      await scene(page, "found");
      const leaves = await holding(page, "#found .clerk img", "left", "#found .leaf"),
        signs = await holding(page, "#found .clerk img", "left", "#found .sign");
      assert.equal(leaves.hands.length, 2);
      // On a phone somebody at a desk stands on the paper and holds the sign.
      for (const [i, hand] of leaves.hands.entries()) {
        const paper = (isWide ? leaves : signs).papers[i];
        assert.ok(isAt(hand, "left", paper), JSON.stringify({ i, hand, paper }));
        if (!isWide)
          assert.ok(
            Math.abs(hand.feet - leaves.papers[i].top) <= 1.5,
            JSON.stringify({ hand, leaf: leaves.papers[i] }),
          );
      }
      const { hands, papers } = await holding(page, "#found .visitor img", "right", "#found .leaf");
      assert.equal(hands.length, isWide ? 1 : 0);
      for (const hand of hands)
        assert.ok(
          papers.some((paper) => isAt(hand, "right", paper)),
          JSON.stringify({ hand, papers }),
        );
    });

    test(`hands are at the words that the guide wants to send, at ${size}`, async (t) => {
      const page = await openPage(t, world.sites, { width, height, kept: visitWith(["knee-kneel"]), place: NUMBER });
      await page.locator("#ai[data-on]").waitFor();
      await write(page, "What does research say about kneeling lessons?");
      await page.keyboard.press("Enter");
      await page.locator("dialog.request[open]").waitFor();
      const words = "dialog.request blockquote",
        from = await holding(page, "dialog.request .giver", "right", words),
        to = await holding(page, "dialog.request .taker", "left", words),
        [paper] = to.papers;
      const what = JSON.stringify({ from: from.hands, to: to.hands, paper });
      assert.equal(to.hands.length, 1);
      if (isWide) {
        assert.equal(from.hands.length, 1);
        assert.ok(isAt(from.hands[0], "right", paper) && isAt(to.hands[0], "left", paper), what);
        return;
      }
      // There is no room beside the words on a phone. Below them both reach for each other. On the smallest one is there, and stands on them.
      const [giver, taker] = [from.hands[0], to.hands[0]];
      if (width === 320) assert.ok(!giver && Math.abs(taker.feet - paper.top) <= 1.5, what);
      else
        assert.ok(
          Math.min(giver.top, taker.top) > paper.bottom &&
            giver.edge < taker.edge &&
            giver.top < taker.bottom &&
            taker.top < giver.bottom,
          what,
        );
    });
  }
}
