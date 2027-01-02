// Nothing moves by itself beside a text for more than five seconds, and it stays quiet until somebody
// does something on the page.

import assert from "node:assert/strict";
import test from "node:test";
import { offer } from "../helpers/offers.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { boxes, openPage, scene, titleOf } from "../helpers/window.mjs";
import { answered } from "./walk.mjs";

const HER = { sex: "woman", disability: "yes" };
const EXAMPLE = { kept: visitWith(["knee-kneel"], { taps: HER }), place: { scene: "answer", question: "knee-kneel" } };

/**
 * Remembers when the crowd paints, and how many frames the browser had by then. It begins every picture with its ground. Two
 * pictures belong to different movements when a second and several frames without one lie between them. In a second
 * without frames it was the computer that stood still.
 */
const watchPaints = (page) =>
  page.addInitScript(() => {
    window.paints = [];
    let frame = 0;
    requestAnimationFrame(function count() {
      frame += 1;
      requestAnimationFrame(count);
    });
    window.now = () => ({ at: performance.now(), frame });
    window.isStillAfter = (last, now) => now.at - last.at > 1000 && now.frame - last.frame > 5;
    const real = CanvasRenderingContext2D.prototype.fillRect;
    CanvasRenderingContext2D.prototype.fillRect = function (x, y, ...size) {
      if (x === 0 && y === 0 && this.canvas.isConnected) window.paints.push(window.now());
      return real.call(this, x, y, ...size);
    };
  });

/**
 * The stretches of time in which the crowd moved since the last call: { from, to, pictures }, in milliseconds. In the last picture of
 * each everybody is at rest, and a slow computer shows it late. So `to` is the one before it.
 */
const movements = (page) =>
  page.evaluate(() => {
    const spans = [];
    let last = null;
    for (const paint of window.paints.splice(0)) {
      if (last && !window.isStillAfter(last, paint)) {
        spans.at(-1).to = last.at;
        spans.at(-1).pictures += 1;
      } else spans.push({ from: paint.at, to: paint.at, pictures: 1 });
      last = paint;
    }
    return spans;
  });

/** How much of the crowd's picture is light. Those who do it wear light colours, the others are dark. */
const lightIn = (page) =>
  page.evaluate(() => {
    const people = document.querySelector("#stage canvas"),
      copy = new OffscreenCanvas(people.width, people.height).getContext("2d");
    copy.drawImage(people, 0, 0);
    const dots = copy.getImageData(0, 0, people.width, people.height).data;
    let light = 0;
    for (let i = 0; i < dots.length; i += 4) if (dots[i] > 200) light += 1;
    return light;
  });

/** Waits until nobody has moved for a second. */
const untilStill = (page) =>
  page.waitForFunction(() => window.paints.length > 0 && window.isStillAfter(window.paints.at(-1), window.now()));

/** Waits until the words of a scene have come. They take so many milliseconds at most, by the clock of their own movement: a slow computer may show it late. */
async function wordsAreThere(page, scene, most) {
  const ends = await page
    .locator(`#${scene}`)
    .evaluate((section) =>
      section.getAnimations({ subtree: true }).map(({ effect }) => effect.getComputedTiming().endTime),
    );
  assert.ok(
    ends.every((time) => time <= most),
    `they take ${ends} ms`,
  );
  await page.waitForFunction(
    (id) =>
      document
        .getElementById(id)
        .getAnimations({ subtree: true })
        .every(({ playState }) => playState !== "running"),
    scene,
  );
}

/** How well a colour can be read on another one, both as the browser says them. */
function contrast(...colours) {
  const [light, dark] = colours
    .map((colour) => {
      const [r, g, b] = colour
        .match(/[\d.]+/g)
        .map((part) => part / 255)
        .map((part) => (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    })
    .sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

export function movement(world) {
  test("a new scene can be reached at once, and at no moment do words stand on a ground they can't be read on", async (t) => {
    const kept = visitWith(["knee-kneel"]);
    kept.visit.taps = [];
    const page = await openPage(t, world.sites, { still: false, kept, place: { scene: "heard" } });
    await page.locator("#heard .foot .btn").first().waitFor();
    // A busy computer leaves out moments. So everything that moves is stopped here and set to one moment after the other.
    const { atOnce, moments } = await page.evaluate(() => {
      const find = (what) => document.querySelector(what),
        state = () => ({
          ground: getComputedStyle(document.body).backgroundColor,
          ink: getComputedStyle(find("#about h1")).color,
          old: find("#heard").checkVisibility() && Number(getComputedStyle(find("#heard")).opacity),
          seen: Number(getComputedStyle(find("#about h1")).opacity),
        });
      find("#heard .foot .btn").click();
      const atOnce = {
        hidden: find("#heard").hidden,
        inert: find("#heard").inert,
        focus: document.activeElement === find("#about h1"),
        words: find("#about h1").textContent,
      };
      const moving = document.getAnimations(),
        moments = [];
      for (const one of moving) one.pause();
      for (let at = 0; at <= 500; at += 10) {
        for (const one of moving) one.currentTime = at;
        moments.push({ at, ...state() });
      }
      for (const one of moving) one.play();
      return { atOnce, moments };
    });
    assert.deepEqual(atOnce, {
      hidden: true,
      inert: true,
      focus: true,
      words: "Can you kneel down and get up again now?",
    });
    assert.equal(moments[0].old, 1, "the old words are still there");
    assert.equal(moments[0].seen, 0, "the new ones aren't yet");
    assert.notEqual(moments[0].ground, moments.at(-1).ground, "the ground changes");
    for (const { at, ground, ink, seen, old } of moments) {
      if (seen > 0.5) assert.ok(contrast(ground, ink) >= 4.5, `after ${at} ms: ${ink} on ${ground}`);
      assert.ok(!(old > 0.3 && seen > 0.3), `after ${at} ms: two titles at once`);
    }
    assert.equal(moments.at(-1).seen, 1);
    await page.waitForFunction(() => !document.documentElement.classList.contains("turning"));
    assert.equal(
      await page.locator("#heard").evaluate((old) => old.inert || old.classList.contains("went")),
      false,
      "it can't come back",
    );
  });

  test("a new scene is seen from its top, also when the guide's bar rises over a button of the one that goes", async (t) => {
    const page = await openPage(t, world.sites, {
      still: false,
      kept: visitWith([], { off: true }),
      width: 1366,
      height: 768,
    });
    const rises = await page.evaluate(() => {
      const bar = document.getElementById("guide"),
        send = document.querySelector("#arrive [type=submit]");
      window.met = false; // whether the bar stood over that button while it could still be seen
      new ResizeObserver(() => {
        const at = send.getBoundingClientRect();
        window.met ||= at.height > 0 && at.bottom > bar.getBoundingClientRect().top;
      }).observe(bar);
      return send.getBoundingClientRect().bottom;
    });
    await page.locator("#say").fill("I live alone. I want to kneel among my tulips again. Is a new knee right for me?");
    await page.keyboard.press("Enter");
    await scene(page, "heard");
    await page.waitForFunction(() => !document.documentElement.classList.contains("turning"));
    await page.waitForTimeout(300);
    assert.equal(await page.evaluate(() => window.met), true, `the button ended at ${rises}`);
    assert.equal(await page.evaluate(() => scrollY), 0);
    const [title] = await boxes(page, "#heard h1");
    assert.ok(title.top > 0, String(title.top));
  });

  test("the chosen answer looks chosen before the next question comes", async (t) => {
    const kept = visitWith(["hip-socks"]);
    kept.visit.taps = [];
    const page = await openPage(t, world.sites, { still: false, kept, place: { scene: "about" } });
    await page.locator("#about .ballot button").first().waitFor();
    assert.deepEqual(
      await page.evaluate(() => {
        const [first, ...others] = document.querySelectorAll("#about .ballot button");
        first.click();
        return [first, ...others]
          .map((one) => one.getAttribute("aria-pressed"))
          .join(" ")
          .replace(/( false)+$/, " and no other");
      }),
      "true and no other",
    );
    await page.waitForFunction(() => document.querySelector("#about .nth").textContent === "2 of 3");
  });

  test("who reads what is typed is said with the first picture, and the line does not change", async (t) => {
    for (const [kept, words] of [
      [undefined, "In any language. An AI reads it. We keep nothing."],
      [visitWith([], { off: true }), "No AI here: the page goes by words it knows. What you type stays here."],
    ]) {
      const page = await openPage(t, world.sites, {
        kept,
        before: (page) =>
          page.addInitScript(() => {
            window.lines = new Set();
            requestAnimationFrame(function look() {
              const line = document.getElementById("say-help");
              if (line) window.lines.add(line.innerText);
              requestAnimationFrame(look);
            });
          }),
      });
      await page.waitForTimeout(1500);
      assert.deepEqual(await page.evaluate(() => [...window.lines]), [words]);
      await page.close();
    }
  });

  test("the number is there first, and what became of the others within a second", async (t) => {
    const page = await openPage(t, world.sites, { ...EXAMPLE, still: false });
    await answered(page);
    // Read in the moment of the click: on a busy computer the number could be there already, and its movement gone.
    const parts = await page.evaluate(() => {
      [...document.querySelectorAll("#answer .switch button")].at(-1).click();
      return document
        .getElementById("answer")
        .getAnimations({ subtree: true })
        .filter(
          ({ effect }) =>
            effect.target.closest(".result") && effect.getKeyframes().some(({ opacity }) => opacity === "0"),
        )
        .map(({ effect }) => ({ words: effect.target.textContent.trim(), ends: effect.getComputedTiming().endTime }))
        .sort((a, b) => a.ends - b.ends);
    });
    assert.match(parts[0].words, /^\d+$/);
    assert.match(parts[1].words, /if you count/);
    assert.match(parts.at(-1).words, /could not/);
    assert.ok(parts.at(-1).ends <= 1000);
    await wordsAreThere(page, "answer", 1000);
    assert.equal(await page.locator("#answer .figure").count(), 1);
  });

  test("people come in within five seconds, then stand still until somebody does something", async (t) => {
    const page = await openPage(t, world.sites, { still: false, before: watchPaints });
    await untilStill(page);
    await page.waitForTimeout(7000);
    const comingIn = await movements(page),
      [{ from, pictures }, ...rest] = comingIn;
    // A quick computer shows a hundred pictures of it. One that shows ten may come to the last of them only after a pause.
    const isTheEnd = pictures < 40 && rest.length === 1 && (rest[0].pictures === 1 || rest[0].to - from <= 5000);
    assert.ok(rest.length === 0 || isTheEnd, `they moved again without a reason: ${JSON.stringify(comingIn)}`);
    assert.ok(comingIn[0].to - comingIn[0].from > 1000, "nobody came in");
    assert.ok(
      comingIn[0].to - comingIn[0].from <= 5000,
      `they moved for ${Math.round(comingIn[0].to - comingIn[0].from)} ms`,
    );

    await page.mouse.click(720, 4); // as far from all of them as one can: whoever stands nearer looks up
    await page.waitForTimeout(2000);
    assert.deepEqual(await movements(page), []);
    await page.mouse.click(250, 700); // they look up, and one of them waves
    await untilStill(page);
    await page.waitForTimeout(5000);
    const after = await movements(page);
    assert.ok(after.length > 0, "nobody looked up");
    assert.ok(after.at(-1).to - after[0].from <= 5000);
  });

  test("people turn to the box in which somebody writes, and to a finger, and the page stays where it is", async (t) => {
    const page = await openPage(t, world.sites, {
      width: 390,
      height: 844,
      hasTouch: true,
      still: false,
      before: watchPaints,
    });
    await untilStill(page);
    await movements(page);
    const crowd = await page.locator("#arrive .stand").boundingBox();
    for (const act of [
      () => page.locator("#say").pressSequentially("My"),
      // Beside the example, which is a link.
      () => page.touchscreen.tap(crowd.x + 12, crowd.y + crowd.height / 2),
    ]) {
      await act();
      const at = await page.evaluate(() => scrollY);
      await page.waitForTimeout(5000);
      const seen = await movements(page);
      assert.ok(seen.length > 0 && seen.at(-1).to - seen[0].from <= 5000, JSON.stringify(seen));
      assert.equal(await page.evaluate(() => scrollY), at);
    }
  });

  test("people play the wish that somebody writes, and stop when the words go. None of it leaves the page or moves it", async (t) => {
    for (const [width, height] of [
      [1440, 900],
      [390, 844],
    ]) {
      const page = await openPage(t, world.sites, {
          width,
          height,
          hasTouch: width < 500,
          still: false,
          kept: visitWith([], { off: true }),
          before: watchPaints,
        }),
        box = page.locator("#say");
      await page.waitForTimeout(6000);
      await box.fill("I"); // what reads the words comes with the first letter
      await page.waitForTimeout(4000);
      await movements(page);
      const asked = [],
        at = await page.evaluate(() => scrollY);
      page.on("request", (request) => asked.push(request.url()));
      const look = () => page.locator("#stage canvas").evaluate((canvas) => canvas.toDataURL());
      const before = await look();
      await box.fill("I want to climb my stairs again");
      await page.waitForTimeout(4500);
      const seen = await movements(page),
        playing = await look();
      assert.ok(seen.length > 0 && seen.at(-1).to - seen[0].from <= 5000, `${width}: ${JSON.stringify(seen)}`);
      assert.notEqual(playing, before, `nobody plays at ${width}`);
      await box.fill("");
      await page.waitForTimeout(4500);
      assert.equal(await look(), before, `they go on at ${width}`);
      assert.deepEqual([asked, await page.evaluate(() => scrollY)], [[], at]);
      await page.close();
    }
  });

  test("with less movement asked for, people are simply there", async (t) => {
    const page = await openPage(t, world.sites, { before: watchPaints });
    await page.waitForTimeout(3000);
    for (const { from, to } of await movements(page))
      assert.ok(to - from < 1500, `they moved for ${Math.round(to - from)} ms`);
    await page.mouse.click(250, 700);
    await page.mouse.move(400, 650);
    await page.waitForTimeout(3000);
    assert.deepEqual(await movements(page), []);
  });

  // A key or a tap starts a frame in which nobody moves, and the new picture must not get lost in it.
  test("with less movement asked for, the crowd still shows what the number says", async (t) => {
    const page = await openPage(t, world.sites, EXAMPLE);
    await answered(page);
    const everyone = page.locator("#answer .switch button").last(),
      mine = page.locator("#answer .switch button").first();
    const settledLight = async () => {
      await page.waitForTimeout(500);
      return lightIn(page);
    };
    const few = await settledLight();
    await everyone.focus();
    await page.keyboard.press("Enter");
    const many = await settledLight();
    assert.ok(few > 0 && many > 1.5 * few, `${few} light points for the smaller number, ${many} for the larger one`);
    await mine.click();
    assert.equal(await settledLight(), few);
    await everyone.click();
    assert.equal(await settledLight(), many);
  });

  test("with less movement asked for, people like the visitor step forward all the same", async (t) => {
    const kept = visitWith(["knee-kneel"]);
    kept.visit.taps = [];
    const page = await openPage(t, world.sites, { kept, place: { scene: "about", question: "knee-kneel" } });
    const answer = page.getByRole("button", { name: "No, not at all" });
    await answer.waitFor();
    await page.waitForTimeout(500);
    const nobody = await lightIn(page);
    await answer.focus();
    await page.keyboard.press("Enter");
    await page.waitForTimeout(400);
    assert.ok((await lightIn(page)) > nobody + 1000, "nobody has stepped forward");
  });

  test("whoever switches between people like them and everyone need not wait, and nothing else moves", async (t) => {
    for (const [width, height] of [
      [1440, 900],
      [390, 844],
    ]) {
      const page = await openPage(t, world.sites, {
        ...EXAMPLE,
        kept: visitWith(["knee-kneel"], { taps: HER, told: [] }),
        width,
        height,
        still: false,
        before: watchPaints,
      });
      await answered(page);
      await offer(page).waitFor(); // it takes room from the page, and on a phone the switch may be half behind it
      await page.locator("#answer .switch").scrollIntoViewIfNeeded();
      await untilStill(page);
      const places = () => Promise.all(["#answer .switch", "#answer .stand"].map((part) => boxes(page, part)));
      const before = await places(),
        title = await titleOf(page);
      for (const button of [
        page.locator("#answer .switch button").last(),
        page.locator("#answer .switch button").first(),
      ]) {
        await page.evaluate(() => {
          window.paints.length = 0;
        });
        await button.click();
        await untilStill(page);
        const [{ from, to }] = await movements(page);
        assert.ok(to - from <= 3000, `they moved for ${Math.round(to - from)} ms at ${width} by ${height}`);
        assert.deepEqual(await places(), before);
      }
      assert.equal(await titleOf(page), title);
      await page.close();
    }
  });

  test("when an offer of the guide takes room from people who still kneel down, nobody gets up for it", async (t) => {
    for (const [width, height] of [
      [1440, 900],
      [390, 844],
    ]) {
      const page = await openPage(t, world.sites, {
        ...EXAMPLE,
        kept: visitWith(["knee-kneel"], { taps: HER, told: [] }),
        width,
        height,
        still: false,
        before: watchPaints,
      });
      await answered(page);
      await page.evaluate(() => {
        window.paints.length = 0;
      });
      await offer(page).waitFor();
      await untilStill(page);
      const [{ from, to }, ...more] = await movements(page);
      assert.ok(
        to - from <= 5000 && more.length === 0,
        `they moved for ${Math.round(to - from)} ms at ${width} by ${height}, and ${more.length} more times`,
      );
      await page.close();
    }
  });

  test("while people walk to a new place, the answers above it stay clear", async (t) => {
    const kept = visitWith(["hip-socks"]);
    kept.visit.taps = [];
    const page = await openPage(t, world.sites, {
      width: 390,
      height: 844,
      still: false,
      kept,
      place: { scene: "about" },
      before: watchPaints,
    });
    const answers = page.locator("#about .ballot");
    for (const nth of ["2 of 3", "3 of 3"]) {
      await untilStill(page);
      await answers.locator("button").first().click();
      await page.waitForFunction((nth) => document.querySelector("#about .nth").textContent === nth, nth);
      await wordsAreThere(page, "about", 500);
      const looks = [];
      for (let i = 0; i < 4; i += 1) {
        looks.push(await answers.screenshot());
        await page.waitForTimeout(250);
      }
      await untilStill(page);
      const last = await answers.screenshot();
      looks.forEach((look, i) => assert.ok(look.equals(last), `question ${nth}, picture ${i + 1}`));
    }
  });

  test("the line that says who is working stops moving too", async (t) => {
    const words = "Please never answer me";
    let letGo;
    world.sites.model.when(
      words,
      () =>
        new Promise((resolve) => {
          letGo = resolve;
        }),
    );
    const page = await openPage(t, world.sites, { still: false });
    await page.getByRole("button", { name: "My knee", exact: true }).click();
    await page.locator("#guide-box").fill(words);
    await page.keyboard.press("Enter");
    await page.locator("#guide .along").waitFor();
    // It begins anew when the next one starts to work. So this judges how long one run is, and then waits for the last.
    const runs = await page
      .locator("#guide")
      .evaluate((bar) => bar.getAnimations({ subtree: true }).map(({ effect }) => effect.getComputedTiming().endTime));
    assert.ok(runs.length > 0 && Math.max(...runs) <= 5000, `it runs for ${runs} ms`);
    await page.waitForFunction(() =>
      document
        .getElementById("guide")
        .getAnimations({ subtree: true })
        .every(({ playState }) => playState !== "running"),
    );
    letGo({ text: "" });
  });
}
