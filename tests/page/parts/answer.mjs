// The answer: what somebody reads in the first look, what is one tap away, and what stands below.

import assert from "node:assert/strict";
import test from "node:test";
import { boxes, openPage, scene, textOf, titleOf } from "../helpers/window.mjs";
import { goTo } from "../helpers/looks.mjs";
import { offer as offerOf } from "../helpers/offers.mjs";
import { catalogue, facts, visitWith } from "../helpers/visits.mjs";
import { remember, turned } from "./languages.mjs";
import { answered, wholeAnswer } from "./walk.mjs";

const KNEELING = { scene: "answer", question: "knee-kneel" };
const EXAMPLE = {
  kept: visitWith(["knee-kneel", "knee-night"], { taps: { sex: "woman", disability: "yes" } }),
  place: KNEELING,
};
const value = (id) => facts[id].value;

/** The lines about everybody who is not in the big number. */
const others = (page) => page.locator("#answer .others > span").allInnerTexts();
const pain = (page) => page.locator("#answer .pain");
/** What the picture of the pain says once its tables are here. */
const painTold = (page) => page.locator("#pain:not([hidden]) .whom:not(:empty)").waitFor();

export function answer(world) {
  test("the first look says what became of all hundred, how the pain went, and how sure it is", async (t) => {
    const page = await openPage(t, world.sites, EXAMPLE);
    await wholeAnswer(page);
    assert.equal(
      await titleOf(page),
      `${value("example")} of 100 people like you could kneel down and get up again with little or no difficulty, about six months after a new knee. ` +
        `${value("example") + value("example-next")} if you count those who found it harder. ${value("example-last")} could not. Some never try it.`,
    );
    assert.equal(value("example") + value("example-next") + value("example-last"), 100);
    const everyonesPain = `And the pain? Of everyone, ${facts["knee-pain-less"].text} had less than before.`;
    assert.equal(await textOf(page, "#answer .pain"), everyonesPain);
    const info = `${await textOf(page, "#answer .info")} ${await textOf(page, "#answer .down")}`;
    assert.ok(
      info.includes(
        `Give or take a few: ${value("example-low")} to ${value("example-high")} of 100. About one in four told the NHS how it went. How sure is this? Why ${value("example")} and not ${value("knee-kneel-everyone")}?`,
      ),
      info,
    );
    assert.ok(Math.abs(value("counted-share") - 25) < 2, "one in four is no longer true");

    const [first] = await boxes(page, "#answer .stand");
    for (const part of [".switch", ".next", ".pain", ".info"])
      for (const { top, bottom } of await boxes(page, `#answer ${part}`))
        assert.ok(top >= 0 && bottom <= first.bottom, `${part} is not in the first look`);
    // A screen reader gets it as sentences.
    assert.match(
      await textOf(page, ".voice p"),
      new RegExp(
        `^About six months after a new knee, ${value("example")} of 100 people like you could .+ ${value("example") + value("example-next")} if you count .+ ${value("example-last")} could not\\.$`,
      ),
    );

    await page
      .locator("#answer .switch")
      .getByRole("button", { name: /^Everyone/ })
      .click();
    assert.deepEqual(await others(page), [
      `${value("knee-kneel-everyone") + value("knee-kneel-next")} if you count those who found it harder.`,
      `${value("knee-kneel-last")} could not. Some never try it.`,
    ]);
    assert.equal(
      await textOf(page, "#answer .pain"),
      everyonesPain,
      "it says whom it counts, on both sides of the switch",
    );
  });

  test("what is counted is the heaviest, and what became of the others comes after it, on one line each where there is room", async (t) => {
    const page = await openPage(t, world.sites, EXAMPLE);
    for (const [width, height] of [
      [390, 844],
      [1024, 768],
      [1280, 720],
      [1440, 900],
      [1920, 1080],
    ]) {
      await page.setViewportSize({ width, height });
      await answered(page);
      await page.waitForTimeout(300);
      const { counted, light, high } = await page.locator("#answer .look").evaluate((look) => {
        const type = (one) => {
          const { fontSize, fontWeight } = getComputedStyle(one);
          return { size: parseFloat(fontSize), weight: Number(fontWeight) };
        };
        const all = (selector) => [...look.querySelectorAll(selector)];
        return {
          counted: all(".sentence .t-say, .rest").map(type),
          light: all(".others > span, .pain button").map(type),
          high: all(".others > span").map((line) => line.offsetHeight / parseFloat(getComputedStyle(line).lineHeight)),
        };
      });
      const at = `${width}x${height}`;
      assert.ok(Math.min(...counted.map(({ weight }) => weight)) >= 600, at);
      assert.ok(Math.max(...light.map(({ weight }) => weight)) <= 450, at);
      assert.ok(Math.max(...light.map(({ size }) => size)) < Math.min(...counted.map(({ size }) => size)), at);
      assert.deepEqual(high.map(Math.round), [1, 1], at);
    }
  });

  test("on a phone the first look says who is like the visitor, above the people, and on a laptop only the sentence beside them does", async (t) => {
    const [page, spanish, chinese] = await Promise.all(
      ["en", "es", "zh"].map(async (code) => {
        const page = await openPage(t, world.sites, {
          ...EXAMPLE,
          width: 390,
          height: 844,
          before: (page) => remember(page, code),
        });
        await turned(page, code);
        await answered(page);
        return page;
      }),
    );
    const who = (page) =>
      page.locator("#answer .result .who").evaluate((one) => (one.getClientRects().length ? one.innerText.trim() : ""));
    assert.equal(await who(page), "(women with a disability who started out the same)");
    assert.equal(await who(spanish), "(mujeres con una discapacidad que empezaron igual)");
    assert.equal(await who(chinese), "像您这样的人：手术前情况相同的有残疾的女性。");
    for (const one of [page, spanish, chinese]) {
      const [[words], [people]] = await Promise.all([boxes(one, "#answer .who"), boxes(one, "#answer .stand")]);
      assert.ok(
        words.top > 0 && words.bottom <= people.top,
        `the words end at ${words.bottom}, and the people begin at ${people.top}`,
      );
    }
    await page
      .locator("#answer .switch")
      .getByRole("button", { name: /^Everyone/ })
      .click();
    assert.equal(await who(page), "", "everyone is nobody in particular");
    await page
      .locator("#answer .switch")
      .getByRole("button", { name: /^People like you/ })
      .click();
    await page.setViewportSize({ width: 1280, height: 720 });
    assert.equal(await who(page), "");
    assert.match(await textOf(page, "#answer .info"), /^Counted from [\d,]+ women with a disability who /);
  });

  test("one tap leads to where the visitor can count it, in the same tab, and no address says what they asked", async (t) => {
    // The check page shows kneeling to everybody, so this visitor asks for something else.
    const page = await openPage(t, world.sites, {
      kept: visitWith(["knee-night"], { taps: { disability: "yes" } }),
      place: { scene: "answer", question: "knee-night" },
    });
    await answered(page);
    const title = await titleOf(page),
      addresses = [];
    page.context().on("request", (request) => addresses.push(request.url()));
    await page.locator("#limits").getByRole("link", { name: "Check our work" }).click();
    await page.waitForURL(`${world.sites.origins.main}/check/#count`);
    await page.waitForFunction(() => {
      const { top } = document.getElementById("count-title").getBoundingClientRect();
      return top >= 0 && top < innerHeight;
    });
    assert.equal(page.context().pages().length, 1);
    await page.waitForFunction(() => !document.querySelector(".soon")); // now it has asked for all it needs until somebody presses
    assert.ok(
      addresses.some((address) => address.endsWith("/bundles/knee-kneel.bin")),
      "its own example",
    );
    assert.deepEqual(
      [page.url(), ...addresses].filter((address) => /night|disab/i.test(address)),
      [],
    );
    await page.goBack();
    await answered(page);
    assert.equal(await titleOf(page), title);
  });

  test("on a laptop the row of links is in sight below the number, or in a low window right below the people, however much there is to say", async (t) => {
    for (const id of ["knee-kneel", "hip-sudden", "knee-transport"]) {
      const page = await openPage(t, world.sites, {
        kept: visitWith([id], { taps: { sex: "woman", disability: "yes" } }),
        place: { scene: "answer", question: id },
      });
      await answered(page);
      for (const [width, height] of [
        [1440, 900],
        [1440, 760],
        [1536, 730],
        [1280, 720],
      ]) {
        await page.setViewportSize({ width, height });
        await page.waitForTimeout(80);
        const [[row], [bar], [counted]] = await Promise.all(
          ["#answer .down", "#guide", "#answer .info"].map((part) => boxes(page, part)),
        );
        // In a low window the people have the room. There it comes with who was counted, once somebody scrolls.
        if (height <= 800)
          assert.ok(
            counted.top <= bar.top + 80 && row.top - counted.bottom < 24,
            `${id} at ${width} by ${height}: ${JSON.stringify({ counted, row, bar })}`,
          );
        else
          assert.ok(
            row.bottom <= bar.top,
            `${id} at ${width} by ${height}: the row ends at ${row.bottom}, and the guide's bar begins at ${bar.top}`,
          );
      }
    }
  });

  test("below, the levels add up to the same numbers, and it says how many found it easier than before", async (t) => {
    const page = await openPage(t, world.sites, EXAMPLE);
    await wholeAnswer(page);
    const rows = (await page.locator("#levels li b").allInnerTexts()).map(Number);
    assert.deepEqual(
      [rows[0], rows[1] + rows[2], rows[3] + rows[4]],
      [value("example-last"), value("example-next"), value("example")],
    );
    assert.match(
      await textOf(page, "#levels"),
      new RegExp(
        `${facts["example-easier"].text} found it easier than before the operation\\. For ${100 - value("example-easier")} it was the same\\.$`,
      ),
    );
    const sure = await textOf(page, "#limits");
    for (const words of [
      `it was right for at least ${value("range-held-at-least")} of 100 people in both years`,
      "About one in four who had the operation from April 2022 to March 2025 are counted.",
      `If the missing people did worse by as much, the number for everyone would be ${facts["knee-kneel-if-worse"].text}, not ${value("knee-kneel-everyone")}.`,
    ])
      assert.ok(sure.includes(words), words);
    assert.match(await textOf(page, "#help"), /^What might help\? Some people never try\. In a study of 122 people/);
  });

  test("below the number stand four links in one row, each where the last answer had it, and they move nobody", async (t) => {
    for (const [width, height] of [
      [1440, 900],
      [1280, 720],
      [1024, 768],
    ])
      for (const code of ["en", "es", "zh"]) {
        const page = await openPage(t, world.sites, {
          kept: visitWith(["knee-kneel", "knee-night"], { told: [], taps: { sex: "woman", disability: "yes" } }),
          place: KNEELING,
          width,
          height,
          before: (page) => (code === "en" ? null : remember(page, code)),
        });
        await turned(page, code);
        await wholeAnswer(page);
        const at = `${code}, ${width} by ${height}`,
          look = async () => ({
            row: (await boxes(page, "#answer .down > :not([hidden])")).map(({ left, top }) => [left, top]),
            rest: (await boxes(page, "#answer :is(.t-number, .stand, .info)")).map(({ left, top }) => [left, top]),
          });
        const before = await look();
        assert.equal(new Set(before.row.map(([, top]) => top)).size, 1, `${at}: ${JSON.stringify(before.row)}`);
        assert.ok(before.row.length <= 4, at);
        // Whoever wants no letter sent has the way to what might help in the row, behind the others.
        await page.evaluate(() => globalThis.scrollTo(0, 0));
        await offerOf(page).waitFor();
        await page.waitForTimeout(800);
        await offerOf(page).locator(".row > .line").click();
        await page.locator("#answer .down .to-help:not([hidden])").waitFor();
        await offerOf(page).waitFor({ state: "hidden" });
        const after = await look();
        assert.equal(after.row.length, before.row.length + 1, at);
        const across = ({ row }) => row.map(([left]) => left);
        assert.deepEqual(across(after).slice(0, -1), across(before), `${at}: the row has jumped`);
        assert.equal(new Set(after.row.map(([, top]) => top)).size, 1, `${at}: it stands in a second line`);
        // In a narrower window the row stands below the people, who get the room that the guide's offer had.
        const still = ({ rest, row }) => (width > 1280 ? [rest, row.slice(0, before.row.length)] : rest[0]);
        assert.deepEqual(still(after), still(before), `${at}: something has moved`);
      }
  });

  test("on a phone, where a fifth link needs a line of its own, it comes only with her no, and what she reads stays", async (t) => {
    for (const [width, height] of [
      [390, 844],
      [320, 640],
    ])
      for (const code of ["en", "es", "zh"]) {
        const page = await openPage(t, world.sites, {
          kept: visitWith(["knee-kneel"], { told: [], taps: { sex: "woman", disability: "yes" } }),
          place: KNEELING,
          width,
          height,
          before: (page) => (code === "en" ? null : remember(page, code)),
        });
        await turned(page, code);
        await wholeAnswer(page);
        await offerOf(page).waitFor();
        const way = page.locator("#answer .down .to-help");
        assert.equal(await way.isVisible(), false);
        await page
          .locator("#compare h2")
          .evaluate((title) => title.scrollIntoView({ block: "center", behavior: "instant" }));
        await page.waitForTimeout(800);
        const topOf = async () => (await boxes(page, "#compare h2"))[0].top;
        const before = await topOf();
        await offerOf(page).locator(".row > .line").click();
        await way.waitFor();
        await page.waitForTimeout(300);
        assert.ok(Math.abs((await topOf()) - before) < 1, `${code} at ${width}: ${before} became ${await topOf()}`);
        await way.click();
        assert.equal(await page.evaluate(() => document.activeElement === document.querySelector("#help h2")), true);
      }
  });

  test("whether the row has the link to what might help is settled before the number comes, also when the desks are known late", async (t) => {
    for (const [told, isThere] of [
      [[], false], // the guide will offer the same
      [null, true], // she has said no before
    ]) {
      const page = await openPage(t, world.sites, {
        kept: visitWith(["knee-kneel"], { told, taps: { sex: "woman", disability: "yes" } }),
        place: KNEELING,
        before: async (page) => {
          await page.route("**/epoch.json", async (route) => {
            await new Promise((resolve) => setTimeout(resolve, 900));
            await route.continue();
          });
          await page.addInitScript(() => {
            const seen = (globalThis.seenLinks = []);
            const look = () => {
              const row = document.querySelector("#answer:not(.asking, [hidden]) .down:not([hidden])");
              if (row) seen.push(Boolean(row.querySelector(".to-help:not([hidden])")));
              requestAnimationFrame(look);
            };
            look();
          });
        },
      });
      await wholeAnswer(page);
      if (!isThere) await offerOf(page).waitFor();
      assert.deepEqual(await page.evaluate(() => [...new Set(globalThis.seenLinks)]), [isThere]);
    }
  });

  test('the two parts about the proof lead to it: "How sure is this?" to the count, "Why 256 hospitals?", behind the line on top, to the adding up', async (t) => {
    for (const [width, height] of [
      [1440, 900],
      [390, 844],
    ]) {
      const page = await openPage(t, world.sites, { ...EXAMPLE, width, height });
      await wholeAnswer(page);
      const wayFrom = async (name) => {
        const isBehindTop = name.startsWith("Why");
        if (isBehindTop) await page.locator("#asked").click();
        await page
          .locator(isBehindTop ? "dialog.asked[open]" : "#answer .down")
          .getByRole("button", { name })
          .press("Enter");
        const last = page.locator(`#${name.startsWith("How") ? "limits" : "many"} .t-lead`).last();
        await last.waitFor();
        return [(await last.innerText()).trim(), await last.locator("a").getAttribute("href")];
      };
      assert.deepEqual(await wayFrom("How sure is this?"), [
        "Don't take our word for it. Check our work.",
        "check/#count",
      ]);
      assert.deepEqual(await wayFrom("Why 256 hospitals?"), [
        "You can add up all 256 yourself on Check our work.",
        "check/",
      ]);
    }
  });

  test('beside "How sure is this?" a line shows the range where the sentence says it is, and on a phone the sentence is enough', async (t) => {
    const page = await openPage(t, world.sites, EXAMPLE);
    await wholeAnswer(page);
    const line = page.locator("#limits .scale");
    const drawn = await line.evaluate((one) => {
      const [track, bar] = ["span", "i"].map((name) => one.querySelector(name).getBoundingClientRect());
      return [bar.left, bar.right].map((at) => Math.round((100 * (at - track.left)) / track.width));
    });
    const said = (await page.locator("#limits .t-head").innerText()).match(/\d+/g).map(Number);
    assert.equal(said.length, 2);
    assert.deepEqual(drawn, said);
    await page.setViewportSize({ width: 390, height: 844 });
    assert.equal(await line.isVisible(), false);
  });

  test("where the figure has gone down each year, and only there, the page says so and that the range is wider", async (t) => {
    const page = await openPage(t, world.sites, {
      kept: visitWith(["knee-night", "knee-kneel", "knee-pain"]),
      place: { scene: "answer", question: "knee-night" },
    });
    const falling = page.locator("#limits p", { hasText: "went down" });
    await answered(page);
    assert.equal(await falling.count(), 0);
    for (const id of ["knee-kneel", "knee-pain"]) {
      await goTo(page, { scene: "answer", question: id });
      await answered(page);
      const [first, second, third] = ["year-1", "year-2", "year-3"].map((what) => value(`${id}-${what}`));
      await falling
        .filter({
          hasText: `a little each year: ${first} of 100, then ${second}, then ${third}. So the range is wider here.`,
        })
        .waitFor();
      await page
        .locator("#limits li", {
          hasText: `the number for everyone would be ${value(`${id}-if-worse`)} of 100, not ${value(`${id}-everyone`)}.`,
        })
        .waitFor();
    }
    await goTo(page, { scene: "answer", question: "knee-night" });
    await answered(page);
    assert.equal(await falling.isVisible(), false);
    assert.deepEqual(
      Object.keys(facts).filter((id) => id.endsWith("-year-1")),
      ["knee-kneel-year-1", "knee-pain-year-1"],
    );
  });

  test("one tap turns the hundred to the pain, one more to people with the same pain, and one leads back", async (t) => {
    const page = await openPage(t, world.sites, EXAMPLE);
    await answered(page);
    await pain(page).getByRole("button").click();
    await painTold(page);
    assert.equal(
      await titleOf(page),
      `${value("knee-pain-less")} of 100 people had less pain than before the operation, about six months after a new knee. ` +
        `For ${value("knee-pain-same")} it was the same, and ${value("knee-pain-more")} had more pain. ${value("knee-pain-everyone")} had no pain or only very mild pain in the knee.`,
    );
    assert.equal(
      await textOf(page, "#pain .whom"),
      `Counted from ${facts["knee-pain-both"].text} people who said before and after how bad the pain was.`,
    );

    await page.getByRole("button", { name: "Severe", exact: true }).click();
    await page.locator('#pain .whom [data-trait="now"]').waitFor();
    assert.equal(await page.evaluate(() => document.activeElement.dataset.trait), "now");
    const [mine] = /^\d+ of 100 people like you had less pain than before the operation/.exec(await titleOf(page));
    assert.ok(parseInt(mine) > value("knee-pain-less"), mine);
    assert.ok(
      (await textOf(page, "#pain .info")).includes(
        `Everyone: ${facts["knee-pain-less"].text} had less pain than before the operation.`,
      ),
    );
    assert.equal(await page.locator("#pain .degrees").isVisible(), false);

    await page.getByRole("button", { name: "Back to kneeling" }).click();
    await scene(page, "answer");
    await answered(page);
    assert.match(await titleOf(page), new RegExp(`^${value("example")} of 100`));
    assert.equal(
      await textOf(page, "#answer .pain"),
      `And the pain? ${parseInt(mine)} of 100 people like you had less than before.`,
    );
    await page.reload();
    await answered(page);
    await page.waitForFunction(
      ([less]) => document.querySelector("#answer .pain").innerText.includes(less),
      [`${parseInt(mine)} of 100`],
    );
  });

  test("every goal has its line about the pain, but for those who have none there is nothing to say", async (t) => {
    for (const joint of ["knee", "hip"]) {
      const asked = catalogue.questions.filter(
          (question) => question.joint === joint && question.id !== `${joint}-pain`,
        ),
        ids = asked.map(({ id }) => id);
      const kept = visitWith(ids.slice(0, 6));
      kept.visit.taps = visitWith(ids).visit.taps;
      const page = await openPage(t, world.sites, { kept, place: { scene: "sheet" } });
      for (const { id, kind, others: groups } of asked) {
        await goTo(page, { scene: "answer", question: id });
        await answered(page);
        // This visitor has said something that counts for the pain, too. So the line is about people like them.
        if (kind !== "worry")
          await page.waitForFunction(() =>
            /^And the pain\?\s+[89]\d of 100 people like you had less than before\.$/.test(
              document.querySelector("#answer .pain").innerText.trim(),
            ),
          );
        else assert.equal(await pain(page).isVisible(), false, id);
        assert.equal(await page.locator("#answer .aside").count(), id === "knee-kneel" ? 1 : 0, id);
        // With the big number, those behind it, and nobody twice: a hundred. Of two lines the first counts both together,
        // unless its words name a trouble that those people had.
        const counts = [await textOf(page, "#answer .figure"), ...(await others(page))].map((line) =>
          /fewer than/i.test(line) ? 0 : /more than/i.test(line) ? 100 : Number(/\d+/.exec(line)[0]),
        );
        const isTogether = !/had it on some|often |got in the way|called it fair/.test(groups[0].text);
        if (isTogether && counts.length === 3 && counts[1] > 0) counts[1] -= counts[0];
        assert.equal(
          counts.reduce((a, b) => a + b),
          100,
          `${id}: ${counts}`,
        );
      }
    }
    const page = await openPage(t, world.sites, {
      kept: visitWith(["knee-pain", "knee-kneel"]),
      place: { scene: "answer", question: "knee-pain" },
    });
    await answered(page);
    assert.equal(await pain(page).isVisible(), false, "the answer about pain has a line about pain");
    await goTo(page, { ...KNEELING, view: "pain" });
    await painTold(page);
    await page.locator('#pain .whom [data-trait="now"]').click();
    await page.locator("#pain dialog.tries").getByRole("button", { name: "No pain", exact: true }).click();
    await page.getByRole("button", { name: "Back to kneeling" }).click();
    await answered(page);
    assert.equal(await pain(page).isVisible(), false);
  });

  test("when people like the visitor did much the same as everyone, a sentence says so and there is nothing to switch", async (t) => {
    const page = await openPage(t, world.sites, {
      kept: visitWith(["hip-stand"], { start: 1, taps: { sex: "man", disability: "no" } }),
      place: { scene: "answer", question: "hip-stand" },
    });
    await answered(page);
    assert.equal(
      await textOf(page, "#answer .close"),
      `Much the same as for everyone: ${facts["hip-stand-everyone"].text}.`,
    );
    assert.equal(await page.locator("#answer .switch").isVisible(), false);
    assert.equal(await page.locator("#answer .next .btn").isVisible(), true);
  });

  test("on a phone the guide's bar cuts neither the switch nor the next step nor the way back in two, whatever it says, and people keep their room", async (t) => {
    const page = await openPage(t, world.sites, { ...EXAMPLE, width: 390, height: 844 });
    await answered(page);
    const says = (words) =>
      page.locator("#guide .caption").evaluate((caption, words) => {
        const line = caption.querySelector(".sub");
        caption.hidden = line.hidden = !words;
        line.textContent = words;
      }, words);
    const line = "That is on the page already.",
      three = `No AI here, so I went by words I know. ${line}`;
    for (const [view, ...parts] of [
      ["#answer", ".next .btn", ".switch"],
      ["#pain", ".next .btn"],
    ]) {
      if (view === "#pain") {
        await pain(page).click();
        await painTold(page);
      }
      for (const [width, height] of [
        [390, 844],
        [412, 915],
        [430, 932],
        [412, 785],
        [360, 740],
        [390, 664],
        [360, 640],
      ]) {
        await page.setViewportSize({ width, height });
        for (const words of ["", line, three]) {
          await says(words);
          await page.evaluate(() => scrollTo(0, 0)); // the last try to tap has moved it
          await page.waitForTimeout(150);
          const [[bar], [people], ...controls] = await Promise.all(
            ["#guide", `${view} .stand`, ...parts.map((part) => `${view} ${part}`)].map((part) => boxes(page, part)),
          );
          const at = `${view}, ${width}x${height}, a caption of ${words.length} letters, the bar from ${bar.top}, its buttons from ${controls.map(([it]) => `${it.top} to ${it.bottom}`).join(" and ")}`;
          const whole = controls.filter(([it]) => it.bottom <= bar.top).length,
            below = controls.filter(([it]) => it.top >= bar.top - 1).length;
          assert.equal(whole + below, parts.length, `${at}: something is cut in two`);
          assert.ok(
            whole === parts.length || height < 844 || words,
            `${at}: without a caption everything can be seen on most phones`,
          );
          assert.ok(people.height >= (whole === 2 ? width / 2 : 130), `${at}: people have ${people.height} pixels`);
          assert.ok(
            whole > 0 || bar.top - people.bottom < 16,
            `${at}: ${bar.top - people.bottom} pixels stand empty below them`,
          );
          await page.locator(`${view} .next .btn`).click({ trial: true });
        }
      }
    }
  });

  test("whoever can do it now reads what they could lose, and the next step still stands above the guide's bar on a phone", async (t) => {
    const page = await openPage(t, world.sites, {
      kept: visitWith(["knee-kneel"], { start: -1, off: true }),
      place: KNEELING,
      width: 390,
      height: 844,
    });
    await answered(page);
    const [[bar], [people], [next]] = await Promise.all(
      ["#guide", "#answer .stand", "#answer .next .btn"].map((part) => boxes(page, part)),
    );
    assert.equal(await page.locator("#answer .still").isVisible(), true);
    assert.ok(next.bottom <= bar.top, `the button ends at ${next.bottom}, and the bar begins at ${bar.top}`);
    assert.ok(people.height >= 140, `people have ${people.height} pixels`);
  });

  test("the desks are added up before the visitor's eyes, true to the last person, and only the first time in full", async (t) => {
    const watch = (page) =>
      page.addInitScript(() => {
        window.told = [];
        // The pause that the page asks for after each sentence. A slow computer takes longer, and that isn't the sum's doing.
        const { setTimeout } = window;
        let pause = 0;
        window.setTimeout = (work, time, ...rest) => {
          pause = time;
          return setTimeout(work, time, ...rest);
        };
        const look = () => {
          const sum = document.querySelector("#answer.asking .adding");
          if (!sum) return;
          const text = sum.innerText.replace(/\s+/g, " ").trim();
          if (text && window.told.at(-1)?.text !== text) window.told.push({ text, pause, at: performance.now() });
        };
        addEventListener("DOMContentLoaded", () =>
          new MutationObserver(look).observe(document.querySelector("#answer"), {
            subtree: true,
            childList: true,
            characterData: true,
            attributes: true,
          }),
        );
      });
    const number = (text) => Number(text.replaceAll(",", ""));
    /** The people of each region and the sums below them, as they were shown, the pauses between them, and how long it took. */
    const read = async (page) => {
      const told = await page.evaluate(() => window.told.splice(0));
      const steps = told.flatMap(({ text, pause, at }) => {
        const [, region, people, sum] =
          /^Adding up 256 hospitals, region by region: (.+), ([\d,]+)\. ([\d,]+) people like you so far$/.exec(text) ??
          [];
        return region ? { region, people: number(people), sum: number(sum), pause, at } : [];
      });
      return {
        steps,
        pauses: steps.reduce((sum, { pause }) => sum + pause, 0),
        end: told.at(-1).text,
        time: told.at(-1).at - steps[0]?.at,
      };
    };
    const page = await openPage(t, world.sites, { ...EXAMPLE, still: false, before: watch });
    await answered(page);
    const { steps, pauses, end, time } = await read(page);
    assert.equal(new Set(steps.map(({ region }) => region)).size, 9);
    steps.reduce((sum, step) => {
      assert.equal(sum + step.people, step.sum, step.region);
      return step.sum;
    }, 0);
    assert.equal(steps.at(-1).sum, value("example-people"));
    assert.equal(
      end,
      `One hospital alone has about ${Math.round(value("example-people") / value("desks"))} people like you, on average. Too few. Together ${facts["example-people"].text}.`,
    );
    assert.ok(pauses > 500 && pauses <= 1500, `the sum pauses for ${pauses} ms`);
    assert.ok(time < 5000, `the sum ran for ${Math.round(time)} ms`); // nothing here moves for longer, on a slow computer either

    await page.locator("#answer .next .btn").click();
    await answered(page);
    const second = await read(page);
    assert.ok(second.steps.length > 0 && second.pauses < pauses / 2, `the second sum pauses for ${second.pauses} ms`);
    assert.ok(!/Too few/.test(second.end), second.end);

    const quiet = await openPage(t, world.sites, { ...EXAMPLE, before: watch });
    await answered(quiet);
    assert.deepEqual((await read(quiet)).steps, []);
  });
}
