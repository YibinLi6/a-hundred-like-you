// The first screen: what it weighs, where its addresses lead, and what it says when something is slow
// or missing.

import assert from "node:assert/strict";
import test from "node:test";
import { gzipSync } from "node:zlib";
import { saidAfterName } from "../helpers/ears.mjs";
import { touching } from "../../partner-pages/helpers/reading.mjs";
import { spaceOut } from "../helpers/looks.mjs";
import { gate } from "../helpers/model.mjs";
import { boxes, caption, openPage, ready, scene, textOf, titleOf, waitForGood } from "../helpers/window.mjs";
import { questions, visitWith } from "../helpers/visits.mjs";

const FIRST = "Before you say yes, meet a hundred people like you.";
// Among them are the windows that the bars of a browser leave of a laptop with 1366 by 768 pixels, or of one with
// 1920 by 1080 whose letters are 125 or 150 percent large.
const COMPUTERS = [
  [1024, 690],
  [1024, 768],
  [1280, 593],
  [1280, 720],
  [1366, 641],
  [1366, 768],
  [1440, 760],
  [1440, 900],
  [1512, 860],
  [1536, 703],
  [1536, 730],
  [1920, 950],
  [2560, 1300],
];
const HELD = [
  [820, 1180],
  [390, 844],
  [360, 640],
  [320, 568],
  [844, 390],
]; // in a hand

/** Holds back one file until the test lets it go. */
function holdBack(file) {
  let letGo;
  const late = new Promise((resolve) => {
    letGo = resolve;
  });
  return {
    letGo,
    before: (page) =>
      page.route(file, async (route) => {
        await late;
        await route.continue();
      }),
  };
}

/** Gives the page peopleBehind({ left, top, width, height }): how much of that part of the window people cover, 0 to 1. */
const watchPeople = (page) =>
  page.addInitScript(() => {
    window.peopleBehind = (part) => {
      const people = document.querySelector("#stage canvas"),
        all = people.getBoundingClientRect(),
        dots = people.width / all.width;
      const copy = new OffscreenCanvas(Math.round(part.width * dots), Math.round(part.height * dots)).getContext("2d");
      copy.drawImage(people, Math.round((all.left - part.left) * dots), Math.round((all.top - part.top) * dots));
      const { data } = copy.getImageData(0, 0, copy.canvas.width, copy.canvas.height);
      let theirs = 0;
      for (let i = 0; i < data.length; i += 4)
        if (data[i + 3] && (data[i] !== 0xf9 || data[i + 1] !== 0xc2 || data[i + 2] !== 0x2e)) theirs += 1; // not the yellow ground
      return theirs / (data.length / 4);
    };
  });

export function first(world) {
  /** Adds up in window.jumps how far things have moved by themselves. */
  const watchJumps = (page) =>
    page.addInitScript(() => {
      window.jumps = 0;
      new PerformanceObserver((list) => {
        for (const { value } of list.getEntries()) window.jumps += value;
      }).observe({ type: "layout-shift", buffered: true });
    });

  test("the first screen is light and nothing on it jumps, and the browser hears of all its scripts at once", async (t) => {
    const asked = [],
      sizes = new Map();
    // A file counts once. Our own server tells browsers to keep nothing, so a typeface that also writes the digits
    // of the other one comes twice from here. From the real host it comes once.
    const weight = (files) => [...new Set(files)].reduce((sum, file) => sum + (sizes.get(file) ?? 0), 0) / 1000;
    const page = await openPage(t, world.sites, {
      before: async (page) => {
        page.on("request", (request) => asked.push(request.url()));
        page.on("response", async (response) => {
          const body = await response.body().catch(() => Buffer.alloc(0));
          // The host sends text packed.
          sizes.set(response.url(), /\.(woff2|bin|png)$/.test(response.url()) ? body.length : gzipSync(body).length);
        });
        await watchJumps(page);
      },
    });
    const phone = await openPage(t, world.sites, { width: 390, height: 844, before: watchJumps });
    await page.waitForTimeout(1500);
    await page.waitForLoadState("networkidle"); // on a slow computer the last files take longer than that
    // js/main.js runs as soon as the first look is there, and asks for the rest before it does anything else.
    const look = asked.slice(
      0,
      asked.findIndex((file) => file.endsWith("/js/page/start.js")),
    );
    assert.ok(
      look.length > 20 && weight(look) < 200,
      `the first look weighs ${weight(look)} KB in ${look.length} files`,
    );
    // The agents, their guard and the catalogue come once there is something to look at. A library that slips in would show here.
    // 25 KB of it are what tells a call for help: the page has to know it before the first message. A good part of the rest
    // are the words that people ask with, which grow whenever we find that somebody was not understood.
    // The letter to another team's website, and the offer and the desks with three, took a little more.
    assert.ok(
      weight([...sizes.keys()]) < 735,
      `with the agents and the catalogue it weighs ${weight([...sizes.keys()])} KB`,
    );
    const { main } = world.sites.origins,
      html = await (await fetch(`${main}/`)).text(); // with the rest in a template
    const named = [...html.replace(/<template[\s\S]*?<\/template>/, "").matchAll(/(?:src|href)="([^"]+\.js)"/g)].map(
      ([, file]) => `${main}/${file}`,
    );
    assert.deepEqual(
      look.filter((file) => file.endsWith(".js") && !named.includes(file)),
      [],
      "the browser learns of these only from other scripts",
    );
    for (const [where, jumps] of Object.entries({
      "in a window": await page.evaluate(() => window.jumps),
      "on a phone": await phone.evaluate(() => window.jumps),
    })) {
      assert.ok(jumps < 0.02, `the page jumped by ${jumps} ${where}`);
    }
  });

  test("with the wide spacing that some readers need the whole title is in the window", async (t) => {
    const page = await openPage(t, world.sites);
    await spaceOut(page);
    for (const [width, height] of [
      [1280, 800],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      await page.waitForFunction(() => {
        const words = document.createRange();
        words.selectNodeContents(document.getElementById("arrive-title"));
        return [...words.getClientRects()].every(({ right }) => right <= innerWidth);
      });
    }
  });

  test("the crowd takes its places once all styles are there, however late they come", async (t) => {
    const page = await openPage(t, world.sites, {
      before: async (page) => {
        await page.route("**/css/how.css", async (route) => {
          await new Promise((later) => setTimeout(later, 1200));
          await route.continue();
        });
        await page.addInitScript(() => {
          const { get } = Object.getOwnPropertyDescriptor(Element.prototype, "clientWidth");
          window.measured = [];
          Object.defineProperty(Element.prototype, "clientWidth", {
            get() {
              window.measured.push([...document.querySelectorAll("link[rel=stylesheet]")].every(({ sheet }) => sheet));
              return get.call(this);
            },
          });
        });
      },
    });
    const measured = await page.evaluate(() => window.measured);
    assert.ok(
      measured.length > 0 && !measured.includes(false),
      `${measured.filter((late) => !late).length} of ${measured.length} times without the styles`,
    );
  });

  test("the box grows with the words and nothing above it moves, also where the browser can't do it by itself", async (t) => {
    /** Where everything stands on the page, and what of the words is in sight. */
    const look = (page) =>
      page.evaluate(() => {
        const box = document.getElementById("say"),
          style = getComputedStyle(box);
        const place = (selector) => {
          const { top, bottom } = document.querySelector(selector).getBoundingClientRect();
          return [top, bottom].map((edge) => Math.round(edge + scrollY));
        };
        return {
          above: ["#arrive .kicker", "#arrive h1", "#arrive .maker", "#ask label"].map(place),
          box: place("#say"),
          people: place("#arrive .stand"),
          below: ["#ask .btn", "#arrive .joints", "#examples-strip"].map(place),
          lines:
            (box.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)) /
            parseFloat(style.lineHeight),
          hidden: box.scrollHeight - box.clientHeight,
          isButtonInSight: document.querySelector("#ask .btn").getBoundingClientRect().bottom <= innerHeight,
        };
      });
    /** A browser that doesn't know `field-sizing`. */
    const older = async (page) => {
      await page.addInitScript(() => {
        const { supports } = CSS;
        CSS.supports = (name, ...value) => name !== "field-sizing" && supports.call(CSS, name, ...value);
      });
      await page.route("**/arrive.css", async (route) => {
        const response = await route.fetch();
        await route.fulfill({ response, body: (await response.text()).replace("field-sizing: content;", "") });
      });
    };
    for (const before of [undefined, older]) {
      for (const [width, height] of [
        [1440, 900],
        [1366, 768],
        [1366, 641],
        [1280, 600],
        [820, 1180],
        [390, 844],
        [360, 640],
        [844, 390],
      ]) {
        const page = await openPage(t, world.sites, { width, height, before }),
          at = `at ${width} by ${height}${before ? ", an older browser" : ""}`;
        const example = await page.locator("[data-example]:visible").first().textContent(),
          empty = await look(page);
        await page.locator("#say").fill(example);
        await page.waitForTimeout(100);
        const told = await look(page),
          more = told.box[1] - empty.box[1];
        const spare = height < 400 ? 10 : 1; // on a phone on its side people stand beside the box and give it a few pixels
        assert.ok(told.hidden <= 0, `${at}: ${told.hidden} pixels of the first example can't be seen`);
        assert.deepEqual([told.above, told.box[0]], [empty.above, empty.box[0]], at);
        for (const [i, edge] of told.people.entries())
          assert.ok(
            Math.abs(edge - empty.people[i]) <= spare,
            `${at} people were at ${empty.people} and are at ${told.people}`,
          );
        for (const [i, [top]] of told.below.entries())
          assert.ok(
            Math.abs(top - empty.below[i][0] - more) <= spare,
            `${at}: ${top - empty.below[i][0]} pixels down for ${more}`,
          );
        if (height === 641 || height === 600) assert.equal(more, 0, `${at} it has room enough from the beginning`);
        assert.ok(told.isButtonInSight, `the button ${at}`);

        await page.locator("#say").fill(`${example} `.repeat(6));
        await page.waitForTimeout(100);
        const long = await look(page);
        assert.ok(long.lines > 4.9 && long.lines < 5.1, `${at}: ${long.lines} lines of a long text`);
        await page.locator("#say").fill("");
        await page.waitForTimeout(100);
        for (const [i, [top]] of (await look(page)).below.entries())
          assert.ok(
            Math.abs(top - empty.below[i][0]) <= 1,
            `${at}, empty again: ${top} instead of ${empty.below[i][0]}`,
          );
        await page.context().close();
      }
    }
  });

  test("an address with the id of a question works like a tap on its picture", async (t) => {
    const page = await openPage(t, world.sites, { path: "#hip-socks" });
    await scene(page, "about");
    assert.equal(await titleOf(page), questions.get("hip-socks").nowQuestion);
    assert.doesNotMatch(page.url(), /socks/);
    assert.deepEqual(
      await page.evaluate(() =>
        JSON.parse(sessionStorage.getItem("hundred-visit")).visit.goals.map(({ question }) => question),
      ),
      ["hip-socks"],
    );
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

  test("a tap on How it works counts, too, when the guide gets ready in the very same moment", async (t) => {
    const network = gate();
    const page = await openPage(t, world.sites, {
      before: async (page) => {
        await page.addInitScript(waitForGood);
        await page.route("**/hundred.network.json", async (route) => {
          await network.step();
          await route.continue();
        });
      },
    });
    await page.evaluate(() => {
      // As on a computer that has a lot to do: what the page puts off after the tap waits until the test lets it go on.
      const { setTimeout } = window;
      const isTap = () => window.event?.type === "popstate";
      window.setTimeout = (work, ...rest) => (isTap() ? (window.goOn = work) : setTimeout(work, ...rest));
    });
    await page.locator("#how-link").click();
    network.open();
    await page.waitForFunction(() => history.state?.place); // the guide is ready, and the page has put its own address back
    await page.evaluate(() => window.goOn());
    await page.waitForFunction(() => document.activeElement.textContent === "Where the numbers come from");
    assert.equal(await page.evaluate(() => location.hash), "#how");
  });

  test("the skip link goes to the text and leaves the place as it is", async (t) => {
    const page = await openPage(t, world.sites, {
      kept: visitWith(["knee-kneel"]),
      place: { scene: "answer", question: "knee-kneel" },
    });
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
      const example = page.locator("#arrive [data-example]:visible").nth(i),
        words = await example.textContent();
      await example.click();
      await scene(page, "heard");
      await caption(page);
      const {
        visit: {
          goals: [goal],
        },
        agents: { transcript },
      } = await page.evaluate(() => JSON.parse(sessionStorage.getItem("hundred-visit")));
      assert.equal(transcript.find(({ who }) => who === "visitor").text, words);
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
    // Without an AI the words under the box take a second line.
    for (const kept of [undefined, visitWith([], { off: true })])
      await atEverySize(await openPage(t, world.sites, { kept, before: watchPeople }), kept ? ", without an AI" : "");
  });
  test("the same holds where the browser speaks Spanish, and a button in the line at the top offers it", async (t) => {
    const page = await openPage(t, world.sites, { locale: "es-ES", before: watchPeople });
    await page.locator("#language").waitFor();
    await atEverySize(page, ", with a button for Spanish");
  });
  async function atEverySize(page, state) {
    for (const [width, height] of COMPUTERS) {
      const where = `at ${width} by ${height}${state}`;
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(250);
      const lines = await page.locator("#ask [type=submit]").evaluate((button) => {
        const words = document.createRange();
        words.selectNodeContents(button);
        return words.getClientRects().length;
      });
      assert.equal(lines, 1, `the words of the button stand on several lines ${where}`);
      const [question] = await boxes(page, "#ask"),
        [next] = await boxes(page, "#how > :first-child"),
        examples = await boxes(page, "[data-example]:visible");
      const covered = (left, width) => page.evaluate((part) => window.peopleBehind(part), { ...question, left, width });
      assert.equal(await covered(question.left, question.width), 0, `somebody stands behind the question ${where}`);
      if (height > 624)
        for (const beside of [question.left - 140, question.right + 40].filter((left) => left > 0))
          assert.ok((await covered(beside, 100)) > 0.3, `nobody stands beside the question ${where}`);
      if (!state || [641, 690, 703, 720, 730].includes(height))
        assert.ok(Math.max(...examples.map(({ bottom }) => bottom)) < height, `an example is out of sight ${where}`);
      const apart = await page.evaluate(() => {
        /** The lines of words in something, as high as their letters are. */
        const linesOf = (one) => {
          const words = document.createRange(),
            free = 0.3 * parseFloat(getComputedStyle(one).fontSize);
          words.selectNodeContents(one);
          return [...words.getClientRects()]
            .filter(({ width }) => width)
            .map(({ left, right, top, bottom }) => ({ left, right, top: top + free, bottom: bottom - free }));
        };
        const others = [...document.querySelectorAll(".top > *, #arrive .kicker, #arrive h1, #arrive .lead")]
          .filter((one) => one.checkVisibility())
          .flatMap(linesOf);
        return Math.min(
          ...linesOf(document.querySelector(".maker")).flatMap((a) =>
            others.map((b) => Math.max(a.left - b.right, b.left - a.right, a.top - b.bottom, b.top - a.bottom)),
          ),
        );
      });
      assert.ok(apart > 8, `whose page this is stands ${Math.round(apart)} pixels from what is next to it ${where}`);
      if (state) continue;
      assert.ok(
        next.top < height - 8,
        `the next part begins ${Math.round(next.top - height)} pixels below the edge ${where}`,
      );
      const [begins] = await boxes(page, ".begins"),
        [headline] = await boxes(page, "#numbers-title");
      assert.ok(
        begins.bottom <= height - 4 || begins.top >= height - 6,
        `the edge cuts through the first line of the next part ${where}: it goes from ${Math.round(begins.top)} to ${Math.round(begins.bottom)}`,
      );
      assert.ok(
        headline.top >= height,
        `the edge cuts through the next headline ${where}, which begins at ${Math.round(headline.top)}`,
      );
    }
  }

  /** The first screen in a language, in a tab that has turned into it before. */
  const spoken = (t, code, options) =>
    openPage(t, world.sites, {
      ...options,
      before: async (page) => {
        await watchPeople(page);
        await page.addInitScript((code) => {
          if (top === window && location.host) sessionStorage.setItem("hundred-language", code);
        }, code);
      },
    }).then(async (page) => {
      await page.waitForFunction((code) => document.documentElement.lang === code, code);
      return page;
    });

  test("the empty box shows an example that everybody can read, and it is no name and gone with the first letter", async (t) => {
    for (const [code, says] of [
      ["en", "For example: kneel in my garden"],
      ["es", "Ejemplo: arrodillarme en mi jardín"],
      ["zh", "例如：在花园里跪下来种花"],
    ])
      for (const [width, height] of [
        [1366, 641],
        [390, 844],
        [320, 568],
      ]) {
        const page = await spoken(t, code, { width, height }),
          box = page.locator("#say"),
          where = `at ${width} by ${height} in ${code}`;
        const look = () =>
          box.evaluate((one) => {
            const drawn = getComputedStyle(one, "::placeholder"),
              paint = document.createElement("canvas").getContext("2d");
            const light = (colour) => {
              paint.fillStyle = colour;
              paint.fillRect(0, 0, 1, 1);
              const [r, g, b] = [...paint.getImageData(0, 0, 1, 1).data].map((part) =>
                part <= 10 ? part / 3294.6 : ((part / 255 + 0.055) / 1.055) ** 2.4,
              );
              return 0.2126 * r + 0.7152 * g + 0.0722 * b;
            };
            const [bright, dark] = [getComputedStyle(one).backgroundColor, drawn.color].map(light);
            return {
              isShown: one.matches(":placeholder-shown"),
              contrast: drawn.opacity === "1" && (bright + 0.05) / (dark + 0.05),
              isWhole: one.scrollHeight <= one.clientHeight + 1,
            };
          });
        assert.equal(await box.getAttribute("placeholder"), says, where);
        const { isShown, contrast, isWhole } = await look();
        assert.ok(isShown && isWhole && contrast >= 4.5, `${JSON.stringify({ isShown, isWhole, contrast })} ${where}`);
        assert.equal(await page.getByRole("textbox", { name: says }).count(), 0, `it is the name of the box ${where}`);
        await box.pressSequentially("a");
        assert.equal((await look()).isShown, false);
      }
  });

  test("what the caret of the empty box does ends within five seconds, and is still for whoever wants less movement", async (t) => {
    const moves = (page) =>
      page
        .locator("#say")
        .evaluate((one) => one.getAnimations({ subtree: true }).map((each) => each.effect.getComputedTiming().endTime));
    const page = await openPage(t, world.sites);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const [ends] = await moves(page);
    assert.ok(ends > 0 && ends <= 5000, `it ends after ${ends}`);
    await page.emulateMedia({ reducedMotion: "reduce" });
    assert.deepEqual(await moves(page), []);
  });

  test("the lines of a headline never touch, in any language", async (t) => {
    for (const code of ["en", "es", "zh"]) {
      const page = await spoken(t, code);
      for (const [width, height] of [
        [1440, 900],
        [1280, 593],
        [390, 844],
        [320, 568],
      ]) {
        await page.setViewportSize({ width, height });
        assert.deepEqual(await page.evaluate(touching), [], `at ${width} by ${height} in ${code}`);
      }
    }
  });

  test("on a phone the lower edge of the first window cuts through no line and no button", async (t) => {
    const page = await openPage(t, world.sites, { width: 390, height: 844 });
    for (const [width, height] of [
      [390, 844],
      [360, 640],
    ]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(150);
      const cut = await page.evaluate(() => {
        const texts = document.createTreeWalker(document.querySelector("#arrive .first"), NodeFilter.SHOW_TEXT),
          found = [];
        const isCut = ({ top, bottom }, empty) => top + empty < innerHeight && bottom - empty > innerHeight;
        while (texts.nextNode()) {
          const words = document.createRange();
          words.selectNodeContents(texts.currentNode);
          if ([...words.getClientRects()].some((line) => isCut(line, 5))) found.push(texts.currentNode.data.trim()); // above and below the letters a line is empty
        }
        for (const one of document.querySelectorAll("#ask .btn, #say"))
          if (isCut(one.getBoundingClientRect(), 0)) found.push(one.id || one.textContent);
        return found;
      });
      assert.deepEqual(cut, [], `at ${width} by ${height}`);
    }
  });

  /** Goes to the next screen and back. By then the line about the translation has been read, and is gone. */
  async function onAndBack(page) {
    await page.locator('#ask [data-joint="knee"]').click();
    await scene(page, "pictures");
    await page.goBack();
    await scene(page, "arrive");
    assert.equal(await page.locator("#turned").isVisible(), false);
  }
  const BEEN_HERE = visitWith(["knee-kneel", "knee-night"]);

  test("in every language all buttons stand in the window of a computer, side by side, and nothing covers them", async (t) => {
    for (const code of ["en", "es", "zh"]) {
      for (const [state, { kept, isBack }] of Object.entries({
        "the first time": {},
        "for somebody who comes back": { kept: BEEN_HERE },
        "after a step back": { kept: BEEN_HERE, isBack: true },
      })) {
        const page = await spoken(t, code, { kept });
        if (isBack) await onAndBack(page);
        assert.equal(await page.locator("#again").isVisible(), Boolean(kept));
        for (const [width, height] of COMPUTERS) {
          await page.setViewportSize({ width, height });
          await page.waitForTimeout(200);
          const where = `at ${width} by ${height} in ${code}, ${state}`;
          const [question] = await boxes(page, "#ask"),
            [send, or, knee, hip] = await boxes(page, "#ask [type=submit], #or, #ask [data-joint]"),
            [strip] = await boxes(page, "#again");
          assert.ok(
            Math.max(send.bottom, hip.bottom) <= (kept ? Math.min(strip.top, height) : height),
            `a button is covered or out of sight ${where}`,
          );
          assert.ok(
            or.height < 1.6 * parseFloat(await page.locator("#or").evaluate((one) => getComputedStyle(one).fontSize)),
            `"Or tap" stands in two lines ${where}`,
          );
          assert.ok(or.top >= send.bottom || or.left - send.right >= 12, `the main button and "Or tap" touch ${where}`);
          assert.ok(hip.right <= question.right + 1 && hip.left - knee.right >= 8, `the buttons don't fit ${where}`);
          assert.equal(
            await page.evaluate((part) => window.peopleBehind(part), question),
            0,
            `somebody stands behind the question ${where}`,
          );
        }
      }
    }
  });

  test("on a phone the button is whole in the first window in every language, also below five written lines", async (t) => {
    for (const code of ["en", "es", "zh"]) {
      const page = await spoken(t, code, { width: 390, height: 844 });
      for (const written of ["", "1\n2\n3\n4\n5"]) {
        await page.locator("#say").fill(written);
        await page.evaluate(() => scrollTo(0, 0));
        await page.waitForTimeout(150);
        const [send] = await boxes(page, "#ask [type=submit]");
        assert.ok(
          send.top > 0 && send.bottom <= 844,
          `in ${code} it ends at ${Math.round(send.bottom)} of 844 with ${written ? "five lines" : "nothing"} in the box`,
        );
      }
    }
  });

  test("on a phone the way back into a visit stands above the question, in sight, and covers nothing", async (t) => {
    for (const code of ["en", "es", "zh"]) {
      const page = await spoken(t, code, { kept: BEEN_HERE });
      for (const [width, height] of HELD) {
        await page.setViewportSize({ width, height });
        await page.waitForTimeout(100);
        const [[strip], [question]] = await Promise.all(
          ["#again", "#arrive > .first"].map((part) => boxes(page, part)),
        );
        assert.ok(strip.bottom <= Math.min(question.top, height), `at ${width} by ${height} in ${code}`);
      }
    }
  });

  test("the first screen names 999 in sight before anybody writes, in every language and on every screen", async (t) => {
    for (const [code, isBack] of [
      ["en", false],
      ["es", false],
      ["es", true],
      ["zh", false],
      ["zh", true],
    ]) {
      const page = await spoken(t, code);
      if (isBack) await onAndBack(page);
      for (const [width, height] of [...COMPUTERS, ...HELD]) {
        await page.setViewportSize({ width, height });
        await page.waitForTimeout(150);
        const lines = await page.evaluate(() =>
            [...document.querySelectorAll("#turned, .maker span, #say-urgent")]
              .filter((line) => {
                const { top, bottom, left, right } = line.getBoundingClientRect();
                return (
                  line.checkVisibility() &&
                  /999/.test(line.innerText) &&
                  top >= 0 &&
                  bottom <= innerHeight &&
                  line.contains(document.elementFromPoint((left + right) / 2, (top + bottom) / 2))
                );
              })
              .map((line) => line.innerText),
          ),
          where = `at ${width} by ${height} in ${code}${isBack ? ", after a step back" : ""}`;
        assert.ok(lines.length > 0, `nothing says it ${where}`);
        if (width >= 1024) assert.equal(lines.length, 1, `${lines.join(" | ")} ${where}`);
        if (width >= 1024 && code !== "en") assert.match(lines[0], /999.*111/s, where);
      }
    }
    const html = await (await fetch(`${world.sites.origins.main}/`)).text();
    assert.match(html, /This isn't the NHS\. .*In an emergency, call 999\./, "it waits for a script");
  });

  test("where the question stands below the hundred, they stay, although a browser counts in tiny parts of a pixel", async (t) => {
    const page = await openPage(t, world.sites, {
      width: 390,
      height: 844,
      before: async (page) => {
        await watchPeople(page);
        // Firefox may put the words 0.00002 pixels into the place above them. The least that Chrome can do is a 64th.
        await page.addInitScript(() =>
          addEventListener("DOMContentLoaded", () => {
            document.getElementById("ask").style.marginTop = "-.02px";
          }),
        );
      },
    });
    const [[place], [question]] = await Promise.all(["#arrive [data-stand]", "#ask"].map((part) => boxes(page, part)));
    assert.ok(
      place.bottom > question.top && place.bottom - question.top < 0.1,
      `they overlap by ${place.bottom - question.top}`,
    );
    assert.ok((await page.evaluate((part) => window.peopleBehind(part), place)) > 0.15, "nobody is there");
  });

  test("nobody stands behind the words of the next scene, not even for a moment", async (t) => {
    // Without an AI the next scene comes at once.
    const page = await openPage(t, world.sites, {
      kept: visitWith([], { off: true }),
      still: false,
      before: watchPeople,
    });
    await page.evaluate(() => {
      window.seen = [];
      let shown = false; // whether the page on the screen is the one that a script sees
      new MutationObserver(() => {
        shown = false;
      }).observe(document.body, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: ["hidden"],
      });
      const look = () => {
        shown = true;
        requestAnimationFrame(look);
        setTimeout(() => {
          const words = [...document.querySelectorAll("#heard h1, #heard .foot .btn")].filter((one) =>
            one.checkVisibility(),
          );
          if (shown && words.length)
            window.seen.push(Math.max(...words.map((one) => window.peopleBehind(one.getBoundingClientRect()))));
        });
      };
      look();
    });
    // While people are still walking in, so that somebody is on the way everywhere.
    await page.locator("#arrive [data-example]:visible").first().click();
    await scene(page, "heard");
    await page.waitForTimeout(1500);
    const seen = await page.evaluate(() => window.seen);
    assert.ok(seen.length > 5);
    assert.equal(Math.max(...seen), 0, `covered, frame by frame: ${seen.map((share) => share.toFixed(2))}`);
  });

  test("somebody who taps before the page is whole hears why nothing happens yet", async (t) => {
    const { before, letGo } = holdBack("**/js/page/start.js");
    const page = await opening(t, world.sites, before);
    await page.getByRole("button", { name: "My knee", exact: true }).click();
    await page.getByText("One moment. The rest of the page is still on its way.").waitFor();
    assert.equal(await page.getByRole("link", { name: "Load it again" }).isVisible(), false);
    letGo();
    await scene(page, "pictures");
    assert.equal(await page.locator("#trouble").isVisible(), false);
  });

  test("a tap counts before the scripts are there, and of several the last one", async (t) => {
    const { before, letGo } = holdBack("**/js/main.js");
    const page = await opening(t, world.sites, before);
    const held = page.locator(".held"),
      knee = page.getByRole("button", { name: "My knee", exact: true }),
      hip = page.getByRole("button", { name: "My hip" });
    const looks = (button) => button.evaluate((one) => getComputedStyle(one).backgroundColor);
    const plain = await looks(knee);
    await knee.click();
    assert.notEqual(await looks(knee), plain, "one can't see that the tap counts");
    await hip.click();
    assert.equal(await held.innerText(), "My hip");
    assert.equal(await looks(knee), plain);
    await page.getByText("One moment. The rest of the page is still on its way.").waitFor();
    await hip.click();
    assert.ok(await page.locator("#trouble").isVisible(), "the reason goes away when somebody taps again");
    letGo();
    await scene(page, "pictures");
    assert.equal(await page.evaluate(() => JSON.parse(sessionStorage.getItem("hundred-visit")).visit.joint), "hip");
    assert.equal(await held.count(), 0);
    assert.equal(await page.locator("#trouble").isVisible(), false);
  });

  test("somebody who sends an empty box reads in words what to do, until they have done it", async (t) => {
    const { before, letGo } = holdBack("**/js/main.js");
    const page = await opening(t, world.sites, before, undefined, { width: 390, height: 844 });
    const send = page.getByRole("button", { name: "Find people like me" }),
      box = page.locator("#say");
    const usual = page.getByText("In any language. An AI reads it. We keep nothing."),
      hint = page.getByText("Write it here, or tap My knee or My hip.");
    const sendNothing = async (when) => {
      const [{ top }] = await boxes(page, "#ask [type=submit]");
      await send.click();
      assert.deepEqual(
        [await hint.isVisible(), await usual.isVisible(), await box.evaluate((one) => one === document.activeElement)],
        [true, false, true],
        when,
      );
      assert.match(await saidAfterName(page), /^Write it here, or tap My knee or My hip\./, when);
      const [button] = await boxes(page, "#ask [type=submit]");
      assert.ok(Math.abs(button.top - top) < 3, `the button moves by ${button.top - top}, ${when}`);
    };
    await sendNothing("before the scripts are there");
    await box.fill("k");
    assert.deepEqual([await hint.isVisible(), await usual.isVisible()], [false, true]);
    assert.match(await saidAfterName(page), /^In any language\./);
    await box.fill("");
    letGo();
    await ready(page);
    await sendNothing("afterwards");
    await page.getByRole("button", { name: "My knee", exact: true }).click();
    await scene(page, "pictures");
    await page.goBack();
    assert.deepEqual([await hint.isVisible(), await usual.isVisible()], [false, true], "they have done it");
  });

  test("a phone whose browser asks for another language has its button in the first picture, nothing moves later, and an early tap counts", async (t) => {
    for (const [locale, code, name] of [
      ["es-ES", "es", "En español"],
      ["zh-CN", "zh", "中文"],
    ]) {
      for (const [width, height, taps] of [
        [390, 844],
        [360, 640],
        [320, 568],
        [390, 844, true],
      ]) {
        const { before, letGo } = holdBack("**/js/main.js");
        const page = await opening(t, world.sites, before, undefined, { width, height, locale });
        const button = page.getByRole("button", { name }),
          places = () =>
            page.evaluate(() =>
              document.fonts.ready.then(() =>
                [".top", "#arrive h1", "#ask"].map((part) => {
                  const { top, bottom } = document.querySelector(part).getBoundingClientRect();
                  return [top, bottom];
                }),
              ),
            );
        await button.waitFor();
        const early = await places();
        if (taps) await button.click();
        assert.equal(await page.locator("#language.held").count(), taps ? 1 : 0);
        letGo();
        await ready(page);
        if (taps) await page.waitForFunction((code) => document.documentElement.lang === code, code);
        else assert.deepEqual(await places(), early, `at ${width} by ${height} in ${code}`);
      }
    }
  });

  test("words that are typed and sent before the scripts are there go out later", async (t) => {
    const { before, letGo } = holdBack("**/js/main.js");
    const page = await opening(t, world.sites, before, undefined, { kept: visitWith([], { off: true }) });
    const box = page.getByRole("textbox", { name: "What do you want to do again?" }),
      send = page.getByRole("button", { name: "Find people like me" });
    await send.click();
    assert.ok(
      await box.evaluate((one) => one === document.activeElement),
      "with nothing to send the box waits for words",
    );
    await box.fill("I want to kneel in my garden");
    await box.press("Shift+Enter");
    await box.pressSequentially("with my new knee");
    await box.dispatchEvent("keydown", { key: "Enter", isComposing: true });
    await box.dispatchEvent("keydown", { key: "Enter", keyCode: 229 });
    assert.equal(await page.locator(".held").count(), 0, "an Enter that only chooses a word sends the sentence");
    await box.press("Enter");
    assert.equal(await box.inputValue(), "I want to kneel in my garden\nwith my new knee");
    assert.equal(await page.locator(".held").innerText(), "Find people like me");
    letGo();
    await scene(page, "heard");
    assert.match(await textOf(page, "#heard"), /kneel/i);
  });

  test("what reads the visitor's own words comes when they begin to write, and is there when they send them", async (t) => {
    const asked = [],
      ours = () =>
        asked
          .filter((file) => /\/js\/(openly|life)\//.test(file))
          .map((file) => file.split("/js/")[1])
          .sort();
    const watched = async (page) => {
      page.on("request", (request) => asked.push(request.url()));
      // The list that a browser keeps of what came ends at 250 files, unless it is told otherwise.
      await page.addInitScript(() => performance.setResourceTimingBufferSize(1000));
    };
    const page = await opening(t, world.sites, watched, undefined, { kept: visitWith([], { off: true }) });
    await ready(page);
    await page.waitForLoadState("networkidle");
    assert.deepEqual(ours(), [], "they weigh on the first screen");
    const box = page.locator("#say");
    await box.press("I");
    await page.waitForFunction(() =>
      performance.getEntriesByType("resource").some(({ name }) => name.endsWith("/js/openly/en.js")),
    );
    await box.fill("I can't wlak teh dog with my nee");
    await box.press("Enter");
    await scene(page, "heard");
    assert.match(await textOf(page, "#heard"), /walk/i);
    assert.deepEqual(ours(), [
      "life/en.js",
      "openly/en.js",
      "openly/english.js",
      "openly/jobs.js",
      "openly/slips.js",
      "openly/telling.js",
      "openly/whose.js",
      "openly/wishes.js",
    ]);
  });

  test("somebody who goes on reading after an early tap is left alone", async (t) => {
    const { before, letGo } = holdBack("**/js/main.js");
    const page = await opening(t, world.sites, before);
    await page.getByRole("button", { name: "My knee", exact: true }).click();
    await page.getByRole("link", { name: "How it works" }).click();
    letGo();
    await ready(page);
    await page.waitForTimeout(700);
    assert.equal(await titleOf(page), FIRST);
    assert.equal(await page.locator("#trouble").isVisible(), false);
    assert.ok((await boxes(page, "#how"))[0].top < 100, "the page jumped back up");
  });

  test("whoever goes to the box after an early tap writes on, and nothing opens over it", async (t) => {
    for (const name of ["AI guide", "My knee"]) {
      const { before, letGo } = holdBack("**/js/page/start.js");
      const page = await opening(t, world.sites, before),
        box = page.locator("#say");
      await page.getByRole("button", { name, exact: name === "My knee" }).click();
      assert.equal(await page.locator(".held").count(), 1);
      await box.click();
      await box.pressSequentially("I want to kn");
      letGo();
      await ready(page);
      await page.waitForTimeout(700);
      await box.pressSequentially("eel");
      assert.deepEqual(
        [await box.inputValue(), await titleOf(page), await page.locator("dialog[open], .held").count()],
        ["I want to kneel", FIRST, 0],
        `after a tap on ${name}`,
      );
    }
  });

  test("a page whose first scripts are missing says so by itself", async (t) => {
    let broken = true;
    const page = await opening(
      t,
      world.sites,
      (page) => page.route("**/crowd/crowd.js", (route) => (broken ? route.abort() : route.continue())),
      /Failed to (load|fetch)|ERR_FAILED/,
    );
    await page.getByText("The page could not load all of its parts. Please check your connection.").waitFor();
    broken = false;
    await page.getByRole("link", { name: "Load it again" }).click();
    await ready(page);
    assert.equal(await page.locator("#trouble").isVisible(), false);
  });

  test("without scripts the page says at once why nothing happens, and leaves no place empty", async (t) => {
    for (const [width, height] of [
      [1440, 900],
      [390, 844],
    ]) {
      const page = await opening(t, world.sites, undefined, undefined, { width, height, javaScriptEnabled: false });
      const [notice] = await boxes(page, "noscript p");
      assert.ok(notice?.top > 0 && notice.bottom <= height, `nobody sees it at ${width} by ${height}`);
      assert.deepEqual(
        await page.evaluate(() =>
          [...document.querySelectorAll("#how [data-draw]")]
            .filter((place) => place.checkVisibility() && !place.innerText.trim())
            .map(({ dataset }) => dataset.draw),
        ),
        [],
      );
    }
  });

  test("the first tap of a finger counts, also in the moment the page becomes whole", async (t) => {
    const page = await openPage(t, world.sites, { width: 390, height: 844, isMobile: true, hasTouch: true });
    await page.getByRole("button", { name: "My knee", exact: true }).tap();
    await scene(page, "pictures");
  });

  test("the button for the AI says from the start whether one is on, and can be tapped before the page is whole", async (t) => {
    const { before, letGo } = holdBack("**/js/page/start.js"),
      kept = visitWith([], { off: true });
    const off = await opening(t, world.sites, before, undefined, { kept });
    await off.waitForFunction(() => document.getElementById("ai").textContent === "Set up the AI\u00A0guide", null, {
      timeout: 3000,
    });
    const page = await opening(t, world.sites, before);
    assert.equal(await textOf(page, "#ai"), "AI guide: on");
    await page.getByRole("button", { name: "AI guide" }).click();
    letGo();
    await page.getByRole("dialog", { name: "Which AI should answer you?" }).waitFor();
  });

  test("a page that could not load all of its parts says so and offers another try", async (t) => {
    let broken = true;
    const page = await opening(
      t,
      world.sites,
      (page) => page.route("**/js/visit.js", (route) => (broken ? route.abort() : route.continue())),
      /Failed to (load|fetch)|ERR_FAILED/,
    );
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

  // Firefox and Safari stop what is still loading as soon as somebody goes to another page. Chrome goes on with it,
  // so this test does what they do.
  for (const [file, isNeeded, errors] of [
    ["main.js", true, 0],
    ["page/start.js", true, 1],
    ["page/how.js", false, 1],
  ]) {
    test(`somebody who leaves before ${file} is there reads nothing of a fault, unless they come back`, async (t) => {
      let begin, stop;
      const begun = new Promise((resolve) => {
          begin = resolve;
        }),
        stopped = new Promise((resolve) => {
          stop = resolve;
        }),
        logged = [];
      const page = await opening(
        t,
        world.sites,
        async (page) => {
          page.on("console", (message) => {
            if (message.type() === "error" && !message.text().startsWith("Failed to load resource"))
              logged.push(message.text());
          });
          await page.route(`**/js/${file}`, async (route) => {
            begin();
            await stopped;
            await route.abort();
          });
        },
        /Failed to (load|fetch)|ERR_FAILED/,
        { locale: "es-ES" },
      );
      const tell = (event) =>
        page.evaluate((kind) => {
          dispatchEvent(new PageTransitionEvent(kind, { persisted: true }));
        }, event);
      const trouble = page.getByText("The page could not load all of its parts. Please check your connection.");
      await begun;
      await page.locator("#language").waitFor(); // js/early.js is there. It has to notice that somebody leaves
      await tell("beforeunload");
      stop();
      await page.waitForTimeout(500);
      await tell("pagehide");
      assert.deepEqual([await trouble.isVisible(), logged], [false, []]);
      await tell("pageshow");
      await page.waitForTimeout(100);
      assert.deepEqual([await trouble.isVisible(), logged.length], [isNeeded, errors]);
    });
  }

  test("a visit that nobody can read any more gives way to a new one", async (t) => {
    const page = await openPage(t, world.sites, {
      kept: { visit: { goals: "?" } },
      place: { scene: "answer", question: "knee-kneel" },
    });
    assert.equal(await titleOf(page), FIRST);
    assert.equal(await page.evaluate(() => sessionStorage.getItem("hundred-visit").includes("?")), false);
  });

  test("a place that is gone from the page leads to the first screen, and the visit is still there", async (t) => {
    const page = await openPage(t, world.sites, {
      kept: visitWith(["hip-socks"]),
      place: { scene: "answer", view: "gone", question: "hip-socks" },
    });
    assert.equal(await titleOf(page), FIRST);
    assert.equal(await page.locator("#trouble").isVisible(), false);
    await page.getByRole("button", { name: "Go on where you were" }).waitFor();
  });

  test("a scene that can't be drawn leads to the first screen too, and never leaves an empty page", async (t) => {
    const kept = { ...visitWith(["knee-kneel"]), rounds: [[{ name: "disability" }]] }; // an older version may have kept it another way
    const page = await openPage(t, world.sites, {
      kept,
      place: { scene: "about", round: 0, ask: 0 },
      expected: /TypeError/,
    });
    assert.equal(await titleOf(page), FIRST);
    await page.getByRole("button", { name: "Go on where you were" }).click();
    await scene(page, "heard");
    assert.match(await textOf(page, "#heard"), /Kneel down and get up again/);
  });

  test("what went wrong is said in every scene, and the guide's bar doesn't hide it", async (t) => {
    const page = await openPage(t, world.sites, {
      kept: visitWith(["knee-kneel"]),
      place: { scene: "answer", question: "knee-kneel" },
      expected: /broken on purpose/,
      before: (page) =>
        page.addInitScript(() => {
          const real = HTMLFormElement.prototype.addEventListener;
          HTMLFormElement.prototype.addEventListener = function (...all) {
            if (this.id === "ask") throw new Error("broken on purpose"); // the last thing that the page does before it is whole
            real.apply(this, all);
          };
        }),
    });
    await scene(page, "answer");
    await page.getByText("The page could not load all of its parts. Please check your connection.").waitFor();
    await page.getByRole("link", { name: "Load it again" }).click({ trial: true });
    await page.locator("#guide-box").click({ trial: true });
  });

  /** The page as soon as its first look stands, whatever comes after it. */
  async function opening(t, sites, before, expected, options) {
    const page = await openPage(t, sites, { before, expected, whole: false, ...options });
    await page.locator("#arrive h1").waitFor();
    // On a slow computer the words can stand there before the styles do. Without scripts nothing in the page can wait for them.
    if (options?.javaScriptEnabled === false) await page.waitForLoadState("load");
    else
      await page.waitForFunction(() =>
        [...document.querySelectorAll('link[rel="stylesheet"]')].every(({ sheet }) => sheet),
      );
    return page;
  }
}
