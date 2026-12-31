// One hospital's figure never stands without what would be usual there. And whoever has named their
// hospital, or comes from its page, isn't asked for it again.

import assert from "node:assert/strict";
import test from "node:test";
import { sayChance } from "../../../shared/count/say-chance.js";
import { faultsOf, goTo } from "../helpers/looks.mjs";
import { facts, questions, visitWith } from "../helpers/visits.mjs";
import { answerWith, boxes, openPage, textOf } from "../helpers/window.mjs";
import { answered } from "./walk.mjs";

const KNEEL = "knee-kneel";
const CAMBRIDGE = { code: "RGT", region: "east", name: "Cambridge University Hospitals" };
const ROYAL = { code: "RRJ", region: "west-midlands", name: "the Royal Orthopaedic Hospital" }; // not compared
const WOKING = { code: "NT241", region: "south-east", name: "Nuffield Health Woking Hospital" }; // too few answers
const OURS =
  "The hospital does not run this desk and has not checked it. It is built from records NHS England publishes.";

const at = (more = {}) => ({ kept: visitWith([KNEEL], more), place: { scene: "answer", question: KNEEL } });
const shown = ({ code }) => ({
  kept: visitWith([KNEEL], { hospital: code, figures: [`${code}:${KNEEL}`] }),
  place: { scene: "answer", view: "found", refs: [`${code}:${KNEEL}`], question: KNEEL },
});

/** What tells apart a figure for everyone at a hospital and the visitor's own. */
const EVERYONE = "This is everyone there, not only people like you.";

/** The part of the answer about the visitor's hospital, once it has something to say. */
async function part(page) {
  await answered(page);
  await page.locator("#hospital").scrollIntoViewIfNeeded();
  const own = page.locator("#hospital .own > div:not([aria-busy]):not(:empty)");
  return { own, says: () => own.waitFor({ timeout: 40_000 }).then(() => textOf(page, "#hospital .own")) }; // a slow computer has much to do here
}

/** Opens the part with an empty box for the name of a hospital. */
async function searching(page) {
  await answered(page);
  await page.locator("#hospital input").scrollIntoViewIfNeeded();
}

const chosen = (page) => page.locator("#hospital .own h3").textContent();

export function hospitalPart(world) {
  const file = async ({ code, region }, name) =>
    (await fetch(`${world.sites.origins.desks[region]}/${code.toLowerCase()}/${name}`)).json();
  /** What the desk published, and how we say what is usual there. */
  async function published(hospital) {
    const { figures } = await file(hospital, "own.json"),
      { figures: usual, notCompared } = await file(hospital, "usual.json");
    const { of100 } = figures[KNEEL];
    return {
      of100,
      notCompared,
      ...(usual[KNEEL] && sayChance(questions.get(KNEEL), of100, usual[KNEEL], Number(facts.desks.value))),
    };
  }

  test("a hospital's figure stands beside what would be usual there, wherever the page shows it", async (t) => {
    const { of100, range, label, sentence } = await published(CAMBRIDGE);
    const counted = `About six months after a new knee, ${of100} of 100 people operated on at ${CAMBRIDGE.name} could kneel down and get up again with little or no difficulty.`;
    for (const [width, height] of [
      [1440, 900],
      [1024, 768],
      [1366, 650],
      [390, 844],
    ]) {
      const page = await openPage(t, world.sites, { width, height, ...at({ hospital: CAMBRIDGE.code }) });
      const said = await (await part(page)).says();
      assert.ok(
        said.startsWith(
          `Cambridge University Hospitals NHS Foundation Trust ${of100} of 100 there ${range} ${label}. ${counted} ${EVERYONE} ${sentence} `,
        ),
        said,
      );
      assert.match(said, /About \d+ people answered there\. Before the operation it was \d+ of 100\. /);
      assert.ok(said.includes(OURS), said);
      // Both stand in one line, and one is as large as the other.
      const [figure, usual] = await boxes(page, "#hospital .beside b");
      assert.ok(
        Math.abs(figure.top - usual.top) < 1 && Math.abs(figure.height - usual.height) < 1 && usual.left > figure.right,
        `${width}: ${JSON.stringify([figure, usual])}`,
      );
      assert.deepEqual(await faultsOf(page), [], `at ${width} by ${height}`);
      await page.close();

      const stage = await openPage(t, world.sites, { width, height, ...shown(CAMBRIDGE) });
      await stage.locator("#found .usual").waitFor();
      const large = `${of100} of 100 people operated on at ${CAMBRIDGE.name}`;
      assert.match(
        await textOf(stage, "#found h2"),
        new RegExp(
          `^${large} could kneel down and get up again with little or no difficulty, about six months after a new knee\\. ${EVERYONE}$`,
        ),
      );
      assert.equal(await textOf(stage, "#found .range"), `${range} ${label}.`);
      assert.match(
        await textOf(stage, "#found .from"),
        /^About \d+ people answered there\. Before the operation it was \d+ of 100\.$/,
      );
      assert.ok((await textOf(stage, "#found .own-figure")).includes(sentence));
      // The figure, the range and the people are in sight together, and nothing is as large as the figure.
      const [[number], [beside], [among], [stand], [bar]] = await Promise.all(
        ["#found .t-number", "#found .range", "#found .range .usual", "#found .stand", "#guide"].map((part) =>
          boxes(stage, part),
        ),
      );
      assert.ok(
        beside.bottom <= stand.top && bar.top - stand.top > 100,
        `${width}: ${JSON.stringify([beside, stand, bar])}`,
      );
      assert.ok(number.height > 3 * among.height, `${width}: ${JSON.stringify([number, among])}`);
      await stage.close();
    }
  });

  test("nobody takes a hospital's figure for the one of people like them, which stands right below it", async (t) => {
    const { of100 } = await published(CAMBRIDGE),
      found = shown(CAMBRIDGE).place;
    /** From the answer to what the hospital's desk says, as in a real visit. */
    async function visit(options, more = {}) {
      const kept = visitWith([KNEEL], { hospital: CAMBRIDGE.code, figures: [`${CAMBRIDGE.code}:${KNEEL}`], ...more });
      const page = await openPage(t, world.sites, { ...at(), kept, ...options });
      await answered(page);
      await goTo(page, found);
      await page.locator("#found .everyone").waitFor();
      return page;
    }
    const others = (page) => textOf(page, "#found .others");
    for (const [width, height] of [
      [1440, 900],
      [1366, 650],
      [390, 844],
    ]) {
      const page = await visit({ width, height });
      assert.equal(await textOf(page, "#found .t-number"), String(of100));
      assert.equal(await others(page), `${EVERYONE} People like you, all over England: ${facts.example.value} of 100.`);
      assert.deepEqual(await faultsOf(page), [], `at ${width} by ${height}`);
      await page.close();
    }
    const mum = await visit({}, { words: ["Mum can't kneel any more. Would a new knee help her?"] });
    assert.match(
      await others(mum),
      /^This is everyone there, not only people like your mum\. People like your mum, all over England: \d+ of 100\.$/,
    );
    // Somebody who has told nothing of themselves has nobody like them yet.
    const kept = visitWith([KNEEL], { hospital: CAMBRIDGE.code, figures: [`${CAMBRIDGE.code}:${KNEEL}`] });
    kept.visit.taps = [];
    const nobody = await openPage(t, world.sites, { kept, place: found });
    await nobody.locator("#found .everyone").waitFor();
    assert.equal(await others(nobody), EVERYONE);
  });

  test("where a hospital isn't compared, or nobody can say what is usual, the page says so", async (t) => {
    const { of100, notCompared } = await published(ROYAL);
    assert.ok(notCompared.length > 40);
    const page = await openPage(t, world.sites, at({ hospital: ROYAL.code }));
    const said = await (await part(page)).says();
    assert.ok(said.includes(`${of100} of 100 there About six months`) && said.includes(notCompared), said);
    assert.equal(await page.locator("#hospital .usual").count(), 0);
    const stage = await openPage(t, world.sites, shown(ROYAL));
    await stage.getByText(notCompared).waitFor();
    assert.equal(await stage.locator("#found .range").count(), 0);

    // Somebody has changed the file on its way, or it doesn't come.
    for (const answer of [
      (route) =>
        route.fulfill({
          json: { format: "hundred-usual/1", figures: { [KNEEL]: { usual: 90, low: 80, high: 99, where: "far" } } },
        }),
      (route) => route.abort(),
    ]) {
      const wrong = await openPage(t, world.sites, {
        ...at({ hospital: CAMBRIDGE.code }),
        expected: /usual\.json|ERR_FAILED|Failed to load/,
        before: (page) => page.route("**/usual.json", answer),
      });
      const alone = await (await part(wrong)).says();
      assert.match(
        alone,
        /We can't tell right now what would be usual there\. Without that, this number says little\./,
      );
      assert.doesNotMatch(alone, /\b80\b|\b99\b/);
    }
  });

  test("a hospital with too few answers says that, and shows nobody", async (t) => {
    const few = `Fewer than 30 people operated on at ${WOKING.name} answered this. That is too few to say something fair.`;
    const page = await openPage(t, world.sites, at({ hospital: WOKING.code }));
    const said = await (await part(page)).says();
    assert.ok(said.includes(few) && said.includes(OURS), said);
    assert.equal(await page.locator("#hospital .beside").count(), 0);
    const stage = await openPage(t, world.sites, shown(WOKING));
    await stage.getByText(few).waitFor();
    assert.ok(await stage.locator("#stage").isHidden());
  });

  test("a hospital is found by the name people call it, and they can choose another one", async (t) => {
    const page = await openPage(t, world.sites, at());
    await searching(page);
    const box = page.locator("#hospital input"),
      names = page.getByRole("group", { name: "Hospitals" }).getByRole("button");
    await box.fill("leeds general infirmary");
    await names.first().click();
    assert.match(
      await (await part(page)).says(),
      /^Leeds Teaching Hospitals NHS Trust \d+ of 100 there \d+ to \d+ would be usual for people who were much the same before the operation\. About six months after a new knee, \d+ of 100 people operated on at Leeds Teaching Hospitals could kneel down/,
    );
    await page.getByRole("button", { name: "Choose another hospital" }).click();
    await box.fill("zzzzzz");
    await page.getByText("No hospital here has that name. Try the town, or part of the name.").waitFor();
    assert.equal(await names.count(), 0);
  });

  test("a hospital named in a message is chosen when only that one fits, and they can say no", async (t) => {
    const words = ["I want to kneel in the garden again. It will be at Nuffield Health Exeter Hospital."];
    const page = await openPage(t, world.sites, at({ words }));
    const { says } = await part(page);
    assert.match(
      await says(),
      /^Nuffield Health Exeter Hospital You wrote Nuffield Health Exeter Hospital\. Not this one \d+ of 100 there /,
    );
    assert.deepEqual(await faultsOf(page), []);
    assert.equal(
      await page.getByRole("button", { name: "Choose another hospital" }).count(),
      0,
      "one way to change it is enough",
    );

    await page.getByRole("button", { name: "Not this one" }).click();
    const box = page.locator("#hospital input");
    assert.deepEqual([await box.inputValue(), await box.evaluate((one) => one === document.activeElement)], ["", true]);
    // It doesn't come back, neither at another question nor after a reload.
    await page.reload();
    await searching(page);
    await page.waitForTimeout(600);
    assert.deepEqual([await box.inputValue(), await page.locator("#hospital .own").isVisible()], ["", false]);
    await box.fill("epsom");
    await page.getByRole("group", { name: "Hospitals" }).getByRole("button").first().click();
    assert.match(await says(), /Choose another hospital$/);
    assert.equal(
      await page.getByRole("button", { name: "Not this one" }).count(),
      0,
      "they have chosen this one themselves",
    );
  });

  test("where several hospitals fit what somebody wrote, their names stand there and one tap is enough", async (t) => {
    const page = await openPage(t, world.sites, at({ words: ["I live near Derby and want to kneel again"] }));
    await searching(page);
    const names = page.getByRole("group", { name: "Hospitals" }).getByRole("button");
    await names.nth(1).waitFor();
    assert.equal(await page.locator("#hospital input").inputValue(), "Derby");
    assert.equal(await textOf(page, "#hospital .search .t-lead"), "You wrote Derby. Is it one of these?");
    assert.notEqual(
      await page.evaluate(() => document.activeElement.id),
      "hospital-name",
      "they are reading something else",
    );
    await names.filter({ hasText: "University Hospitals of Derby" }).click();
    assert.equal(await chosen(page), "University Hospitals of Derby and Burton NHS Foundation Trust");
  });

  test("nobody looks for a hospital, and no desk is asked, before the visitor comes to that part", async (t) => {
    const asked = [];
    const page = await openPage(t, world.sites, {
      ...at({ hospital: CAMBRIDGE.code }),
      before: (page) =>
        page.context().on("request", (request) => {
          if (/\/rgt\//i.test(request.url())) asked.push(request.url());
        }),
    });
    await answered(page);
    await page.waitForTimeout(500);
    assert.deepEqual(asked, []);
    // On paper there is nothing about a hospital that has said nothing yet.
    await page.emulateMedia({ media: "print" });
    assert.equal(await page.locator("#hospital").isVisible(), false);
    await page.emulateMedia({ media: "screen" });
    await (await part(page)).says();
    assert.ok(asked.length > 0);
    await page.emulateMedia({ media: "print" });
    assert.ok(await page.locator("#hospital .usual").isVisible());
  });

  test("a hospital's own page leads here with its hospital chosen, and no request says which", async (t) => {
    const { model } = world.sites,
      sentence = "I want to kneel down and plant my bulbs again. It's my knee, and I came from a hospital's page.";
    for (const [link, name] of [
      ["#hospital=rgt", "Cambridge University Hospitals NHS Foundation Trust"],
      ["#hospital=zzz", null],
      ["#hospital=<img src=x onerror=alert(1)>", null],
    ]) {
      const requests = [];
      const page = await openPage(t, world.sites, {
        path: link,
        before: async (page) => {
          page.context().on("request", (request) => requests.push(`${request.url()} ${request.postData() ?? ""}`));
          await page.addInitScript(() => {
            const real = history.replaceState;
            history.replaceState = function (...all) {
              (window.addresses ??= []).push(performance.now());
              return real.apply(this, all);
            };
          });
        },
      });
      assert.equal(new URL(page.url()).hash, "", link);
      assert.equal(await page.evaluate(() => history.length), 2, "it must not be in the history"); // the empty page of a new window is the first
      assert.equal(await page.locator("main > section:not([hidden])").getAttribute("id"), "arrive");
      // The rest is a visit like any other.
      await page.locator("#arrive textarea").fill(sentence);
      await page.keyboard.press("Enter");
      await page.locator("#heard .foot .btn").first().click();
      while (await page.locator("#about:not([hidden])").count()) {
        await answerWith(page);
        await page.waitForTimeout(150);
      }
      await answered(page);
      const read = model.askedAbout(sentence).map(({ messages }) => JSON.stringify(messages));
      for (const text of [...requests, ...read]) assert.doesNotMatch(text, /\/rgt\/|hospital=|onerror|Cambridge/i);
      if (name) {
        await (await part(page)).says();
        assert.equal(await chosen(page), name);
        assert.ok(await page.getByRole("button", { name: "Choose another hospital" }).isVisible());
      } else {
        await searching(page);
        assert.equal(await page.locator("#hospital .own").isVisible(), false);
        assert.equal(await page.locator("#hospital input").inputValue(), "");
      }
      await page.close();
    }
  });

  test("such a link works on a page that is open already, too", async (t) => {
    const page = await openPage(t, world.sites, at());
    await answered(page);
    await page.evaluate(() => {
      location.hash = "hospital=rgt";
    });
    await page.waitForFunction(() => location.hash === "#/answer");
    assert.equal(await page.locator("main > section:not([hidden])").getAttribute("id"), "answer");
    await (await part(page)).says();
    assert.equal(await chosen(page), "Cambridge University Hospitals NHS Foundation Trust");
  });
}
