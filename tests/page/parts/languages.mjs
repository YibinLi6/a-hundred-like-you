// The page in the visitor's language: how it turns into it, and a whole visit in which nobody needs a word
// of English. tests/page/languages.test.mjs compares the sentences themselves.

import assert from "node:assert/strict";
import test from "node:test";
import zh from "../../../sites/main/js/page/languages/zh.js";
import { inRoot, readJson } from "../../../tools/files.mjs";
import { listen } from "../helpers/ears.mjs";
import { faultsOf, goTo, lettersOf } from "../helpers/looks.mjs";
import { checkStudies, askHere, downToNext, letter, offer, openSlips } from "../helpers/offers.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { cards as inEnglish } from "../helpers/spoken.mjs";
import {
  answerWith,
  caption,
  openPage,
  ready,
  scene,
  textOf,
  titleOf,
  waitForGood,
  wayOn,
  write,
} from "../helpers/window.mjs";
import { withCards } from "./cards.mjs";
import { pagesOf } from "./sheet.mjs";
import { answered } from "./walk.mjs";

const CARD = new Map(inEnglish.map((card) => [card.ref, card]));
const PHONE = { width: 390, height: 844 };
const WIDTHS = [
  [1440, 900],
  [1024, 768],
  [390, 844],
  [360, 640],
];
const GOALS = [
  { quote: "volver a arrodillarme en mi jardín", question: "knee-kneel" },
  { quote: "dormir toda la noche", question: "knee-night" },
  { quote: "bailar en la boda de mi nieta", closest: ["knee-walk", "knee-stand"] },
];

/** A language as the tests need it: `browser` is what its readers ask for, the rest is what stands on the page or what somebody writes. */
const SPANISH = {
  code: "es",
  browser: "es-ES",
  offer: "En español",
  madeBy: /^Traducción de una IA\. Ninguna persona la ha revisado\./,
  urgent: /llame al 999.*llame al 111/,
  headline: "Antes de decir que sí, conozca a cien personas como usted.",
  figure: /^\d+ de cada 100 personas como usted /,
  byAi: ["Traducción de una IA. Ninguna persona la ha revisado.", "Leer en inglés"],
  original: ["Este es el original, en inglés.", "Leer la traducción"],
  inEnglish: "Esta ficha está en inglés.",
  saysSo: "Esto está en inglés. Sin una IA no puedo traducirlo.",
  maybe: "La respuesta puede estar en inglés.",
  words: "Quiero volver a arrodillarme en mi jardín y dormir toda la noche. Es la rodilla.",
  alone: "Vivo sola",
  askBoth: "Preguntar a las dos",
  whenToCall: "¿Cuándo tengo que llamar a un médico después de la operación?",
  sheet: ["Para mi cita", "Lo que me importa", "de cada 100 personas como yo", "Lo que quiero preguntar"],
  forMother: {
    words: "Mi madre ya no puede ponerse los calcetines. Es la cadera.",
    figure: /^\d+ de cada 100 personas como su madre /,
    make: "Hacer una hoja para la cita de mi madre",
    sheet: "Para la cita de mi madre",
  },
};

const CHINESE = {
  code: "zh",
  browser: "zh-CN",
  offer: "中文",
  madeBy: /^中文由人工智能（AI）翻译，还没有人检查过。/,
  urgent: /请拨打999.*请拨打111/,
  headline: "点头之前，先见见 一百个像您这样的人。", // the line ends between the two
  figure: /^每100个像您这样的人中，有 ?\d+ ?人能/,
  byAi: ["由人工智能（AI）翻译，还没有人检查过。", "看英文原文"],
  original: ["这是英文原文。", "看中文翻译"],
  inEnglish: "这张卡片是英文的。",
  saysSo: "这段内容是英文。没有AI，我无法翻译。",
  maybe: "回答可能是英文的。",
  words: "我想再跪在花园里种花，晚上睡个整觉。是膝盖。",
  alone: "我一个人住",
  askBoth: "两个都问",
  whenToCall: "手术后什么时候要给医生打电话？",
  sheet: ["我看医生用的问题单", "我在意的事", "每100个像我这样的人中，有", "我想问的问题"],
  forMother: {
    words: "我妈妈已经穿不上袜子了。是胯部。",
    figure: /^每100个像您妈妈这样的人中，有 ?\d+ ?人能/,
    make: "为我妈妈看医生准备一张问题单",
    sheet: "我妈妈看医生用的问题单",
  },
};

/** Words that hardly a sentence of ours does without in English, and that no other language of the page has. */
const ENGLISH =
  "(?<![\\p{L}\\p{N}])(?:the|and|of|you|your|with|were|this|that|what|have|from|people|could|who)(?![\\p{L}\\p{N}])";
/** Where English may stand: the way back to it, names of others and of a hospital, the words that go out, what a desk said to whoever listens, and the surgeon's copy. */
const MAY_BE_ENGLISH =
  "#language, #name, .voice [lang=en], a[lang=en], .own > [lang=en], .own-figure h2, .search [lang=en], .sent, .answered q, .paper .english, .paper .sources, .paper[lang^=en], .asked ul[lang=en], .asked pre, .address, .trial";

/** Texts in sight that somebody who reads no English can't read, with the names that a screen reader says. */
const strange = (page, may = MAY_BE_ENGLISH) =>
  page.evaluate(
    ([words, may]) => {
      const english = new RegExp(words, "iu"),
        found = [];
      const look = (one, said) => {
        const text = said.replace("A Hundred Like You", "");
        if (!/\p{L}{2}/u.test(text) || !one.checkVisibility() || one.closest(may)) return;
        if (/^en/.test(one.closest("[lang]").lang) || english.test(text))
          found.push(text.trim().replace(/\s+/g, " ").slice(0, 120));
      };
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let node; (node = walker.nextNode());)
        if (!node.parentElement.closest("script, style, template, noscript")) look(node.parentElement, node.data);
      for (const name of ["aria-label", "alt", "title", "placeholder"])
        for (const one of document.querySelectorAll(`[${name}]`)) look(one, one.getAttribute(name));
      look(document.body, document.title);
      return found;
    },
    [ENGLISH, may],
  );

/** The tab has turned into this language before. */
export const remember = (page, code) =>
  page.addInitScript((code) => {
    if (top === window && location.host) sessionStorage.setItem("hundred-language", code);
  }, code);
export const turned = (page, code) => page.waitForFunction((code) => document.documentElement.lang === code, code);
// There and straight back again takes the key: a second click right after the first counts once, see shared/ui/once.js.
const turnTo = async (page, code) => {
  await page.locator("#language").press("Enter");
  await turned(page, code);
};
/** The files of languages that a window has fetched. */
function filesOf(page) {
  const files = [];
  page.context().on("request", (request) => {
    if (/\/languages\//.test(request.url())) files.push(new URL(request.url()).pathname);
  });
  return files;
}

/** Holds back what the desks' cards say in a language until come() is called. `asked` has the address of every request for it. */
async function late(page, code) {
  const asked = [];
  let come;
  const comes = new Promise((go) => {
    come = go;
  });
  await page.context().route(`**/cards.${code}.json`, async (route) => {
    asked.push(route.request().url());
    await comes;
    await route.continue().catch(() => {}); // nobody may be waiting for it any more
  });
  return { asked, come };
}
export function languages(world) {
  /** A visit that is on its way, in a tab that has turned into this language. */
  async function inside(t, { code }, options) {
    const page = await openPage(t, world.sites, { ...options, before: (page) => remember(page, code) });
    await turned(page, code);
    return page;
  }

  test("only somebody whose browser asks for a language that we have is offered it, and nobody else fetches a file for it", async (t) => {
    for (const locale of ["en-GB", "nl-NL"]) {
      let files;
      const page = await openPage(t, world.sites, {
        locale,
        before: async (page) => {
          files = filesOf(page);
        },
      });
      assert.equal(await page.locator("#language").isVisible(), false, locale);
      for (const line of ["#turned", "#say-urgent"]) assert.equal(await page.locator(line).isVisible(), false, locale);
      await page.locator("#say").fill("I want to kneel in my garden again");
      await page.waitForTimeout(300);
      assert.deepEqual(
        files.filter((path) => path !== "/js/languages/en.js"),
        [],
        locale,
      );
    }
  });

  test("zh: no headline and no button is torn in the middle of a word, and no space is heard where a line may end", async (t) => {
    const refs = ["H01", "H11", "E17"],
      LARGE = "main :is(h1, h2, h3, h4, .t-title, .btn):not(.result)";
    const page = await inside(t, CHINESE, {
      kept: visitWith(["knee-kneel", "knee-transport"], { off: true, cards: refs }),
      place: { scene: "answer", question: "knee-kneel" },
    });
    const chrome = await page.context().newCDPSession(page),
      torn = [];
    for (const place of [
      { scene: "answer", question: "knee-kneel" },
      { scene: "answer", question: "knee-transport" },
      { scene: "answer", view: "found", refs, question: "knee-transport" },
      { scene: "sheet" },
    ]) {
      await goTo(page, place);
      await page
        .locator(
          place.view === "found" ? "#found .leaf" : place.scene === "sheet" ? "#sheet .paper h3" : "#answer .next .btn",
        )
        .first()
        .waitFor();
      for (const [width, height] of WIDTHS) {
        await page.setViewportSize({ width, height });
        await page.waitForTimeout(150);
        // A line may only begin where a piece of the text begins, or behind a mark.
        torn.push(
          ...(await page.locator(LARGE).evaluateAll((all) =>
            all
              .filter((one) => one.checkVisibility() && !one.closest("[lang|=en]"))
              .flatMap((one) => {
                const walker = document.createTreeWalker(one, NodeFilter.SHOW_TEXT),
                  range = document.createRange(),
                  torn = [];
                for (let node, last = -Infinity; (node = walker.nextNode());)
                  for (let i = 0; i < node.length; i++) {
                    range.setStart(node, i);
                    range.setEnd(node, i + 1);
                    const { left, width } = range.getBoundingClientRect();
                    if (width === 0) continue;
                    if (left < last && i > 0 && !/[\s，。：；？！、）”]/.test(node.data[i - 1]))
                      torn.push(`${innerWidth}: ${node.data.slice(0, i)} / ${node.data.slice(i)}`);
                    last = left;
                  }
                return torn;
              }),
          )),
        );
      }
      const { nodes } = await chrome.send("Accessibility.getFullAXTree");
      const names = nodes
        .filter(({ ignored, role }) => !ignored && ["heading", "button"].includes(role?.value))
        .map(({ name }) => name?.value ?? "");
      assert.ok(
        names.some((name) => /\p{Script=Han}{6}/u.test(name)),
        "there are Chinese names",
      );
      assert.deepEqual(
        names.filter((name) => /\p{Script=Han} \p{Script=Han}/u.test(name)),
        [],
        JSON.stringify(place),
      );
    }
    assert.deepEqual(torn, []);
  });

  // These words are the visitor's own, and their marks come from the stylesheet. On a phone the last one stood alone on a line.
  test("zh: what the visitor said ends its lines between two words, and none of its marks stands alone on one", async (t) => {
    const quotes = ["想重新在花园里跪下来干活", "想陪孙女去动物园走一整天", "想跟老朋友们一起去公园里跳广场舞"];
    const goals = [
      { quote: quotes[0], question: "knee-kneel" },
      { quote: quotes[1], question: "knee-walk" },
      { quote: quotes[2], closest: ["knee-walk"] },
    ];
    const page = await inside(t, CHINESE, {
      ...PHONE,
      kept: visitWith(goals, { state: "heard", off: true }),
      place: { scene: "heard" },
    });
    for (const width of [430, 414, 390, 375, 360, 340, 320]) {
      await page.setViewportSize({ ...PHONE, width });
      const all = await page.locator("#heard .band q").evaluateAll((all) =>
        all.map((quote) => {
          const walker = document.createTreeWalker(quote, NodeFilter.SHOW_TEXT),
            range = document.createRange(),
            lines = new Map();
          for (let node; (node = walker.nextNode());)
            for (let i = 0; i < node.length; i++) {
              range.setStart(node, i);
              range.setEnd(node, i + 1);
              const top = Math.round(range.getBoundingClientRect().top);
              lines.set(top, (lines.get(top) ?? "") + node.data[i]);
            }
          return {
            lines: [...lines.values()],
            high: new Set([...quote.getClientRects()].map(({ top }) => Math.round(top))).size,
          };
        }),
      );
      for (const [i, { lines, high }] of all.entries()) {
        const name = `at ${width}: ${lines.join(" / ")}`,
          begins = (text) => zh.atWords(quotes[i]).some((_, at, pieces) => pieces.slice(at).join("") === text);
        assert.equal(lines.join(""), quotes[i]);
        assert.equal(high, lines.length, `a mark stands alone ${name}`);
        assert.ok(
          lines.every((_, at) => begins(lines.slice(at).join(""))),
          `a word is torn ${name}`,
        );
      }
    }
  });

  for (const language of [SPANISH, CHINESE]) {
    const { code, browser: locale } = language;

    test(`${code}: with one tap on the first screen everything on it is in the visitor's language, and with one more it is English again`, async (t) => {
      let files;
      const page = await openPage(t, world.sites, {
        locale,
        before: async (page) => {
          files = filesOf(page);
        },
      });
      await page.getByRole("link", { name: "The recovery desk" }).waitFor(); // comes last, with the list of our other websites
      const button = page.locator("#language"),
        english = await textOf(page, "main");
      assert.deepEqual(
        [
          await button.innerText(),
          await button.getAttribute("lang"),
          await page.evaluate(() => document.documentElement.lang),
        ],
        [language.offer, code, "en"],
      );
      assert.ok(!files.some((path) => path.includes(`/${code}`)), `before the tap: ${files}`);
      await button.click();
      await turned(page, code);
      assert.equal(await titleOf(page), language.headline);
      assert.match(await textOf(page, "#turned"), language.madeBy);
      // When to call 999 or 111 stands there before anything is written: here at the top, on a phone at the box.
      const told = async () =>
        [
          await page.locator("#turned").innerText(),
          (await page.locator("#say-urgent").isVisible()) && (await page.locator("#say-urgent").innerText()),
        ].map((words) => language.urgent.test(words));
      assert.deepEqual(await told(), [true, false]);
      await page.setViewportSize(PHONE);
      assert.deepEqual(await told(), [false, true]);
      await page.setViewportSize({ width: 1440, height: 900 });
      assert.deepEqual(await strange(page), []);
      assert.deepEqual([await button.innerText(), await button.getAttribute("lang")], ["English", "en"]);
      await page.reload();
      await ready(page);
      await turned(page, code);
      await button.click();
      await turned(page, "en");
      assert.equal(await textOf(page, "main"), english);
      await page.reload();
      await ready(page);
      assert.equal(await page.evaluate(() => document.documentElement.lang), "en");
    });

    test(`${code}: on a phone the button for the language is called what stands on it, and then what it means`, async (t) => {
      const page = await openPage(t, world.sites, {
        ...PHONE,
        locale,
        kept: visitWith(["knee-kneel"]),
        place: { scene: "answer", question: "knee-kneel" },
      });
      await scene(page, "answer");
      const button = page.locator("#language"),
        names = () => button.evaluate((one) => [one.innerText.trim(), one.computedName]);
      const [seen, name] = await names();
      assert.ok(name.startsWith(seen) && name.endsWith(language.offer), `${seen} is called ${name}`);
      await button.click();
      await turned(page, code);
      assert.deepEqual(await names(), ["EN", "EN, English"]);
    });

    test(`${code}: on a phone no word at the top of the page in English lies on the number below it`, async (t) => {
      for (const off of [false, true]) {
        const page = await openPage(t, world.sites, {
          ...PHONE,
          locale,
          kept: visitWith(["knee-kneel"], { off }),
          place: { scene: "answer", question: "knee-kneel" },
        });
        await answered(page);
        for (const width of [430, 390, 360, 344]) {
          await page.setViewportSize({ width, height: PHONE.height });
          const [end, number] = await page.evaluate(() => {
            const words = [...document.querySelectorAll(".top > :not(#name)")].flatMap((one) => {
              const range = document.createRange();
              range.selectNodeContents(one);
              return [...range.getClientRects()].filter((box) => box.width > 1).map(({ bottom }) => bottom);
            });
            return [Math.max(...words), document.querySelector("#answer h1").getBoundingClientRect().top];
          });
          assert.ok(
            end <= number,
            `at ${width}, ${off ? "without" : "with"} an AI: they end at ${end}, and it begins at ${number}`,
          );
        }
      }
    });

    test(`${code}: on narrow phones the line at the top ends at the margin`, async (t) => {
      const page = await inside(t, language, {
        kept: visitWith(GOALS),
        place: { scene: "answer", question: "knee-kneel" },
        hasTouch: true,
        isMobile: true,
      });
      await answered(page);
      for (const width of [320, 336, 340, 344, 352, 358]) {
        await page.setViewportSize({ width, height: 700 });
        const [end, wide] = await page
          .locator("#ai")
          .evaluate((one) => [one.getBoundingClientRect().right, document.scrollingElement.scrollWidth]);
        assert.ok(
          end < width - 19 && wide <= width,
          `at ${width} the last button ends at ${Math.round(end)}, and the page is ${wide} wide`,
        );
      }
    });

    test(`${code}: whoever listens hears once that the page has turned, who translated it and when to call for help`, async (t) => {
      const page = await openPage(t, world.sites, {
        ...PHONE,
        locale,
        before: listen,
        kept: visitWith([], { off: true }),
      });
      const heard = async (count) => {
        // what was said by itself since the last time, once so many lines are there
        await page.waitForFunction((count) => said.filter((line) => line.startsWith("says: ")).length >= count, count);
        await page.waitForTimeout(900); // for a line too many
        return (await page.evaluate(() => globalThis.said.splice(0))).filter((line) => line.startsWith("says: "));
      };
      const isTheLine = (line) => language.madeBy.test(line.replace("says: ", "")) && language.urgent.test(line);
      await page.locator("#language").focus();
      await heard(0);
      await page.keyboard.press("Enter");
      const turning = await heard(1);
      assert.deepEqual(turning.map(isTheLine), [true], turning.join(" | "));
      await page.keyboard.press("Enter");
      assert.deepEqual(await heard(1), ["says: This page is in English now."]);
      // In another tab it is the first message that turns the page. By then a new title stands there, so nothing cuts the line off.
      const other = await openPage(t, world.sites, {
        ...PHONE,
        locale,
        before: listen,
        kept: visitWith([], { off: true }),
      });
      await other.locator("#say").fill(language.words);
      await other.keyboard.press("Enter");
      await scene(other, "heard");
      await other.locator(".voice p", { hasText: language.urgent }).waitFor();
      const said = await other.evaluate(() => globalThis.said),
        title = said.findLastIndex((line) => line.startsWith("heading: ")),
        at = said.findIndex(isTheLine);
      assert.ok(at > title, `title ${title}, line ${at}: ${said.join(" | ")}`);
      assert.equal(said.filter(isTheLine).length, 1);
    });

    test(`${code}: the first message turns the page by itself, and whoever goes back to English stays there`, async (t) => {
      const page = await openPage(t, world.sites, { ...PHONE, locale: "en-GB", kept: visitWith([], { off: true }) });
      assert.equal(await page.locator("#language").isVisible(), false);
      await page.locator("#say").fill(language.words);
      await page.keyboard.press("Enter");
      await turned(page, code);
      await scene(page, "heard");
      assert.match(await textOf(page, "#turned"), language.madeBy);
      assert.deepEqual(await strange(page), []);
      assert.equal(await page.locator("#heard .band").count(), 2);
      await page.locator("#language").click();
      await turned(page, "en");
      assert.equal(await page.locator("#turned").isVisible(), false);
      assert.match(await wayOn(page).innerText(), /^Yes, go on: /);
      await page.locator("#guide textarea").fill(language.words);
      await page.keyboard.press("Enter");
      await page.waitForTimeout(1500);
      assert.equal(await page.evaluate(() => document.documentElement.lang), "en");
    });

    // With an AI the words are the poster first, and without one the list is there before the language is.
    for (const off of [false, true])
      test(`${code}: the first message brings the line about the translation on one screen, and it stands on none behind it, ${off ? "without" : "with"} an AI`, async (t) => {
        const page = await openPage(t, world.sites, { ...PHONE, locale: "en-GB", kept: visitWith([], { off }) }),
          isThere = () => page.locator("#turned").isVisible();
        await page.locator("#say").fill(language.words);
        await page.keyboard.press("Enter");
        await turned(page, code);
        await scene(page, "heard");
        await caption(page);
        assert.equal(await isThere(), true, "what was heard");
        const count = Number(/\d+/.exec(await wayOn(page).innerText()));
        await wayOn(page).click();
        for (let nth = 1; nth <= count; nth += 1) {
          await page.waitForFunction(
            (nth) => document.querySelector("#about:not([hidden]) .nth")?.textContent.match(/\d+/)[0] === nth,
            String(nth),
          );
          assert.equal(await isThere(), false, `question ${nth} of ${count}`);
          await answerWith(page);
        }
        await answered(page);
        assert.equal(await isThere(), false, "the number");
        for (let i = 0; i <= count && !(await page.locator("#heard").isVisible()); i += 1) await page.goBack();
        await scene(page, "heard");
        assert.equal(await isThere(), false, "the way back");
      });

    test(`${code}: who has translated the page is said where it turns, and not a second time beside a number`, async (t) => {
      const page = await openPage(t, world.sites, {
        ...PHONE,
        locale,
        kept: visitWith(GOALS),
        place: { scene: "heard" },
      });
      await page.locator("#language").click();
      await turned(page, code);
      assert.match(await textOf(page, "#turned"), language.madeBy);
      await wayOn(page).click();
      await answered(page);
      assert.equal(await page.locator("#turned").isVisible(), false);
      await page.reload();
      await turned(page, code);
      await answered(page);
      assert.equal(await page.locator("#turned").isVisible(), false);
    });

    for (const [how, size, off] of [
      ["with the AI, on a large screen", { width: 1440, height: 900 }, false],
      ["without an AI, on a phone", PHONE, true],
    ]) {
      test(`${code}: nobody needs a word of English from the first message to the sheet, ${how}`, async (t) => {
        const page = await openPage(t, world.sites, { ...size, locale, kept: visitWith([], { off }) });
        const isFine = async (where) => {
          assert.deepEqual(await strange(page), [], where);
          assert.deepEqual(await faultsOf(page), [], where);
        };
        await page.locator("#language").click();
        await turned(page, code);
        await isFine("the first screen");
        await page.locator("#examples-strip button:visible").first().click();
        await scene(page, "heard");
        await isFine("what was heard");
        // The plain example, which stands there without an AI, names no joint, so the page asks which one.
        if (off) await page.locator("#heard").getByRole("button", { name: /^(Mi rodilla|我的膝关节)$/ }).click();
        await wayOn(page).click();
        await scene(page, "about");
        while (await page.locator("#about").isVisible()) {
          const title = await titleOf(page);
          await isFine(title);
          await answerWith(page, 1);
          await page.waitForFunction(
            (title) =>
              document.querySelector("#about").hidden ||
              document.querySelector("#about h1").innerText.replace(/\s+/g, " ").trim() !== title,
            title,
          );
        }
        await answered(page);
        assert.match(await titleOf(page), language.figure);
        await letter(page, "#help").waitFor(); // what would go to another website stands there in both languages
        await isFine("the answer");
        await page.locator("#asked").click();
        await page.locator("dialog.asked[open]").waitFor();
        await isFine("who was asked");
        await page.keyboard.press("Escape");
        await page.locator("#ai").click();
        await page.locator("dialog.setup[open]").waitFor();
        await isFine("the AI settings");
        await page.keyboard.press("Escape");
        await page.locator("#answer .pain button").click();
        await scene(page, "pain");
        await isFine("the pain");
        await page.goBack();
        await answered(page);
        await goTo(page, { scene: "sheet" });
        await page.locator("#sheet .table .paper img.deep").first().waitFor();
        await letter(page, "#sheet .other-sites").waitFor();
        await isFine("the sheet");
        const [sheet, copy] = await page
          .locator("#sheet .paper")
          .allInnerTexts()
          .then((all) => all.map((text) => text.replace(/\s+/g, " ")));
        for (const words of language.sheet) assert.ok(sheet.includes(words), `${words} is not in: ${sheet}`);
        for (const words of ["For my appointment", "What matters to me", "of 100 people like me", "What I want to ask"])
          assert.ok(copy.includes(words), `${words} is not in: ${copy}`);
        // Each question stands there twice, and the surgeon's copy has the same ones. So have those that our two desks send.
        for (const atLeast of [2, 3]) {
          if (atLeast > 2) await askHere(page, "#sheet .other-sites");
          await isFine(`the sheet with at least ${atLeast} questions`);
          const asked = await page.locator("#sheet .table .paper .asks .english").allInnerTexts(),
            theirs = await textOf(page, "#sheet .copy .paper");
          assert.ok(
            asked.length >= atLeast && asked.every((ask) => theirs.includes(ask.replace(/\s+/g, " "))),
            asked.join(" | "),
          );
          for (const format of ["A4", "Letter"])
            assert.equal(
              pagesOf(await page.pdf({ format })),
              2,
              `one page for them and one for the surgeon, on ${format}`,
            );
        }
      });
    }

    test(`${code}: somebody who asks for their mother reads about her`, async (t) => {
      const { forMother } = language;
      const page = await inside(t, language, {
        kept: visitWith([{ quote: forMother.words, question: "hip-socks" }]),
        place: { scene: "answer", question: "hip-socks" },
      });
      await answered(page);
      assert.match(await titleOf(page), forMother.figure);
      // By its text: where a line may end in it, Playwright hears a space, and Chrome says none.
      await page.locator("#answer .next button", { hasText: forMother.make }).click();
      await page.locator("#sheet .table .paper img.deep").first().waitFor();
      const [sheet, copy] = await page.locator("#sheet .paper").allInnerTexts();
      assert.ok(sheet.includes(forMother.sheet), sheet);
      assert.match(copy.replaceAll("’", "'"), /For my (?:mother|mum)'s appointment/);
    });

    const CARDS = "#help article[id^=card-], #weeks article[id^=card-]:not(.signs)"; // what to sow stands among the last ones, and is ours

    test(`${code}: every card is in it, says who translated it, and one tap shows the original`, async (t) => {
      const page = await inside(t, language, {
        kept: visitWith(GOALS, { asked: ["knee-kneel"] }),
        place: { scene: "answer", question: "knee-kneel" },
      });
      await withCards(page);
      const cards = page.locator(CARDS),
        all = await cards.count(),
        lines = page.locator(".by-ai");
      assert.ok(all >= 4, `${all} cards`);
      assert.deepEqual([...new Set(await lines.allInnerTexts())], [language.byAi.join(code === "zh" ? "" : " ")]);
      assert.equal(await lines.count(), all, "each of them says it once");
      assert.deepEqual(await strange(page), []);

      const first = cards.first(),
        id = await first.getAttribute("id"),
        title = await first.locator("h3").innerText();
      await first.getByRole("button", { name: language.byAi[1] }).click();
      const { title: english } = CARD.get(id.replace("card-", ""));
      assert.equal(await page.locator(`#${id} h3`).innerText(), english);
      assert.equal(
        await page.evaluate(() => document.activeElement.textContent),
        english,
        "whoever wants to read it begins with its title",
      );
      assert.equal(await page.locator(`#${id} h3 [lang=en], #${id} h3[lang=en]`).count(), 1);
      assert.equal(await page.locator(`#${id} .by-ai`).innerText(), language.original.join(code === "zh" ? "" : " "));
      assert.deepEqual(await strange(page, `${MAY_BE_ENGLISH}, #${id}`), [], "the others stay as they are");
      await page.locator(`#${id}`).getByRole("button", { name: language.original[1] }).click();
      assert.equal(await page.locator(`#${id} h3`).innerText(), title);

      await turnTo(page, "en");
      assert.equal(await page.locator(`#${id} h3`).innerText(), english);
      assert.equal(await lines.count(), 0, "in English there is nothing to say about it");
      await turnTo(page, code);
      assert.equal(await page.locator(`#${id} h3`).innerText(), title);
    });

    test(`${code}: where the translation of a desk doesn't come, its cards are English and say so first`, async (t) => {
      const page = await openPage(t, world.sites, {
        kept: visitWith(GOALS, { asked: ["knee-kneel"] }),
        place: { scene: "answer", question: "knee-kneel" },
        expected: /Failed to load resource|ERR_FAILED/,
        before: async (page) => {
          await remember(page, code);
          await page.context().route(`**/cards.${code}.json`, (route) => route.abort());
        },
      });
      await turned(page, code);
      await withCards(page);
      const all = await page.locator(CARDS).evaluateAll((cards) => cards.map((card) => card.innerText));
      assert.ok(all.length >= 4 && all.every((text) => text.startsWith(language.inEnglish)), all.join("\n"));
      assert.equal(await page.locator(".by-ai button").count(), 0);
      assert.deepEqual(await strange(page, `${MAY_BE_ENGLISH}, ${CARDS}`), []);
    });

    test(`${code}: the signs that need a call are in it, on the paper and in what the guide says, when no translation comes from the desk`, async (t) => {
      const page = await openPage(t, world.sites, {
        kept: visitWith(["knee-kneel"], { off: true }),
        place: { scene: "answer", question: "knee-kneel" },
        before: async (page) => {
          await remember(page, code);
          await late(page, code);
        },
      });
      await turned(page, code);
      await write(page, language.whenToCall);
      await page.keyboard.press("Enter");
      await page.locator("dialog.request[open] .btn").first().click();
      await scene(page, "found");
      const paper = page.locator("#found .leaf", { has: page.locator(".signs") });
      assert.match(await textOf(page, "#found .signs"), /999/);
      assert.equal(await paper.locator(":scope > .by-ai").innerText(), language.byAi.join(code === "zh" ? "" : " "));
      assert.equal(await paper.locator(":scope > .by-ai").count(), 1);
      await caption(page);
      assert.deepEqual(await strange(page, `${MAY_BE_ENGLISH}, #found .leaf:not(:has(.signs))`), []);
    });

    test(`${code}: an answer of our desks comes in English when its translation is late, and turns into it by itself`, async (t) => {
      let desks;
      const page = await openPage(t, world.sites, {
        kept: visitWith(["knee-kneel", "knee-night"], { told: [["alone", language.alone]], off: true }),
        place: { scene: "answer", question: "knee-kneel" },
        before: async (page) => {
          await remember(page, code);
          desks = await late(page, code);
        },
      });
      await turned(page, code);
      await openSlips(page);
      await page.evaluate(waitForGood);
      await page.getByRole("button", { name: language.askBoth }).click();
      await scene(page, "found"); // without waiting for the translation
      const lines = page.locator("#found .leaf > .by-ai"),
        english = await lines.allInnerTexts();
      await page.locator("#found .leaf a, #found .leaf button").first().focus();
      desks.come();
      await page.waitForFunction(
        (line) =>
          [...document.querySelectorAll("#found .leaf > .by-ai")].every((one) => one.textContent.startsWith(line)),
        language.byAi[0],
      );
      assert.ok(english.length >= 2 && english.every((words) => words === language.inEnglish), english.join(" | "));
      assert.equal(desks.asked.length, 2, "each desk was asked for it once");
      assert.deepEqual(await strange(page), []);
      const [title] = await page.locator("#found .leaf h3").allInnerTexts();
      assert.equal(
        await page.evaluate(() => document.activeElement.textContent),
        title,
        "whoever was reading that paper goes on with its title",
      );
    });

    /** Lets the translation come. A line in one of these cards stays where it is in the window, although everything around it gets another height. */
    async function turnsInPlace(page, desks, cards, line) {
      const topOf = () => line.evaluate((one) => one.getBoundingClientRect().top),
        highOf = () => page.evaluate(() => document.documentElement.scrollHeight);
      const words = await line.innerText(),
        top = await topOf(),
        high = await highOf();
      desks.come();
      await page.waitForFunction(
        ([cards, words]) => [...document.querySelectorAll(cards)].every((card) => card.textContent.includes(words)),
        [cards, language.byAi[0]],
      );
      await page.waitForTimeout(400); // by then the guide's bar has its new height, too
      assert.notEqual(await line.innerText(), words);
      assert.notEqual(await highOf(), high, "the page is as high as it was, so this proves nothing");
      assert.ok(Math.abs((await topOf()) - top) <= 1, `"${words}" went from ${top} to ${await topOf()}`);
    }
    const LATE = { ...PHONE, place: { scene: "answer", question: "knee-kneel" } };

    test(`${code}: what somebody reads stays where it is when the papers turn, and the guide no longer says that they are in English`, async (t) => {
      // On a computer before anybody has scrolled, in a window so high that no title is cut by the bar, then with the last paper on a phone, and further down on it.
      for (const [size, nth, beside] of [
        [{ width: 1440, height: 1000 }, 0, "h3"],
        [PHONE, -1, "h3"],
        [PHONE, -1, ":scope > p:not(.by-ai)"],
      ]) {
        let desks;
        const page = await openPage(t, world.sites, {
          ...size,
          place: LATE.place,
          kept: visitWith(["knee-kneel", "knee-night"], { told: [["alone", language.alone]], off: true }),
          before: async (page) => {
            await remember(page, code);
            desks = await late(page, code);
          },
        });
        await turned(page, code);
        if (size === PHONE) await downToNext(page);
        await openSlips(page);
        await page.getByRole("button", { name: language.askBoth }).click();
        await scene(page, "found");
        await page.waitForFunction(
          (words) => document.querySelector("#guide .sub").textContent === words,
          language.saysSo,
        );
        const line = page.locator("#found .leaf").nth(nth).locator(beside).last();
        if (nth)
          await line.evaluate((one) =>
            scrollBy({ top: one.getBoundingClientRect().top - innerHeight / 3, behavior: "instant" }),
          );
        await turnsInPlace(page, desks, "#found .leaf:not(:has(.signs))", line);
        if (!nth) assert.equal(await page.evaluate(() => scrollY), 0, "nobody has left the top of the page");
        assert.equal(await page.locator("#guide .caption").isVisible(), false, "the papers say all there is to say");
        assert.deepEqual(await strange(page), []);
      }
    });

    test(`${code}: a card far below the number stays where it is on a phone when all of them turn`, async (t) => {
      let desks;
      const page = await openPage(t, world.sites, {
        ...LATE,
        locale,
        kept: visitWith(["knee-kneel"], { asked: ["knee-kneel"] }),
        before: async (page) => {
          desks = await late(page, code);
        },
      });
      await withCards(page);
      await page.locator("#language").click();
      await turned(page, code);
      // Not the last one: the page gets lower, and where it ends below what somebody reads it can't move along.
      const all = page.locator(CARDS),
        title = all.nth((await all.count()) - 3).locator("h3");
      await title.evaluate((one) =>
        scrollBy({ top: one.getBoundingClientRect().top - innerHeight / 3, behavior: "instant" }),
      );
      await turnsInPlace(page, desks, CARDS, title);
    });

    test(`${code}: the page turns with one tap, and the cards on it when their translation comes`, async (t) => {
      let desks;
      const page = await openPage(t, world.sites, {
        locale,
        kept: visitWith(["knee-kneel"], { asked: ["knee-kneel"] }),
        place: { scene: "answer", question: "knee-kneel" },
        before: async (page) => {
          desks = await late(page, code);
        },
      });
      await withCards(page);
      await page.evaluate(waitForGood);
      await page.locator("#language").click();
      await turned(page, code); // without waiting for that of the cards
      const cards = await page.locator(CARDS).allInnerTexts();
      desks.come();
      await page.waitForFunction(
        ([cards, line]) => [...document.querySelectorAll(cards)].every((card) => card.textContent.includes(line)),
        [CARDS, language.byAi[0]],
      );
      assert.ok(cards.length >= 4 && cards.every((text) => text.startsWith(language.inEnglish)), cards.join("\n"));
      assert.deepEqual(await strange(page), []);
    });

    test(`${code}: the questions from the cards are on the page for the surgeon in it, whether or not the desks can be reached`, async (t) => {
      const page = await openPage(t, world.sites, {
        kept: visitWith(["knee-kneel"], { asked: ["knee-kneel"] }),
        place: { scene: "sheet" },
        expected: /ERR_FAILED/,
        before: async (page) => {
          await remember(page, code);
          await page.context().route(`**/cards.${code}.json`, (route) => route.abort());
        },
      });
      await turned(page, code);
      await page.locator("#sheet .table .paper img.deep").first().waitFor();
      const ref = await page
          .locator('#sheet .table .paper .asks > ul > [data-id^="E"]')
          .first()
          .getAttribute("data-id"),
        { ask } = CARD.get(ref),
        { [ask]: theirs } = await readJson(inRoot("sites", "evidence", `cards.${code}.json`));
      await page.waitForFunction(
        (words) => document.querySelector("#sheet .table .paper .asks").textContent.includes(words),
        theirs,
      );
      const [sheet, copy] = await page.locator("#sheet .paper").allInnerTexts();
      assert.ok(
        sheet.includes(ask) && copy.includes(ask) && !copy.includes(theirs),
        "in both languages for the visitor, and in English for the surgeon",
      );
      assert.deepEqual(await strange(page), []);
    });

    test(`${code}: after a reload the page for the surgeon is the same as before, with its line of advice, however late the desk's cards come in it`, async (t) => {
      const page = await openPage(t, world.sites, {
        kept: visitWith(["knee-kneel"], { cards: ["H04"], told: [["alone", language.alone]] }),
        place: { scene: "sheet" },
        before: (page) => remember(page, code),
      });
      const papers = page.locator("#sheet .table .paper"),
        advice = papers.first().locator(".asks li .fine");
      const isDrawn = async () => {
        await turned(page, code);
        await papers.first().locator("img.deep").first().waitFor();
      };
      await isDrawn();
      await advice.waitFor();
      await page.waitForLoadState("networkidle");
      const before = await papers.allInnerTexts(),
        desks = await late(page, code);
      await page.reload();
      await ready(page);
      await isDrawn();
      assert.equal(await advice.count(), 0, "in English it would be of no use");
      desks.come();
      await advice.waitFor();
      await page.waitForFunction(
        (count) => document.querySelectorAll("#sheet .table .paper").length === count,
        before.length,
      );
      assert.deepEqual(await papers.allInnerTexts(), before);
    });

    test(`${code}: the offer says so before the yes where a desk has cards without a translation, and fetches none before it`, async (t) => {
      const files = [];
      const page = await openPage(t, world.sites, {
        kept: visitWith(["knee-kneel", "knee-night"], { told: [["alone", language.alone]], off: true }),
        place: { scene: "answer", question: "knee-kneel" },
        before: async (page) => {
          await remember(page, code);
          page.context().on("request", (request) => {
            if (/\/cards(?:\.\w+)?\.json$/.test(request.url())) files.push(new URL(request.url()).pathname);
          });
          await page.context().route("**/epoch.json", async (route) => {
            const answer = await route.fetch(),
              epoch = await answer.json();
            epoch[`cards.${code}`].recovery.whole = false;
            await route.fulfill({ response: answer, json: epoch });
          });
        },
      });
      await turned(page, code);
      await openSlips(page);
      assert.ok((await textOf(page, "#guide .offer")).includes(language.maybe));
      assert.deepEqual(files, [], "nobody has said yes yet");
      await page.getByRole("button", { name: language.askBoth }).click();
      await scene(page, "found");
      assert.deepEqual(
        [...new Set(files)].sort(),
        [`/cards.${code}.json`, "/cards.json"].sort(),
        "both desks have the same names for their files",
      );
    });

    test(`${code}: the address on a letter leads to that desk's page in the language of this one, whatever the browser asks for`, async (t) => {
      const page = await openPage(t, world.sites, {
        locale,
        kept: visitWith(["knee-kneel"], { off: true }),
        place: { scene: "answer", question: "knee-kneel" },
      });
      const links = () =>
        letter(page, "#help")
          .locator(".sign a")
          .evaluateAll((all) => all.map(({ href }) => new URL(href).pathname));
      await letter(page, "#help").waitFor();
      assert.deepEqual(new Set(await links()), new Set(["/"]));
      await turnTo(page, code);
      assert.deepEqual(new Set(await links()), new Set([`/${code}`]));
      await turnTo(page, "en");
      assert.deepEqual(new Set(await links()), new Set(["/"]));
    });

    test(`${code}: an offer of the guide can be read before the English words of it go out`, async (t) => {
      const page = await inside(t, language, {
        kept: visitWith(GOALS, { told: [["alone", language.alone]] }),
        place: { scene: "answer", question: "knee-kneel" },
      });
      await openSlips(page);
      assert.deepEqual(await strange(page), []);
      assert.deepEqual(await page.locator(".slips .sent q").allInnerTexts(), [
        "What should somebody who lives alone get ready before a new knee?",
        "What helps people kneel after a new knee?",
      ]);
      assert.equal(await page.locator(".slips blockquote > q").count(), 2);
      assert.deepEqual(await faultsOf(page), []);
      assert.ok(await offer(page).isVisible());
    });

    test(`${code}: an offer that came before the page had turned is read out again in the visitor's language`, async (t) => {
      let comes;
      const file = new Promise((go) => {
        comes = go;
      });
      const page = await openPage(t, world.sites, {
        kept: visitWith(GOALS, { told: [["alone", language.alone]] }),
        place: { scene: "answer", question: "knee-kneel" },
        before: async (page) => {
          await remember(page, code);
          await page.route(`**/page/languages/${code}.js`, async (route) => {
            await file;
            await route.continue();
          });
        },
      });
      await offer(page).waitFor();
      await page.waitForFunction(
        (name) => document.querySelector("body > .voice").textContent.includes(name),
        "The recovery desk:",
      );
      comes();
      await turned(page, code);
      await page.waitForFunction(
        (name) => !document.querySelector("body > .voice").textContent.includes(name),
        "The recovery desk:",
      );
      assert.deepEqual(await strange(page), []);
    });

    test(`${code}: in the list of who was asked, what is English is marked as English`, async (t) => {
      const page = await inside(t, language, {
        kept: visitWith(GOALS, { told: [["alone", language.alone]], off: true }),
        place: { scene: "answer", question: "knee-kneel" },
      });
      await openSlips(page);
      await page.getByRole("button", { name: language.askBoth }).click();
      await checkStudies(page);
      await page.locator("#asked").click();
      const list = page.locator("dialog.asked[open] section:nth-of-type(2)");
      await list.locator("q").nth(2).waitFor(); // CiteGuard is asked, too
      for (const more of await list.locator("summary").all()) await more.click();
      assert.deepEqual(
        await list.locator("q").evaluateAll((all) => all.map((one) => one.lang)),
        ["en", "en", ""], // the last ones are the numbers for CiteGuard
        "the words that went out",
      );
      assert.ok((await list.locator("details p[lang=en]").count()) > 0, "the exact words that came back");
      assert.deepEqual(await strange(page, "[lang^=en]"), []);
    });

    test(`${code}: the words of every scene are whole and clear at four widths, and with letters twice as large`, async (t) => {
      const SCENES = {
        pictures: { scene: "arrive", view: "pictures" },
        heard: { scene: "heard" },
        answer: { scene: "answer", question: "knee-kneel" },
        pain: { scene: "answer", view: "pain", question: "knee-kneel" },
        found: { scene: "answer", view: "found", refs: ["H01"], question: "knee-kneel" },
        hospital: { scene: "answer", view: "found", refs: ["RTG:knee-kneel"], question: "knee-kneel" },
        sheet: { scene: "sheet" },
      };
      const untapped = visitWith(GOALS); // whoever has tapped everything isn't asked again
      untapped.visit.taps = [];
      const [first, about, page] = await Promise.all([
        inside(t, language, {}),
        inside(t, language, { kept: untapped, place: { scene: "about", question: "knee-kneel" } }),
        inside(t, language, {
          kept: visitWith(GOALS, { cards: ["E01", "H01"], hospital: "RTG", figures: ["RTG:knee-kneel"] }),
          place: SCENES.answer,
        }),
      ]);
      await Promise.all([scene(about, "about"), answered(page)]);
      async function look(page, name) {
        for (const letters of [16, 32]) {
          await lettersOf(page, letters);
          for (const [width, height] of letters === 16 ? WIDTHS : WIDTHS.slice(2)) {
            await page.setViewportSize({ width, height });
            await page.waitForTimeout(150);
            assert.deepEqual(await faultsOf(page), [], `${name} at ${width} by ${height}, letters of ${letters}`);
            assert.deepEqual(await strange(page), [], name);
          }
        }
        await lettersOf(page, 16);
      }
      await look(first, "arrive");
      await look(about, "about");
      for (const [name, place] of Object.entries(SCENES)) {
        await goTo(page, place);
        await scene(page, place.view ?? place.scene);
        if (name === "answer") await answered(page);
        if (["answer", "sheet"].includes(name))
          await letter(page, name === "answer" ? "#help" : "#sheet .other-sites").waitFor();
        if (place.refs) await page.locator("#found h2").first().waitFor();
        await look(page, name);
      }
    });

    test(`${code}: when its file doesn't come, the page stays English, says nothing and works`, async (t) => {
      const page = await openPage(t, world.sites, {
        locale,
        expected: /Failed to (?:load resource|fetch dynamically)/,
        before: (page) => page.route(`**/page/languages/${code}.js`, (route) => route.abort()),
      });
      await page.locator("#language").click();
      await page.waitForTimeout(500);
      assert.equal(await page.evaluate(() => document.documentElement.lang), "en");
      assert.equal(await page.locator("#turned").isVisible(), false);
      await page.getByRole("button", { name: "My knee", exact: true }).click();
      await scene(page, "pictures");
    });
  }
}
