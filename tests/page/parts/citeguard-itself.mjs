// CiteGuard, another team's website, looks something up by itself after a yes to an offer that named it. What stands on the
// page meanwhile stays where it is, and whoever listens hears what it has found: all of it, once, and nothing else.

import assert from "node:assert/strict";
import test from "node:test";
import { CITEGUARD, NOT_THERE } from "../../agents/helpers/citeguard.mjs";
import { listen } from "../helpers/ears.mjs";
import { openSlips, sayYes } from "../helpers/offers.mjs";
import { numbersOf, studiesOf } from "../helpers/studies.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { boxes, scene, textOf, titleOf } from "../helpers/window.mjs";
import { print } from "./paper.mjs";
import { afterYes, BAND, checked, column, goTo, refsOn, speaks } from "./second-tap.mjs";
import { logOf } from "./studies.mjs";

const { origin } = new URL(CITEGUARD.url),
  LAPTOP = { width: 1366, height: 768 };
/** With this the recovery desk sends a card with a study behind it, too. */
const AT_WORK = { told: [["works", "I work in a bakery"]] },
  WORK = "H20";

/** What was said by itself of who has answered and of CiteGuard, since the title of what came back was read out. */
const heard = async (page) => {
  await page.waitForTimeout(1200);
  return page.evaluate(() => {
    const from = globalThis.said.findIndex((line) => /^heading: .*(have answered|已经回答)/.test(line));
    return globalThis.said
      .slice(from)
      .filter((line) => /^says: .*(have answered|CiteGuard|withdrawn|已经回答)/.test(line));
  });
};
/** Until nothing is being looked up any more. */
const isThrough = (page, n) =>
  page.waitForFunction(
    ([name, n]) => {
      const log = JSON.parse(sessionStorage.getItem("hundred-visit")).agents.log.filter(({ site }) => site === name);
      return log.flatMap(({ reply }) => reply?.text.match(/: (?:not )?withdrawn/g) ?? []).length >= n;
    },
    [CITEGUARD.name, n],
  );

export function citeGuardItself(world) {
  const { open, asked } = afterYes(world);

  test("the studies behind the cards of both desks are looked up, and what stands there never goes back", async (t) => {
    const { page } = await open(t, {
      ...AT_WORK,
      ...LAPTOP,
      site: { wait: 200 },
      before: async (page) => {
        await listen(page);
        await page.addInitScript(() => {
          if (top !== window) return;
          const shown = (globalThis.shown = []);
          addEventListener("DOMContentLoaded", () =>
            new MutationObserver(() => {
              const [title, words] = ["#found h1", '#found .answered [data-kind="partner"] b'].map(
                (one) => document.querySelector(one)?.textContent ?? "",
              );
              if (!words) return;
              const now = `${title} ${words}`;
              if (now !== shown.at(-1)) shown.push(now);
            }).observe(document.getElementById("found"), { childList: true, subtree: true, characterData: true }),
          );
        });
      },
    });
    await openSlips(page);
    await sayYes(page);
    await scene(page, "found");
    const [ofWork] = numbersOf(WORK),
      numbers = numbersOf(...(await refsOn(page, "recovery")), ...(await refsOn(page, "evidence")));
    assert.ok(ofWork && numbers.includes(ofWork), "the recovery desk has sent a card with a study");
    await isThrough(page, numbers.length);
    assert.equal(
      await column(page, "partner"),
      `CiteGuard, another team's website None of the ${numbers.length} studies has been withdrawn. We sent only their numbers.`,
    );
    const sent = (await logOf(page)).flatMap(([what]) => what.split(", "));
    assert.deepEqual(sent.toSorted(), numbers.toSorted(), "each of them once");
    const shown = await page.evaluate(() => globalThis.shown),
      first = shown.findIndex((one) => one.startsWith("Three"));
    for (const later of shown.slice(first)) assert.match(later, /^Three .*withdrawn\.$/, shown.join("\n"));
    assert.deepEqual(await heard(page), [
      `says: Three other websites have answered. None of the ${numbers.length} studies has been withdrawn.`,
    ]);
  });

  test("one more study on a card takes nothing back that CiteGuard has said", async (t) => {
    const [, second] = numbersOf("E01", "E02", "E03");
    const { page } = await asked(t, { ...LAPTOP, site: { wait: 250, about: { [second]: NOT_THERE } } });
    await checked(page);
    const [says, title] = [await column(page, "partner"), await titleOf(page)];
    assert.match(says, /\d of the \d studies were looked up, and none of them has been withdrawn\./);
    assert.equal(title, "Three other websites have answered.");
    await page
      .locator("#found")
      .getByRole("button", { name: /^Ask about the other/ })
      .first()
      .evaluate((button) => button.click());
    await page.locator("#found .leaf .studies", { hasText: "CiteGuard" }).first().waitFor();
    assert.deepEqual([await column(page, "partner"), await titleOf(page)], [says, title]);
    await page.waitForTimeout(1000);
    assert.deepEqual([await column(page, "partner"), await titleOf(page)], [says, title]);
  });

  test("when the page shows one card of several, their desk has still sent all of them", async (t) => {
    const { page } = await asked(t, LAPTOP),
      [first, ...others] = await refsOn(page, "evidence"),
      says = await column(page, "evidence");
    assert.match(says, new RegExp(`It sent ${others.length + 1} cards\\. The first: `));
    await goTo(page, { scene: "answer", view: "found", refs: [first], question: "knee-kneel" });
    await page.waitForFunction(() => document.querySelectorAll("#found .leaf").length === 1);
    // That card stands right below now, so nobody names it.
    assert.equal(await column(page, "evidence"), says.replace(/The first: .* (?=We sent)/, ""));
  });

  test("when it was asked about one of several studies, only that one's number has gone out", async (t) => {
    const refs = ["E01", "E02", "E03"],
      { page } = await open(t, {
        ...LAPTOP,
        kept: visitWith(["knee-kneel"], { off: true, cards: refs }),
        strangers: [origin],
      });
    await goTo(page, { scene: "answer", view: "found", refs, question: "knee-kneel" });
    const button = page
      .locator("#found .leaf")
      .first()
      .getByRole("button", { name: /^Ask CiteGuard/ });
    await button.press("Enter");
    await checked(page);
    assert.equal(
      await column(page, "partner"),
      `CiteGuard, another team's website 1 of the ${studiesOf(...refs).length} studies was looked up, and it has not been withdrawn. We sent only its number.`,
    );
  });

  test("after a reload the page still knows that the number of a study without an answer has gone out, too", async (t) => {
    const refs = ["E01", "E06"],
      [, second] = numbersOf(...refs),
      { page } = await open(t, {
        ...LAPTOP,
        kept: visitWith(["knee-kneel"], { off: true, cards: refs }),
        site: { about: { [second]: NOT_THERE } },
        strangers: [origin],
      });
    await goTo(page, { scene: "answer", view: "found", refs, question: "knee-kneel" });
    for (const i of refs.keys()) {
      const leaf = page.locator("#found .leaf").nth(i);
      await leaf.getByRole("button", { name: /^Ask CiteGuard/ }).evaluate((button) => button.click());
      await leaf.locator(".studies", { hasText: i ? "reached" : "withdrawn" }).waitFor();
    }
    const says =
      "CiteGuard, another team's website 1 of the 2 studies was looked up, and it has not been withdrawn. We sent only their numbers.";
    assert.equal(await column(page, "partner"), says);
    await page.reload();
    await checked(page);
    assert.equal(await column(page, "partner"), says);
  });

  test("a desk that has sent only one card has not sent a first one", async (t) => {
    const LETTER = "What about needles?";
    const sent = (id, to, ref) => ({
      id,
      at: "2026-12-29T09:30:00.000Z",
      kind: "partner",
      to: world.sites.origins[to],
      site: `the ${to} desk`,
      whose: to,
      url: `${world.sites.origins[to]}/`,
      what: LETTER,
      size: LETTER.length,
      ms: 900,
      reply: { text: "", shown: [ref] },
    });
    const refs = ["H04", "E06"],
      { page } = await open(t, {
        ...LAPTOP,
        kept: visitWith(["knee-kneel"], {
          off: true,
          cards: refs,
          log: [sent(1, "recovery", "H04"), sent(2, "evidence", "E06")],
        }),
      });
    await goTo(page, { scene: "answer", view: "found", refs, question: "knee-kneel" });
    const title = await textOf(page, '#found [data-kind="evidence"] .leaf h3');
    assert.equal(
      await column(page, "evidence"),
      `The evidence desk It sent 1 card. ${title} We sent only this: ${LETTER}`,
    );
  });

  test("the names stay the same buttons while it looks: nobody hears one again, and a slow click counts", async (t) => {
    const { page } = await asked(t, { ...LAPTOP, site: { wait: 300 }, before: listen });
    const name = page.locator(BAND).getByRole("button", { name: "The evidence desk" });
    await name.focus();
    const was = await name.elementHandle();
    await name.hover();
    await page.mouse.down();
    await checked(page);
    assert.equal(await was.evaluate((one) => one.isConnected), true);
    await page.mouse.up();
    assert.equal(await page.evaluate(() => document.activeElement.textContent), "The evidence desk", "where it leads");
    assert.equal(await page.evaluate(() => document.activeElement.localName), "h2");
    const said = await page.evaluate(() => globalThis.said);
    assert.equal(said.filter((line) => line === "button: The evidence desk").length, 1, said.join("\n"));
  });

  test("whoever is at CiteGuard's name when the result comes is still there", async (t) => {
    const { page } = await asked(t, { ...LAPTOP, site: { wait: 300 }, before: listen });
    const name = page.locator(BAND).getByRole("button", { name: /CiteGuard/ });
    await name.focus();
    const was = await name.elementHandle();
    assert.match(await column(page, "partner"), /CiteGuard is looking\./);
    await checked(page);
    assert.equal(await was.evaluate((one) => one === document.activeElement), true);
    const said = await page.evaluate(() => globalThis.said);
    assert.equal(said.filter((line) => line.startsWith("button: CiteGuard")).length, 1, said.join("\n"));
  });

  test("whoever has gone on to a hospital's figure hears nothing of what stood there before", async (t) => {
    const { page } = await asked(t, {
      kept: visitWith(["knee-kneel"], {
        told: [["alone", "I live alone"]],
        off: true,
        hospital: "RTG",
        figures: ["RTG:knee-kneel"],
      }),
      site: { wait: 700 },
      before: listen,
    });
    assert.match(await column(page, "partner"), /CiteGuard is looking\./);
    await goTo(page, { scene: "answer", view: "found", refs: ["RTG:knee-kneel"], question: "knee-kneel" });
    await page.locator("#found .lone").waitFor();
    await isThrough(page, 6);
    assert.deepEqual(await heard(page), []);
  });

  test("when it can't be reached, whoever listens hears what that means, too", async (t) => {
    const about = Object.fromEntries(numbersOf("E01", "E02", "E03").map((doi) => [doi, NOT_THERE]));
    const { page } = await asked(t, { site: { about, wait: 200 }, before: listen });
    await checked(page);
    assert.deepEqual(await heard(page), [
      "says: Two other websites have answered. CiteGuard can't be reached right now. That says nothing about the studies.",
    ]);
  });

  test("a round that had to wait for one that somebody pressed is told, too", async (t) => {
    const { page } = await open(t, {
      ...LAPTOP,
      kept: visitWith(["knee-kneel"], { told: [["alone", "I live alone"]], off: true, cards: ["E03"] }),
      site: { wait: 1500 },
      strangers: [origin],
      before: listen,
    });
    await openSlips(page);
    await page
      .getByRole("button", { name: /^Ask CiteGuard/ })
      .first()
      .evaluate((button) => button.click());
    await sayYes(page);
    await scene(page, "found");
    const numbers = numbersOf(...(await refsOn(page, "evidence")));
    await isThrough(page, numbers.length);
    const said = await heard(page);
    assert.deepEqual(
      said.filter((line) => line.startsWith("says: Three")),
      [`says: Three other websites have answered. None of the ${numbers.length} studies has been withdrawn.`],
      said.join("\n"),
    );
  });

  test("in Chinese no blank stands between the two sentences that are heard", async (t) => {
    const { page } = await asked(t, {
      site: { wait: 200 },
      before: async (page) => {
        await listen(page);
        await speaks(page, "zh");
      },
    });
    await checked(page);
    const [line, ...others] = await heard(page);
    assert.match(line, /^says: 另外三个网站已经回答。\S+$/);
    assert.deepEqual(others, []);
  });

  test("a withdrawn study comes first behind CiteGuard's name, and a card of the recovery desk says it, too", async (t) => {
    const [ofWork] = numbersOf(WORK),
      { page } = await asked(t, { ...AT_WORK, ...LAPTOP, site: { about: { [ofWork]: { isRetracted: true } } } });
    await page.locator(BAND, { hasText: "One study has been withdrawn. Its card says so." }).waitFor();
    await page
      .locator(BAND)
      .getByRole("button", { name: /CiteGuard/ })
      .press("Enter");
    const [now] = await boxes(page, ":focus");
    assert.ok(now.top >= 0 && now.top < 768, JSON.stringify(now));
    assert.match(
      await textOf(page, ":focus"),
      /^A study behind this card has been withdrawn\. Don't rely on the card\. Kangas and others/,
    );
  });

  test("when a study behind the card that is named above has been withdrawn, its name goes and no paper moves", async (t) => {
    const sent = numbersOf("E01", "E02", "E03"),
      gone = Object.fromEntries(sent.map((doi) => [doi, { isRetracted: true }]));
    const { page } = await asked(t, { ...LAPTOP, site: { wait: 300, about: gone } });
    const name = page.locator(`${BAND} .first-card`),
      [before] = await boxes(page, "#found .leaf");
    assert.ok(await name.isVisible(), "it is named while CiteGuard looks");
    await isThrough(page, sent.length);
    await page.locator(BAND, { hasText: "Their cards say so." }).waitFor();
    assert.equal(await name.isVisible(), false);
    const [after] = await boxes(page, "#found .leaf");
    assert.equal(after.top, before.top);
  });

  test("on paper there is neither a list of names without the names, nor how long an agent took", async (t) => {
    const { page } = await asked(t, { ...LAPTOP });
    await checked(page);
    const { press, pale, lost } = await print(page);
    assert.deepEqual([press, pale, lost], [[], [], []]);
    for (const [width, height] of [
      [700, 1000],
      [1050, 700],
    ]) {
      await page.setViewportSize({ width, height });
      const says = await page.locator("#found").innerText();
      assert.doesNotMatch(says, /We sent only|answered in/, `${width} wide`);
      assert.match(says, /The recovery desk[^]+The evidence desk/);
    }
  });
}
