// The pages of the evidence desk and the recovery desk in Spanish and Chinese. An AI wrote the words, and nobody has
// read them yet. So each page is held against the English one in everything that can be told without knowing the
// language, and what is left in English on it is known by name. What the cards say is looked at in
// tests/cards/translations.test.mjs, and what a visitor meets in browser/languages.mjs.

import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { SAYS } from "../../shared/agents/card-desk.js";
import { ENGLISH, speak } from "../../shared/ui/translate.js";
import { fill } from "../../sites/desk/js/page/build/html.mjs";
import { inRoot } from "../../tools/files.mjs";
import { everySentence } from "../page/helpers/spoken.mjs";
import { textsIn } from "../page/helpers/sentences.mjs";
import { buildSites, openBrowser, PATIENCE, readAll, readPage } from "./helpers/sites.mjs";

const DESKS = ["evidence", "recovery"];
/** What the tests have to know of a language: its quotation marks, and what it calls an AI. */
const KNOWN = { es: { quotes: "«»", ai: /\bIA\b/ }, zh: { quotes: "“”", ai: /AI/ } };

const read = (file) => readFileSync(inRoot(...file.split("/")), "utf8");
const linesOf = async (file) => (await import(`../../${file}`)).default;
const cardsOf = Object.fromEntries(DESKS.map((desk) => [desk, JSON.parse(read(`sites/${desk}/cards.json`))]));
const own = Object.fromEntries(
  await Promise.all(
    Object.keys(KNOWN).map(async (code) => [code, await linesOf(`sites/evidence/js/page/build/words/${code}.js`)]),
  ),
);
const ofMain = Object.fromEntries(
  await Promise.all(
    Object.keys(KNOWN).map(async (code) => [
      code,
      (await linesOf(`sites/main/js/page/languages/${code}.js`)).sentences,
    ]),
  ),
);

const plain = (text) => text.replaceAll("\u00a0", " ");
const sorted = (all) => [...all].sort();
const gapsIn = (text) => sorted(text.match(/\{\d+\}/g) ?? []);
/** The numbers in a text, however the language writes them. "12月" is December. */
const numbersIn = (text) =>
  sorted(
    [...text.replace(/\{\d+\}|\d+月/g, " ").matchAll(/\d(?:[\d.,\u00a0]*\d)?/g)].map(([number]) =>
      number.replace(/\D/g, ""),
    ),
  );

/** Every sentence that the two pages have besides their cards: English > where it stands. */
function sentencesOfThePages() {
  const all = new Map(),
    add = (where, text) => {
      if (/\p{L}/u.test(text) && !all.has(plain(text))) all.set(plain(text), where);
    };
  const files = (folder, end) =>
    readdirSync(inRoot(...folder.split("/")))
      .filter((name) => name.endsWith(end))
      .map((name) => `${folder}/${name}`);
  const scripts = DESKS.flatMap((desk) => [
    ...files(`sites/${desk}/js/page/build`, ".mjs"),
    ...files(`sites/${desk}/js/page`, ".js"),
  ]);
  for (const file of [...scripts, "sites/desk/js/page/build/ai.mjs", "sites/desk/js/page/speak.js"])
    for (const { text, marked } of textsIn(read(file))) if (marked) add(file, text);
  for (const desk of DESKS) {
    const page = read(`sites/${desk}/index.html`),
      places = Object.fromEntries([...page.matchAll(/\{\{(\w+)\}\}/g)].map(([, name]) => [name, ""]));
    speak({
      ...ENGLISH,
      code: "en-heard",
      sentences: new Proxy(
        {},
        {
          get: (_, english) => {
            add(`sites/${desk}/index.html`, english);
            return english;
          },
        },
      ),
    });
    fill(page, places);
    speak();
  }
  return all;
}
const said = sentencesOfThePages();
/** What a desk says by itself, with its own name for what it has. What it says instead of advice is there in ten languages already. */
const byItself = Object.fromEntries(
  await Promise.all(
    DESKS.map(async (desk) => {
      const {
        about: { notOurs, ...about },
      } = await import(`../../sites/${desk}/js/search.js`);
      return [
        desk,
        [
          ...Object.values(SAYS).flatMap((says) => (typeof says === "string" ? says : Object.values(says))),
          ...Object.values(about),
        ],
      ];
    }),
  ),
);
for (const desk of DESKS) for (const text of byItself[desk]) said.set(text, `what the ${desk} desk says by itself`);

for (const [code, { quotes, ai }] of Object.entries(KNOWN)) {
  test(`${code}: every sentence of the two pages has a line, and every line of ours belongs to one`, () => {
    const missing = [...said].filter(
      ([english]) => !Object.hasOwn(own[code], english) && !Object.hasOwn(ofMain[code], english),
    );
    assert.deepEqual(
      missing.map(([english, where]) => `${where}: ${english}`),
      [],
      "these are not translated yet",
    );
    assert.deepEqual(
      Object.keys(own[code]).filter((english) => !said.has(english)),
      [],
      "the pages no longer say these",
    );
  });

  test(`${code}: what our main page says as well has only one line, or another meaning here`, () => {
    for (const [english, text] of Object.entries(own[code])) assert.notEqual(text, ofMain[code][english], english);
  });

  test(`${code}: a line has the gaps and the numbers of its sentence, the language's own quotation marks, no dash and no exclamation mark`, () => {
    for (const [english, text] of Object.entries(own[code])) {
      assert.deepEqual([gapsIn(text), numbersIn(text)], [gapsIn(english), numbersIn(english)], english);
      assert.doesNotMatch(text, /[–—!¡！]/, english);
      for (const mark of '“”„"«»「」')
        if (!quotes.includes(mark)) assert.ok(!text.includes(mark), `${mark} in ${text}`);
      if (/\bAI\b/.test(english)) assert.match(text, ai, english);
    }
  });

  test(`${code}: a desk has the same name here as on our main page`, async () => {
    const { desks } = await linesOf(`sites/main/js/languages/${code}.js`);
    assert.deepEqual(
      [own[code]["The evidence desk"], own[code]["The recovery desk"]],
      [desks.evidence, desks.recovery],
    );
  });
}

const browser = await openBrowser().catch(() => null);
const when = { skip: browser ? false : "needs Google Chrome" };
/** By desk and language: what is on the page. */
let pages, opening;

before(() => (opening = open()), PATIENCE);
after(async () => {
  await opening.catch(() => {}); // Node doesn't wait for `before` when none of these tests is chosen, so this does.
  await browser?.close();
});

async function open() {
  if (when.skip) return;
  await buildSites();
  const names = DESKS.flatMap((desk) => ["index", ...Object.keys(KNOWN)].map((file) => [desk, file]));
  const found = await readAll(
    browser,
    await Promise.all(names.map(([desk, file]) => readPage(desk, `${file}.html`))),
    readWords,
  );
  pages = Object.fromEntries(names.map(([desk, file], i) => [`${desk} ${file}`, found[i]]));
}

/** Runs in the browser: all words of a page with the language they are marked as, and each card. */
function readWords(document, text) {
  const words = [],
    add = (node, some) => {
      if (some?.trim())
        words.push({
          lang: node.closest("[lang]").lang,
          inExample: Boolean(node.closest(".others dl, .address")),
          text: some.replace(/\s+/g, " ").trim(),
        });
    };
  for (const node of document.querySelectorAll("*")) {
    if (node.matches("script, style, link, svg *")) continue;
    for (const child of node.childNodes) if (child.nodeType === 3) add(node, child.data);
    for (const name of ["aria-label", "alt", "title", "placeholder", "data-coming", "data-long", "data-failed"])
      add(node, node.getAttribute(name));
    if (
      node.matches(
        "meta[name=description], meta[property='og:title'], meta[property='og:description'], meta[property='og:image:alt']",
      )
    )
      add(node, node.content);
  }
  const cards = [...document.querySelectorAll(".card, .signs")].map((node) => ({
    ref: node.id,
    lang: node.closest("[lang]").lang,
    words: [...node.querySelectorAll("*")]
      .flatMap((one) => [...one.childNodes].filter(({ nodeType }) => nodeType === 3).map(({ data }) => data))
      .join(" "),
    links: [...node.querySelectorAll("a")].map((a) => a.getAttribute("href")),
  }));
  return {
    lang: document.documentElement.lang,
    words,
    cards,
    address: document.querySelector("meta[property='og:url']").content,
  };
}

/** What stands on the pages in English in every language, besides the sources and the example of another website's question. */
const NAMES = ["A Hundred Like You", "English", "En español", "中文", "Open Government Licence v3.0"];

for (const desk of DESKS)
  for (const code of Object.keys(KNOWN)) {
    test(`the ${desk} desk, ${code}: nothing is left in English but names, sources and the example`, when, () => {
      const [english, page] = [pages[`${desk} index`], pages[`${desk} ${code}`]];
      assert.deepEqual([page.lang, new URL(page.address).pathname], [code, `/${code}`]);
      const sources = new Set(
        cardsOf[desk].flatMap(({ source, also = [] }) => [source, ...also.map((one) => one.source)]),
      );
      const known = (text) => NAMES.includes(text) || sources.has(text) || !/\p{L}{2}/u.test(text);
      const marked = page.words
        .filter(({ lang, inExample }) => lang === "en" && !inExample)
        .map(({ text }) => text)
        .filter((text) => !known(text) && ![...sources].some((source) => source.startsWith(text)));
      assert.deepEqual(marked, [], "these are marked as English");
      const before = new Set(english.words.filter(({ inExample }) => !inExample).map(({ text }) => text));
      assert.deepEqual(
        page.words
          .filter(({ lang, inExample, text }) => lang !== "en" && !inExample && before.has(text) && !known(text))
          .map(({ text }) => text),
        [],
        "these are not",
      );
    });

    test(
      `the ${desk} desk, ${code}: the same cards with the same numbers, links and calls, and each says who translated it`,
      when,
      () => {
        const [english, page] = [pages[`${desk} index`].cards, pages[`${desk} ${code}`].cards];
        assert.deepEqual(
          page.map(({ ref }) => ref),
          english.map(({ ref }) => ref),
        );
        assert.ok(page.length >= cardsOf[desk].length);
        for (const [i, { ref, lang, words, links }] of page.entries()) {
          assert.equal(lang, code, `${ref} is still in English`);
          assert.deepEqual(numbersIn(words), numbersIn(english[i].words), ref);
          assert.deepEqual(
            links.filter((link) => link !== `./#${ref}`),
            english[i].links,
            ref,
          );
          assert.equal(links.length, english[i].links.length + 1, `${ref} leads to the English card`);
          assert.match(words, KNOWN[code].ai, ref);
        }
      },
    );

    test(`the ${desk} desk, ${code}: the guide has a line for all that it can say there`, when, async () => {
      const {
        default: { sentences },
      } = await import(`data:text/javascript,${encodeURIComponent(await readPage(desk, "js", "page", `${code}.js`))}`);
      const ofGuide = [...(await everySentence())]
        .filter(([, where]) => /^(?:shared\/(?:ui|agents|guard)|worker|the companies)/.test(where))
        .map(([english]) => english);
      const ofPage = [...said]
        .filter(
          ([, where]) => /\.js$/.test(where) && (where.startsWith(`sites/${desk}/`) || where.startsWith("sites/desk/")),
        )
        .map(([english]) => english);
      const missing = [...ofGuide, ...ofPage, ...byItself[desk]].filter(
        (english) => /\p{L}/u.test(english) && !Object.hasOwn(sentences, english),
      );
      assert.deepEqual(missing, []);
      assert.ok(Object.keys(sentences).length < 700, "a phone would load lines that nobody says here");
    });
  }
