// The pages of the evidence desk and the recovery desk in other languages. Each of them stands beside the English
// one, at /es and /zh, and is made with it from the same template. So a link can lead there, and somebody who is
// worried can read it before any script has come.
//
// Every sentence has a line in one of three files: what a card says in the desk's own cards.es.json, what our main page
// says as well in that page's file, and the rest in words/es.js. No person has checked any of them, and the page says so.

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { textsOn } from "../../../../../shared/agents/card-texts.js";
import { canSay, ENGLISH, SPACE, speak, spokenNow, t } from "../../../../../shared/ui/translate.js";
import { filesIn } from "../../../../../tools/files.mjs";
import { html } from "../../../../desk/js/page/build/html.mjs";

/** The languages that the pages are there in, and how each is offered. */
const OFFERS = { en: "English", es: "En español", zh: "中文" };

/**
 * Writes the page in every language, and the words that its scripts need in it. The scripts have to be there by then.
 *
 * :param desk: the folder of the desk, "evidence" or "recovery"
 * :param write(own): returns the page in the language that is spoken by then. `own` has the places of the template that
 *   belong to the language: `lang`, `address`, `words`, and `language`, which says who has translated the page and offers
 *   the others
 */
export async function writeEach({ out, desk }, write) {
  const address = (code) => (code === ENGLISH.code ? "./" : code);
  const others = (own) =>
    Object.entries(OFFERS)
      .filter(([code]) => code !== own)
      .map(([code, words]) => html`<a href="${address(code)}" hreflang="${code}" lang="${code}">${words}</a>`);
  const place = (code, madeBy) => ({
    lang: code,
    address: address(code),
    language: html`<p class="language">${madeBy && html`<span>${madeBy}</span>`}${others(code)}</p>`,
  });

  await writeFile(path.join(out, "index.html"), write({ ...place(ENGLISH.code), words: null }));
  const isSaid = await whatScriptsSay(out);
  for (const code of Object.keys(OFFERS).filter((code) => code !== ENGLISH.code)) {
    const { madeBy, sentences, ...language } = await load(code, desk);
    const inScripts = Object.fromEntries(Object.entries(sentences).filter(([english]) => isSaid(english)));
    await writeFile(
      path.join(out, "js", "page", `${code}.js`),
      `export default ${JSON.stringify({ ...language, sentences: inScripts })};\n`,
    );
    const page = inLanguage({ code, ...language, sentences }, () =>
      write({ ...place(code, madeBy), words: html`<link rel="modulepreload" href="js/page/${code}.js" />` }),
    );
    await writeFile(path.join(out, `${code}.html`), page);
  }
}

/** Two desks are built at the same time, and there is only one language. So whatever is made in it may not wait for anything. */
function inLanguage(language, make) {
  const before = spokenNow();
  speak(language);
  try {
    return make();
  } finally {
    speak(before);
  }
}

async function load(code, desk) {
  const [{ default: main }, { default: own }, onCards] = await Promise.all([
    import(`../../../../main/js/page/languages/${code}.js`),
    import(`./words/${code}.js`),
    readFile(new URL(`../../../../${desk}/cards.${code}.json`, import.meta.url), "utf8"),
  ]);
  const { region, between, madeBy, sentences } = main;
  return { region, between, madeBy, sentences: { ...sentences, ...own, ...JSON.parse(onCards) } };
}

/**
 * Returns isSaid(english): whether a script of the site can say it. Our main page has a thousand lines that none of
 * them ever says, and a phone doesn't have to load those.
 */
async function whatScriptsSay(out) {
  const own = (await filesIn(out))
    .filter((file) => /^(?:agents|guard|js(?!\/page\/build)|ui)\/.*\.js$|^runtime\/ui\.js$/.test(file))
    .map((file) => path.join(out, file));
  const notices = new URL("../../../../../worker/src/notices.js", import.meta.url); // what our free AI says when it can't answer
  const plain = (code) => code.replaceAll("\\u00A0", " ").toLowerCase();
  const scripts = await Promise.all([...own, notices].map(async (file) => plain(await readFile(file, "utf8"))));
  // The name of a company where somebody can sign in is a gap in the script, and has a line of its own for each.
  return (english) =>
    scripts.some((code) =>
      plain(english)
        .split(/\{\d+\}|openrouter|otari/)
        .every((part) => code.includes(part)),
    );
}

/**
 * Draws a card in the language of the page: draw({ lang, above, below }). `below` says who has translated it, with a link
 * to the original. A card that has a text without a line is all in English, because one English sentence among the
 * others would only confuse. `above` says so.
 */
export function cardIn(card, draw) {
  const { code } = spokenNow();
  if (code === ENGLISH.code) return draw({});
  if (textsOn(card).every(canSay))
    return draw({
      below: html`<p class="by-ai">
        ${t`Translated by an AI. No person has checked it.`}${SPACE}<a href="./#${card.ref}"
          >${t`Read it in English`}</a
        >
      </p>`,
    });
  const above = html`<p class="by-ai" lang="${code}">${t`This card is in English.`}</p>`;
  return inLanguage(ENGLISH, () => draw({ lang: ENGLISH.code, above }));
}

/** Marks what is in English on a page in another language, such as the name of a source. */
export const english = () => spokenNow() !== ENGLISH && html` lang="${ENGLISH.code}"`;
