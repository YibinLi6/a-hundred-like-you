// What a tab keeps or can't keep, what comes out of the printer, and a clock that is wrong.

import assert from "node:assert/strict";
import test from "node:test";
import { gate } from "../helpers/model.mjs";
import { caption, openPage, ready, scene, textOf, titleOf, write } from "../helpers/window.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { answered } from "./walk.mjs";

/** A browser that is told to keep nothing: Chrome, Firefox and Safari then throw as soon as a page asks for its storage. */
const KEEPS_NOTHING = () => {
  for (const name of ["sessionStorage", "localStorage"]) Object.defineProperty(window, name, { get() { throw new DOMException("Access is denied for this document.", "SecurityError"); } });
};

/**
 * What Chrome does to a page that it translates by itself, for want of the real service: every text goes away, and in its place
 * stands <font><font>the translation</font></font>, soon after it in all that comes later, too. <html> gets the other language.
 * Here a word is translated by a ¤ before it. A page that says translate="no" on <html> is left alone.
 */
const TRANSLATES = () => addEventListener("load", () => setTimeout(() => {
  const root = document.documentElement;
  if (top !== window || !root.translate) return;
  function turn(node) {
    if (node.nodeType === Node.ELEMENT_NODE && !node.matches("font, script, style, textarea")) [...node.childNodes].forEach(turn);
    if (node.nodeType !== Node.TEXT_NODE || !/\p{L}/u.test(node.data)) return;
    const [outer, inner] = ["font", "font"].map((name) => document.createElement(name));
    inner.textContent = node.data.replace(/\p{L}+/gu, (word) => `¤${word}`);
    outer.append(inner);
    node.replaceWith(outer);
  }
  root.lang = "es";
  root.classList.add("translated-ltr");
  turn(document.body);
  new MutationObserver((changes) => { for (const { addedNodes } of changes) addedNodes.forEach(turn); }).observe(document.body, { childList: true, subtree: true });
}, 100));

export function troubleKeeping(world) {
  const taps = { sex: "woman", disability: "yes" }, kept = visitWith(["knee-kneel"], { taps }), KNEELING = { scene: "answer", question: "knee-kneel" };

  // Somebody opens the page and prints it at once, or saves it as a PDF for their notes. Whoever is cut out of a picture
  // once came as a shape, hundreds of them inside each other: Chrome's preview stood still, and no program opened the PDF.
  test("the first screen can be printed before anybody has scrolled: people who are cut out come as a picture", async (t) => {
    const page = await openPage(t, world.sites);
    assert.equal(await page.locator(".photos canvas").count(), 0, "somebody has scrolled");
    const pdf = (await page.pdf({ format: "A4" })).toString("latin1");
    assert.equal(await page.locator(".photos canvas").count(), 3);
    const cuts = pdf.match(/\/ExtGState\s*\/SMask/g)?.length ?? 0;
    assert.ok(cuts < 20, `there are ${cuts} shapes that cut something out`);
  });

  // Somebody prints the answer. Paper is narrower than their window, so in the middle of printing the page folds its cards up
  // as on a phone: every piece of research and advice comes out as a heading with nothing under it, and the last sheet is empty.
  test("a printed answer has every word of the cards that were asked for, and no empty sheet", async (t) => {
    const before = (page) => page.addInitScript(() => addEventListener("afterprint", () => { window.printed = document.getElementById("main").innerText; }));
    for (const width of [1440, 700]) {
      const page = await openPage(t, world.sites, { width, kept: visitWith(["knee-kneel"], { taps, asked: ["knee-kneel"] }), place: KNEELING, before });
      await answered(page);
      for (const id of ["help", "weeks"]) await page.locator(`#${id} .cards article`).first().waitFor();
      const pdf = (await page.pdf({ format: "A4" })).toString("latin1"), printed = await page.evaluate(() => window.printed);
      // What a lesson did, what it does not show, the advice on kneeling, and a sign to call 999 for.
      for (const words of ["made kneeling easier a year later", "People judged their own kneeling", "Don't kneel on the new knee until your doctor says you can", "your chest or upper back hurts"]) {
        assert.ok(printed.includes(words), `"${words}" is not on paper, from a window of ${width} pixels`);
      }
      assert.doesNotMatch(pdf, /<<\/Length 0>> stream/, `a sheet is empty, from a window of ${width} pixels`);
    }
  });

  // Their browser puts every English page into Spanish by itself. Then they see our button "En español" and tap it, because
  // that is our own Spanish. Once the browser's words stayed on most of the page, and "de 2022" had become "de 2.022".
  test("a tap on our own Spanish takes the place of the browser's, everywhere on the page, and the visit stays", async (t) => {
    const inSpanish = async (place, before) => {
      const page = await openPage(t, world.sites, { locale: "es-ES", kept: place && kept, place, before });
      if (place) await answered(page);
      if (before) await page.locator("main > section:not([hidden]) h1 font").first().waitFor();
      await page.locator("#language").click();
      await page.locator("#language", { hasText: "English" }).waitFor();
      await ready(page);
      if (place) await answered(page);
      return { title: await titleOf(page), first: await textOf(page, place ? "#answer .first" : "main") };
    };
    for (const place of [null, KNEELING]) {
      const page = await inSpanish(place, (page) => page.addInitScript(TRANSLATES));
      assert.deepEqual(page, await inSpanish(place), `the page is not as it is in a browser that translates nothing: ${JSON.stringify(place)}`);
    }
  });

  // The same browser, and they write in Spanish. The page is in Spanish already, so it does not turn into ours by halves.
  test("a message in Spanish leaves a page as it is that the browser has put into Spanish", async (t) => {
    const page = await openPage(t, world.sites, { locale: "es-ES", before: (page) => page.addInitScript(TRANSLATES) });
    await page.locator("#arrive-title font").first().waitFor();
    await page.locator("#say").fill("Me van a poner una rodilla nueva. Quiero volver a arrodillarme en el jardín.");
    await page.locator("#say").press("Enter");
    await scene(page, "heard");
    await page.locator("#heard .foot font").first().waitFor();
    assert.equal(await page.locator("#turned").isVisible(), false);
    assert.equal(await textOf(page, "#language"), "¤En ¤español");
    assert.deepEqual((await textOf(page, "main")).match(/(?<![¤\p{L}])\p{L}+/gu), null, "some words are ours, some the browser's");
  });

  // README.md promises "every website that was asked, every word that left the page". The answer takes a while, somebody loads
  // the page again, and the list once said "0 other websites" and one call to an AI.
  test("what had just gone out is in “Who was asked” after a reload, too, and it says that no answer came", async (t) => {
    const words = "What does research say about a kneeling lesson?", { model } = world.sites, waiting = gate({ text: "Too late." });
    model.when(words, ({ tools }) => (tools.includes("website_find_evidence") ? waiting.step() : null)); // the desk's own agent
    const page = await openPage(t, world.sites, { kept, place: KNEELING });
    await answered(page);
    await write(page, words);
    await page.keyboard.press("Enter");
    await page.locator("dialog.request").getByRole("button", { name: "Send it" }).click();
    await page.locator("#asked", { hasText: "1 website" }).waitFor(); // it counts as soon as the words are gone
    const calls = () => model.askedAbout(words);
    for (const end = Date.now() + 9000; !calls().some(({ tools }) => tools.includes("website_find_evidence")) && Date.now() < end;) await page.waitForTimeout(50);
    const { length } = calls();
    await page.reload();
    await ready(page);
    waiting.open();
    await page.locator("#asked").click();
    const asked = await textOf(page, "dialog.asked");
    assert.match(asked, /1 other website /);
    assert.match(asked, new RegExp(`New knee: ${words.replace("?", "\\?")} The page was loaded again before an answer came\\.`));
    assert.match(asked, length > 1 ? new RegExp(`${length} calls to an AI .*One of them got no answer\\.`) : /1 call to an AI .*No answer came back\./);
  });

  // They have looked at "Check our work", come back by its link, and tapped "Start again", because others use this computer.
  // Then somebody goes Back, and the browser shows the page they had left just as it was, with every word. Under test Chrome
  // never brings a page back like that, so here it only hears that it has come back.
  test("a page that comes back after somebody has started again is loaded afresh", async (t) => {
    const begunAnew = JSON.stringify({ ...visitWith([]), mark: "another visit" });
    for (const [left, what] of [[null, "nothing"], [begunAnew, "a visit that has begun anew"]]) {
      const page = await openPage(t, world.sites, { kept: visitWith([{ quote: "get up to my daughter's flat", question: "knee-stairs" }]), place: { scene: "answer", question: "knee-stairs" } });
      await answered(page);
      const comesBack = () => page.evaluate(() => {
        window.wasLeft = true;
        dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
      });
      await comesBack();
      await page.waitForTimeout(500);
      assert.equal(await page.evaluate(() => window.wasLeft), true, "the visit is still there, so nobody has to wait for it again");
      await page.evaluate((left) => {
        for (const item of Object.keys(sessionStorage)) if (item.startsWith("hundred-")) sessionStorage.removeItem(item);
        if (left) sessionStorage.setItem("hundred-visit", left);
      }, left);
      await comesBack();
      await page.waitForFunction(() => !window.wasLeft);
      await ready(page);
      await scene(page, "arrive");
      assert.equal(await page.locator("#again").isVisible(), false, `the tab holds ${what}`);
      assert.doesNotMatch(await page.evaluate(() => JSON.stringify(sessionStorage) + JSON.stringify(history.state) + document.body.innerText), /daughter|knee-stairs/, `the tab holds ${what}`);
    }
  });

  // They let the guide ask the evidence desk, and tap "Send, and don't ask again today". The tab stays open, and the next day
  // they ask that desk again. Their words go there without a question, although their yes was for one day.
  test("a yes for today ends at midnight: on the next day the page asks again before words go to a desk", async (t) => {
    const page = await openPage(t, world.sites, { kept, place: KNEELING, before: (page) => page.clock.install({ time: new Date("2027-01-05T20:00:00") }) });
    const card = page.locator("dialog.request");
    const ask = async () => {
      await write(page, "What does research say about kneeling lessons?");
      await page.keyboard.press("Enter");
    };
    await answered(page);
    await ask();
    await card.getByRole("button", { name: "Send, and don't ask again today" }).click();
    await scene(page, "found");
    await ask();
    await caption(page);
    assert.equal(await card.isVisible(), false, "it asks again on the same day");
    await page.clock.fastForward("24:00:00");
    await ask();
    await card.waitFor({ timeout: 6000 });
  });

  // The visit works from start to end without any storage, but a reload ends it. The page once showed a sheet with nothing on
  // it then, and beside it "Take this with you" and "Print".
  test("without storage a reload leads to the first screen, not to an empty sheet", async (t) => {
    const page = await openPage(t, world.sites, { path: "#knee-kneel", before: (page) => page.addInitScript(KEEPS_NOTHING) });
    for (let left = 5; left > 0 && await page.locator("#about").isVisible(); left--) {
      const title = await page.locator("#about h1").innerText();
      await page.locator("#about .ballot button").first().click();
      await page.waitForFunction((title) => document.querySelector("#about").hidden || document.querySelector("#about h1").innerText !== title, title);
    }
    await answered(page);
    await page.getByRole("button", { name: "Make a page for my appointment" }).first().click();
    await scene(page, "sheet");
    assert.match(await textOf(page, "#sheet .paper"), /\d+ of 100 people like me could kneel/);
    await page.reload();
    await ready(page);
    await scene(page, "arrive");
    assert.equal(await page.locator("#sheet").isVisible(), false);
  });
}
