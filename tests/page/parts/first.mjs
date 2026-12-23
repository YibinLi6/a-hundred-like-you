// The first screen: what it weighs, where its addresses lead, and what it says when something is slow
// or missing.

import assert from "node:assert/strict";
import test from "node:test";
import { gzipSync } from "node:zlib";
import { boxes, openPage, ready, scene, textOf, titleOf } from "../helpers/window.mjs";
import { questions, visitWith } from "../helpers/visits.mjs";

const FIRST = "Before you say yes, meet a hundred people like you.";

/** Holds back one file until the test lets it go. */
function holdBack(file) {
  let letGo;
  const late = new Promise((resolve) => { letGo = resolve; });
  return { letGo, before: (page) => page.route(file, async (route) => { await late; await route.continue(); }) };
}

/** Gives the page peopleBehind({ left, top, width, height }): how much of that part of the window people cover, 0 to 1. */
const watchPeople = (page) => page.addInitScript(() => {
  window.peopleBehind = (part) => {
    const people = document.querySelector("#stage canvas"), all = people.getBoundingClientRect(), dots = people.width / all.width;
    const copy = new OffscreenCanvas(Math.round(part.width * dots), Math.round(part.height * dots)).getContext("2d");
    copy.drawImage(people, Math.round((all.left - part.left) * dots), Math.round((all.top - part.top) * dots));
    const { data } = copy.getImageData(0, 0, copy.canvas.width, copy.canvas.height);
    let theirs = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i + 3] && (data[i] !== 0xF9 || data[i + 1] !== 0xC2 || data[i + 2] !== 0x2E)) theirs += 1; // not the yellow ground
    return theirs / (data.length / 4);
  };
});

export function first(world) {
  test("the first screen is light and nothing on it jumps", async (t) => {
    const sizes = new Map();
    const weight = () => [...sizes.values()].reduce((sum, size) => sum + size, 0) / 1000;
    const { before, letGo } = holdBack("**/js/page/start.js");
    const page = await opening(t, world.sites, async (page) => {
      await before(page);
      page.on("response", async (response) => {
        const body = await response.body().catch(() => Buffer.alloc(0));
        // The host sends text packed.
        sizes.set(response.url(), /\.(woff2|bin|png)$/.test(response.url()) ? body.length : gzipSync(body).length);
      });
      await page.addInitScript(() => {
        window.jumps = 0;
        new PerformanceObserver((list) => { for (const { value } of list.getEntries()) window.jumps += value; }).observe({ type: "layout-shift", buffered: true });
      });
    });
    await page.waitForLoadState("load");
    await page.waitForTimeout(500);
    assert.ok(sizes.size > 20 && weight() < 200, `the first look weighs ${weight()} KB in ${sizes.size} files`);
    letGo();
    await ready(page);
    await page.waitForTimeout(1500);
    // The agents, their guard and the catalogue come once there is something to look at.
    assert.ok(weight() < 600, `with the agents and the catalogue it weighs ${weight()} KB`);
    const jumps = await page.evaluate(() => window.jumps);
    assert.ok(jumps < 0.02, `the page jumped by ${jumps}`);
  });

  test("an address with the id of a question works like a tap on its picture", async (t) => {
    const page = await openPage(t, world.sites, { path: "#hip-socks" });
    await scene(page, "about");
    assert.equal(await titleOf(page), questions.get("hip-socks").nowQuestion);
    assert.doesNotMatch(page.url(), /socks/);
    assert.deepEqual(await page.evaluate(() => JSON.parse(sessionStorage.getItem("hundred-visit")).visit.goals.map(({ question }) => question)), ["hip-socks"]);
  });

  test("an address that leads nowhere opens the first screen", async (t) => {
    for (const path of ["#nonsense", "#/answer", "#knee-kneel%00", "?x=1"]) {
      const page = await openPage(t, world.sites, { path });
      assert.equal(await titleOf(page), FIRST, path);
    }
  });

  test("How it works is one tap down the same page, and back is up again", async (t) => {
    const page = await openPage(t, world.sites);
    await page.locator("#how-link").click();
    await page.waitForFunction(() => Math.abs(document.getElementById("how").getBoundingClientRect().top) < 2);
    await page.waitForFunction(() => document.activeElement.textContent === "Where the numbers come from");
    await page.locator("#how svg, #how img, #how canvas").first().waitFor();
    await page.goBack();
    await page.waitForFunction(() => scrollY === 0);
    assert.equal(await titleOf(page), FIRST);
  });

  test("the skip link goes to the text and leaves the place as it is", async (t) => {
    const page = await openPage(t, world.sites, { kept: visitWith(["knee-kneel"]), place: { scene: "answer", question: "knee-kneel" } });
    await scene(page, "answer");
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.activeElement.textContent), "Skip to the text");
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => document.querySelector("main").contains(document.activeElement));
    await scene(page, "answer");
  });

  test("every example goes out letter by letter as it stands there, and is understood", async (t) => {
    for (const [i, question] of ["knee-kneel", "hip-socks", "knee-stairs"].entries()) {
      const page = await openPage(t, world.sites);
      const example = page.locator("#arrive [data-example]").nth(i), words = await example.textContent();
      await example.click();
      await scene(page, "heard");
      assert.ok(world.sites.model.askedAbout(words).length > 0, words);
      const [goal] = await page.evaluate(() => JSON.parse(sessionStorage.getItem("hundred-visit")).visit.goals);
      assert.equal(goal.question, question, words);
      assert.ok(words.includes(goal.quote), goal.quote);
    }
  });

  test("who made this page is one tap away, at its end", async (t) => {
    const page = await openPage(t, world.sites);
    await page.getByRole("link", { name: "Who made it?" }).click();
    await page.waitForFunction(() => {
      const { top, bottom } = document.getElementById("end-title").getBoundingClientRect();
      return top >= 0 && bottom <= innerHeight;
    });
    assert.equal(await titleOf(page), FIRST);
  });

  test("the hundred leave a place for the question among them, and the next part begins in sight", async (t) => {
    const page = await openPage(t, world.sites, { before: watchPeople });
    for (const [width, height, laptop = true] of [[1024, 768, false], [1280, 720, false], [1366, 768], [1440, 760], [1440, 900], [1512, 860], [1920, 950], [2560, 1300]]) {
      const where = `at ${width} by ${height}`;
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(250);
      const [question] = await boxes(page, "#ask"), [next] = await boxes(page, "#how > :first-child");
      const covered = (left, width) => page.evaluate((part) => window.peopleBehind(part), { ...question, left, width });
      assert.equal(await covered(question.left, question.width), 0, `somebody stands behind the question ${where}`);
      for (const beside of [question.left - 140, question.right + 40]) assert.ok(await covered(beside, 100) > .3, `nobody stands beside the question ${where}`);
      if (laptop) assert.ok(next.top < height - 8, `the next part begins ${Math.round(next.top - height)} pixels below the edge ${where}`);
    }
  });

  test("nobody stands behind the words of the next scene, not even for a moment", async (t) => {
    // Without an AI the next scene comes at once.
    const page = await openPage(t, world.sites, { kept: visitWith([], { off: true }), still: false, before: watchPeople });
    await page.evaluate(() => {
      window.seen = [];
      let shown = false; // whether the page on the screen is the one that a script sees
      new MutationObserver(() => { shown = false; }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["hidden"] });
      const look = () => {
        shown = true;
        requestAnimationFrame(look);
        setTimeout(() => {
          const words = [...document.querySelectorAll("#heard h1, #heard .foot .btn")].filter((one) => one.checkVisibility());
          if (shown && words.length) window.seen.push(Math.max(...words.map((one) => window.peopleBehind(one.getBoundingClientRect()))));
        });
      };
      look();
    });
    // While people are still walking in, so that somebody is on the way everywhere.
    await page.locator("#arrive [data-example]").first().click();
    await scene(page, "heard");
    await page.waitForTimeout(1500);
    const seen = await page.evaluate(() => window.seen);
    assert.ok(seen.length > 5);
    assert.equal(Math.max(...seen), 0, `covered, frame by frame: ${seen.map((share) => share.toFixed(2))}`);
  });

  test("somebody who taps before the page is whole hears why nothing happens yet", async (t) => {
    const { before, letGo } = holdBack("**/js/page/start.js");
    const page = await opening(t, world.sites, before);
    await page.getByRole("button", { name: "My knee" }).click();
    await page.getByText("One moment. The rest of the page is still on its way.").waitFor();
    assert.equal(await page.getByRole("link", { name: "Load it again" }).isVisible(), false);
    letGo();
    await scene(page, "pictures");
    assert.equal(await page.locator("#trouble").isVisible(), false);
  });

  test("the first tap of a finger counts, also in the moment the page becomes whole", async (t) => {
    const page = await openPage(t, world.sites, { width: 390, height: 844, isMobile: true, hasTouch: true });
    await page.getByRole("button", { name: "My knee" }).tap();
    await scene(page, "pictures");
  });

  test("the button for the AI can be tapped before the page is whole", async (t) => {
    const { before, letGo } = holdBack("**/js/page/start.js");
    const page = await opening(t, world.sites, before);
    await page.getByRole("button", { name: "Set up the AI guide" }).click();
    letGo();
    await page.getByRole("dialog", { name: "Which AI should answer you?" }).waitFor();
  });

  test("a page that could not load all of its parts says so and offers another try", async (t) => {
    let broken = true;
    const page = await opening(t, world.sites, (page) => page.route("**/js/visit.js", (route) => (broken ? route.abort() : route.continue())), /Failed to (load|fetch)|ERR_FAILED/);
    await page.getByText("The page could not load all of its parts. Please check your connection.").waitFor();
    await page.getByRole("button", { name: "My hip" }).click();
    await page.waitForTimeout(900);
    assert.match(await textOf(page, "#trouble"), /could not load all of its parts/);
    broken = false;
    await page.getByRole("link", { name: "Load it again" }).click();
    await ready(page);
    await page.getByRole("button", { name: "My hip" }).click();
    await scene(page, "pictures");
  });

  test("a visit that nobody can read any more gives way to a new one", async (t) => {
    const page = await openPage(t, world.sites, { kept: { visit: { goals: "?" } }, place: { scene: "answer", question: "knee-kneel" } });
    assert.equal(await titleOf(page), FIRST);
    assert.equal(await page.evaluate(() => sessionStorage.getItem("hundred-visit").includes("?")), false);
  });

  test("a place that is gone from the page leads to the first screen, and the visit is still there", async (t) => {
    const page = await openPage(t, world.sites, { kept: visitWith(["hip-socks"]), place: { scene: "answer", view: "gone", question: "hip-socks" } });
    assert.equal(await titleOf(page), FIRST);
    assert.equal(await page.locator("#trouble").isVisible(), false);
    await page.getByRole("button", { name: "Go on where you were" }).waitFor();
  });

  test("an example runs beside the visitor's own visit and leaves it alone", async (t) => {
    const kept = visitWith(["hip-socks"]);
    const player = `export const open = ({ name }) => ({
      agents: ({ visit }) => Object.assign(new EventTarget(), {
        visit, log: [], transcript: [], cost: { calls: 0 }, mode: "none", busy: false, keys: { current: null, providers: async () => [] },
        on() {}, note() {}, reset() {}, start: async () => ({}), snapshot: () => ({}),
      }),
      strip: Object.assign(document.createElement("p"), { id: "player", textContent: "This is an example: " + name }),
      note: "This is an example.",
      play: (page) => page.places.go({ scene: "sheet" }),
    });`;
    const page = await openPage(t, world.sites, {
      path: "?example=margaret", kept,
      before: (page) => page.route("**/example/example.js", (route) => route.fulfill({ contentType: "text/javascript", body: player })),
    });
    await scene(page, "sheet");
    assert.equal(await page.locator("#guide").evaluate((bar) => bar.firstElementChild.textContent), "This is an example: margaret");
    assert.equal(await textOf(page, "#sheet .paper .note"), "This is an example.");
    assert.equal(await page.evaluate(() => sessionStorage.getItem("hundred-visit")), JSON.stringify(kept));
  });

  /** The page as soon as its first look stands, whatever comes after it. */
  async function opening(t, sites, before, expected) {
    const page = await openPage(t, sites, { before, expected, whole: false });
    await page.locator("#arrive h1").waitFor();
    return page;
  }
}
