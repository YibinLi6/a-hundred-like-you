// What the page says when others do not answer, and how it goes on from there.

import assert from "node:assert/strict";
import test from "node:test";
import { hears, listen, tabTo } from "../helpers/ears.mjs";
import { LIE, liar } from "../helpers/liar.mjs";
import { askHere, letter } from "../helpers/offers.mjs";
import { openPage, scene, textOf, titleOf, waitForGood } from "../helpers/window.mjs";
import { facts, visitWith } from "../helpers/visits.mjs";
import { answered } from "./walk.mjs";

const KNEELING = { scene: "answer", question: "knee-kneel" };
/** The browser itself writes down every request that fails. */
const FAILED = /ERR_FAILED|ERR_INTERNET_DISCONNECTED|Failed to (load|fetch)/;

/** Lets no request through to these sites until the test says so. */
function cutOff(origins) {
  let down = true;
  return {
    restore: () => {
      down = false;
    },
    before: (page) =>
      page.context().route(
        (url) => origins.includes(url.origin),
        (route) => (down ? route.abort() : route.continue()),
      ),
  };
}

export function down(world) {
  const opening = (t, { before }, { off = false, ...more } = {}) =>
    openPage(t, world.sites, {
      kept: visitWith(["knee-kneel"], { taps: { sex: "woman", disability: "yes" }, off }),
      place: KNEELING,
      expected: FAILED,
      before,
      ...more,
    });

  test("when no desk can be reached the page says so, and asks again when told to", async (t) => {
    const line = cutOff(Object.values(world.sites.origins.desks));
    const page = await opening(t, line);
    await page.getByRole("button", { name: "Ask them again" }).waitFor();
    assert.match(await titleOf(page), /^0 hospitals can be counted None of the regions can be reached right now\./);
    line.restore();
    await page.getByRole("button", { name: "Ask them again" }).click();
    await answered(page);
    assert.match(await titleOf(page), new RegExp(`^${facts.example.value} of 100 people like you could kneel`));
  });

  test("while we put new files online, an open page says so, and goes on with them", async (t) => {
    let isDone = false; // until then, epoch.json names other files than the regions and the evidence desk send
    const page = await opening(t, {
      before: (page) =>
        page.context().route(`${world.sites.origins.main}/epoch.json`, async (route) => {
          if (isDone) return route.continue();
          const epoch = await (await route.fetch()).json(),
            other = (hash) => [...hash].reverse().join("");
          for (const { bundles } of epoch.regions)
            for (const id of Object.keys(bundles)) bundles[id] = other(bundles[id]);
          epoch.cards.evidence.sha256 = other(epoch.cards.evidence.sha256);
          return route.fulfill({ json: epoch });
        }),
    });
    await page.getByRole("button", { name: "Ask them again" }).waitFor();
    assert.equal(
      await titleOf(page),
      "0 hospitals can be counted Our numbers may be changing right now, so none of them is used. Ask again in a minute, or load the page again.",
    );
    isDone = true;
    await page.getByRole("button", { name: "Ask them again" }).click();
    await answered(page);
    assert.match(await titleOf(page), new RegExp(`^${facts.example.value} of 100 people like you could kneel`));
    await askHere(page, "#help");
    await page.locator("#help .rule").first().waitFor();
  });

  test("whichever region answers first, the page lists them in the same order", async (t) => {
    const { desks } = world.sites.origins,
      late = [desks["north-east"], desks.yorkshire],
      missing = desks.london;
    const page = await opening(t, {
      before: (page) =>
        page.context().route(
          (url) => [...late, missing].includes(url.origin),
          async (route) => {
            if (new URL(route.request().url()).origin === missing) return route.abort();
            await new Promise((resolve) => setTimeout(resolve, 900));
            return route.continue().catch(() => {}); // the test may be over by then
          },
        ),
    });
    await answered(page);
    await page.locator("#asked").click();
    const names = await page.locator("dialog.asked[open] summary b").allTextContents();
    assert.deepEqual(
      names,
      await page.evaluate(async () => (await (await fetch("epoch.json")).json()).regions.map(({ name }) => name)),
    );
    assert.match(
      await textOf(page, "dialog.asked"),
      / your browser fetched eight files, one for each region that answered\. .* London \d+ hospitals, left out /,
    );
  });

  test("when one region is missing, the others still count and the page names the one that is not in it", async (t) => {
    const line = cutOff([world.sites.origins.desks["north-east"]]);
    const page = await opening(t, line);
    await answered(page);
    assert.match(await titleOf(page), /^\d+ of 100 people like you could kneel/);
    assert.match(await textOf(page, "#answer .info"), /North East/);
    const websites = `${facts.desks.text} websites, one for each hospital`;
    assert.equal(await textOf(page, "#asked"), websites, "not all of them are in the sum");
    line.restore();
    await page.getByRole("button", { name: "Ask them again" }).click();
    await page.waitForFunction(() => !document.querySelector("#answer .info").innerText.includes("North East"));
    await answered(page);
    assert.equal(await textOf(page, "#asked"), `Your browser has just added up the answers from ${websites}`);
    assert.match(await textOf(page, "#answer .info"), new RegExp(`Counted from ${facts["example-people"].text} women`));
  });

  test("a region that is missing from one of their figures isn't added up, also when it is there for the next", async (t) => {
    const websites = `${facts.desks.text} websites, one for each hospital`,
      line = cutOff([world.sites.origins.desks["north-east"]]);
    const page = await opening(t, line, {
      kept: visitWith(["knee-kneel", "knee-night"], { taps: { sex: "woman", disability: "yes" } }),
    });
    await answered(page);
    line.restore();
    await page
      .getByRole("button", { name: /^Next: / })
      .first()
      .press("Enter");
    await page.waitForFunction(() => history.state.place.question === "knee-night");
    await answered(page);
    assert.doesNotMatch(await textOf(page, "#answer .info"), /North East/, "this one has all of them");
    await page.goBack();
    await page.waitForFunction(() => document.querySelector("#answer .info").innerText.includes("North East"));
    assert.equal(await textOf(page, "#asked"), websites);
  });

  test("the page says that it has added them up once all are in, and not before", async (t) => {
    const { desks } = world.sites.origins,
      late = [desks["north-east"], desks.yorkshire];
    const page = await opening(t, {
      before: async (page) => {
        await page.addInitScript(() => {
          if (top !== window) return;
          const labels = (globalThis.labels = new Set());
          addEventListener("DOMContentLoaded", () => {
            const button = document.getElementById("asked");
            new MutationObserver(() => labels.add(button.textContent)).observe(button, {
              childList: true,
              subtree: true,
              characterData: true,
            });
          });
        });
        await page.context().route(
          (url) => late.includes(url.origin),
          async (route) => {
            await new Promise((resolve) => setTimeout(resolve, 900));
            return route.continue().catch(() => {}); // the test may be over by then
          },
        );
      },
    });
    await answered(page);
    const labels = await page.evaluate(() => [...globalThis.labels]),
      isTold = (label) => label.includes("has just added up");
    assert.ok(labels.length > 2, "it has changed while they came in");
    assert.deepEqual(
      labels.filter((label) => isTold(label) && !label.includes(`from ${facts.desks.text} websites`)),
      [],
    );
    assert.ok(isTold(labels.at(-1)), labels.join("\n"));
  });

  test("whoever listens hears behind the number which region is not in it, and once it is there the number again", async (t) => {
    const line = cutOff([world.sites.origins.desks["north-east"]]);
    const page = await opening(t, {
      before: async (page) => {
        await listen(page);
        await line.before(page);
      },
    });
    const could =
      "says: About six months after a new knee, # of 100 people like you could kneel down and get up again with little or no difficulty. # more could, but with more difficulty. # could not.";
    await hears(
      page,
      `${could} The North East is left out: it could not be reached. The other eight regions answered.`,
    );
    line.restore();
    await tabTo(page, "Ask them again");
    await page.keyboard.press("Enter");
    await hears(page, `heading: Adding up ${facts.desks.text} hospitals`, could);
  });

  test("when a desk lies, its region is not in the answer, and the page says what doesn't fit", async (t) => {
    const {
      question,
      group,
      its_lie: { with_the_rule: figure },
    } = LIE;
    const page = await opening(
      t,
      { before: await liar(world.sites) },
      { kept: visitWith([question], { taps: group }), place: { scene: "answer", question } },
    );
    await answered(page);
    assert.match(await titleOf(page), new RegExp(`^${figure} of 100 people like you could `));
    const said = await textOf(page, "#answer .info");
    assert.match(
      said,
      new RegExp(
        `The North East is left out, because its figures don.t fit: more than 99 of 100 there, ${figure} of 100 in all other regions together\\. Only the other eight regions are counted\\.`,
      ),
    );
    assert.equal(await page.getByRole("button", { name: "Ask them again" }).count(), 0, "it would say the same again");
    assert.doesNotMatch(await textOf(page, "#asked"), /added up/, "nor are all of them in the sum");
    await page.locator("#asked").click();
    assert.match(
      await textOf(page, "dialog.asked"),
      / your browser fetched nine files, one for each region\. .* North East \d+ hospitals, left out /,
    );
  });

  test("while one region hangs, another answer about the visitor changes the page at once", async (t) => {
    const hangs = world.sites.origins.desks.london;
    const page = await opening(t, {
      before: (page) =>
        page.context().route(
          (url) => url.origin === hangs,
          () => {},
        ),
    }); // it never answers
    await answered(page); // when its time is up
    assert.match(await textOf(page, "#answer .info"), /London/);
    await page.evaluate(waitForGood); // the time of a region
    await page.locator('#answer .whom [data-trait="sex"]').click();
    await page.locator("dialog.tries").getByRole("button", { name: "A man" }).click();
    await page.waitForFunction(() => document.querySelector("#answer .whom").innerText.includes(" men "));
    assert.match(await textOf(page, "#answer .info"), /London/, "and it still says who is not in it");
  });

  // The frame of a bridge has ten seconds to answer.
  for (const [desk, part, place] of [
    ["evidence", "#help", KNEELING],
    ["recovery", "#sheet .other-sites", { scene: "sheet" }],
  ]) {
    test(`when the ${desk} desk can't be reached its letter stays, and never says that it has nothing`, async (t) => {
      const line = cutOff([world.sites.origins[desk]]),
        page = await opening(t, line, { off: true, place });
      const here = letter(page, part),
        words = here.locator("q").last();
      await here.waitFor();
      const before = await words.innerText();
      await here.getByRole("button").click();
      await here.getByText(`The ${desk} desk can't be reached right now.`).waitFor({ timeout: 25_000 });
      assert.doesNotMatch(await textOf(page, part), /has nothing|no good research|One moment|Asking/);
      assert.equal(await words.innerText(), before, "the same words can go out once more");
      line.restore();
      await here.getByRole("button", { name: "Try again" }).click();
      await here.waitFor({ state: "detached" });
      if (desk === "evidence") await page.locator(`${part} .rule`).first().waitFor();
    });
  }

  /** Before the reload a card, a hospital and its figure stood on the page. */
  const kept = visitWith(["knee-kneel"], {
    taps: { sex: "woman", disability: "yes" },
    cards: ["E01"],
    hospital: "RTG",
    figures: ["RTG:knee-kneel"],
  });

  test("silent desks hold up no reload", async (t) => {
    const silent = ({ origin, pathname }) => origin === world.sites.origins.evidence || pathname === "/desks.json";
    const page = await opening(
      t,
      {
        before: async (page) => {
          await page.addInitScript(waitForGood);
          await page.context().route(silent, () => {});
        },
      },
      { kept, restored: false },
    );
    await answered(page);
  });

  test("what a desk had sent comes back on stage as soon as the desk answers", async (t) => {
    let answer;
    const silent = new Promise((resolve) => {
      answer = resolve;
    });
    const page = await opening(
      t,
      {
        before: (page) =>
          page.context().route(
            (url) => url.origin === world.sites.origins.evidence,
            async (route) => {
              await silent;
              return route.continue().catch(() => {});
            },
          ),
      },
      { kept, place: { ...KNEELING, view: "found", refs: ["E01"] }, restored: false },
    );
    await scene(page, "found");
    assert.equal(await titleOf(page), "One moment.");
    answer();
    await page.locator("#found .leaf").waitFor();
    assert.equal(await titleOf(page), "The evidence desk has answered.");
  });

  test("whoever waits for a desk that can't be reached lands on their answer", async (t) => {
    const page = await opening(t, cutOff([world.sites.origins.evidence]), {
      kept,
      place: { ...KNEELING, view: "found", refs: ["E01"] },
    });
    await answered(page);
    assert.match(await titleOf(page), /^\d+ of 100 people like you could kneel/);
  });

  test("one reload without the list of hospitals does not forget theirs", async (t) => {
    let down = true;
    const page = await opening(
      t,
      {
        before: (page) =>
          page.context().route(
            (url) => url.pathname === "/desks.json",
            (route) => (down ? route.abort() : route.continue()),
          ),
      },
      { kept },
    );
    await answered(page);
    assert.equal(await page.locator("#hospital .own").isVisible(), false);
    down = false;
    await page.reload();
    await answered(page);
    await page.locator("#hospital").scrollIntoViewIfNeeded();
    await page.locator("#hospital .own h3").getByText("Derby").waitFor();
  });

  test("without the addresses of our websites nobody can be asked, and the page says so and can try again", async (t) => {
    // The numbers need the same file, and they may have it. So this goes by which of our programs asks.
    const before = (page) =>
      page.addInitScript(() => {
        const ask = globalThis.fetch;
        globalThis.isDown = true;
        globalThis.fetch = (address, ...more) =>
          isDown && /epoch\.json$/.test(address) && /\/partners\.js/.test(new Error().stack)
            ? Promise.reject(new TypeError("Failed to fetch"))
            : ask(address, ...more);
      });
    const page = await opening(t, { before }, { off: true });
    await answered(page);
    await page.locator("#help").getByText("Our other websites can't be reached right now.").waitFor();
    assert.equal(await letter(page, "#help").count(), 0);
    await page.evaluate(() => {
      globalThis.isDown = false;
    });
    await page.locator("#help").getByRole("button", { name: "Try again" }).click();
    await letter(page, "#help").waitFor();
  });

  test("the sheet is whole without the partner desks", async (t) => {
    const { evidence, recovery } = world.sites.origins;
    const page = await opening(t, cutOff([evidence, recovery]), { place: { scene: "sheet" } });
    await page.locator("#sheet .table .paper img.deep").waitFor();
    assert.match(
      await textOf(page, "#sheet .table .paper"),
      new RegExp(`${facts.example.value} of 100 people like me could kneel`),
    );
    assert.ok((await page.locator("#sheet .table .paper li").count()) >= 1);
  });

  test("without a connection a visit that has its tables goes on", async (t) => {
    const page = await opening(t, { before: async () => {} });
    await answered(page);
    await page.context().setOffline(true);
    await page.locator('#answer .whom [data-trait="sex"]').click();
    await page.locator("dialog.tries").getByRole("button", { name: "A man" }).click();
    await page.waitForFunction(() => document.querySelector("#answer .whom").innerText.includes(" men "));
    await page.getByRole("button", { name: "Make a page for my appointment" }).first().click();
    await scene(page, "sheet");
    await page.locator("#sheet .table .paper img.deep").waitFor();
    await page.context().setOffline(false);
  });
}
