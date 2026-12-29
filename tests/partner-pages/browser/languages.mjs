// The evidence desk and the recovery desk in Spanish and Chinese. The language is offered to whom the browser asks for
// it, and nobody is put into a page that no person has checked. The words are looked at in ../languages.test.mjs.

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { ask, FINGER, hear, inView, PHONE, press, visit, when, WIDE } from "../helpers/browser.mjs";

const DESKS = {
  "the evidence desk": {
    card: "E13",
    box: { es: "¿Qué ayuda?", zh: "问问什么可能有帮助" },
    english: "Ask what might help",
    // A question, the card that answers it, and how the answer begins: a new knee is a full one, unless somebody says otherwise.
    asked: {
      en: [
        "Does anything help me to kneel after a new knee?",
        "E02",
        "After a full new knee, kneeling lessons still need a proper test.",
      ],
      es: [
        "¿Qué me ayuda a arrodillarme con una rodilla nueva?",
        "E02",
        "Clases para arrodillarse con una prótesis total de rodilla: todavía falta un buen estudio.",
      ],
      zh: ["换了膝关节以后，怎样才能跪下？", "E02", "换了整个膝关节后，跪地练习课还缺一项像样的试验。"],
    },
  },
  "the recovery desk": {
    card: "H12",
    box: { es: "¿Qué quiere saber?", zh: "问问这几周的事" },
    english: "Ask about these weeks",
    // Of the card on sleep a hip needs only two sentences. The one on a pillow is for a knee.
    asked: {
      en: [
        "How should I sleep with a new hip?",
        "H13",
        "Broken sleep is common in the first weeks and should get better with time.",
      ],
      es: [
        "¿Cómo debo dormir con una prótesis de cadera?",
        "H13",
        "En las primeras semanas es frecuente dormir a ratos, y debería mejorar con el tiempo.",
      ],
      zh: ["换了髋关节以后，我应该怎么睡觉？", "H13", "头几周睡不踏实很常见，慢慢应该会好起来。"],
    },
  },
};
const LANGUAGES = {
  es: {
    asks: "es-MX",
    name: "Spanish",
    offer: "En español",
    madeBy: "Traducción de una IA.",
    original: "Leer en inglés",
    without: "Seguir sin IA",
    none: "No hay ninguna IA activada, así que he buscado sus palabras en las fichas.",
  },
  zh: {
    asks: "zh-TW",
    name: "Chinese",
    offer: "中文",
    madeBy: "人工智能（AI）翻译",
    original: "看英文原文",
    without: "不用AI继续",
    none: "没有开启AI，所以我在卡片里找了您写的话。",
  },
};

const offered = (page) =>
  page
    .locator(".language a")
    .evaluateAll((all) => all.filter((one) => one.checkVisibility()).map((one) => one.textContent));
const place = (page) => page.evaluate(() => `${location.pathname}${location.hash}`);
const placeholder = (page) => page.locator("#guide-box").getAttribute("placeholder");
/** Whether a card is unfolded and begins in the window. */
const isOpen = (page, ref) =>
  page.locator(`#${ref}`).evaluate((card) => {
    const { top } = card.getBoundingClientRect();
    return card.open && top >= 0 && top < innerHeight / 2;
  });

for (const [desk, { card, box, english, asked }] of Object.entries(DESKS))
  describe(`${desk} in other languages`, when, () => {
    test("in English it offers none to somebody who asks for none, and loads nothing of them", () =>
      visit(desk, WIDE, async (page) => {
        const loaded = [];
        page.on("request", (request) => loaded.push(new URL(request.url()).pathname));
        await page.reload({ waitUntil: "networkidle" });
        assert.deepEqual(await offered(page), []);
        assert.ok(loaded.includes("/js/page/language.js"));
        assert.deepEqual(
          loaded.filter((path) => /\b(?:es|zh)\b/.test(path)),
          [],
        );
      }));

    for (const [code, { asks, name, offer, madeBy, original }] of Object.entries(LANGUAGES)) {
      test(`a phone that asks for ${name} is offered it, one tap leads there and another one back, always to the same card`, () =>
        visit(
          desk,
          PHONE,
          async (page) => {
            assert.equal(await place(page), "/", "nothing turns by itself");
            assert.deepEqual(await offered(page), [offer]);
            await page.evaluate((ref) => {
              location.hash = ref;
            }, card);
            await page.locator(".language a", { hasText: offer }).tap();
            await page.waitForURL(`**/${code}#${card}`);
            await page.locator("#guide form").waitFor();
            assert.equal(await page.evaluate(() => document.documentElement.lang), code);
            assert.ok(await isOpen(page, card));
            assert.ok((await page.locator(".language").innerText()).includes(madeBy), "it says who has translated it");
            assert.deepEqual(await offered(page), ["English"]);
            assert.equal(await placeholder(page), box[code], "the guide speaks it, too");
            await page.locator(`#${card} .by-ai a`, { hasText: original }).tap();
            await page.waitForURL(`**/#${card}`);
            await page.locator("#guide form").waitFor();
            assert.ok(await isOpen(page, card));
            assert.equal(await placeholder(page), english);
          },
          { ...FINGER, locale: asks },
        ));
    }

    for (const [code, { name, offer, without, none }] of Object.entries(LANGUAGES)) {
      test(`whoever writes in ${name} reads what the card says in it, no model translates it, and one tap leads to the page in it`, () =>
        visit(
          desk,
          PHONE,
          async (page) => {
            const loaded = [],
              sent = [],
              [words, ref, says] = asked[code];
            page.on("request", (request) => {
              loaded.push(new URL(request.url()).pathname);
              if (request.method() === "POST")
                sent.push(request.postDataJSON().messages.findLast(({ role }) => role === "user").content);
            });
            await page.locator("#guide form").waitFor();
            await ask(page, words);
            await hear(page, says);
            assert.ok(loaded.includes(`/cards.${code}.json`));
            assert.ok(sent.length > 0 && sent.every((text) => text.includes(words)), sent.join("\n"));
            assert.equal(await page.locator("#guide .caption s").count(), 0);
            const link = page.locator("#guide .caption .more-ways a", { hasText: offer });
            assert.equal(new URL(await link.evaluate((one) => one.href)).pathname, `/${code}`);
            await link.tap();
            await page.waitForURL(`**/${code}#${ref}`);
            await page.locator("#guide form").waitFor();
            assert.ok(await isOpen(page, ref));
            // There somebody may write in English. And without an AI the desk says by itself what it does.
            await ask(page, asked.en[0]);
            await hear(page, asked.en[2]);
            assert.equal(
              new URL(
                await page.locator("#guide .caption .more-ways a", { hasText: "English" }).evaluate((one) => one.href),
              ).pathname,
              "/",
            );
            await page.click("#ai");
            await press(page, without);
            await ask(page, words);
            await hear(page, none);
            assert.equal(
              await page.locator("#guide .caption .more-ways a[hreflang]").count(),
              0,
              "this page is in it already",
            );
          },
          FINGER,
        ));
    }

    test("the guide speaks English when its words don't come, and the page stays as it is", () =>
      visit(
        `${desk} in Spanish`,
        WIDE,
        async (page) => {
          await page.locator("#guide form").waitFor();
          assert.match(await placeholder(page), /^Ask .+, such as “.+”$/);
          assert.ok(await inView(page, ".language"));
          assert.match(await page.locator("h1").innerText(), /¿Qué podría ayudar|Las primeras semanas/);
        },
        { without: (page) => page.route("**/js/page/es.js", (route) => route.abort()) },
      ));
  });
