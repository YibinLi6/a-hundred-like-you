// The hospitals' pages: their pictures, and the way to answer us.

import assert from "node:assert/strict";
import { test } from "node:test";
import { FROM_RECORDS, PHONE, unfoldAll, visit, WIDE } from "../helpers/browser.mjs";
import { SOURCE } from "../helpers/sites.mjs";

test(
  "without scripts a hospital's page has its figures, and no words about a picture that isn't there",
  FROM_RECORDS,
  () =>
    visit(
      "a large hospital's desk",
      PHONE,
      async (page) => {
        assert.match(
          await page.locator("#knee-kneel").innerText(),
          /\d+\s+of.100 here[\s\S]*About [\d,]+\speople in the records answered this/,
        );
        assert.equal(await page.locator("#guide:visible, .hundred:visible, .own-desk figcaption:visible").count(), 0);
        assert.ok(await page.locator(".own-desk p").first().isVisible());
        await page.locator("#knee-pain > summary").click();
        assert.ok(await page.locator("#knee-pain .notes").isVisible(), "a line unfolds all the same");
      },
      { javaScriptEnabled: false },
    ),
);

test("the yellow field and the people stand where the words say", FROM_RECORDS, async () => {
  for (const viewport of [WIDE, PHONE]) {
    await visit("a large hospital's desk", viewport, async (page) => {
      await unfoldAll(page);
      await page.evaluate(lookAtAll);
      const pictures = await page.locator(".question").evaluateAll(measure);
      assert.ok(pictures.length > 30, `${pictures.length} questions`);
      for (const { id, count, low, high, field, crowd, place } of pictures) {
        const where = `${id}, ${viewport.width} wide`;
        assert.ok(
          Math.abs(field[0] - low) < 0.3 && Math.abs(field[1] - high) < 0.3,
          `${where}: the words say ${low} to ${high}, and the field goes from ${field.join(" to ")}`,
        );
        assert.ok(
          Math.abs(crowd - count) < place + 3,
          `${where}: ${count} of 100 in the words, and people in colour up to ${crowd}`,
        );
      }
    });
  }
});

/** Runs in the page. A picture is only drawn when somebody comes near it. */
async function lookAtAll() {
  for (const line of document.querySelectorAll(".question .hundred")) {
    line.scrollIntoView({ behavior: "instant" });
    for (let frames = 0; !line.matches(".drawn"); frames += 1) {
      if (frames > 600) throw new Error(`The picture in #${line.closest("[id]").id} is never drawn.`);
      await new Promise(requestAnimationFrame);
    }
  }
}

/** Runs in the page. For each question what its words say, and up to where its picture has the field and the people, all out of 100. */
function measure(questions) {
  return questions
    .filter((question) => question.querySelector(".usual"))
    .map((question) => {
      const line = question.querySelector(".hundred"),
        canvas = line.querySelector("canvas"),
        box = line.getBoundingClientRect(),
        field = question.querySelector(".usual").getBoundingClientRect();
      const of100 = (x) => Math.round(((x - box.left) / box.width) * 1000) / 10;
      const { data, width, height } = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);
      // The pale people and the field are light. Of the others, nearly everybody wears something dark.
      const isDark = (at) => data[at + 3] > 200 && data[at] * 0.3 + data[at + 1] * 0.6 + data[at + 2] * 0.1 < 90;
      const dark = Array.from(
        { length: width },
        (_, x) => Array.from({ length: height }, (_, y) => isDark((y * width + x) * 4)).filter(Boolean).length,
      );
      // Arms and dogs reach far out. So the crowd ends where it is half as dense as it usually is.
      const last = dark.findLastIndex((some) => some > 0),
        usually = dark.slice(0, last + 1).toSorted((a, b) => a - b)[Math.floor(last / 2)];
      const end = dark.findLastIndex((some) => some > usually / 2);
      const { left, width: wide } = canvas.getBoundingClientRect(),
        [low, high] = question.querySelector(".range").textContent.match(/\d+/g).map(Number);
      return {
        id: question.id,
        count: Number(line.dataset.count),
        low,
        high,
        field: [of100(field.left), of100(field.right)],
        crowd: end < 0 ? 0 : of100(left + (end / width) * wide),
        place: Number(getComputedStyle(line).getPropertyValue("--rows")),
      };
    });
}

test(
  "on a phone one line above the figures says from how many people, and that this is no ranking, and what is usual is in sight",
  FROM_RECORDS,
  async () => {
    for (const viewport of [WIDE, PHONE])
      await visit("a large hospital's desk", viewport, async (page) => {
        const line = page.locator(".in-short:visible");
        if (viewport === WIDE)
          return assert.equal(await line.count(), 0, "there whose answers they are stands at the top");
        const [, people] = /^About\s([\d,]+)\speople\.\sNo\sranking\.$/.exec(await line.innerText());
        assert.match(await page.locator(".who").innerText(), new RegExp(`${people}\\speople`));
        const [says, title] = [await line.boundingBox(), await page.locator(".joint h2").first().boundingBox()];
        assert.ok(says.y > 0 && says.y + says.height <= title.y, "it stands above them");
        const usual = await page.locator(".question[open] .beside .range").first().boundingBox(),
          bar = await page.locator("#guide").boundingBox();
        assert.ok(
          usual.y + usual.height + 24 <= bar.y,
          `what is usual ends at ${usual.y + usual.height}, the bar begins at ${bar.y}`,
        );
      });
  },
);

test("where a hospital has no figures, its people as the public file shows them come first", FROM_RECORDS, async () => {
  for (const [viewport, room] of [
    [WIDE, 1],
    [PHONE, 2],
  ]) {
    await visit("a desk with fewer than 30 people", viewport, async (page) => {
      const { bottom } = await page
        .locator(".own-desk canvas")
        .evaluate((canvas) => canvas.getBoundingClientRect().toJSON());
      assert.ok(bottom < viewport.height * room, `${viewport.width} wide: down to ${Math.round(bottom)}`);
    });
  }
});

test(
  "a hospital can answer us where our source code is, from the top of the page and from its end",
  FROM_RECORDS,
  async () => {
    for (const name of ["a large hospital's desk", "a desk with fewer than 30 people"]) {
      for (const viewport of [WIDE, PHONE])
        await visit(name, viewport, async (page) => {
          const links = page.getByRole("link", { name: "Tell us", exact: true });
          assert.deepEqual(
            await links.evaluateAll((all) => all.map((link) => link.href)),
            Array(2).fill(`${SOURCE}/issues`),
          );
          const places = await links.evaluateAll((all) =>
            all.map((link) => ({
              top: link.getBoundingClientRect().top,
              under: link.closest("section")?.querySelector("h2").textContent,
            })),
          );
          assert.ok(
            places[0].top < 160,
            `the first is in the strip at the top, not at ${Math.round(places[0].top)} px`,
          );
          assert.equal(places[1].under, "What these figures can't say");
        });
    }
  },
);
