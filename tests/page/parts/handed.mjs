// What other websites sent back, in one picture with the offer: who has answered, at which address, and all
// that is on their cards.

import assert from "node:assert/strict";
import test from "node:test";
import { inRoot, readJson } from "../../../tools/files.mjs";
import { faultsOf, goTo } from "../helpers/looks.mjs";
import { THEIRS, visitWith } from "../helpers/visits.mjs";
import { boxes, openPage, scene, textOf, titleOf } from "../helpers/window.mjs";
import { answered } from "./walk.mjs";

/** Whose advice a card passes on: the first words of each source that gives some. */
const namesOn = ({ source, also }) => [
  ...new Set(
    [source, ...also.filter(({ basis }) => basis === "official advice").map((one) => one.source)].map(
      (page) => page.split(", ")[0],
    ),
  ),
];
const adviceFrom = (names) => `Advice from: ${new Intl.ListFormat("en-GB").format(names)}`;
const CARDS = new Map(
  (await Promise.all(["evidence", "recovery"].map((desk) => readJson(inRoot("sites", desk, "cards.json")))))
    .flat()
    .map((card) => [card.ref, card]),
);
const NUMBER = { scene: "answer", question: "knee-kneel" };
const found = (...refs) => ({
  kept: visitWith(["knee-kneel", "knee-night"], { cards: refs.filter((ref) => CARDS.has(ref)), log: [THEIRS] }),
  place: { ...NUMBER, view: "found", refs },
});
/** The addresses that the desks will have. They are longer than those on this computer. */
const ONLINE = { evidence: "https://evidence.like-you.workers.dev", recovery: "https://recovery.like-you.workers.dev" };

/** What moves by itself just now. */
const moves = (page) =>
  page.locator("#found").evaluate((section) => {
    const all = section
      .getAnimations({ subtree: true })
      .filter(({ animationName, playState }) => animationName && playState !== "finished");
    return [...new Set(all.map(({ animationName }) => animationName))].sort();
  });

export function handed(world) {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    test(`of two websites each has its name, the way to it and its card, and nothing on it is lost, at ${width}x${height}`, async (t) => {
      const { kept, place } = found("H04", "E01"),
        page = await openPage(t, world.sites, { width, height, kept, place: NUMBER });
      await answered(page);
      await goTo(page, place);
      await scene(page, "found");
      assert.equal(await titleOf(page), "Two other websites have answered.");
      const { recovery, evidence } = world.sites.origins;
      assert.deepEqual(await page.locator("#found .sign h2").allInnerTexts(), [
        "The recovery desk",
        "The evidence desk",
      ]);
      const whose = ["our own website about the first weeks at home", "our own website about what research has found"];
      assert.deepEqual(await page.locator("#found .sign .whose:visible").allInnerTexts(), whose);
      assert.deepEqual(
        await page.locator("#found .sign .by:visible").allInnerTexts(),
        Array(2).fill("An AI wrote its cards from the pages they name. No doctor has read them."),
      );
      assert.deepEqual(
        await page.locator("#found .sign a:visible").evaluateAll((all) => all.map((one) => [one.innerText, one.href])),
        [recovery, evidence].map((origin, i) => [width < 1024 ? whose[i] : new URL(origin).host, `${origin}/`]),
        "in a narrow window an address looks like spam, so there the words lead to the website",
      );

      for (const [i, ref] of ["H04", "E01"].entries()) {
        const { title, says, ask, appliesTo, limits, source, url } = CARDS.get(ref),
          leaf = page.locator("#found .leaf").nth(i);
        const words = async () => (await leaf.innerText()).replace(/\s+/g, " ");
        const first = await words(),
          isStudy = ref.startsWith("E");
        const whose = isStudy
          ? `Tried on: ${appliesTo}`
          : adviceFrom([...namesOn(CARDS.get(ref)).slice(0, 2), "1 more"]);
        for (const part of [title, says, `Ask: ${ask}`, whose])
          assert.ok(first.includes(part), `${ref}: "${part}" is not in ${first}`);
        assert.ok(!first.includes(limits));
        // With a key: on a phone the second button may stand where the first one was (once.js).
        await leaf.getByRole("button", { name: `Read more : ${title}` }).press("Enter");
        assert.ok((await words()).includes(`Keep in mind: ${limits}`), await words());
        assert.equal(await page.evaluate(() => document.activeElement.innerText.slice(0, 13)), "Keep in mind:");
        const [now] = await boxes(page, ":focus"),
          [bar] = await boxes(page, "#guide");
        assert.ok(now.top > 0 && now.bottom <= bar.top, "what has unfolded is in sight");
        assert.equal(await leaf.getByRole("link", { name: source }).getAttribute("href"), url);
      }

      // It stays unfolded for somebody who comes back to it.
      await page.locator("#found").getByRole("button", { name: "Go back" }).first().click();
      await page.goForward();
      await scene(page, "found");
      for (const words of await page.locator("#found .leaf").allInnerTexts())
        assert.ok(words.includes("Keep in mind:") && !words.includes("Read more"), words);
    });
  }

  test("a card names whose advice it is: two at first, and all of them after one tap", async (t) => {
    const refs = ["H05", "H06", "H26"],
      page = await openPage(t, world.sites, found(...refs));
    await scene(page, "found");
    for (const [i, ref] of refs.entries()) {
      const names = namesOn(CARDS.get(ref)),
        row = page.locator("#found .leaf").nth(i).locator(".leaf-foot > p").first();
      const said = async () => (await row.innerText()).replace(/\s+/g, " ");
      assert.equal(
        await said(),
        adviceFrom(names.length > 2 ? [...names.slice(0, 2), `${names.length - 2} more`] : names),
      );
      if (names.length <= 2) continue;
      await row.getByRole("button", { name: `${names.length - 2} more` }).click();
      assert.equal(await said(), adviceFrom(names));
      assert.deepEqual(
        await page.evaluate(() => [document.activeElement.innerText, document.activeElement.ariaLabel]),
        [names[2], "Royal National Orthopaedic Hospital, guide to hip and knee replacement"],
      );
      assert.deepEqual(
        await row.getByRole("link").evaluateAll((all) => all.map(({ ariaLabel, href }) => [ariaLabel, href])),
        names.map((name) => {
          const { source, url, also } = CARDS.get(ref),
            page = [{ source, url }, ...also].find((one) => one.source.startsWith(name));
          return [page.source, page.url];
        }),
      );
    }
  });

  test("the way on stands beside the way back, too, however long the papers are", async (t) => {
    const { kept, place } = found("H04", "E01");
    for (const [width, height] of [
      [1440, 900],
      [1280, 720],
      [820, 1180],
      [390, 844],
      [360, 640],
    ]) {
      const page = await openPage(t, world.sites, { width, height, kept, place: NUMBER });
      await answered(page);
      await goTo(page, place);
      await scene(page, "found");
      const ways = page.locator("#found .found-ways button"),
        says = ["Go back", "Next: sleep"];
      assert.deepEqual(await ways.allInnerTexts(), says);
      const [bar] = await boxes(page, "#guide"),
        [leaf] = await boxes(page, "#found .leaf");
      for (const { top, bottom, height: high } of await boxes(page, "#found .found-ways button"))
        assert.ok(top > 0 && high >= 56 && bottom < bar.top, `${width}x${height}: ${top} to ${bottom}`);
      assert.ok(
        leaf.top < bar.top - 120,
        `${width}x${height}: the first paper begins at ${leaf.top}, and the bar at ${bar.top}`,
      );
      await ways.nth(1).click();
      await answered(page);
      assert.equal(await page.evaluate(() => history.state.place.question), "knee-night");
      await page.close();
    }
    // Behind the last goal is the page for the appointment. From the page for the appointment there is only the way back.
    const page = await openPage(t, world.sites, {
      ...found("H04"),
      place: { ...NUMBER, question: "knee-night", view: "found", refs: ["H04"] },
    });
    await scene(page, "found");
    await page.locator("#found .found-ways").getByRole("button", { name: "Make a page for my appointment" }).click();
    await scene(page, "sheet");
    await goTo(page, { scene: "sheet", view: "found", refs: ["H04"] });
    await scene(page, "found");
    assert.deepEqual(await page.locator("#found .found-ways button:visible").allInnerTexts(), ["Go back"]);
  });

  test("each card of several leads to the next one, and whoever listens hears its title", async (t) => {
    const refs = ["E01", "E02", "E03"],
      titles = refs.map((ref) => CARDS.get(ref).title);
    for (const [width, height] of [
      [1440, 900],
      [390, 844],
    ]) {
      const page = await openPage(t, world.sites, { ...found(...refs), width, height });
      await scene(page, "found");
      assert.equal(
        await page
          .locator("#found")
          .getByRole("button", { name: /^Next card/ })
          .count(),
        refs.length - 1,
        "none on the last",
      );
      for (const title of titles.slice(1)) {
        await page.getByRole("button", { name: `Next card : ${title}` }).click();
        assert.equal(await page.evaluate(() => document.activeElement.innerText.replace(/\s+/g, " ")), title);
        const [{ top }] = await boxes(page, ":focus"),
          [bar] = await boxes(page, "#guide");
        assert.ok(top > 0 && top < bar.top / 2, `${width}x${height}: "${title}" stands at ${top}`);
      }
      await page.close();
    }
  });

  test("the cards of one website lie open below each other, and say how many there are", async (t) => {
    const refs = ["E01", "E02", "E03", "E24"],
      page = await openPage(t, world.sites, found(...refs));
    await scene(page, "found");
    assert.equal(await titleOf(page), "The evidence desk has answered.");
    const leaves = await page.locator("#found .leaf").allInnerTexts();
    assert.equal(leaves.length, refs.length);
    for (const [i, ref] of refs.entries()) {
      const { title, limits, people, source } = CARDS.get(ref),
        text = leaves[i].replace(/\s+/g, " ");
      for (const part of [
        title,
        `Card ${i + 1} of 4`,
        `Keep in mind: ${limits}`,
        people === null ? " For: " : " Tried on: ",
        source,
      ])
        assert.ok(text.includes(part), `${ref}: "${part}" is not in ${text}`);
    }
    // Whoever gives them and whoever takes them stay in sight while they go by.
    for (const at of [0, 600, 1200]) {
      await page.evaluate((at) => scrollTo({ top: at, behavior: "instant" }), at);
      const [[visitor], [clerk], [bar]] = [
        await boxes(page, "#found .visitor img"),
        await boxes(page, "#found .clerk"),
        await boxes(page, "#guide"),
      ];
      for (const { top, bottom } of [visitor, clerk])
        assert.ok(top > 0 && Math.abs(bottom - bar.top) < 1, `${at}: ${top} to ${bottom}, and the bar at ${bar.top}`);
    }
  });

  test("the visitor and those at the desks hold the papers, and what comes next begins below", async (t) => {
    const page = await openPage(t, world.sites, found("H04", "E01"));
    await scene(page, "found");
    for (const [width, height] of [
      [1440, 900],
      [1280, 720],
      [1366, 633],
      [1920, 1080],
      [1024, 768],
    ]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(150);
      const [[visitor], clerks, papers, [bar], [next]] = await Promise.all(
        ["#found .visitor img", "#found .clerk img", "#found .leaf", "#guide", "#found .onward"].map((part) =>
          boxes(page, part),
        ),
      );
      const what = `${width}x${height}: ${JSON.stringify({ visitor, clerks, papers, bar, next })}`;
      if (width > 1248)
        assert.ok(
          papers.every(({ left }) => Math.abs(left - visitor.right) < 6) &&
            visitor.top > 250 &&
            Math.abs(visitor.bottom - bar.top) < 1,
          what,
        );
      // The hand is a little below the middle of the picture. A paper is only as high as its words, and can begin below the head.
      for (const [i, { left, top, height }] of clerks.entries())
        assert.ok(
          papers[i].right - left > 2 &&
            papers[i].right - left < 14 &&
            top + 0.55 * height >= papers[i].top &&
            top + 0.7 * height <= papers[i].bottom,
          what,
        );
      assert.ok(next.top >= bar.top - 1, what);
    }
  });

  test("the papers come over the desks once, in less than a second, whatever happens to the window after that, and with less movement not at all", async (t) => {
    const { kept, place } = found("H04");
    for (const [width, height, names] of [
      [1440, 900, ["hand-over", "reach", "take"]],
      [390, 844, ["reach", "unroll"]],
    ]) {
      const page = await openPage(t, world.sites, {
        width,
        height,
        still: false,
        kept,
        place: NUMBER,
        before: (page) =>
          page.addInitScript(() => {
            // How long each takes is noted when it begins. On a slow computer they may be over before the test looks.
            document.addEventListener("animationstart", ({ animationName, target }) => {
              if (!target.closest("#found")) return; // the first screen has one of its own, and stands there for a moment on a slow computer
              (window.began ??= []).push(animationName);
              const ends = target
                .getAnimations({ subtree: true })
                .filter((one) => one.animationName === animationName)
                .map(({ effect }) => effect.getComputedTiming().endTime);
              window.longest = Math.max(window.longest ?? 0, ...ends);
            });
          }),
      });
      await answered(page);
      await goTo(page, place);
      await scene(page, "found");
      await page.waitForFunction((n) => new Set(window.began).size === n, names.length);
      assert.deepEqual([...new Set(await page.evaluate(() => window.began))].sort(), names);
      const end = await page.evaluate(() => window.longest);
      assert.ok(end > 0 && end < 1000, `it takes ${end} ms`);
      await page.waitForTimeout(1000);
      assert.deepEqual(await moves(page), []);
      const began = await page.evaluate(() => window.began.length);
      await page.setViewportSize({ width, height: 2600 });
      await page.setViewportSize({ width, height });
      await page.screenshot({ fullPage: true });
      for (const media of ["print", "screen"]) await page.emulateMedia({ media });
      await page.waitForTimeout(300);
      assert.deepEqual(
        await page.evaluate((began) => window.began.slice(began), began),
        [],
        "what has come over stays there",
      );
      await page.locator("#found").getByRole("button", { name: "Go back" }).first().click();
      await scene(page, "answer");
      await page.goForward();
      await scene(page, "found");
      assert.deepEqual(await moves(page), [], "it has been handed over before");
      await page.close();
    }
    const still = await openPage(t, world.sites, { kept, place });
    await scene(still, "found");
    assert.deepEqual(await moves(still), []);
  });

  test("what somebody else wrote stands on no paper of ours", async (t) => {
    const page = await openPage(t, world.sites, found("reply:1", "H21"));
    await scene(page, "found");
    assert.equal(await titleOf(page), "Two other websites have answered.");
    const [theirs, ours] = await page
      .locator("#found .from-site")
      .evaluateAll((all) =>
        all.map((one) => [".sign", ".leaf"].map((part) => getComputedStyle(one.querySelector(part)).backgroundColor)),
      );
    assert.deepEqual(theirs, ["rgb(166, 205, 169)", "rgb(166, 205, 169)"]); // a paler green than the ground
    assert.deepEqual(ours, ["rgb(195, 168, 234)", "rgb(255, 255, 255)"]); // the lilac of the recovery desk
    assert.match(
      await textOf(page, "#found .quoted"),
      /^Sow Clock The \w+ of another team Our guide asked: .+ We sent these words and nothing else\. /,
    );
  });

  // Firefox before 125 can't tell where a sentence ends.
  test("an older Firefox shows what somebody else wrote, too, and its first sentence is large there", async (t) => {
    const first = "A range, such as 0.6 to 0.9, says how sure a figure is.",
      rest = "A wide one says little.";
    const log = [{ ...THEIRS, reply: { text: `${first} ${rest}` } }];
    for (const before of [undefined, (page) => page.addInitScript(() => delete Intl.Segmenter)]) {
      const page = await openPage(t, world.sites, {
        kept: visitWith(["knee-kneel"], { log }),
        place: { ...NUMBER, view: "found", refs: ["reply:1"] },
        before,
      });
      await scene(page, "found");
      assert.deepEqual(await page.locator("#found blockquote q > span").allInnerTexts(), [first, rest]);
      await page.close();
    }
  });

  test("the addresses that the desks have online fit into every window", async (t) => {
    const { evidence, recovery } = world.sites.origins;
    const page = await openPage(t, world.sites, {
      ...found("H04", "E01"),
      strangers: Object.values(ONLINE),
      async before(page) {
        await page.route("**/epoch.json", async (route) => {
          const response = await route.fetch();
          await route.fulfill({
            response,
            body: (await response.text()).replaceAll(evidence, ONLINE.evidence).replaceAll(recovery, ONLINE.recovery),
          });
        });
        for (const [desk, origin] of Object.entries(ONLINE)) {
          await page.route(`${origin}/**`, async (route) => {
            const answer = await fetch(route.request().url().replace(origin, world.sites.origins[desk]));
            await route.fulfill({
              status: answer.status,
              headers: { "access-control-allow-origin": "*", "content-type": answer.headers.get("content-type") },
              body: Buffer.from(await answer.arrayBuffer()),
            });
          });
        }
      },
    });
    await scene(page, "found");
    assert.deepEqual(
      await page.locator("#found .sign a:visible").allInnerTexts(),
      Object.values(ONLINE)
        .toReversed()
        .map((origin) => new URL(origin).host),
    );
    for (const [width, height] of [
      [1440, 900],
      [1024, 768],
      [768, 1024],
      [390, 844],
      [320, 568],
      [260, 563],
    ]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(120);
      assert.deepEqual(await faultsOf(page), [], `${width} by ${height}`);
    }
  });

  test("after a reload that brings no cards back, the visitor is where they were before", async (t) => {
    const { evidence, recovery } = world.sites.origins;
    const page = await openPage(t, world.sites, {
      ...found("H04", "E01"),
      expected: /ERR_FAILED|Failed to load/,
      before: (page) => page.route(new RegExp(`^(${evidence}|${recovery})/`), (route) => route.abort()),
    });
    await answered(page);
    assert.match(await titleOf(page), /of 100 people like you could kneel/);
  });
}
