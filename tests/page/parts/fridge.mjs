// The page for the fridge: one yes, and several websites fill in together what to do in the months around the
// operation. One of them belongs to another team. Its stand-in gives back what the real one said on 24 December.

import assert from "node:assert/strict";
import test from "node:test";
import { openIn } from "../../agents/helpers/neighbour.mjs";
import { sowClockWith } from "../../agents/helpers/sow-clock.mjs";
import { atFocus, hears, listen } from "../helpers/ears.mjs";
import { goTo } from "../helpers/looks.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { boxes, caption, openPage, ready, scene, textOf, titleOf, waitForGood, write } from "../helpers/window.mjs";
import { LARGE, lookAround, lookCloser, WINDOWS } from "./looks.mjs";
import { print } from "./paper.mjs";
import { pagesOf } from "./sheet.mjs";
import { tapTwice } from "./twice.mjs";

const CLOCK = sowClockWith();
const HERE = { scene: "sheet", view: "fridge" };
const [LAPTOP, PHONE, SMALL] = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
  { width: 320, height: 568 },
];
/** The browser itself writes down every request that fails. */
const FAILED = /ERR_FAILED|Failed to (load|fetch)/;

/** Somebody who lives alone, has stairs at home and wants to kneel and to sleep. */
const HERS = {
  en: {
    words:
      "I'm 71 and live on my own. I have stairs at home. My knee operation is in March. I want to kneel in my garden and sleep through the night.",
    quote: "kneel in my garden",
    sows: "When can I plant sunflowers?",
  },
  es: {
    words:
      "Tengo 71 años y vivo sola. Tengo escaleras en casa. Me operan de la rodilla en marzo. Quiero arrodillarme en mi jardín y dormir toda la noche.",
    quote: "arrodillarme en mi jardín",
    sows: "¿Cuándo puedo sembrar girasoles?",
  },
  zh: {
    words: "我71岁，一个人住，家里有楼梯。我3月做膝盖手术。我想在花园里跪下来种花，晚上睡个整觉。",
    quote: "在花园里跪下来种花",
    sows: "我什么时候可以种向日葵？",
  },
};
const hers = (code = "en", more = {}) =>
  visitWith([{ quote: HERS[code].quote, question: "knee-kneel" }, "knee-night"], {
    taps: { sex: "woman" },
    words: [HERS[code].words, HERS[code].sows],
    ...more,
  });
/** The same, but nobody has asked what can be sown. */
const unasked = (code = "en") => hers(code, { words: [HERS[code].words] });
/** Somebody who told so much that not everything has room. */
const FULL = (code = "en") =>
  visitWith(
    [{ quote: HERS[code].quote, question: "knee-kneel" }, "knee-night", "knee-stairs", "knee-walk", "knee-shop"],
    {
      taps: { sex: "man" },
      words: [`${HERS[code].words} I drive and I still work. I can't take ibuprofen.`, HERS[code].sows],
    },
  );

const SAYS = {
  en: {
    open: "One for the fridge, too",
    title: "And one for the fridge.",
    ask: "Ask three websites",
    askTwo: "Ask two websites",
    again: "Ask again",
    print: "Print",
    first: "Which month?",
    unknown: "I don't know yet",
    filled: "Three websites filled it in. Sow Clock is another team's. The last row is our count.",
    out: "Only this goes to them: “What should somebody do before and after a new knee, month by month? They live alone and have to use stairs. They want to kneel and to sleep at night.” Sow Clock only gets asked for its list of plants. It is another team's website.",
    rows: [
      [
        "February before it",
        "Ask someone to stay the first night or longer.",
        "Ask your surgeon about a kneeling lesson. It was tested after a partial new knee, not a full one.",
      ],
      [
        "March first 2 weeks",
        "Stairs: good leg up first, new knee down first.",
        "At night, no pillow under the new knee.",
        "Take pain relief as told, before it hurts a lot.",
      ],
      ["April weeks 2 to 6", "Bad nights are common. Later there are fewer."],
      [
        "May weeks 6 to 12",
        "Go to your check-up. Tell them if pain stays.",
        "Within 2 weeks after the last frost, sow sunflowers.",
        "It's too early for you to kneel, so let somebody else do it.",
      ],
      ["June after 3 months", "Doctor says yes? Try to kneel on something soft."],
      [
        "September after 6 months",
        /^\d+ of 100 people like me could kneel down and get up again with little or no difficulty\. \d+ if you count those who found it harder\. \d+ could not\.$/,
      ],
    ],
  },
  es: {
    open: "Una también para la nevera",
    title: "Y una para la nevera.",
    ask: "Preguntar a tres páginas web",
    askTwo: "Preguntar a dos páginas web",
    again: "Volver a preguntar",
    print: "Imprimir",
    filled: "La han rellenado tres páginas web. Sow Clock es de otro equipo. La última fila es nuestro recuento.",
    out: "Solo se les envía esto: «¿Qué debe hacer una persona antes y después de una prótesis de rodilla, mes a mes? Esta persona vive sola y tiene que usar escaleras. Quiere arrodillarse y dormir por la noche.» Se envía en inglés: “What should somebody do before and after a new knee, month by month? They live alone and have to use stairs. They want to kneel and to sleep at night.” A Sow Clock solo se le pide su lista de plantas. Es una página web de otro equipo.",
    rows: [
      ["Febrero antes"],
      ["Marzo primeras 2 semanas"],
      ["Abril semanas 2 a 6"],
      [
        "Mayo semanas 6 a 12",
        "Vaya a la revisión. Diga si el dolor no se va.",
        "Como máximo 2 semanas después de la última helada, siembre girasoles.",
        "Es demasiado pronto para que usted se arrodille, así que deje que lo haga otra persona.",
      ],
      ["Junio a los 3 meses", "¿El médico lo permite? Arrodíllese en algo blando."],
      ["Septiembre a los 6 meses", /^\d+ de cada 100 personas como yo .+ \d+ no podían\.$/],
    ],
  },
  zh: {
    open: "也做一张贴在冰箱上",
    title: "冰箱上也贴一张。",
    ask: "问三个网站",
    askTwo: "问两个网站",
    again: "再问一次",
    print: "打印",
    filled: "已由三个网站填好。Sow Clock是另一个团队的。最后一行是我们统计的。",
    out: "发给它们的只有这些：“换膝关节之前和之后，每个月应该做什么？这个人的情况：一个人住和要走楼梯。这个人希望：跪下和夜里睡好觉。” 发出去的是英文：“What should somebody do before and after a new knee, month by month? They live alone and have to use stairs. They want to kneel and to sleep at night.” 只向Sow Clock要它的植物清单。它是另一个团队的网站。",
    rows: [
      ["二月 手术前"],
      ["三月 前2周"],
      ["四月 第2到6周"],
      [
        "五月 第6到12周",
        "去复查。如果一直疼，就告诉他们。",
        "在最后一次霜冻后的2周内播种向日葵。",
        "那时您跪下还太早，请让别人来做。",
      ],
      ["六月 3个月后", "医生同意了吗？在软的东西上试着跪一跪。"],
      ["九月 6个月后", /^每100个像我这样的人中，有\d+人.+\d+人做不到。$/],
    ],
  },
};

/** Whether a laptop shows the whole paper above the guide's bar, without moving anything. */
async function inOneLook(page) {
  const [[sheet], [bar]] = [await boxes(page, ".fridge-door .fridge-paper"), await boxes(page, "#guide")];
  assert.ok(
    sheet.top > 0 && sheet.bottom <= bar.top,
    `the whole page in one look: it ends at ${sheet.bottom}, and the bar begins at ${bar.top}`,
  );
}
const lead = (page) => textOf(page, ".fridge-lead");
const doing = (page, name) => page.locator(".fridge-side .do").getByRole("button", { name, exact: true });
/** Everything has come when they can take the page with them. */
const settled = (page, code = "en") => doing(page, SAYS[code].print).waitFor({ timeout: 20_000 });
/** What stands on the paper: [time, ...lines] of every row. */
const onPaper = (page) =>
  page
    .locator(".fridge-door .fridge-row")
    .evaluateAll((all) =>
      all.map((row) => [
        [...row.querySelectorAll(".time > *")].map((one) => one.textContent).join(" "),
        ...[...row.querySelectorAll("li:not(.blank) > p")].map((one) => one.textContent),
      ]),
    );
const linesOnPaper = async (page) => (await onPaper(page)).flatMap(([, ...lines]) => lines);
/** Which websites said the lines, each once. What this page says itself to one of them is not theirs. */
const sources = async (page) => [
  ...new Set(await page.locator(".fridge-door li small").filter({ hasNotText: "This page" }).allInnerTexts()),
];

function matches(rows, wanted) {
  assert.deepEqual(
    rows.map(([time]) => time),
    wanted.map(([time]) => time),
  );
  wanted.forEach(([time, ...lines], i) =>
    lines.forEach((line, n) => {
      if (line instanceof RegExp) assert.match(rows[i][n + 1], line);
      else assert.equal(rows[i][n + 1], line, time);
    }),
  );
}

export function fridge(world) {
  /** `asked` fills with the addresses at which this page asks others: the bridges, and all of Sow Clock. */
  async function open(t, { code = "en", kept = hers(code), clock = {}, before = async () => {}, ...options } = {}) {
    const asked = [],
      { recovery, evidence } = world.sites.origins;
    const page = await openPage(t, world.sites, {
      kept,
      place: HERE,
      strangers: [CLOCK.origin],
      ...options,
      before: async (page) => {
        if (code !== "en")
          await page.addInitScript((code) => {
            if (top === window && !sessionStorage.getItem("hundred-language"))
              sessionStorage.setItem("hundred-language", code);
          }, code);
        page.context().on("request", (request) => {
          const { origin, pathname } = new URL(request.url());
          if (origin === CLOCK.origin || ([recovery, evidence].includes(origin) && pathname.includes("/bridge/")))
            asked.push(request.url());
        });
        await openIn(page.context(), CLOCK, clock);
        await before(page);
      },
    });
    return { page, asked };
  }
  /** The same up to the yes, or with everything that comes back. */
  async function filled(t, options = {}) {
    const { page, asked } = await open(t, options),
      { ask } = SAYS[options.code ?? "en"];
    await doing(page, options.ask ?? ask).click();
    await settled(page, options.code);
    return { page, asked };
  }

  test("on a phone the paper waits for the button above it, so that it never jumps from under a finger", async (t) => {
    let come;
    const slow = new Promise((done) => {
      come = done;
    });
    const page = await openPage(t, world.sites, {
      ...PHONE,
      kept: hers(),
      place: HERE,
      whole: false,
      before: (page) =>
        page.route("**/neighbours.json", async (route) => {
          await slow;
          await route.continue();
        }),
    });
    await scene(page, "fridge");
    await page.locator("#fridge .fridge-lead:not(:empty)").waitFor();
    assert.equal(await page.locator("#fridge .fridge-door").isVisible(), false);
    come();
    await page.locator("#fridge .goes-out p").first().waitFor();
    assert.equal(await page.locator("#fridge .fridge-door").isVisible(), true);
  });

  test("both numbers to call show that they have the focus", async (t) => {
    const { page } = await open(t);
    await page.locator(".fridge-calls a:visible").first().waitFor();
    const links = await page.locator(".fridge-calls a:visible").all();
    assert.ok(links.length >= 2, `${links.length} links`);
    for (const link of links) {
      await link.scrollIntoViewIfNeeded();
      await page.keyboard.press("Tab"); // so that the page knows that somebody goes by keys
      await link.focus();
      assert.deepEqual((await atFocus(page)).faults, []);
    }
  });

  test("below the last answer, and only there, the way to it stands beside the one to the page for the appointment", async (t) => {
    const { page } = await open(t, { place: { scene: "answer", question: "knee-kneel" } }),
      band = page.locator("#answer:not(.asking) .onward");
    const link = band.getByRole("button", { name: SAYS.en.open }),
      onto = (name) => band.getByRole("button", { name });
    await onto("Next: sleep").waitFor();
    assert.equal(await link.count(), 0);
    await onto("Next: sleep").click();
    await onto("Make a page for my appointment").waitFor();
    await link.click();
    await scene(page, "fridge");
    await page.goBack();
    await link.waitFor();
  });

  for (const code of Object.keys(SAYS)) {
    test(`${code}: on a phone the way to it also stands beside the button of the last answer, and nothing moves for it`, async (t) => {
      const { page } = await open(t, { code, place: { scene: "answer", question: "knee-night" }, ...PHONE }),
        link = page.locator("#answer:not(.asking) .next .too");
      await link.waitFor();
      /** Where everything stands, once the last line has come. */
      const places = async (before = null) => {
        const now = await boxes(page, "#answer :is(.result, .stand, .sides, .next .btn, .info)");
        if (JSON.stringify(now) === JSON.stringify(before)) return now;
        await page.waitForTimeout(1_000);
        return places(now);
      };
      await page.waitForLoadState("networkidle");
      const all = await places(),
        [[button], [beside]] = [await boxes(page, "#answer .next .btn"), await boxes(page, "#answer .next .too")];
      assert.ok(
        beside.left > button.right &&
          beside.right <= PHONE.width &&
          beside.top >= button.top - 1 &&
          beside.bottom <= button.bottom + 1,
        `${JSON.stringify(beside)} beside ${JSON.stringify(button)}`,
      );
      await link.evaluate((one) => {
        one.style.display = "none";
      });
      assert.deepEqual(await places(), all, "without it everything stands in the same place");
      await link.evaluate((one) => {
        one.style.display = "";
      });
      await page.setViewportSize(LAPTOP);
      assert.equal(await link.isVisible(), false, "a laptop has no free place there");
      await page.setViewportSize(PHONE);
      await link.click();
      await scene(page, "fridge");
      await page.goBack();
      await link.waitFor();
    });
  }

  for (const code of Object.keys(SAYS))
    for (const [name, size] of [
      ["a laptop", LAPTOP],
      ["a phone", PHONE],
    ]) {
      test(`${code}, on ${name}: from the page for the surgeon to a full page for the fridge, with one yes`, async (t) => {
        const says = SAYS[code],
          { page, asked } = await open(t, { code, place: { scene: "sheet" }, ...size });
        await page.getByRole("button", { name: says.open }).click();
        await scene(page, "fridge");
        assert.equal(await titleOf(page), says.title);
        assert.match(page.url(), /#\/fridge$/);
        await doing(page, says.ask).waitFor();
        assert.deepEqual(await linesOnPaper(page), [], "the lines are empty before the yes");
        assert.equal(await textOf(page, ".goes-out"), says.out);
        assert.deepEqual(asked, [], "nobody is asked before the yes");
        assert.match(await textOf(page, ".fridge-calls"), /^999 .+ 111 /, "but this stands there");

        await doing(page, says.ask).press("Enter"); // in Spanish it stands on a phone where the last click was: see shared/ui/once.js
        await settled(page, code);
        assert.equal(await lead(page), says.filled);
        matches(await onPaper(page), says.rows);
        assert.equal((await linesOnPaper(page)).length, 11, "ten, and ours below Sow Clock's");
        assert.ok(asked.some((address) => address.startsWith(CLOCK.origin)));
        if (size === LAPTOP) await inOneLook(page);
        if (code === "en")
          assert.match(
            await textOf(page, ".fridge-door .origin"),
            /An AI wrote our advice from pages of the NHS, hospitals and charities, and from studies\. No doctor has read it\. Your hospital's own advice comes first\./,
          );
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
        const { evidence, recovery } = world.sites.origins,
          links = await page.locator(".fridge-paper a").evaluateAll((all) => all.map(({ href }) => href));
        const toOurs = links.filter((href) => [evidence, recovery].includes(new URL(href).origin));
        assert.ok(
          toOurs.length > 0 &&
            toOurs.every(
              (href) =>
                new URL(href).pathname === (code === "en" ? "/" : `/${code}`) && /^#[EH]\d\d$/.test(new URL(href).hash),
            ),
          `each leads to its card, in the language of this page: ${toOurs}`,
        );

        const before = await onPaper(page);
        await page.reload();
        await settled(page, code);
        assert.deepEqual(await onPaper(page), before, "after a reload");
        assert.equal(await lead(page), says.filled);
        await page.goBack();
        await scene(page, "sheet");
      });
    }

  test("each website that was asked stands in the list of who was asked, with our words and what came back", async (t) => {
    const { page } = await filled(t, { kept: hers("en", { taps: { sex: "woman" } }) });
    await page.locator("#asked").click();
    const list = await textOf(page, "dialog.asked[open] section:nth-of-type(2)");
    for (const part of [
      "The recovery desk",
      "The evidence desk",
      "Sow Clock",
      "They live alone and have to use stairs.",
      "No AI took part. This page sent the words, and the website found the answer by itself.",
      "Before the operation: Ask someone to stay the first night or longer",
      "get_crop_catalog",
      "It answered: beans: sow 1 to 2 weeks after the last frost, 50 to 65 days until the first harvest. sunflowers:",
      "Where you see dots, we left something out.",
    ])
      assert.ok(list.includes(part), `${part} is not in: ${list}`);
    assert.deepEqual(world.sites.model.askedAbout("month by month"), [], "no AI read any of it");

    // Above it stands who did what: the tap comes before what it brought, and somebody else's website is called one.
    const steps = page.locator("dialog.asked[open] .story .step");
    await steps.first().waitFor();
    const told = (await steps.allInnerTexts()).map((text) => text.replace(/\s+/g, " ").trim());
    const tap = told.findIndex((step) => /^You .*Tapped “Ask three websites”\.$/.test(step));
    assert.notEqual(tap, -1, told.join("\n"));
    assert.match(told[tap + 1], /^This page Asked the recovery desk, without an AI\. It sent \d+ of its \d+ cards\./);
    assert.match(
      told[tap + 1],
      /Asked Sow Clock, without an AI\. It is another team['’]s website\. It answered in its own words\./,
    );
    const clock = steps
      .nth(tap + 1)
      .locator("details.proof")
      .filter({ hasText: "get_crop_catalog" });
    await clock.locator("summary").click();
    assert.match(
      await clock.innerText(),
      /What went out\s+get_crop_catalog\s+What came back\s+[^]*Not sent to it: your answers to the short questions/,
    );
  });

  test("when nobody answers, the page says so, can be printed as it is, and is full after another try", async (t) => {
    let down = true;
    const { recovery, evidence, desks } = world.sites.origins,
      theirs = [recovery, evidence, CLOCK.origin, ...Object.values(desks)];
    const { page } = await open(t, {
      expected: FAILED,
      before: (page) =>
        page.context().route(
          (url) => theirs.includes(url.origin),
          (route) => (down ? route.abort() : route.fallback()),
        ),
    });
    await doing(page, "Ask three websites").click();
    await doing(page, "Ask again").waitFor({ timeout: 20_000 });
    assert.equal(await lead(page), "Nobody answered. Ask again, or print the page and write on it yourself.");
    assert.deepEqual(await linesOnPaper(page), []);
    assert.equal(await page.locator(".fridge-door .blank").count(), 10, "there is room to write");
    assert.match(await textOf(page, ".fridge-door .origin"), /^Your hospital's own advice comes first\. Made on /);
    assert.equal(await doing(page, "Print").count(), 1);
    down = false;
    await doing(page, "Ask again").click();
    await doing(page, "Ask again").waitFor({ state: "detached", timeout: 20_000 });
    await settled(page);
    assert.equal(await lead(page), SAYS.en.filled);
    matches(await onPaper(page), SAYS.en.rows);
  });

  test("a website that says nothing for 12 seconds stays out, and another try asks nobody else", async (t) => {
    const { page, asked } = await open(t, { clock: { isSilent: true } }),
      begun = Date.now();
    await doing(page, "Ask three websites").click();
    await settled(page);
    assert.ok(Date.now() - begun < 16_000);
    assert.equal(
      await lead(page),
      "Two websites filled it in. The last row is our count. No answer came from Sow Clock. The page is good without it.",
    );
    assert.ok(!(await sources(page)).includes("Sow Clock"));
    assert.doesNotMatch(await textOf(page, ".fridge-door .origin"), /Sow Clock/);
    asked.length = 0;
    const before = await onPaper(page);
    await doing(page, "Ask again").click();
    assert.deepEqual(await onPaper(page), before, "what stands there stays while one website is asked again");
    await page.waitForTimeout(500);
    assert.deepEqual([...new Set(asked.map((address) => new URL(address).origin))], [CLOCK.origin]);
  });

  test("when the hospitals can't be counted, the page speaks of several websites", async (t) => {
    const desks = Object.values(world.sites.origins.desks);
    for (const [code, says] of [
      ["en", /No answer came from our websites for the hospitals\. The page is good without them\.$/],
      ["es", /No han respondido: nuestras páginas sobre los hospitales\. La página también sirve así\.$/],
      ["zh", /没有收到我们为各家医院做的网站的回答。没有它们，这一页也能用。$/],
    ]) {
      const { page } = await open(t, {
        code,
        expected: FAILED,
        before: (page) =>
          page.context().route(
            (url) => desks.includes(url.origin),
            (route) => route.abort(),
          ),
      });
      await doing(page, SAYS[code].ask).click();
      await doing(page, SAYS[code].again).waitFor({ timeout: 20_000 });
      assert.match(await lead(page), says);
    }
  });

  for (const code of Object.keys(SAYS))
    test(`${code}: who has not asked what to sow gets no line about it, and Sow Clock is not asked`, async (t) => {
      const says = SAYS[code],
        { page, asked } = await open(t, { code, kept: unasked(code) });
      await doing(page, says.askTwo).waitFor();
      assert.doesNotMatch(await textOf(page, ".goes-out"), /Sow Clock/);
      await doing(page, says.askTwo).click();
      await settled(page, code);
      const sowing = says.rows[4][2]; // the second line at three months
      assert.ok(!(await linesOnPaper(page)).includes(sowing), sowing);
      assert.doesNotMatch(await textOf(page, "#fridge"), /Sow Clock/);
      assert.ok(!asked.some((address) => address.startsWith(CLOCK.origin)), asked.join(" "));
    });

  test("who has tapped “Ask Sow Clock” below the answer gets its line on the fridge, too", async (t) => {
    const words = [HERS.en.words.replace("in March", "in February")],
      kept = hers("en", { words, asked: ["knee-kneel"], off: true });
    const { page } = await open(t, { kept, place: { scene: "answer", question: "knee-kneel" } });
    await page.locator("#weeks .sowing").getByRole("button", { name: "Ask Sow Clock" }).click();
    await page.locator(".bed li").first().waitFor();
    await goTo(page, HERE);
    await scene(page, "fridge");
    await doing(page, "Ask three websites").click();
    await settled(page);
    assert.equal(await lead(page), SAYS.en.filled);
    assert.ok((await linesOnPaper(page)).includes("After the last frost, sow beans, sunflowers and basil."));
  });

  test("who asked about sunflowers finds only these on the fridge, after a reload, too", async (t) => {
    const kept = hers("en", { words: [HERS.en.words, "When can I plant sunflowers?"] }),
      both = [
        ["Within 2 weeks after the last frost, sow sunflowers.", "Sow Clock, another team's website", "no box"],
        ["It's too early for you to kneel, so let somebody else do it.", "This page", "a box to tick"],
      ];
    const { page } = await filled(t, { kept });
    /** The line about the sunflowers and the one right below it, each with who says it and whether it is for them to do. */
    const aboutThem = async () => {
      const all = await page
        .locator(".fridge-door li:not(.blank)")
        .evaluateAll((all) =>
          all.map((one) => [
            ...["p", "small"].map((part) => one.querySelector(part).textContent),
            one.querySelector("i").offsetWidth > 8 ? "a box to tick" : "no box",
          ]),
        );
      const at = all.findIndex(([line]) => line === both[0][0]);
      return all.slice(at, at + 2);
    };
    assert.deepEqual(await aboutThem(), both, "nobody puts our words into the mouth of another team");
    await page.reload();
    await ready(page);
    await settled(page);
    assert.deepEqual(await aboutThem(), both, "after a reload");
    const month = page.getByRole("combobox", { name: "Month of the operation" });
    await month.selectOption(await month.locator("option", { hasText: "February" }).getAttribute("value"));
    assert.deepEqual(
      await aboutThem(),
      [
        [...both[0].slice(0, 2), "a box to tick"],
        ["Have somebody there who can do it if you can't kneel yet.", "This page", "a box to tick"],
      ],
      "three months after the operation they can try it themselves, and not alone",
    );
  });

  test("a website that answered and has no line on the page is named, with the reason", async (t) => {
    const words = "I live alone and have stairs. My knee operation is in March. I want to walk without a limp.",
      kept = visitWith([{ quote: "walk without a limp", question: "knee-limp" }], {
        taps: { sex: "woman" },
        words: [words],
      });
    const { page } = await filled(t, { kept, ask: SAYS.en.askTwo });
    assert.deepEqual(
      (await sources(page)).filter((source) => /desk$/.test(source)),
      ["Recovery desk"],
    );
    assert.equal(
      await lead(page),
      "One website filled it in. The last row is our count. There was no room left for what the evidence desk sent.",
    );
  });

  test("without a joint the page asks for it first, and without a goal or a garden it asks two websites", async (t) => {
    const { page } = await open(t, { kept: null, path: "#/fridge" });
    await scene(page, "fridge");
    assert.equal(await lead(page), "What to do before and after, month by month. Which joint is it?");
    assert.match(await textOf(page, ".fridge-calls"), /^999 .+ 111 /);
    await doing(page, "My hip").click();
    await doing(page, "Ask two websites").click();
    await settled(page);
    assert.equal(await lead(page), "One website filled it in. The evidence desk had nothing for it.");
    assert.deepEqual(
      (await onPaper(page)).map(([time]) => time),
      ["Before it", "At first 2 weeks", "Weeks 2 to 6", "Weeks 6 to 12"],
    );
    assert.ok((await linesOnPaper(page)).includes("Don't cross your legs or bend down to your feet."));
    assert.match(await textOf(page, ".fridge-calls"), /sudden very bad hip pain/);
  });

  test("the month turns the times into months. After an operation in September they sow in May", async (t) => {
    const { page } = await filled(t),
      month = page.getByRole("combobox", { name: "Month of the operation" });
    assert.equal(
      await month.locator("option:checked").innerText(),
      `March ${new Date().getMonth() > 2 ? new Date().getFullYear() + 1 : new Date().getFullYear()}`,
      "the one they told",
    );
    await month.selectOption({ label: "I don't know yet" });
    assert.deepEqual(
      (await onPaper(page)).map(([time]) => time),
      ["Before it", "At first 2 weeks", "Weeks 2 to 6", "Weeks 6 to 12", "3 months", "6 months"],
    );
    const lines = await linesOnPaper(page);
    assert.equal(
      lines[lines.indexOf("In May, within 2 weeks after the last frost, sow sunflowers.") + 1],
      "In the first 3 months after the operation, let somebody else do it.",
    );
    await month.selectOption(await month.locator("option", { hasText: "September" }).getAttribute("value"));
    const rows = await onPaper(page);
    assert.deepEqual(
      rows.map(([time]) => time),
      [
        "August before it",
        "September first 2 weeks",
        "October weeks 2 to 6",
        "November weeks 6 to 12",
        "December after 3 months",
        "March after 6 months",
        "May after 8 months",
      ],
    );
    assert.deepEqual(rows.at(-1).slice(1), [
      "Within 2 weeks after the last frost, sow sunflowers.",
      "Have somebody there who can do it if you can't kneel yet.",
    ]);
    await page.reload();
    await settled(page);
    assert.deepEqual(await onPaper(page), rows, "the month is still there after a reload");
  });

  // In Spanish and Chinese the page turns after a reload, and is drawn once more. That came before the lines of our desks, and for a moment only the gardener's stood there.
  test("after a reload nothing stands there until all of it is back, even if the page is drawn once more", async (t) => {
    const { page } = await filled(t);
    let free;
    const held = new Promise((done) => {
      free = done;
    });
    await page.context().route("**/plan.json", async (route) => {
      await held;
      await route.fallback();
    });
    await Promise.all([page.waitForRequest("**/plan.json"), page.reload()]);
    await page.getByRole("combobox", { name: "Month of the operation" }).selectOption({ label: "I don't know yet" });
    assert.deepEqual([await linesOnPaper(page), await doing(page, "Print").count()], [[], 0]);
    free();
    await settled(page);
    assert.equal((await linesOnPaper(page)).length, 11);
  });

  test("with one goal less the page is empty again, because the words that go out are others", async (t) => {
    const { page } = await open(t, { place: { scene: "sheet" } });
    const toFridge = async () => {
      await page.getByRole("button", { name: SAYS.en.open }).click();
      await scene(page, "fridge");
      await doing(page, "Ask three websites").waitFor();
    };
    await toFridge();
    await doing(page, "Ask three websites").click();
    await settled(page);
    await page.goBack();
    await page.getByRole("button", { name: "Change something" }).click();
    await scene(page, "heard");
    await page.getByRole("button", { name: "Not this" }).last().click();
    await page.goBack();
    await toFridge();
    assert.deepEqual(await linesOnPaper(page), []);
    assert.match(await textOf(page, ".goes-out"), /They want to kneel\.”/);
    await doing(page, "Ask three websites").click();
    await settled(page);
    assert.deepEqual(
      (await linesOnPaper(page)).filter((line) => /^At night|^Bad nights/.test(line)),
      [],
    );
  });

  test("the lines come in one website after the other, and the page says whose turn it is", async (t) => {
    const { page } = await open(t, { still: false });
    await doing(page, "Ask three websites").waitFor();
    await page.evaluate(() => {
      globalThis.turns = [];
      globalThis.came = [];
      addEventListener("animationstart", ({ animationName, target }) => {
        if (animationName === "comes") came.push(target.textContent);
      });
      const line = document.querySelector(".fridge-lead"),
        note = () =>
          turns.push([line.innerText.trim(), document.querySelectorAll(".fridge-door li:not(.blank)").length]);
      new MutationObserver(note).observe(line, { childList: true, characterData: true, subtree: true });
    });
    const begun = Date.now();
    await doing(page, "Ask three websites").click();
    await settled(page);
    const turns = await page.evaluate(() => globalThis.turns),
      said = [...new Set(turns.map(([words]) => words))];
    const writing = said.filter((words) => / writing\.|^Counting /.test(words));
    assert.deepEqual(writing.toSorted(), [
      "Counting the NHS answers.",
      "Sow Clock is writing. It is another team's website.",
      "The evidence desk is writing.",
      "The recovery desk is writing.",
    ]);
    assert.equal(said.at(-1), SAYS.en.filled);
    const counts = turns.map(([, count]) => count);
    assert.deepEqual(
      counts,
      counts.toSorted((one, other) => one - other),
      "no line goes away again",
    );
    assert.ok(Date.now() - begun < 12_000);
    assert.equal(await page.locator(".fridge-door li:not(.blank)").count(), 11);

    const where = async () =>
      (await boxes(page, ".fridge-door li > *")).map(({ top, left, width }) => [top, left, width].map(Math.round));
    await page.waitForFunction(() => document.getAnimations().every((one) => one.playState === "finished"));
    assert.deepEqual(
      (await page.evaluate(() => globalThis.came)).toSorted(),
      (await linesOnPaper(page)).toSorted(),
      "every line comes in once",
    );
    const settledAt = await where();
    await page.reload();
    await settled(page);
    assert.deepEqual(settledAt, await where(), "a line settles where it stands when nothing moves");
  });

  // Once the others filled the page. Then the last one came, and a line went away that somebody had begun to read.
  test("whoever comes late finds a place, and no line goes off the paper for it", async (t) => {
    await Promise.all(
      [CLOCK.origin, world.sites.origins.evidence].map(async (origin) => {
        const late = Promise.withResolvers();
        const { page } = await open(t, {
          still: false,
          kept: FULL(),
          before: async (page) => {
            await page.addInitScript(waitForGood); // however long its files take then
            await page.context().route(
              (url) => url.origin === origin,
              async (route) => {
                await late.promise;
                await route.fallback();
              },
            );
          },
        });
        await doing(page, "Ask three websites").waitFor();
        await page.evaluate(() => {
          globalThis.came = new Set();
          new MutationObserver(() => {
            for (const line of document.querySelectorAll(".fridge-door li:not(.blank) > p")) came.add(line.textContent);
          }).observe(document.querySelector(".fridge-door"), { childList: true, characterData: true, subtree: true });
        });
        await doing(page, "Ask three websites").click();
        // The lines of the three others stand there, and nobody is writing.
        await page.waitForFunction(
          () =>
            document.querySelector(".fridge-lead").textContent === "One website is on it." &&
            new Set(
              [...document.querySelectorAll(".fridge-door li:not(.blank) small")]
                .map((one) => one.textContent)
                .filter((one) => one !== "This page"),
            ).size === 3,
        );
        late.resolve();
        await settled(page);
        assert.deepEqual(
          (await page.evaluate(() => [...came])).toSorted(),
          (await linesOnPaper(page)).toSorted(),
          `${origin} is late`,
        );
        assert.equal(await page.locator(".fridge-door li:not(.blank)").count(), 11, "ten, and ours below Sow Clock's");
        assert.equal((await sources(page)).length, 4, "each of them has a line");
      }),
    );
  });

  test("by ear: every row is a heading with a list, and a sentence says when the lines have come", async (t) => {
    const { page } = await open(t, { before: listen });
    await doing(page, "Ask three websites").focus();
    await page.evaluate(() => {
      globalThis.said.length = 0;
    });
    await page.keyboard.press("Enter");
    await settled(page);
    await hears(page, "heading: For my fridge", `says: ${SAYS.en.filled}`);
    for (const row of await page.locator(".fridge-door .fridge-row").all()) {
      assert.equal(await row.getByRole("heading", { level: 3 }).count(), 1);
      assert.equal(await row.getByRole("list").count(), 1);
    }
    await page.keyboard.press("Tab");
    assert.equal(
      await page.evaluate(() => document.activeElement.closest(".fridge-paper")?.className),
      "fridge-paper",
      "from the heading the keys go on into the page",
    );
    const link = page.locator(".fridge-door li a", { hasText: "Sow Clock" });
    assert.equal(await link.getAttribute("href"), "https://wbavon.github.io/sow-clock/");
    assert.match(
      await page.locator(".fridge-door li small.other").textContent(),
      /^Sow Clock, another team's website$/,
    );
  });

  for (const [code, words, says] of [
    [
      "en",
      "Can you make me a page for the fridge?",
      /^Here is the page for your fridge\. It fills in when you say yes\./,
    ],
    [
      "es",
      "¿Qué tengo que hacer y cuándo?",
      /^Aquí tiene la página para la nevera\. Se rellena cuando dé su permiso\./,
    ],
    ["zh", "给我做一张贴在冰箱上的纸", /^这是贴在冰箱上的那一页。同意以后，它才会填好。/],
  ])
    for (const off of [true, false]) {
      test(`${code}: whoever writes for it gets the page at once, ${off ? "with no AI on" : "and the AI is not asked"}`, async (t) => {
        const before = world.sites.model.askedAbout(words).length;
        const { page } = await open(t, {
          code,
          kept: hers(code, { off }),
          place: { scene: "answer", question: "knee-kneel" },
        });
        await write(page, words);
        await page.keyboard.press("Enter");
        await scene(page, "fridge");
        assert.match(await caption(page), says);
        await doing(page, SAYS[code].ask).waitFor();
        assert.equal(world.sites.model.askedAbout(words).length, before);
        await page.goBack();
        await scene(page, "answer");
      });
    }

  // After an operation in September the sowing has a row of its own. After one in March it stands in a month that is full. Our own line is right below it.
  for (const [code, operation, rows, lines] of Object.keys(SAYS).flatMap((code) => [
    [code, "09", 7, 11],
    [code, "03", 6, 11],
  ])) {
    test(`${code}, ${operation}: the longest page is one page of paper, and no month is cut in two`, async (t) => {
      const { page } = await filled(t, { code, kept: FULL(code) });
      const months = page.locator(".which-month select");
      await months.selectOption(
        (await months.locator("option").evaluateAll((all) => all.map(({ value }) => value))).find((value) =>
          value.endsWith(`-${operation}`),
        ),
      );
      assert.equal((await linesOnPaper(page)).length, lines);
      assert.equal((await onPaper(page)).length, rows);
      await inOneLook(page);
      for (const format of ["A4", "Letter"]) assert.equal(pagesOf(await page.pdf({ format })), 1, format);
      const sizes = await page
        .locator("#fridge")
        .evaluate((one) => ["--type-a4", "--type-letter"].map((name) => parseFloat(one.style.getPropertyValue(name))));
      for (const size of sizes) assert.ok(size >= 7.5, `the lines are ${(1.25 * size).toFixed(1)} points large`);
      await page.emulateMedia({ media: "print" });
      const cut = await page
        .locator(".fridge-door h3")
        .evaluateAll((all) =>
          all
            .filter(
              (one) =>
                one.scrollWidth > one.clientWidth + 1 ||
                (one.textContent.length < 12 && one.offsetHeight > 1.5 * parseFloat(getComputedStyle(one).fontSize)),
            )
            .map((one) => one.textContent),
        );
      assert.deepEqual(cut, []);
    });
  }

  test("on a laptop the small type at the foot is smaller than the lines, which need the room", async (t) => {
    const { page } = await filled(t);
    for (const size of [LAPTOP, { width: 1366, height: 768 }, { width: 1920, height: 1080 }]) {
      await page.setViewportSize(size);
      const [lines, foot] = await page.evaluate(() =>
        [".fridge-row li:not(.blank) p", ".origin"].map((part) =>
          parseFloat(getComputedStyle(document.querySelector(`.fridge-door ${part}`)).fontSize),
        ),
      );
      assert.ok(foot < lines && foot >= 12, `${size.width}x${size.height}: ${foot} pixels below lines of ${lines}`);
    }
  });

  test("after a larger window the fridge is as large as if it had never been there", async (t) => {
    const { page } = await filled(t),
      size = { width: 1440, height: 900 };
    const wide = () =>
      page.evaluate(
        () =>
          new Promise((done) => {
            requestAnimationFrame(() =>
              requestAnimationFrame(() => done(document.querySelector(".fridge-door").offsetWidth)),
            );
          }),
      );
    await page.setViewportSize(size);
    await page.evaluate(() => dispatchEvent(new Event("resize")));
    const before = await wide();
    await page.setViewportSize({ width: 2560, height: 1300 });
    assert.ok((await wide()) > before);
    await page.setViewportSize(size);
    assert.equal(await wide(), before);
  });

  test("only the paper is printed: dark words on white, and the signs that can't wait in white on black", async (t) => {
    const { page } = await filled(t),
      { blank, pale, lost, press } = await print(page);
    const band = await page
      .locator(".fridge-door .fridge-calls")
      .evaluate((one) => ({
        words: [...one.querySelectorAll("a, p")].map(({ textContent }) => textContent),
        ground: getComputedStyle(one).backgroundColor,
        adjust: getComputedStyle(one).printColorAdjust,
      }));
    assert.deepEqual({ blank, pale, lost, press }, { blank: false, pale: band.words, lost: [], press: [] });
    assert.deepEqual(
      [band.ground, band.adjust],
      ["rgb(0, 0, 0)", "exact"],
      "printers leave out what is behind the words, but not here",
    );
    const beside = await page.evaluate(() => {
      const paper = document.querySelector(".fridge-door .fridge-paper");
      return [...document.querySelectorAll("body *")]
        .filter(
          (one) =>
            !one.contains(paper) &&
            !paper.contains(one) &&
            one.checkVisibility() &&
            one.getBoundingClientRect().height > 0 &&
            one.textContent.trim(),
        )
        .map((one) => one.id || one.className);
    });
    assert.deepEqual(beside, []);
  });

  test("a page that is filled while the printer has it is as large as on the screen", async (t) => {
    const { page } = await filled(t, { kept: FULL() });
    const onScreen = await page
      .locator("#fridge")
      .evaluate(({ style }) => ["--type-a4", "--type-letter"].map((name) => [name, style.getPropertyValue(name)]));
    await page.emulateMedia({ media: "print" });
    await page.reload();
    await page.waitForFunction(
      (sizes) =>
        sizes.every(([name, size]) => document.getElementById("fridge")?.style.getPropertyValue(name) === size),
      onScreen,
    );
    for (const format of ["A4", "Letter"]) assert.equal(pagesOf(await page.pdf({ format })), 1, format);
  });

  for (const code of Object.keys(SAYS)) {
    test(`${code}: a new hip has more signs that can't wait, and the page still fits on a laptop and on paper`, async (t) => {
      const kept = visitWith(["hip-socks", "hip-walk"], {
        taps: { sex: "man" },
        words: ["My hip operation is in May. I look after my husband."],
      });
      const { page } = await open(t, { code, kept });
      await page.locator(".fridge-side .do button").click();
      await settled(page, code);
      await inOneLook(page);
      for (const format of ["A4", "Letter"]) assert.equal(pagesOf(await page.pdf({ format })), 1, format);
    });
  }

  for (const [code, { ask }] of Object.entries(SAYS)) {
    test(`${code}: in every window the words on the page for the fridge are whole and clear, and its controls easy to hit`, async (t) => {
      const { page } = await open(t, { code, kept: FULL(code) });
      await lookAround(page, [LARGE, ...WINDOWS], "the empty page");
      await lookCloser(page, "the empty page");
      await doing(page, ask).click();
      await settled(page, code);
      await lookAround(page, [LARGE, ...WINDOWS], "the full page");
      await lookCloser(page, "the full page");
    });
  }

  test("a slow second tap gives no yes to something that nobody has read, and prints nothing", async (t) => {
    for (const gap of [150, 700]) {
      const { page, asked } = await open(t, {
        ...PHONE,
        isMobile: true,
        hasTouch: true,
        kept: null,
        path: "#/fridge",
        before: (page) =>
          page.addInitScript(() => {
            window.printed = 0;
            window.print = () => {
              window.printed += 1;
            };
          }),
      });
      await tapTwice(page, doing(page, "My knee"), gap);
      await doing(page, "Ask two websites").waitFor();
      await page.waitForTimeout(500);
      assert.deepEqual(asked, [], "it went out unread");
      await tapTwice(page, doing(page, "Ask two websites"), gap);
      await settled(page);
      await page.waitForTimeout(500);
      assert.equal(await page.evaluate(() => window.printed), 0);
      assert.equal(new Set(asked).size, asked.length, "they were asked twice");
    }
  });

  test("on the smallest phone nothing sticks out, and the buttons stand below the paper, too", async (t) => {
    for (const code of Object.keys(SAYS)) {
      const { page } = await filled(t, { code, kept: FULL(code), ...SMALL });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, code);
      const wide = await page
        .locator(".fridge-door, .fridge-side")
        .locator("p, h2, h3, small, button, a")
        .evaluateAll((all) =>
          all
            .filter(
              (one) =>
                one.checkVisibility() &&
                (one.getBoundingClientRect().right > innerWidth ||
                  (one.scrollWidth > one.clientWidth + 1 && getComputedStyle(one).display !== "inline")),
            )
            .map((one) => one.textContent),
        );
      assert.deepEqual(wide, [], code);
      const [[paper], [below]] = [await boxes(page, ".fridge-door"), await boxes(page, ".fridge-below .do")];
      assert.ok(below.top > paper.bottom, code);
      assert.equal(
        await page.locator(".fridge-below").getByRole("button", { name: SAYS[code].print, exact: true }).count(),
        1,
      );
    }
  });

  test("a daughter gets a page for her mum's fridge", async (t) => {
    const kept = visitWith([{ quote: "kneel in her garden", question: "knee-kneel" }], {
      words: ["My mum needs a new knee in March. She lives on her own and wants to kneel in her garden again."],
    });
    const { page } = await filled(t, { kept, ask: SAYS.en.askTwo });
    assert.equal(await textOf(page, ".fridge-door h2"), "For the fridge");
    assert.match((await linesOnPaper(page)).at(-1), /^\d+ of 100 people like my mum could /);
  });

  test("the words can be copied, in the order in which they are read", async (t) => {
    const { page } = await filled(t, { permissions: ["clipboard-read", "clipboard-write"] });
    await doing(page, "Copy the words").click();
    const text = (await page.evaluate(() => navigator.clipboard.readText())).replaceAll("\r\n", "\n"); // Windows gives back its own line ends
    assert.match(
      text,
      /^For my fridge\nA new knee in March \d{4}\n\nFebruary, before it\n- Ask someone to stay the first night or longer\. \(Recovery desk\)\n/,
    );
    assert.match(
      text,
      /\n- Within 2 weeks after the last frost, sow sunflowers\. \(Sow Clock\)\n- It's too early for you to kneel, so let somebody else do it\. \(This page\)\n\nJune, after 3 months\n- [^\n]+\n\nSeptember, after 6 months\n- \d+ of 100 .+ \(NHS answers\)\n\n999: Chest pain, trouble breathing/,
    );
  });
}
