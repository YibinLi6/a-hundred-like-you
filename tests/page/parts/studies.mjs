// Whether the studies behind the questions on the page for the appointment have been withdrawn. CiteGuard, another
// team's website, looks it up after one tap. Its stand-in says what the real one said on 24 December 2026.

import assert from "node:assert/strict";
import test from "node:test";
import { CITEGUARD, citeGuard, NOT_THERE, THEIRS } from "../../agents/helpers/citeguard.mjs";
import { openIn } from "../../agents/helpers/neighbour.mjs";
import { hears, listen, saidAfterName, tabTo } from "../helpers/ears.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { openPage, ready, scene, textOf } from "../helpers/window.mjs";
import { pagesOf } from "./sheet.mjs";
import { tapTwice } from "./twice.mjs";

const { origin } = new URL(CITEGUARD.url), PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true };
/** What goes out for kneeling and for sleep: the study of the card on kneeling, and the two of the one on pain at night. */
const [KNEELING, NIGHTS, MORE_NIGHTS] = ["10.2522/ptj.20070374", "10.3390/jcm15103585", "10.1097/CORR.0000000000003196"];
export const BOTH = ["knee-kneel", "knee-night"];
export const day = (region) => new Intl.DateTimeFormat(region, { day: "numeric", month: "long", year: "numeric" }).format(new Date());
export const LOOKED = `CiteGuard, another team's website, looked on ${day("en-GB")}.`;

/**
 * Opens the page with a stand-in for CiteGuard. `went` fills with every address of CiteGuard's that the page asks for.
 *
 * :param site: what the stand-in does, as citeGuard() takes it. With `isSilent` it never answers
 */
export async function openWith(t, world, { code = "en", site = {}, isSilent = false, before = async () => {}, ...options }) {
  const went = [];
  const page = await openPage(t, world.sites, { strangers: [origin], ...options, before: async (page) => {
    if (code !== "en") await page.addInitScript((code) => { if (top === window && !sessionStorage.getItem("hundred-language")) sessionStorage.setItem("hundred-language", code); }, code);
    page.context().on("request", (request) => { if (request.url().startsWith(origin)) went.push(request.url()); });
    await openIn(page.context(), citeGuard(site), { isSilent });
    await before(page);
  } });
  await page.waitForFunction((code) => document.documentElement.lang === code, code);
  return { page, went };
}
/** From now on CiteGuard answers as the real one did. */
export async function comesBack(page) {
  await page.context().unroute(`${origin}/**`);
  await openIn(page.context(), citeGuard());
}
/** What went out to CiteGuard and what came back, as the page itself remembers it. */
export const logOf = (page) => page.evaluate((name) => JSON.parse(sessionStorage.getItem("hundred-visit")).agents.log.filter(({ site }) => site === name).map(({ what, reply, failed }) => [what, failed ?? reply.text]), CITEGUARD.name);

const SAYS = {
  en: {
    offer: "Has one of the 3 studies behind these questions been withdrawn? CiteGuard, another team's website, can look it up. Only the numbers of the studies go there. Ask CiteGuard",
    found: `None of the 3 studies behind these questions has been withdrawn. ${LOOKED}`, more: " The page says so, too.",
  },
  // In these two the page has room for the questions on one goal.
  es: {
    offer: "¿Se ha retirado el estudio en el que se basan estas preguntas? CiteGuard, la página web de otro equipo, puede consultarlo. Allí solo se envía el número del estudio. Preguntar a CiteGuard",
    found: `El estudio en el que se basan estas preguntas no ha sido retirado. CiteGuard, la página web de otro equipo, lo consultó el ${day("es-ES")}.`, more: " La hoja también lo dice.",
  },
  zh: {
    offer: "这些问题依据的那项研究被撤回了吗？ 另一个团队的网站CiteGuard可以查。发给它的只有这项研究的编号。 问CiteGuard",
    found: `这些问题依据的那项研究没有被撤回。CiteGuard是另一个团队的网站，它在${day("zh-CN")}查过。`, more: "问题单上也写了这一点。",
  },
};

const part = (page) => page.locator("#sheet .still-stands"), says = (page) => textOf(page, "#sheet .still-stands");
const ask = (page, name = /CiteGuard/) => part(page).getByRole("button", { name });
/** What the paper says of it, on the visitor's copy or on the surgeon's. In print its apostrophes are curly ones. */
const onPaper = (page, which = 0) => page.locator("#sheet .table .looked").nth(which).textContent().then((text) => text.trim().replaceAll("’", "'"));
const footer = (page) => textOf(page, "#sheet .table .paper footer").then((text) => text.replaceAll("’", "'"));
/** The small sheets, one for each study: "stands", "gone", or "" for one that nobody has looked up. */
const sheetsIn = (page) => page.locator("#sheet .sheets span").evaluateAll((all) => all.map(({ className }) => className));
const asksOn = (page) => page.locator("#sheet .table .paper").first().locator(".asks > ul > li").evaluateAll((all) => all.map(({ dataset }) => dataset.id));
/** Waits until CiteGuard has answered, or won't any more. After a reload the box is not there at once. */
const settled = (page) => page.waitForFunction(() => {
  const all = document.querySelector("#sheet .still-stands");
  return all && !all.hidden && !/has looked up \d|ha consultado \d|已经查了\d/.test(all.textContent);
}, null, { timeout: 20_000 });
/** The buttons and links in a part of the window. */
const controlsIn = (page, { x, y, width, height }) => page.evaluate(([left, top, right, bottom]) => [...document.querySelectorAll("#sheet :is(button, a, summary)")].filter((one) => {
  const box = one.getBoundingClientRect();
  return one.checkVisibility() && box.left < right && box.right > left && box.top < bottom && box.bottom > top;
}).map((one) => one.textContent), [x, y, x + width, y + height]);

export function studies(world) {
  async function open(t, { code = "en", goals = code === "en" ? BOTH : BOTH.slice(0, 1), kept = visitWith(goals, { taps: { sex: "woman", disability: "yes" }, asked: goals }), ...options } = {}) {
    const { page, went } = await openWith(t, world, { code, kept, place: { scene: "sheet" }, ...options });
    await scene(page, "sheet");
    await ask(page).waitFor();
    return { page, went };
  }
  /** The same with its answers. */
  async function looked(t, options) {
    const { page, went } = await open(t, options);
    await ask(page).click();
    await settled(page);
    return { page, went };
  }

  for (const code of Object.keys(SAYS)) for (const [name, size] of [["a laptop", {}], ["a phone", PHONE]]) {
    test(`${code}, on ${name}: one tap, and what CiteGuard has found stands beside the paper and on it`, async (t) => {
      const { offer, found, more } = SAYS[code], { page, went } = await open(t, { code, ...size }), before = await asksOn(page);
      assert.equal(await says(page), offer);
      assert.deepEqual([went, await onPaper(page), new Set(await sheetsIn(page))], [[], "", new Set([""])], "before the tap nobody is asked, and nothing of another website is loaded");
      await ask(page).click();
      await settled(page);
      assert.equal((await says(page)).replaceAll(" ", ""), `${found}${more}`.replaceAll(" ", ""));
      assert.equal(await onPaper(page), found);
      assert.deepEqual([new Set(await sheetsIn(page)), await ask(page).count(), await asksOn(page)], [new Set(["stands"]), 0, before]);
      if (code !== "en") assert.equal(await onPaper(page, 1), `The study behind these questions has not been withdrawn. ${LOOKED}`, "the surgeon's copy says it in English");
      for (const format of ["A4", "Letter"]) assert.equal(pagesOf(await page.pdf({ format })), code === "en" ? 1 : 2, format);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);

      const so = [await says(page), await footer(page)], many = went.length;
      assert.ok(many > 0);
      await page.reload();
      await ready(page);
      await settled(page);
      await page.waitForFunction((text) => document.querySelector("#sheet .still-stands").innerText.replace(/\s+/g, " ").trim() === text, so[0]);
      assert.deepEqual([await footer(page), went.length], [so[1], many], "a reload keeps it and asks nobody");
    });
  }

  test("only the numbers of the studies go out, and Who was asked has each of them", async (t) => {
    const { page } = await looked(t);
    const sent = [KNEELING, NIGHTS, MORE_NIGHTS];
    assert.deepEqual(await logOf(page), [[sent.join(", "), sent.map((doi) => `${doi}: not withdrawn.`).join(" ")]]);
    assert.equal(await textOf(page, "#asked"), "256 desks, 1 website");
    await page.locator("#asked").click();
    const list = await textOf(page, "dialog.asked[open] section:nth-of-type(2)");
    for (const words of ["1 other website", "CiteGuard, somebody else's website.", "citeguard-desk.netlify.app", ...sent, "No AI took part."]) assert.ok(list.includes(words), `${words} is not in ${list}`);
  });

  test("no word of theirs is ever on the page or kept in it", async (t) => {
    const { page } = await looked(t, { site: { about: { [KNEELING]: { isRetracted: true }, [NIGHTS]: { doi: "10.1/another" } } } });
    const words = new RegExp(THEIRS.split(" ").at(-1));
    assert.doesNotMatch(await page.content(), words);
    assert.doesNotMatch(await page.evaluate(() => JSON.stringify({ ...sessionStorage })), words);
  });

  for (const [name, size, twice] of [["a laptop", {}, (page, button) => button.dblclick()], ["a phone", PHONE, tapTwice]]) test(`while it looks, on ${name}, one study after the other gets its tick, and nothing below moves up under a second tap`, async (t) => {
    const { page } = await open(t, { ...size, site: { wait: 900 } }), change = page.getByRole("button", { name: "Change something" });
    await page.waitForLoadState("networkidle");
    await part(page).scrollIntoViewIfNeeded();
    const at = () => change.evaluate((one) => one.getBoundingClientRect().top + scrollY), before = await at(), place = await ask(page).boundingBox();
    await twice(page, ask(page));
    assert.ok(await page.locator("#sheet").isVisible(), "they are still here");
    // The words and the ticks in one look: between two looks the next study can come in.
    const look = () => page.evaluate(() => [document.querySelector("#sheet .still-stands .t-label").textContent.replace(/\s+/g, " "), [...document.querySelectorAll("#sheet .sheets span")].map(({ className }) => className)]);
    const seen = [];
    for (let [text, sheets] = await look(); sheets.includes(""); [text, sheets] = await look()) {
      seen.push([text, sheets.filter(Boolean).length]);
      assert.ok(await at() >= before - 1, "what stands below has moved up");
      await page.waitForTimeout(100);
    }
    for (const [text, ticks] of seen) assert.equal(text, `CiteGuard has looked up ${ticks} of 3.`);
    assert.ok(new Set(seen.map(([text]) => text)).size >= 2, "it counts up");
    await settled(page);
    assert.equal((await logOf(page)).length, 1, "a second tap asks nobody again");
    // Somebody can tap again as late as this. So the place where the button was stays empty for as long as they are here.
    const gap = () => change.evaluate((one) => one.getBoundingClientRect().top - document.querySelector("#sheet .still-stands > [tabindex]").getBoundingClientRect().bottom);
    assert.deepEqual([await at() >= before - 1, await controlsIn(page, place), await gap() > 64], [true, [], true], "nothing has moved up to where the button was");
    await change.click();
    await scene(page, "heard");
    await page.goBack();
    await scene(page, "sheet");
    assert.ok(await gap() < 40, `whoever comes back finds ${await gap()} empty pixels`);
  });

  test("a withdrawn study is told first and in plain words, and its question leaves the page", async (t) => {
    const { page } = await looked(t, { site: { about: { [KNEELING]: { isRetracted: true } } } }), NAME = "Jenkins and others, Physical Therapy, 2008";
    assert.ok((await says(page)).startsWith(`This study has been withdrawn. Don't rely on it. ${NAME} Its question is not on the page any more.`), await says(page));
    assert.equal(await part(page).getByRole("link", { name: NAME }).getAttribute("href"), "https://pubmed.ncbi.nlm.nih.gov/18635671/");
    assert.equal((await sheetsIn(page))[0], "gone");
    assert.ok(!(await asksOn(page)).includes("E01"));
    const text = await textOf(page, "#sheet .table .paper");
    assert.doesNotMatch(text, /lesson in kneeling/, "the question");
    assert.ok((await footer(page)).startsWith(`This study has been withdrawn: ${NAME}. Don't rely on it. Its question is not on this page.`));
    assert.doesNotMatch(await footer(page), /advice from: [^.]*Jenkins/, "nothing on the page comes from it any more");
    for (const format of ["A4", "Letter"]) assert.equal(pagesOf(await page.pdf({ format })), 1, format);
    assert.match((await logOf(page))[0][1], /^10\.2522\/ptj\.20070374: withdrawn\. /);
    await page.reload();
    await ready(page);
    await page.waitForFunction(() => /has been withdrawn: Jenkins/.test(document.querySelector("#sheet .paper footer")?.textContent));
    assert.ok(!(await asksOn(page)).includes("E01"), "and it doesn't come back with a reload");
  });

  test("a study that cites a withdrawn work says so, and so does half an answer", async (t) => {
    const { page } = await looked(t, { site: { about: { [NIGHTS]: { referencesScanned: 85, retractedReferences: [{ title: THEIRS }] }, [KNEELING]: { crossrefChecked: false } } } });
    const text = `None of the 3 studies behind these questions has been withdrawn. ${LOOKED} Colomina Morales and others, Journal of Clinical Medicine, 2026: one of the 85 works that it cites has been withdrawn. For 1 of them it could only look in one of two registers of research.`;
    assert.equal(await onPaper(page), text);
    assert.equal(await says(page), `${text} That alone does not make a study wrong. The page says so, too.`);
    assert.match((await logOf(page))[0][1], /not withdrawn, by one of two registers\. .+not withdrawn, but 1 of the 85 works that it cites\./);
  });

  test("without an answer about one of them the page speaks only of the others, and it can be asked again", async (t) => {
    const { page } = await looked(t, { site: { about: { [NIGHTS]: { doi: "10.1/another" }, [MORE_NIGHTS]: NOT_THERE } } });
    const one = `1 of the 3 studies behind these questions was looked up, and it has not been withdrawn. ${LOOKED}`;
    assert.equal(await says(page), `${one} The page says so, too. It gave no answer about the other 2. That says nothing about them. Ask about the other 2`);
    assert.equal(await onPaper(page), one);
    assert.deepEqual(await sheetsIn(page), ["stands", "", ""]);
    await comesBack(page);
    await ask(page, "Ask about the other 2").click();
    await page.waitForFunction(() => document.querySelectorAll("#sheet .sheets .stands").length === 3);
    await settled(page);
    assert.equal(await onPaper(page), SAYS.en.found);
    assert.deepEqual((await logOf(page)).map(([what]) => what), [[KNEELING, NIGHTS, MORE_NIGHTS].join(", "), [NIGHTS, MORE_NIGHTS].join(", ")], "nobody asks twice about what is known");
  });

  test("when CiteGuard doesn't answer, the page says that this means nothing, and its button is there again", async (t) => {
    const { page } = await open(t, { isSilent: true }), from = Date.now();
    await ask(page).click();
    await part(page).getByText("CiteGuard can't be reached right now.").waitFor({ timeout: 9000 });
    assert.ok(Date.now() - from < 8000, "six seconds are enough");
    assert.equal(await says(page), "Has one of the 3 studies behind these questions been withdrawn? CiteGuard can't be reached right now. That says nothing about the studies. Ask CiteGuard");
    assert.equal(await onPaper(page), "");
    assert.deepEqual(await logOf(page), [], "its bridge never opened, so no number has gone out");
    await comesBack(page);
    await ask(page).click();
    await page.waitForFunction(() => document.querySelectorAll("#sheet .sheets .stands").length === 3);
    await settled(page);
    assert.equal(await onPaper(page), SAYS.en.found);
  });

  test("what comes after the page has changed says only what is true of the page as it is", async (t) => {
    const { page } = await open(t, { site: { wait: 700 } });
    await ask(page).click();
    await page.getByRole("button", { name: /^Leave this out: What could I do about pain at night/ }).click();
    await settled(page);
    await page.waitForFunction(() => document.querySelector("#sheet .looked").textContent);
    assert.equal(await onPaper(page), `The study behind these questions has not been withdrawn. ${LOOKED}`);
    // And when they have gone on before it answers, it is there when they come back.
    await page.locator("#sheet .table details summary").click();
    await page.getByRole("button", { name: /^Put it on: What could I do about pain at night/ }).click();
    assert.equal(await onPaper(page), SAYS.en.found);
  });

  test("somebody who goes on while it looks finds the answer when they come back", async (t) => {
    const { page } = await open(t, { site: { wait: 500 } });
    await ask(page).click();
    await page.getByRole("button", { name: "Change something" }).click();
    await scene(page, "heard");
    await page.waitForFunction(() => JSON.parse(sessionStorage.getItem("hundred-visit")).visit.studies.length === 3);
    await page.goBack();
    await scene(page, "sheet");
    await page.waitForFunction(() => document.querySelector("#sheet .looked").textContent);
    assert.deepEqual([await onPaper(page), await says(page)], [SAYS.en.found, `${SAYS.en.found} The page says so, too.`]);
  });

  test("in a low window it comes into sight for whoever goes there by keys, before and after", async (t) => {
    const { page } = await open(t, { width: 1280, height: 600 }), print = page.locator("#sheet .takes .btn").first();
    await page.evaluate(() => scrollTo(0, 500));
    await print.focus();
    await tabTo(page, "Ask CiteGuard");
    await page.keyboard.press("Enter");
    await settled(page);
    const [top, bottom, bar] = await page.evaluate(() => { const { top, bottom } = document.activeElement.getBoundingClientRect(); return [top, bottom, document.getElementById("guide").getBoundingClientRect().top]; });
    assert.ok(top >= 0 && bottom <= bar, `what was found stands from ${top} to ${bottom}, and the bar begins at ${bar}`);
    await tabTo(page, "Change something");
  });

  test("without a study behind the questions nobody is asked anything", async (t) => {
    const page = await openPage(t, world.sites, { kept: visitWith(BOTH), place: { scene: "sheet" } });
    await scene(page, "sheet");
    await page.waitForLoadState("networkidle");
    assert.deepEqual([await part(page).isVisible(), await onPaper(page)], [false, ""]);
  });

  test("by ear and by keys: the button says whom it asks, and what was found is said once", async (t) => {
    const { page } = await open(t, { site: { wait: 400 }, before: listen });
    await page.evaluate(() => { globalThis.said.length = 0; });
    await ask(page).focus();
    assert.equal(`${await saidAfterName(page)} Ask CiteGuard`, SAYS.en.offer);
    await page.keyboard.press("Enter");
    await settled(page);
    await hears(page, "button: Ask CiteGuard", "generic: …", "says: CiteGuard is looking.", `says: ${SAYS.en.found} The page says so, too.`);
    assert.equal(await page.evaluate(() => document.activeElement.closest(".still-stands") !== null), true, "the focus is where the button was");
  });
}
