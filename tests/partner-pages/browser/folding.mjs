// The questions of a hospital's page and the cards of our two other desks are lines that unfold. Somebody
// who taps on nothing still sees what there is, and somebody who was sent to one finds its line unfolded.

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  ask,
  FINGER,
  FROM_RECORDS,
  goWithoutAi,
  inView,
  isHospitals,
  MORE,
  PAGES,
  PAPER,
  PHONE,
  sites,
  visit,
  when,
  WIDE,
} from "../helpers/browser.mjs";

const LARGE = "a large hospital's desk",
  LEFT_OUT = "a hospital with answers left out";
/** Two taps sooner than this count as one (ui/once.js). */
const AFTER_A_TAP = 650;
/** What is unfolded: a question by its name, any other line by its class. */
const unfolded = (page) =>
  page.locator(".fold[open]").evaluateAll((all) => all.map(({ id, className }) => id || className));
const waitFor = (page, id) => page.locator(`#${id}[open] .notes`).waitFor();

describe("the lines of a hospital's page", FROM_RECORDS, () => {
  for (const name of [
    ...Object.keys(PAGES).filter(isHospitals),
    ...Object.keys(MORE).filter((name) => MORE[name][1] !== "/"),
  ]) {
    test(`${name}: at most ten phone screens for somebody who taps on nothing`, () =>
      visit(
        name,
        PHONE,
        async (page) => {
          const screens = await page.evaluate(() => document.documentElement.scrollHeight / innerHeight);
          assert.ok(screens <= 10, `${screens.toFixed(1)} screens`);
        },
        FINGER,
      ));
  }

  test("a tap unfolds a line, and one more folds it. Nobody draws people whom nobody sees", () =>
    visit(
      LARGE,
      PHONE,
      async (page) => {
        const drawn = () =>
            page.locator(".question .hundred.drawn").evaluateAll((all) => all.map(({ dataset }) => dataset.question)),
          line = page.locator("#knee-pain > summary");
        await page.evaluate(async () => {
          for (const one of document.querySelectorAll(".question")) {
            one.scrollIntoView({ behavior: "instant" });
            await new Promise(requestAnimationFrame);
          }
        });
        assert.deepEqual([await unfolded(page), await drawn()], [["knee-kneel"], ["knee-kneel"]]);
        await line.tap();
        await page.locator("#knee-pain .hundred.drawn").waitFor();
        assert.ok(await page.locator("#knee-pain .notes").isVisible());
        await page.waitForTimeout(AFTER_A_TAP);
        await line.tap();
        assert.deepEqual(
          [await unfolded(page), await page.locator("#knee-pain .notes").isVisible()],
          [["knee-kneel"], false],
        );
      },
      FINGER,
    ));

  test("a double click and a double tap unfold a line, and don't fold it again", async () => {
    for (const name of [LARGE, "the evidence desk", "the recovery desk"]) {
      for (const finger of [false, true]) {
        await visit(
          name,
          finger ? PHONE : WIDE,
          async (page) => {
            const fold = page.locator("details:not([open])", { has: page.locator(":scope > summary:visible") }).first();
            const line = await fold.locator(":scope > summary").elementHandle();
            await line.scrollIntoViewIfNeeded();
            const { x, y, width, height } = await line.boundingBox(),
              [at, down] = [x + width / 2, y + height / 2];
            // Both times at the same place, as a finger or a mouse would.
            if (finger) for (let tap = 0; tap < 2; tap += 1) await page.touchscreen.tap(at, down);
            else await page.mouse.dblclick(at, down);
            assert.ok(
              await line.evaluate((summary) => summary.parentElement.open),
              `${name}, ${finger ? "a finger" : "a mouse"}: the second one folded it again`,
            );
          },
          finger ? FINGER : {},
        );
      }
    }
  });

  test("an address that names a question leads to its line, and unfolds it", async () => {
    await visit(LARGE, PHONE, async (page) => {
      await page.goto(`${page.url()}#hip-socks`);
      await waitFor(page, "hip-socks");
      assert.ok(await inView(page, "#hip-socks > summary"));
      assert.deepEqual(await unfolded(page), ["knee-kneel", "hip-socks"]);
    });
    // Here the question stands behind another line, with the reason why it has no figure.
    await visit(LEFT_OUT, PHONE, async (page) => {
      await page.goto("about:blank");
      await page.goto(`${sites.addresses["desks-yorkshire"]}/rcb/#knee-giveway`);
      await waitFor(page, "knee-giveway");
      assert.ok(await inView(page, "#knee-giveway > summary"));
      assert.deepEqual(await unfolded(page), ["knee-kneel", "fold missing", "knee-giveway"]);
    });
  });

  test("so does a link on the page, also when somebody has folded the line since", () =>
    visit(LARGE, WIDE, async (page) => {
      await page.evaluate(() =>
        document
          .querySelector("h1")
          .replaceChildren(
            Object.assign(document.createElement("a"), { href: "#hip-stairs", textContent: "A figure" }),
          ),
      );
      const link = page.locator("h1 a");
      for (let times = 0; times < 2; times += 1) {
        await link.click();
        await waitFor(page, "hip-stairs");
        assert.ok(await inView(page, "#hip-stairs > summary"));
        await page.locator("#hip-stairs > summary").click();
        assert.deepEqual(await unfolded(page), ["knee-kneel"]);
      }
    }));

  test("and so does an answer of the desk", () =>
    visit(
      LARGE,
      PHONE,
      async (page) => {
        await ask(page, "How many could put on their own socks after a new hip?");
        await waitFor(page, "hip-socks");
        assert.ok(await inView(page, "#hip-socks > summary"));
        assert.equal(
          await page.locator("#hip-socks .name").evaluate((name) => getComputedStyle(name).backgroundColor),
          "rgb(29, 27, 46)",
          "it is marked",
        );
        assert.equal(
          await page
            .locator(".name")
            .evaluateAll(
              (names) => names.filter((name) => getComputedStyle(name).backgroundColor === "rgb(29, 27, 46)").length,
            ),
          1,
        );
      },
      FINGER,
    ));

  // Chrome goes to the words behind ":~:text=" as it goes to those that somebody looks for with Ctrl+F.
  test("somebody who searches the page for words finds them in a folded line, too", () =>
    visit(LARGE, WIDE, async (page) => {
      const words = "People under 60 said this a little less often";
      assert.equal(await page.getByText(words).isVisible(), false);
      await page.goto("about:blank");
      await page.goto(`${sites.addresses["desks-london"]}/rvr/#:~:text=${encodeURIComponent(words)}`);
      await waitFor(page, "knee-pain");
    }));

  test("by keyboard a line unfolds, and one can go past all of them to the message box", () =>
    visit(LARGE, WIDE, async (page) => {
      await page.locator("#knee-pain > summary").focus();
      await page.keyboard.press("Enter");
      await waitFor(page, "knee-pain");
      await page.goto("about:blank");
      await page.goBack({ waitUntil: "networkidle" });
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      assert.equal(await page.evaluate(() => document.activeElement.textContent), "Skip to the message box");
      await page.keyboard.press("Enter");
      await page.keyboard.press("Tab");
      assert.ok(await page.evaluate(() => document.querySelector("#guide").contains(document.activeElement)));
    }));

  test("on a wide screen the small scale behind a line says the same as its words", () =>
    visit("a hospital with wide ranges", WIDE, async (page) => {
      const lines = await page.locator(".question:not([open]):has(.range) > summary").all();
      assert.ok(lines.length > 15, `${lines.length} lines`);
      for (const line of lines) {
        const clip = await line.evaluate((summary) => {
          const { x, y } = summary.getBoundingClientRect(),
            scale = getComputedStyle(summary.firstElementChild, "::after");
          return {
            x: x + scrollX + parseFloat(scale.left),
            y: y + scrollY + parseFloat(scale.top),
            width: parseFloat(scale.width),
            height: parseFloat(scale.height),
          };
        });
        const seen = await page.evaluate(
            readScale,
            (await page.screenshot({ clip, fullPage: true })).toString("base64"),
          ),
          words = await line.innerText();
        const [figure, , low, high] = words.match(/\d+/g).map(Number);
        for (const [at, is] of [
          [seen.figure, figure],
          [seen.low, low],
          [seen.high, high],
        ])
          assert.ok(Math.abs(at - is) < 1.5, `${words}: ${JSON.stringify(seen)}`);
      }
    }));
});

/** Each desk with cards: how many phone screens it may have, its first card, another one, and a question that leads there. */
const WITH_CARDS = {
  "the evidence desk": { most: 12, first: "E01", other: "E16", asked: "What helped people sleep better?" },
  "the recovery desk": { most: 19, first: "H03", other: "H19", asked: "When may I drive again?" },
};
for (const [name, { most, first, other, asked }] of Object.entries(WITH_CARDS))
  describe(`the cards of ${name}`, when, () => {
    test(`at most ${most} phone screens for somebody who taps on nothing, and the first card is unfolded`, () =>
      visit(
        name,
        PHONE,
        async (page) => {
          const screens = await page.evaluate(() => document.documentElement.scrollHeight / innerHeight);
          assert.ok(screens <= most, `${screens.toFixed(1)} screens`);
          assert.deepEqual(await unfolded(page), [first]);
        },
        FINGER,
      ));

    test("an address, a link and an answer unfold a card", async () => {
      await visit(
        name,
        PHONE,
        async (page) => {
          await page.goto(`${page.url()}#${other}`);
          await page.locator(`#${other}[open]`).waitFor();
          assert.ok(await inView(page, `#${other} > summary`));
        },
        FINGER,
      );
      await visit(
        name,
        PHONE,
        async (page) => {
          await goWithoutAi(page);
          await ask(page, asked);
          await page.locator(`#${other}[open]`).waitFor();
          assert.ok(await inView(page, `#${other} > summary`));
        },
        FINGER,
      );
    });

    test("without scripts a tap unfolds a card", () =>
      visit(
        name,
        PHONE,
        async (page) => {
          await page.locator(`#${other} > summary`).tap();
          assert.ok(await page.locator(`#${other} dl`).isVisible());
        },
        { ...FINGER, javaScriptEnabled: false },
      ));

    test("on paper every card is unfolded, and afterwards the page is as it was", () =>
      visit(name, PAPER, async (page) => {
        await page.evaluate(() =>
          addEventListener("beforeprint", () => {
            window.folded = document.querySelectorAll(".fold:not([open])").length;
          }),
        );
        await page.pdf();
        assert.deepEqual([await page.evaluate(() => window.folded), await unfolded(page)], [0, [first]]);
        await page.evaluate(() => {
          for (const say of ["beforeprint", "beforeprint", "afterprint"]) dispatchEvent(new Event(say)); // as some browsers do
        });
        assert.deepEqual([await page.evaluate(() => window.folded), await unfolded(page)], [0, [first]]);
      }));
  });

/** Runs in the page. Where in the picture of a scale the mark is, and from where to where the field, out of 100. */
async function readScale(picture) {
  const image = await createImageBitmap(new Blob([Uint8Array.from(atob(picture), (letter) => letter.charCodeAt(0))])),
    { width, height } = image;
  const pen = new OffscreenCanvas(width, height).getContext("2d");
  pen.drawImage(image, 0, 0);
  const { data } = pen.getImageData(0, 0, width, height),
    columns = Array.from({ length: width }, (_, x) => x);
  // Above the thin line in the middle there is only the ground, the field and the mark.
  const like = ([r, g, b]) =>
    columns.filter(
      (x) =>
        Math.abs(data[(2 * width + x) * 4] - r) +
          Math.abs(data[(2 * width + x) * 4 + 1] - g) +
          Math.abs(data[(2 * width + x) * 4 + 2] - b) <
        24,
    );
  const ink = like([29, 27, 46]),
    yellow = like([249, 194, 46]),
    covered = yellow.includes(ink[0] - 1) || yellow.includes(ink.at(-1) + 1);
  const field = covered ? [...yellow, ...ink] : yellow,
    of100 = (x) => Math.round((x / width) * 1000) / 10;
  return {
    figure: of100((ink[0] + ink.at(-1) + 1) / 2),
    low: of100(Math.min(...field)),
    high: of100(Math.max(...field) + 1),
  };
}
