// The moving crowd in a real browser: every call, also while the last one is still moving, and no work
// when nothing happens.
import assert from "node:assert/strict";
import { cp, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { headersFile } from "../../tools/headers.mjs";
import { inRoot } from "../../tools/files.mjs";
import { addressOf, serveSite } from "../../tools/serve.mjs";
import { SCENES } from "../../shared/crowd/scenes.js";
import { openChrome } from "../chrome.mjs";
import { serveDemo } from "./demo.mjs";

const browser = await openChrome().catch(() => null);
const skip = browser ? false : "needs Google Chrome";
let site, server;

before(async () => {
  if (skip) return;
  site = await mkdtemp(path.join(tmpdir(), "crowd-page-"));
  await cp(inRoot("shared", "crowd"), path.join(site, "crowd"), { recursive: true });
  await cp(inRoot("tests", "crowd", "lights.mjs"), path.join(site, "crowd", "lights.js"));
  await writeFile(path.join(site, "index.html"), '<!doctype html><title>Crowd</title><style>body{margin:0}#stage{height:100vh}</style><div id="stage"></div>');
  server = await serveSite(site, 0, { headers: headersFile() }); // with the security policy of the real site
});

after(async () => {
  await browser?.close();
  server?.closeAllConnections(); server?.close();
  if (site) await rm(site, { recursive: true });
});

/** A page with `crowd` on it. Anything that goes wrong in the page fails the test. */
async function open(t, { width = 1440, height = 900, still = false, options = "" } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: still ? "reduce" : "no-preference" }), page = await context.newPage(), wrong = [];
  page.on("pageerror", (error) => wrong.push(error.message));
  page.on("console", (message) => { if (message.type() === "error" && !/favicon|404/.test(message.text())) wrong.push(message.text()); });
  t.after(async () => { await context.close(); assert.deepEqual(wrong, []); });
  await page.goto(addressOf(server));
  await page.evaluate(`(async () => {
    const [{ Crowd }, { SCENES }, { lights }] = await Promise.all(["crowd", "scenes", "lights"].map((name) => import("/crowd/" + name + ".js")));
    window.frames = 0;
    const next = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (work) => next((now) => { frames++; work(now); });
    await new Promise((onReady) => { window.crowd = new Crowd(stage, { onReady${options} }); });
    /** How many people are in their own colours, by looking at the SVG of what is on stage. */
    window.inColour = () => lights(crowd.toSVG({ width: 700, height: 160 }), Object.values(SCENES).find(({ ground, quiet }) => ground === crowd.palette.ground && quiet === crowd.palette.quiet)).own;
  })()`);
  return page;
}

test("people walk in, kneel down, step forward and gather, and each call says when it is done", { skip, timeout: 60_000 }, async (t) => {
  const page = await open(t);
  const { shown, coloured, gathered, times } = await page.evaluate(async () => {
    const times = [], timed = async (work) => { const begun = performance.now(); await work(); times.push(performance.now() - begun); };
    await timed(() => crowd.scene("kneel", { joint: "knee" }));
    await timed(() => crowd.show({ counted: 13 }));
    const shown = inColour();
    await timed(() => crowd.among({ like: 42 }));
    const coloured = inColour();
    await timed(() => crowd.gather());
    return { shown, coloured, gathered: inColour(), times };
  });
  assert.deepEqual([shown, coloured, gathered], [13, 42, 100]);
  for (const time of times) assert.ok(time > 300 && time < 7000, `${times.map(Math.round)} ms`);
});

test("a new call may come at any moment, and the last one wins", { skip, timeout: 60_000 }, async (t) => {
  const page = await open(t);
  const { early, after } = await page.evaluate(async () => {
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)), early = [];
    const call = (name, work) => { const begun = performance.now(); work().then(() => early.push([name, performance.now() - begun])); };
    call("scene", () => crowd.scene("shop")); await wait(120);
    call("known", () => crowd.known(0.4)); await wait(90);
    call("show 30", () => crowd.show({ counted: 30, partly: 41 })); await wait(400);
    call("among 97", () => crowd.among({ like: 97 })); await wait(50);
    call("among 1", () => crowd.among({ like: 1 })); await wait(250);
    call("gather", () => crowd.gather()); await wait(300);
    call("cheer", () => crowd.scene("cheer")); await wait(30);
    await crowd.show({ counted: 57 });
    return { early, after: inColour() };
  });
  assert.equal(after, 57);
  assert.deepEqual(early.map(([name]) => name), ["scene", "known", "show 30", "among 97", "among 1", "gather", "cheer"]);
  for (const [name, time] of early) assert.ok(time < 1200, `${name} let go after ${Math.round(time)} ms`);
});

test("odd numbers and sizes do no harm", { skip, timeout: 60_000 }, async (t) => {
  const page = await open(t, { width: 360, height: 300, still: true });
  const seen = await page.evaluate(async () => {
    const seen = [];
    for (const counted of [-5, 0, 0.4, 12.6, 100, 250, NaN, "7", undefined]) { await crowd.scene("windows"); await crowd.show({ counted }); seen.push(inColour()); }
    crowd.area({ top: 5000 }); await crowd.show({ counted: 3 }); crowd.area(); crowd.known(7); crowd.point(500); crowd.point(-1); crowd.point("x");
    stage.style.height = "0"; await new Promise((resolve) => setTimeout(resolve, 60)); await crowd.show({ counted: 5 }); stage.style.height = "";
    await crowd.among({ like: 0 }); await crowd.gather(); await crowd.gather();
    return seen;
  });
  assert.deepEqual(seen, [0, 0, 0, 13, 100, 100, 0, 7, 0]);
  const message = await page.evaluate(() => { try { crowd.scene("swim"); return ""; } catch (error) { return error.message; } });
  assert.match(message, /^There is no scene "swim"\. There are: arrive, /);
});

test("before it has a size nothing fails, and finish() does not wait to be told the size", { skip, timeout: 60_000 }, async (t) => {
  const page = await open(t);
  const seen = await page.evaluate(async () => {
    const { Crowd } = await import("/crowd/crowd.js"), wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const place = document.createElement("div"); place.style.cssText = "position: fixed; inset: 0; display: none"; document.body.append(place);
    const early = new Crowd(place);
    early.area({ top: 300 }); await early.scene("kneel"); early.known(1); early.finish(); early.point(3); await early.among({ like: 10, sex: "woman" }); await early.gather(); early.at(5, 5); early.point(null); early.resume();
    await wait(80);
    // An answer may be opened in a tab behind others. There the browser tells no sizes and shows no frames.
    place.style.display = "block"; early.show({ counted: 12, partly: 30 }); early.finish();
    const seen = [850, 700, 400].map((y) => { const groups = new Set(); for (let x = 0; x < 1440; x += 10) groups.add(early.at(x, y)?.group); return [...groups].filter(Boolean).sort().join(" and "); });
    early.destroy(); place.remove();
    return seen;
  });
  assert.deepEqual(seen, ["counted and partly", "others and partly", "others"], "in front, in the middle and at the back");
});

test("a middle group comes and goes with its number, and odd numbers do no harm", { skip, timeout: 60_000 }, async (t) => {
  const page = await open(t, { still: true });
  const cases = [[12, 30, [12, 30, 58]], [30, 41, [30, 41, 29]], [12, undefined, [12, 0, 88]], [80, 60, [80, 20, 0]], [100, 5, [100, 0, 0]], [0, 100, [0, 100, 0]], [12, -5, [12, 0, 88]], [12, NaN, [12, 0, 88]], ["12", "30", [12, 30, 58]]];
  const said = await page.evaluate(async (cases) => {
    const said = [];
    await crowd.scene("kneel");
    for (const [counted, partly] of cases) {
      await crowd.show({ counted, partly });
      const [, first, more, rest] = crowd.toSVG({ width: 700, height: 160 }).match(/aria-label="A hundred people\. (\d+) [^.]+\. (?:(\d+) more [^.]+\. )?(\d+) /);
      said.push([Number(first), Number(more ?? 0), Number(rest)]);
    }
    return said;
  }, cases);
  assert.deepEqual(said, cases.map(([, , wanted]) => wanted));
});

test("pointing finds the person under the pointer", { skip }, async (t) => {
  const page = await open(t, { still: true });
  const found = await page.evaluate(async () => {
    crowd.area({ top: 420 }); await crowd.scene("hands"); await crowd.show({ counted: 30 });
    const along = () => { // the knees of the front row, from left to right
      const row = [];
      for (let x = 0; x < 1440; x += 6) { const one = crowd.at(x, 850); if (one && row.at(-1)?.place !== one.place) row.push(one); }
      return row;
    };
    const row = along(), above = crowd.at(700, 20);
    crowd.point(4);
    await crowd.show({ counted: 10, partly: 8 }); const groups = along().map(({ group }) => group);
    await crowd.known(0.5); const asked = along().map(({ group }) => group);
    return { places: row.map(({ place }) => place), group: [...new Set(row.map(({ group }) => group))], above, groups, asked };
  });
  assert.deepEqual(found.places, [...Array(25).keys()]);
  assert.deepEqual(found.group, ["counted"]);
  assert.equal(found.above, null);
  assert.deepEqual(found.groups, [...Array(10).fill("counted"), ...Array(8).fill("partly"), ...Array(7).fill("others")]);
  assert.ok(found.asked.length >= 25 && found.asked.every((group) => group === null), "nobody belongs to a group while nothing is shown");
});

test("people who stand about leave a gap at once when they are asked to, and hurry to close it when they may walk", { skip, timeout: 60_000 }, async (t) => {
  const page = await open(t);
  const { apart, half, time, together, cut } = await page.evaluate(async () => {
    /** So many of the places between 500 and 940 have somebody at the height of the front row's knees. */
    const inside = () => { let n = 0; for (let x = 510; x < 940; x += 10) if (crowd.at(x, 850)) n++; return n; };
    const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
    crowd.area({ top: 420 }); crowd.finish();
    crowd.area({ top: 420, from: 500, to: 940 }, { now: true }); await frame(); await frame();
    const apart = inside(), begun = performance.now();
    crowd.area({ top: 420 }, { walk: true }); const done = crowd.scene("arrive");
    await new Promise((resolve) => setTimeout(resolve, 500)); const half = inside();
    await done; const time = performance.now() - begun, together = inside();
    crowd.area({ top: 420, from: 500, to: 940 }); crowd.finish(); crowd.area({ top: 420 }, { now: true }); await frame(); await frame();
    return { apart, half, time, together, cut: inside() };
  });
  assert.equal(apart, 0);
  assert.ok(together > 25 && cut === together, `${together} and ${cut} places are taken again`);
  assert.ok(half < together, "nobody jumps");
  assert.ok(time > 400 && time < 2000, `${Math.round(time)} ms`);
});

test("a number is there as soon when the place changes meanwhile, and whoever waits for it is told in the end", { skip, timeout: 60_000 }, async (t) => {
  const page = await open(t);
  const [first, again, plain] = await page.evaluate(async () => {
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)), times = [];
    crowd.area({ top: 420 }); crowd.scene("kneel"); crowd.known(1); crowd.finish();
    for (const [counted, partly, after] of [[12, 30, 1500], [30, 41, 100], [12, 30]]) { // the guide begins to speak, the headline gets one more line, nothing happens
      const begun = performance.now(), done = crowd.show({ counted, partly });
      if (after) { await wait(after); crowd.area({ top: 420 + after / 20 }); }
      await done; times.push(Math.round(performance.now() - begun));
    }
    return times;
  });
  assert.ok(first > 2500 && first < 5000, `the first number took ${first} ms`);
  assert.ok(again > 1500 && again < 3000 && plain > 1500 && plain < 3000, `another one took ${again} ms with a new place, ${plain} ms without`);
});

test("when a scroll bar goes while people close a gap, they go on walking", { skip, timeout: 60_000 }, async (t) => {
  for (const late of [0, 300]) { // the crowd gets wider just when they are to set off, or when they are on their way
    const page = await open(t, { width: 900, height: 600 });
    const { before, way, rest } = await page.evaluate(async (late) => {
      const frame = () => new Promise((resolve) => requestAnimationFrame(resolve)), wide = (w) => { stage.style.width = `${w}px`; };
      /** The widest stretch without anybody at the height of the front row's knees, in pixels. */
      const gap = () => { let widest = 0, free = 0; for (let x = 10; x < 880; x += 6) widest = Math.max(widest, free = crowd.at(x, 560) ? 0 : free + 6); return widest; };
      wide(885); crowd.area({ top: 300, from: 300, to: 620 }); crowd.finish(); await frame(); await frame();
      const before = gap(), way = [[0, before]], begun = performance.now();
      crowd.area({ top: 300 }, { walk: true });
      for (let now = 0, wider = false; now < 2400;) {
        if (!wider && now >= late) { wide(900); wider = true; }
        await frame(); now = performance.now() - begun; way.push([now, gap()]);
      }
      crowd.finish();
      return { before, way, rest: gap() };
    }, late);
    assert.ok(before > 250 && rest < 60, `a gap of ${before}, then of ${rest}`);
    way.reduce(([then, old], [now, wide]) => { assert.ok(old - wide < 60 + (now - then), `wider after ${late} ms: a gap of ${old} at ${Math.round(then)} ms, of ${wide} at ${Math.round(now)} ms`); return [now, wide]; });
    const shut = way.find(([, wide]) => wide <= rest + 12)[0];
    assert.ok(shut > 500 && shut < 2000, `wider after ${late} ms: closed after ${Math.round(shut)} ms`);
  }
});

/**
 * A page that is longer than the screen has the crowd on it, with a gap for a question, and somebody has
 * scrolled down a little. Then other words come: the page moves the stage, lets the crowd close the gap
 * down from `top`, and scrolls up, all at once. A browser tells everybody about that before or after the
 * next frame; with `told` it is before it. Returns how far down the screen the first head is seen, before
 * that and in every frame after it, and how many frames show two pictures.
 */
const send = (page, top, told = false) => page.evaluate(async ([top, told]) => {
  const canvas = stage.querySelector("canvas"), frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
  const ground = crowd.palette.ground.match(/[0-9A-F]{2}/gi).map((part) => parseInt(part, 16));
  const head = () => {
    const { data } = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < data.length; i += 4) if (ground.some((part, at) => Math.abs(data[i + at] - part) > 20)) return Math.floor(i / 4 / canvas.width) + stage.getBoundingClientRect().top;
    return Infinity;
  };
  document.body.style.height = "2400px"; stage.style.cssText = "position:absolute;left:0;right:0;top:-60px";
  crowd.area({ top: 300, from: 300, to: 620 }); crowd.finish(); scrollTo(0, 40); await frame(); await frame();
  const before = head(), heads = [], begun = performance.now(); let double = 0;
  crowd.scene("arrive"); stage.style.top = "-20px"; crowd.area({ top }, { walk: true }); scrollTo(0, 0); if (told) dispatchEvent(new Event("scroll"));
  do { await frame(); heads.push([performance.now() - begun, head()]); double += stage.childElementCount - 1; } while (performance.now() - begun < 1800);
  crowd.finish();
  return { before, heads, double, rest: head(), limit: top - 20 };
}, [top, told]);

test("when the page moves the stage and scrolls while people close a gap, nobody jumps", { skip, timeout: 60_000 }, async (t) => {
  for (const told of [false, true]) {
    const page = await open(t, { width: 900, height: 600 }), { before, heads, double, rest } = await send(page, 330, told);
    assert.ok(Math.abs(heads[0][1] - before) <= 1, `the first head was at ${before}, then at ${heads[0][1]}`);
    assert.ok(rest - before > 60, `they have a way to go: from ${before} to ${rest}`);
    heads.reduce(([, old], [now, head]) => { assert.ok(head >= old - 3 && head <= rest + 3, `${Math.round(now)} ms: from ${old} to ${head}`); return [now, head]; });
    assert.ok(Math.abs(heads.at(-1)[1] - rest) <= 1 && double === 0, `at the end at ${heads.at(-1)[1]}, not at ${rest}; ${double} frames with two pictures`);
  }
});

test("nobody is behind words for longer than a glance when these come where people were", { skip, timeout: 60_000 }, async (t) => {
  const page = await open(t, { width: 900, height: 600 }), { before, heads, rest, limit } = await send(page, 450);
  assert.ok(Math.abs(heads[0][1] - before) <= 1 && before < limit - 100, `the first head was at ${before}, then at ${heads[0][1]}`);
  for (const [now, head] of heads) if (now - heads[0][0] > 260) assert.ok(head >= limit - 26, `${Math.round(now)} ms: a head at ${head}, words to ${limit}`);
  assert.ok(Math.abs(heads.at(-1)[1] - rest) <= 1);
});

test("with reduced motion a gap is closed in the same frame", { skip }, async (t) => {
  const page = await open(t, { width: 900, height: 600, still: true }), { heads, rest, double } = await send(page, 330);
  assert.ok(heads.every(([, head]) => Math.abs(head - rest) <= 1) && double === 0, `${heads[0]} and ${rest}, ${double} frames with two pictures`);
});

test("a question with poses of its own shows them in the crowd too", { skip }, async (t) => {
  const page = await open(t, { still: true });
  const [scene, own] = await page.evaluate(async () => {
    const says = async (question) => { await crowd.scene("ease", { joint: "hip", question }); await crowd.show({ counted: 92 }); return crowd.toSVG({ width: 700, height: 160 }); };
    return [await says("hip-pain"), await says("hip-sudden")];
  });
  assert.match(scene, /92 rest at ease in deck chairs/);
  assert.match(own, /92 sit at ease in armchairs with the newspaper/);
});

test("with reduced motion nobody walks: the pictures change with a short fade", { skip }, async (t) => {
  const page = await open(t, { still: true });
  const { time, old, left, count } = await page.evaluate(async () => {
    const begun = performance.now(), done = crowd.scene("kneel"), old = stage.querySelectorAll("canvas").length;
    await done; await crowd.show({ counted: 13 });
    const time = performance.now() - begun, left = stage.querySelectorAll("canvas").length;
    await new Promise((resolve) => setTimeout(resolve, 300));
    frames = 0; await new Promise((resolve) => setTimeout(resolve, 5500));
    return { time, old, left, count: frames };
  });
  assert.equal(old, 2); assert.equal(left, 1);
  assert.ok(time < 1200, `${Math.round(time)} ms`);
  assert.equal(count, 0, "nothing is drawn while nothing changes");
});

test("with reduced motion a new picture also comes when a frame is already waiting, or after a pause", { skip }, async (t) => {
  const page = await open(t, { still: true });
  const old = await page.evaluate(async () => {
    const canvas = stage.querySelector("canvas"), old = [];
    await crowd.scene("kneel");
    for (const [when, first] of [["a frame was waiting", () => crowd.resume()], ["paused", () => crowd.pause()]]) {
      await new Promise((resolve) => setTimeout(resolve, 300));
      const before = canvas.toDataURL();
      first();
      const done = crowd.show({ counted: old.length + (when === "paused" ? 30 : 12), partly: 30 });
      crowd.resume(); await done;
      if (canvas.toDataURL() === before) old.push(when);
    }
    return old;
  });
  assert.deepEqual(old, [], "the old picture stays when");
});

/** Counts frames: `during(ms)` in the page is how many there were in so much time, and `wait` only waits. */
const countFrames = (page) => page.evaluate(() => {
  window.wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  window.during = async (ms) => { frames = 0; await wait(ms); return frames; };
});

test("small gestures end within five seconds of the call, and a crowd at rest draws nothing at all", { skip, timeout: 60_000 }, async (t) => {
  const page = await open(t, { options: ", slow: false" }); // on a slow device, such as a busy test computer, people make none
  await countFrames(page);
  const { settled, small, rest } = await page.evaluate(async () => {
    await crowd.scene("kneel");
    const begun = performance.now();
    await crowd.show({ counted: 13 });
    const settled = performance.now() - begun, small = await during(5000 - settled);
    await wait(150); // the pictures of those who moved are made
    return { settled, small, rest: await during(8000) };
  });
  assert.ok(settled < 4000 && small > 10, `${small} frames after ${Math.round(settled)} ms`);
  assert.equal(rest, 0);
});

test("heads near a point turn to it and away again, a wave answers a finger, and in between nobody draws a frame", { skip, timeout: 60_000 }, async (t) => {
  const page = await open(t, { options: ", slow: false" }); // on a slow device, such as a busy test computer, people make none
  await countFrames(page);
  const seen = await page.evaluate(async () => {
    const canvas = stage.querySelector("canvas"), look = () => canvas.toDataURL();
    await crowd.scene("kneel"); await crowd.show({ counted: 13 }); await wait(5200);
    const before = look(), out = {};
    crowd.attend(700, 60, { reach: 5 }); out.far = await during(300);
    crowd.attend(700, 700); out.turning = await during(900); out.turned = look() !== before;
    out.held = await during(250);
    await wait(2600); out.back = look() === before; out.after = await during(3000);
    crowd.greet(700, 700); out.greeting = await during(2600);
    await wait(1500); out.again = look() === before; out.end = await during(3000);
    crowd.stir(); out.stirring = await during(2600); await wait(400);
    crowd.pause(); crowd.attend(700, 700); crowd.greet(700, 700); crowd.stir(); out.paused = await during(500); crowd.resume(); await wait(100);
    stage.style.marginTop = "300vh"; await wait(500); crowd.attend(700, 700); crowd.stir(); out.away = await during(500);
    return out;
  });
  const said = JSON.stringify(seen);
  assert.ok(seen.turning > 10 && seen.turned && seen.greeting > 40 && seen.stirring > 40, said);
  assert.ok(seen.held <= 2, `a head that looks somewhere needs no frames: ${said}`);
  assert.ok(seen.back && seen.again, `everybody stands as before: ${said}`);
  assert.deepEqual([seen.far, seen.after, seen.end, seen.paused, seen.away], [0, 0, 0, 0, 0], said);
});

test("a few people near a point play a wish, go on with it when another one comes, and stand as before when it goes", { skip, timeout: 60_000 }, async (t) => {
  const page = await open(t, { options: ", slow: false" }); // on a slow device, such as a busy test computer, people make none
  await countFrames(page);
  const seen = await page.evaluate(async () => {
    const canvas = stage.querySelector("canvas"), look = () => canvas.toDataURL(), out = {};
    await wait(6000);
    const before = look();
    crowd.play(["kneel"], 700, 600); out.kneeling = await during(4000);
    const one = look(); out.kneel = one !== before;
    crowd.play(["kneel"], 700, 600); out.same = await during(500);
    crowd.play(["kneel", "stairs"], 700, 600); await wait(4000); out.both = look() !== one;
    out.rest = await during(1500);
    crowd.play([], 700, 600); await wait(4000); out.back = look() === before;
    await crowd.scene("kneel"); crowd.play(["walk"], 700, 600); await wait(3000); out.later = await during(300);
    return out;
  });
  assert.ok(seen.kneeling > 20 && seen.kneel && seen.both && seen.back, JSON.stringify(seen));
  assert.deepEqual([seen.same, seen.rest, seen.later], [0, 0, 0], JSON.stringify(seen));
});

test("nobody makes a small gesture with less movement asked for, on a slow device, or where a page wants none", { skip, timeout: 60_000 }, async (t) => {
  for (const { still = false, options = "" } of [{ still: true }, { options: ", slow: true" }, { options: ", lively: false" }]) {
    const page = await open(t, { still, options });
    await countFrames(page);
    const moved = await page.evaluate(async () => {
      await crowd.scene("kneel"); await crowd.show({ counted: 13 }); await wait(1500);
      const rest = await during(3000);
      crowd.attend(700, 700); crowd.greet(700, 700); crowd.stir();
      return [rest, await during(1500)];
    });
    assert.deepEqual(moved, [0, 0], `${still} ${options}`);
  }
});

test("the canvas follows the size of its place, and goes away with destroy", { skip }, async (t) => {
  const page = await open(t, { width: 390, height: 844 });
  const seen = await page.evaluate(async () => {
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)), canvas = stage.querySelector("canvas"), sizes = [[canvas.width, canvas.height]];
    crowd.finish();
    stage.style.width = "300px"; stage.style.height = "500px"; await wait(100); sizes.push([canvas.width, canvas.height]);
    // A scroll bar goes and comes back at once. The browser says nothing about that, because the size is the old one again.
    for (const measured of [() => crowd.finish(), () => { crowd.area({ top: 90 }, { walk: true }); crowd.finish(); }]) {
      stage.style.width = "315px"; measured(); stage.style.width = "300px"; await wait(100); sizes.push([canvas.width, canvas.height]);
    }
    crowd.destroy(); crowd.destroy(); await wait(50);
    frames = 0; await wait(300);
    return { sizes, left: stage.children.length, frames };
  });
  assert.deepEqual(seen, { sizes: [[390, 844], [300, 500], [300, 500], [300, 500]], left: 0, frames: 0 });
});

/** Adds head() to a page: the first row of the canvas, in pixels, that clearly shows more than the ground. An empty canvas is black. */
const watchHeads = (page) => page.evaluate(() => {
  const canvas = stage.querySelector("canvas");
  window.frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
  window.head = () => {
    const { data } = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height), ground = crowd.palette.ground.match(/[0-9A-F]{2}/gi).map((part) => parseInt(part, 16));
    for (let i = 0; i < data.length; i += 4) if (ground.some((part, at) => Math.abs(data[i + at] - part) > 20)) return Math.floor(i / 4 / canvas.width);
    return canvas.height;
  };
  /** What head() says as soon as the stage is so many pixels high. Observers are asked after the layout and before the frame is painted, in the order in which they began. */
  window.whenHigh = (height) => {
    const seen = new Promise((resolve) => { new ResizeObserver(([{ contentRect }]) => { if (contentRect.height === height) resolve(head()); }).observe(stage); });
    stage.style.height = `${height}px`;
    return seen;
  };
});

test("for a new scene, and with reduced motion for whatever changes, people are in their new places in the same frame", { skip }, async (t) => {
  for (const still of [false, true]) {
    const page = await open(t, { width: 900, height: 600, still });
    await watchHeads(page);
    const seen = await page.evaluate(async (still) => {
      crowd.finish(); await frame();
      crowd.area({ top: 300 }, { now: !still }); const moved = head();
      return still ? { moved, resized: await whenHigh(500) } : { moved };
    }, still);
    for (const [when, head] of Object.entries(seen)) assert.ok(head > 250 && head < 400, `${when}: the first head is at ${head}`);
  }
});

test("when only their room changes people glide there from where they are seen, and nobody gets up", { skip, timeout: 60_000 }, async (t) => {
  const page = await open(t, { width: 900, height: 600 });
  await watchHeads(page);
  const seen = await page.evaluate(async () => {
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)), out = {}, canvas = stage.querySelector("canvas"), dots = () => canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
    /** How many dots of two pictures are not alike. Somebody who is painted anew has slightly other edges. */
    const others = (one, two) => { let n = 0; for (let i = 1; i < one.length; i += 4) if (Math.abs(one[i] - two[i]) > 60) n++; return n; };
    stage.style.position = "relative"; document.body.style.height = "2000px";
    /** What becomes of the first head: where it was, where it is in the next frame that is painted, and all the way until it rests. And how much of the picture is not yet as it stays. */
    const follow = async (change) => {
      const before = head(), first = await change(), heads = [first], drawn = [], begun = performance.now();
      while (performance.now() - begun < 420) { drawn.push(await frame()); heads.push(head()); }
      const then = dots(); crowd.finish();
      return { before, heads, drawn: drawn.map((at) => at - drawn[0]), left: others(then, dots()) };
    };
    crowd.area({ top: 250 }); await crowd.scene("kneel"); await crowd.show({ counted: 12, partly: 30 }); await wait(100);
    out["the words above them became more"] = await follow(() => { crowd.area({ top: 330 }); return head(); });
    out["the window became lower"] = await follow(() => whenHigh(500));
    out["the page moved the stage up"] = await follow(() => { stage.style.top = "-60px"; crowd.area({ top: 330 }); return head() - 60; });
    return out;
  });
  for (const [what, { before, heads: [first, ...heads], drawn, left }] of Object.entries(seen)) {
    assert.ok(Math.abs(first - before) <= 1, `${what}: the first head was at ${before}, then at ${first}`);
    assert.ok(left < 100, `${what}: after 420 ms somebody still moves, in ${left} dots of the picture`);
    // On the shortest way somebody is clearly in the middle from 45 to 80 ms after the first picture. A slow computer may draw nothing then.
    const isOnTheWay = (at) => Math.abs(at - before) > 3 && Math.abs(at - heads.at(-1)) > 3, isDrawn = drawn.some((ms) => ms > 45 && ms < 80);
    if (!what.startsWith("the page") && isDrawn) assert.ok(heads.some(isOnTheWay), `${what}: nobody is seen on the way from ${before} to ${heads.at(-1)}`);
  }
});

test("whoever is kneeling down when their room changes goes on with it, and it takes no longer", { skip, timeout: 60_000 }, async (t) => {
  const page = await open(t);
  const [plain, less, largest] = await page.evaluate(async () => {
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)), times = [];
    for (const change of [false, true]) {
      crowd.area({ top: 420 }); crowd.scene("kneel"); crowd.known(1); crowd.finish();
      const begun = performance.now(), done = crowd.show({ counted: 12, partly: 30 });
      if (change) for (const top of [470, 520, 440]) { await wait(900); crowd.area({ top }); } // the guide speaks, line by line, and stops
      await done; times.push(performance.now() - begun);
    }
    return [...times, [...Array(90).keys()].some((i) => crowd.at(i * 16, 500))];
  });
  assert.ok(less < plain + 250, `${Math.round(less)} ms instead of ${Math.round(plain)} ms`);
  assert.ok(largest, "in the end they are as large as their room allows");
});

/** From now on the crowd's clock goes by hand: turn(ms, step) lets so much time pass in frames of `step` ms, and tells how many shapes were painted in each. */
const clockByHand = (page) => page.evaluate(async () => {
  const works = new Map(), { prototype } = CanvasRenderingContext2D;
  let clock = performance.now(), id = 1e9, painted = 0;
  performance.now = () => clock;
  window.requestAnimationFrame = (work) => (works.set(++id, work), id);
  window.cancelAnimationFrame = (which) => works.delete(which);
  await new Promise((resolve) => setTimeout(resolve, 200)); // the last frame that the browser gives
  for (const name of ["fill", "stroke", "drawImage"]) {
    const own = prototype[name];
    prototype[name] = function (...given) { painted++; return own.apply(this, given); };
  }
  window.turn = async (ms, step) => {
    const frames = [];
    for (const end = clock + ms; clock < end;) {
      clock += step; painted = 0;
      const due = [...works.values()]; works.clear();
      for (const work of due) work(clock);
      frames.push(painted);
      await new Promise((resolve) => setTimeout(resolve)); // for whoever waits for the crowd
    }
    return frames;
  };
  const canvas = stage.querySelector("canvas"), copy = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  /** Read from a copy: Chrome paints a canvas in another way as soon as it has been read a few times. */
  const dots = () => { const { width, height } = canvas; Object.assign(copy.canvas, { width, height }); copy.drawImage(canvas, 0, 0); return copy.getImageData(0, 0, width, height).data; };
  /** What the canvas shows now, and how many of its dots are clearly not as in an older picture. */
  window.look = dots;
  window.unlike = (old) => { const now = dots(); let n = 0; for (let i = 0; i < now.length; i++) if (i % 4 < 3 && Math.abs(now[i] - old[i]) > 60) n++; return n; };
});

test("where frames come slowly a new question is there at once, only those walk whom a number is about, and it ends with the same picture", { skip, timeout: 60_000 }, async (t) => {
  const page = await open(t, { width: 390, height: 640, options: ", lively: false" });
  await clockByHand(page);
  const { quick, slow, unlikely } = await page.evaluate(async () => {
    const out = {}, pictures = {}, wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    for (const [pace, step] of [["quick", 16], ["slow", 48]]) {
      crowd.scene("arrive"); await turn(6000, step); // the crowd sees how long a frame takes with everybody on their feet
      await wait(600); // and makes the pictures of them
      const move = async (call) => {
        let over = false;
        const work = [];
        call().then(() => { over = true; });
        for (let passed = 0; !over && passed < 9000; passed += step) work.push(...await turn(step, step));
        await wait(600);
        const busy = work.filter(Boolean);
        return { frames: busy.length, most: Math.max(...busy) };
      };
      out[pace] = { asks: await move(() => crowd.scene("kneel")), shows: await move(() => crowd.show({ counted: 12, partly: 30 })) };
      pictures[pace] = look();
    }
    return { ...out, unlikely: unlike(pictures.quick) };
  });
  const said = JSON.stringify({ quick, slow });
  assert.ok(slow.asks.frames <= 2 && quick.asks.frames > 80, `nobody walks into a question: ${said}`);
  assert.ok(slow.asks.most < quick.asks.most * 1.1, `and that takes no more work than a frame in which all walk: ${said}`);
  assert.ok(slow.shows.frames > 27, `those walk whom the number is about: ${said}`); // more than 1.3 seconds
  assert.ok(unlikely < 200, `in the end ${unlikely} values of the picture are not the same`);
});

test("there the old picture fades over the new one, also when the words get their place later. And people may change in the middle of a movement", { skip, timeout: 60_000 }, async (t) => {
  const page = await open(t, { width: 390, height: 640, options: ", slow: true, lively: false" });
  await clockByHand(page);
  const { covered, changed, later } = await page.evaluate(async () => {
    await turn(8000, 48);
    const old = look(), isCovered = () => Boolean(stage.querySelector("[data-crowd-old]"));
    crowd.scene("kneel"); crowd.area({ top: 120 }, { now: true });
    await turn(48, 48); const covered = [isCovered()], changed = unlike(old);
    for (let i = 0; i < 100 && isCovered(); i++) await new Promise((resolve) => setTimeout(resolve, 50)); // it fades by the browser's own clock
    covered.push(isCovered());
    await turn(3000, 48); const there = look();
    // Other people come, and in the middle of that the page moves the stage and lets everybody hurry together.
    crowd.among({ like: 42, sex: "woman" }); await turn(96, 48);
    stage.style.position = "relative"; stage.style.top = "-30px"; crowd.area({}, { walk: true });
    await turn(9000, 48);
    const shown = look(); crowd.finish();
    return { covered, changed, later: [unlike(there), unlike(shown)] };
  });
  assert.ok(changed > 10_000, `after one frame ${changed} values of the picture were new`);
  assert.deepEqual(covered, [true, false], "whether the old picture was over it, after one frame and later");
  assert.ok(later[0] > 10_000 && later[1] < 200, `then there were others, and in the end everybody was in their place: ${later}`);
});

test("the page keeps moving with a hundred people on their feet", { skip, timeout: 60_000 }, async (t) => {
  const page = await open(t);
  // How fast a frame is painted depends on the computer. How much there is to paint doesn't.
  const moves = await page.evaluate(async () => {
    const { prototype } = CanvasRenderingContext2D;
    let painted = 0;
    for (const name of ["fill", "stroke", "drawImage"]) {
      const own = prototype[name];
      prototype[name] = function (...given) { painted++; return own.apply(this, given); };
    }
    const move = async (numbers) => {
      crowd.known(1); crowd.finish();
      frames = painted = 0; const begun = performance.now();
      await crowd.show(numbers);
      return { rate: (frames * 1000) / (performance.now() - begun), work: painted / frames };
    };
    crowd.finish(); await crowd.scene("kneel");
    return [await move({ counted: 100 }), await move({ counted: 30, partly: 70 })];
  });
  const said = moves.map(({ rate, work }) => `${Math.round(work)} shapes in a frame, ${Math.round(rate)} frames a second`).join(" and ");
  t.diagnostic(said);
  // Somebody who moves has some twenty shapes. Whoever stands still already or still has to be one finished picture.
  for (const { work } of moves) assert.ok(work < 1800, said);
  // Two processors without a graphics card manage about twenty, with nothing else to do.
  for (const { rate } of moves) assert.ok(rate > 10, said);
});

test("the demo page shows every figure and every line, and serves nothing but itself and the crowd", { skip, timeout: 60_000 }, async (t) => {
  const demo = await serveDemo(0), address = `${addressOf(demo)}/`, page = await browser.newPage(), wrong = [];
  t.after(async () => { await page.close(); demo.closeAllConnections(); demo.close(); });
  page.on("pageerror", (error) => wrong.push(error.message));
  await page.goto(address);
  await page.waitForFunction("window.ready");
  const pictures = async (button) => { await page.click(button); const count = await page.locator("#print svg").count(); await page.keyboard.press("Escape"); return count; };
  const figures = Object.values(SCENES).reduce((n, { own }) => n + 1 + Object.keys(own ?? {}).length, 0);
  assert.deepEqual([await pictures("#icons"), await pictures("#lines"), await pictures("#paper")], [figures * 4, figures * 6, 1]);
  for (const button of ['[data-counted="30"]', '[data-like="16"]', "#gather"]) await page.click(button);
  await page.fill("#counted", "80"); await page.fill("#partly", "60");
  assert.match(await page.textContent("#says"), /^A hundred people\. 80 are .* 20 more /, "never more than a hundred");
  await page.selectOption("#question", "hip-sudden");
  assert.deepEqual([await page.inputValue("#scene"), await page.inputValue("#joint")], ["ease", "hip"]);
  assert.deepEqual(wrong, []);
  for (const path of ["package.json", "tests/crowd/demo.mjs", "crowd/../package.json", "crowd/%2e%2e/%2e%2e/package.json"]) assert.equal((await fetch(address + path)).status, 404, path);
});
