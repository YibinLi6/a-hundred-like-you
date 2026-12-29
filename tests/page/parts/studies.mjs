// Whether the studies behind the questions on the page for the appointment have been withdrawn. CiteGuard, another
// team's website, looks it up after one tap. Its stand-in says what the real one said on 24 December 2026.

import assert from "node:assert/strict";
import test from "node:test";
import { CITEGUARD, citeGuard, NOT_THERE, THEIRS } from "../../agents/helpers/citeguard.mjs";
import { openIn } from "../../agents/helpers/neighbour.mjs";
import { hears, listen, saidAfterName, tabTo } from "../helpers/ears.mjs";
import { CARDS, cardsFor, cardsOn, numbersOf, studiesOf } from "../helpers/studies.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { openPage, ready, scene, textOf } from "../helpers/window.mjs";
import { pagesOf } from "./sheet.mjs";
import { tapTwice } from "./twice.mjs";

const { origin } = new URL(CITEGUARD.url),
  PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true };
export const BOTH = ["knee-kneel", "knee-night"];
export const day = (region) =>
  new Intl.DateTimeFormat(region, { day: "numeric", month: "long", year: "numeric" }).format(new Date());
export const LOOKED = `CiteGuard, another team's website, looked on ${day("en-GB")}.`;

/**
 * Opens the page with a stand-in for CiteGuard. `went` fills with every address of CiteGuard's that the page asks for.
 *
 * :param site: what the stand-in does, as citeGuard() takes it. With `isSilent` it never answers
 */
export async function openWith(
  t,
  world,
  { code = "en", site = {}, isSilent = false, before = async () => {}, ...options },
) {
  const went = [];
  const page = await openPage(t, world.sites, {
    strangers: [origin],
    ...options,
    before: async (page) => {
      if (code !== "en")
        await page.addInitScript((code) => {
          if (top === window && !sessionStorage.getItem("hundred-language"))
            sessionStorage.setItem("hundred-language", code);
        }, code);
      page.context().on("request", (request) => {
        if (request.url().startsWith(origin)) went.push(request.url());
      });
      await openIn(page.context(), citeGuard(site), { isSilent });
      await before(page);
    },
  });
  await page.waitForFunction((code) => document.documentElement.lang === code, code);
  return { page, went };
}
/** From now on CiteGuard answers as the real one did, or as `site` has it. */
export async function comesBack(page, site) {
  await page.context().unroute(`${origin}/**`);
  await openIn(page.context(), citeGuard(site));
}
/** What went out to CiteGuard and what came back, as the page itself remembers it. */
export const logOf = (page) =>
  page.evaluate(
    (name) =>
      JSON.parse(sessionStorage.getItem("hundred-visit"))
        .agents.log.filter(({ site }) => site === name)
        .map(({ what, reply, failed }) => [what, failed ?? reply.text]),
    CITEGUARD.name,
  );

/**
 * What it says when there are `n` studies behind the questions. Beside the paper it speaks of all of the visitor's questions,
 * with those that wait below. On the paper it speaks of the ones on it.
 */
const SAYS = {
  en: {
    offer: (n) =>
      n === 1
        ? "Has the study behind your questions been withdrawn? CiteGuard, another team's website, can look it up. We send it only the number of the study. Ask CiteGuard"
        : `Has one of the ${n} studies behind your questions been withdrawn? CiteGuard, another team's website, can look it up. We send it only the numbers of the studies. Ask CiteGuard`,
    found: (n) =>
      `${n === 1 ? "The study behind these questions has not" : `${n === 2 ? "Neither" : "None"} of the ${n} studies behind these questions has`} been withdrawn. ${LOOKED}`,
    more: " The page says so, too.",
  },
  // In these two the page has room for the questions on one goal.
  es: {
    offer: (n) =>
      n === 1
        ? "¿Se ha retirado el estudio en el que se basan sus preguntas? CiteGuard, la página web de otro equipo, puede consultarlo. Allí solo se envía el número del estudio. Preguntar a CiteGuard"
        : `¿Se ha retirado alguno de los ${n} estudios en los que se basan sus preguntas? CiteGuard, la página web de otro equipo, puede consultarlo. Allí solo se envían los números de los estudios. Preguntar a CiteGuard`,
    found: (n) =>
      `${n === 1 ? "El estudio en el que se basan estas preguntas no" : `Ninguno de los ${n} estudios en los que se basan estas preguntas`} ha sido retirado. CiteGuard, la página web de otro equipo, lo consultó el ${day("es-ES")}.`,
    more: " La hoja también lo dice.",
  },
  zh: {
    offer: (n) =>
      n === 1
        ? "您的问题依据的那项研究被撤回了吗？ 另一个团队的网站CiteGuard可以查。发给它的只有这项研究的编号。 问CiteGuard"
        : `您的问题依据的${n}项研究中，有被撤回的吗？ 另一个团队的网站CiteGuard可以查。发给它的只有这些研究的编号。 问CiteGuard`,
    found: (n) =>
      `这些问题依据的${n === 1 ? "那项研究" : `${n}项研究都`}没有被撤回。CiteGuard是另一个团队的网站，它在${day("zh-CN")}查过。`,
    more: "问题单上也写了这一点。",
  },
};

/** The same sentence, but on all of the visitor's questions. */
const beside = (code, n) =>
  SAYS[code]
    .found(n)
    .replace("these questions", "your questions")
    .replace("estas preguntas", "sus preguntas")
    .replace("这些问题", "您的问题");

const part = (page) => page.locator("#sheet .still-stands"),
  says = (page) => textOf(page, "#sheet .still-stands");
const ask = (page, name = /CiteGuard/) => part(page).getByRole("button", { name });
/** What the paper says of it, on the visitor's copy or on the surgeon's. In print its apostrophes are curly ones. */
const onPaper = (page, which = 0) =>
  page
    .locator("#sheet .table .looked")
    .nth(which)
    .textContent()
    .then((text) => text.trim().replaceAll("’", "'"));
const footer = (page) => textOf(page, "#sheet .table .paper footer").then((text) => text.replaceAll("’", "'"));
/** The small sheets, one for each study: "stands", "gone", or "" for one that nobody has looked up. */
const sheetsIn = (page) =>
  page.locator("#sheet .sheets span").evaluateAll((all) => all.map(({ className }) => className));
/** Waits until CiteGuard has answered, or won't any more. After a reload the box is not there at once. */
const settled = (page) =>
  page.waitForFunction(
    () => {
      const all = document.querySelector("#sheet .still-stands");
      return all && !all.hidden && !/has looked up \d|ha consultado \d|已经查了\d/.test(all.textContent);
    },
    null,
    { timeout: 20_000 },
  );
/** Waits until all of the `n` studies have their tick. */
async function allStand(page, n) {
  await page.waitForFunction((n) => document.querySelectorAll("#sheet .sheets .stands").length === n, n);
  await settled(page);
}
/** The buttons and links in a part of the window. */
const controlsIn = (page, { x, y, width, height }) =>
  page.evaluate(
    ([left, top, right, bottom]) =>
      [...document.querySelectorAll("#sheet :is(button, a, summary)")]
        .filter((one) => {
          const box = one.getBoundingClientRect();
          return one.checkVisibility() && box.left < right && box.right > left && box.top < bottom && box.bottom > top;
        })
        .map((one) => one.textContent),
    [x, y, x + width, y + height],
  );

export function studies(world) {
  /**
   * The page for the appointment, before anybody asks. `cards` are the cards with a question on it that rests on a study, and
   * `behind` are all the studies behind them. `asked` are those that CiteGuard is asked about: also the ones behind the
   * questions that wait below the paper.
   *
   * :param about: takes the numbers of these studies, first those on the paper, and returns what CiteGuard says that is
   *   different about some of them
   */
  async function open(
    t,
    {
      code = "en",
      goals = code === "en" ? BOTH : BOTH.slice(0, 1),
      kept = visitWith(goals, { taps: { sex: "woman", disability: "yes" }, asked: goals }),
      about = null,
      ...options
    } = {},
  ) {
    const { page, went } = await openWith(t, world, { code, kept, place: { scene: "sheet" }, ...options });
    await scene(page, "sheet");
    await ask(page).waitFor();
    const cards = (await cardsOn(page)).filter((ref) => numbersOf(ref).length > 0),
      all = await cardsFor(page);
    if (about) await comesBack(page, { about: about(...new Set(numbersOf(...cards, ...all))) });
    return { page, went, cards, behind: studiesOf(...cards), asked: studiesOf(...all) };
  }
  /** The same with its answers. */
  async function looked(t, options) {
    const { page, ...rest } = await open(t, options);
    await ask(page).click();
    await settled(page);
    return { page, ...rest };
  }

  for (const code of Object.keys(SAYS))
    for (const [name, size] of [
      ["a laptop", {}],
      ["a phone", PHONE],
    ]) {
      test(`${code}, on ${name}: one tap, and what CiteGuard has found stands beside the paper and on it`, async (t) => {
        const { offer, found, more } = SAYS[code],
          {
            page,
            went,
            behind: { length: onIt },
            asked: { length: n },
          } = await open(t, { code, ...size }),
          before = await cardsOn(page);
        assert.equal(await says(page), offer(n));
        assert.deepEqual(
          [went, await onPaper(page), await sheetsIn(page)],
          [[], "", Array(n).fill("")],
          "before the tap nobody is asked, and nothing of another website is loaded",
        );
        await ask(page).click();
        await settled(page);
        assert.equal((await says(page)).replaceAll(" ", ""), `${beside(code, n)}${more}`.replaceAll(" ", ""));
        assert.equal(await onPaper(page), found(onIt));
        assert.deepEqual(
          [await sheetsIn(page), await ask(page).count(), await cardsOn(page)],
          [Array(n).fill("stands"), 0, before],
        );
        if (code !== "en")
          assert.equal(await onPaper(page, 1), SAYS.en.found(onIt), "the surgeon's copy says it in English");
        for (const format of ["A4", "Letter"])
          assert.equal(pagesOf(await page.pdf({ format })), code === "en" ? 1 : 2, format);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);

        const so = [await says(page), await footer(page)],
          many = went.length;
        assert.ok(many > 0);
        await page.reload();
        await ready(page);
        await settled(page);
        await page.waitForFunction(
          (text) => document.querySelector("#sheet .still-stands").innerText.replace(/\s+/g, " ").trim() === text,
          so[0],
        );
        assert.deepEqual([await footer(page), went.length], [so[1], many], "a reload keeps it and asks nobody");
      });
    }

  test("only the numbers of the studies go out, and Who was asked has each of them", async (t) => {
    const { page, asked } = await looked(t),
      sent = asked.map(({ doi }) => doi);
    assert.deepEqual(await logOf(page), [[sent.join(", "), sent.map((doi) => `${doi}: not withdrawn.`).join(" ")]]);
    assert.equal(await textOf(page, "#asked"), "256 desks, 1 website");
    await page.locator("#asked").click();
    const list = await textOf(page, "dialog.asked[open] section:nth-of-type(2)");
    for (const words of [
      "1 other website",
      "CiteGuard, somebody else's website.",
      "citeguard-desk.netlify.app",
      ...sent,
      "No AI took part.",
    ])
      assert.ok(list.includes(words), `${words} is not in ${list}`);
  });

  test("no word of theirs is ever on the page or kept in it", async (t) => {
    const { page } = await looked(t, {
      about: (first, second) => ({ [first]: { isRetracted: true }, [second]: { doi: "10.1/another" } }),
    });
    const words = new RegExp(THEIRS.split(" ").at(-1));
    assert.doesNotMatch(await page.content(), words);
    assert.doesNotMatch(await page.evaluate(() => JSON.stringify({ ...sessionStorage })), words);
  });

  for (const [name, size, twice] of [
    ["a laptop", {}, (page, button) => button.dblclick()],
    ["a phone", PHONE, tapTwice],
  ])
    test(`while it looks, on ${name}, one study after the other gets its tick, and nothing below moves up under a second tap`, async (t) => {
      const { page, asked } = await open(t, { ...size, site: { wait: 900 } }),
        change = page.getByRole("button", { name: "Change something" });
      await page.waitForLoadState("networkidle");
      await part(page).scrollIntoViewIfNeeded();
      const at = () => change.evaluate((one) => one.getBoundingClientRect().top + scrollY),
        before = await at(),
        place = await ask(page).boundingBox();
      await twice(page, ask(page));
      assert.ok(await page.locator("#sheet").isVisible(), "they are still here");
      // The words and the ticks in one look: between two looks the next study can come in.
      const look = () =>
        page.evaluate(() => [
          document.querySelector("#sheet .still-stands .t-label").textContent.replace(/\s+/g, " "),
          [...document.querySelectorAll("#sheet .sheets span")].map(({ className }) => className),
        ]);
      const seen = [];
      for (let [text, sheets] = await look(); sheets.includes(""); [text, sheets] = await look()) {
        seen.push([text, sheets.filter(Boolean).length]);
        assert.ok((await at()) >= before - 1, "what stands below has moved up");
        await page.waitForTimeout(100);
      }
      for (const [text, ticks] of seen) assert.equal(text, `CiteGuard has looked up ${ticks} of ${asked.length}.`);
      assert.ok(new Set(seen.map(([text]) => text)).size >= 2, "it counts up");
      await settled(page);
      assert.equal((await logOf(page)).length, 1, "a second tap asks nobody again");
      // Somebody can tap again as late as this. So the place where the button was stays empty for as long as they are here.
      const gap = () =>
        change.evaluate(
          (one) =>
            one.getBoundingClientRect().top -
            document.querySelector("#sheet .still-stands > [tabindex]").getBoundingClientRect().bottom,
        );
      assert.deepEqual(
        [(await at()) >= before - 1, await controlsIn(page, place), (await gap()) > 64],
        [true, [], true],
        "nothing has moved up to where the button was",
      );
      await change.click();
      await scene(page, "heard");
      await page.goBack();
      await scene(page, "sheet");
      assert.ok((await gap()) < 40, `whoever comes back finds ${await gap()} empty pixels`);
    });

  test("a withdrawn study is told first and in plain words, and its question leaves the page", async (t) => {
    const {
      page,
      cards: [ref],
      behind: [{ doi, name, url }],
    } = await open(t, { about: (first) => ({ [first]: { isRetracted: true } }) });
    const hasIt = async () => [
      (await cardsOn(page)).includes(ref),
      (await textOf(page, "#sheet .table .paper")).replaceAll("’", "'").includes(CARDS.get(ref).ask),
    ];
    assert.deepEqual(await hasIt(), [true, true]);
    await ask(page).click();
    await settled(page);
    assert.ok(
      (await says(page)).startsWith(
        `This study has been withdrawn. Don't rely on it. ${name} Its question is not on the page any more.`,
      ),
      await says(page),
    );
    assert.equal(await part(page).getByRole("link", { name }).getAttribute("href"), url);
    assert.equal((await sheetsIn(page))[0], "gone");
    assert.deepEqual(await hasIt(), [false, false]);
    assert.ok(
      (await footer(page)).startsWith(
        `This study has been withdrawn: ${name}. Don't rely on it. Its question is not on this page.`,
      ),
    );
    assert.equal((await footer(page)).split(name).length, 2, "nothing on the page comes from it any more");
    for (const format of ["A4", "Letter"]) assert.equal(pagesOf(await page.pdf({ format })), 1, format);
    assert.ok((await logOf(page))[0][1].includes(`${doi}: withdrawn. `));
    await page.reload();
    await ready(page);
    await page.waitForFunction(
      (name) => document.querySelector("#sheet .paper footer")?.textContent.includes(`has been withdrawn: ${name}`),
      name,
    );
    assert.deepEqual(await hasIt(), [false, false], "and it doesn't come back with a reload");
  });

  test("the studies behind the question that takes its place have been looked up, too", async (t) => {
    // For one goal there is room for the next question. For two the paper can be too full, and then it waits below.
    const { page, behind } = await looked(t, {
      goals: BOTH.slice(0, 1),
      about: (first) => ({ [first]: { isRetracted: true } }),
    });
    const now = studiesOf(...(await cardsOn(page))),
      left = studiesOf(...(await cardsFor(page))),
      gone = "Its question is not on the page any more.";
    assert.ok(
      now.length > 0 && now.every(({ url }) => !behind.some((one) => one.url === url)),
      "another question on kneeling is in its place",
    );
    assert.ok((await says(page)).endsWith(`${gone} ${beside("en", left.length)}${SAYS.en.more}`), await says(page));
    assert.ok((await onPaper(page)).endsWith(SAYS.en.found(now.length)), await onPaper(page));
    assert.deepEqual([await ask(page).count(), (await logOf(page)).length], [0, 1], "nobody is asked again");
  });

  test("a study that cites a withdrawn work says so, and so does half an answer", async (t) => {
    const { page, behind, asked } = await looked(t, {
      about: (first, second) => ({
        [first]: { crossrefChecked: false },
        [second]: { referencesScanned: 85, retractedReferences: [{ title: THEIRS }] },
      }),
    });
    const more = `${behind[1].name}: one of the 85 works that it cites has been withdrawn. For 1 of them it could only look in one of two registers of research.`;
    assert.equal(await onPaper(page), `${SAYS.en.found(behind.length)} ${more}`);
    assert.equal(
      await says(page),
      `${beside("en", asked.length)} ${more} That alone does not make a study wrong. The page says so, too.`,
    );
    const [[, reply]] = await logOf(page);
    for (const words of [
      `${behind[0].doi}: not withdrawn, by one of two registers.`,
      `${behind[1].doi}: not withdrawn, but 1 of the 85 works that it cites`,
    ])
      assert.ok(reply.includes(words), `${words} is not in ${reply}`);
  });

  test("with an answer about one of them only, the page speaks of no other, and it can be asked again", async (t) => {
    const { page, behind, asked } = await looked(t, {
      about: (first, second, ...others) => ({
        [second]: { doi: "10.1/another" },
        ...Object.fromEntries(others.map((doi) => [doi, NOT_THERE])),
      }),
    });
    const sent = asked.map(({ doi }) => doi),
      others = sent.filter((doi) => doi !== behind[0].doi),
      one = (n, whose) =>
        `1 of the ${n} studies behind ${whose} questions was looked up, and it has not been withdrawn. ${LOOKED}`;
    assert.equal(
      await says(page),
      `${one(sent.length, "your")} The page says so, too. It gave no answer about the other ${others.length}. That says nothing about them. Ask about the other ${others.length}`,
    );
    assert.equal(await onPaper(page), one(behind.length, "these"));
    assert.deepEqual(
      await sheetsIn(page),
      sent.map((doi) => (doi === behind[0].doi ? "stands" : "")),
    );
    await comesBack(page);
    await ask(page, `Ask about the other ${others.length}`).click();
    await allStand(page, sent.length);
    assert.equal(await onPaper(page), SAYS.en.found(behind.length));
    assert.deepEqual(
      (await logOf(page)).map(([what]) => what),
      [sent.join(", "), others.join(", ")],
      "nobody asks twice about what is known",
    );
  });

  test("when CiteGuard doesn't answer, the page says that this means nothing, and its button is there again", async (t) => {
    const {
        page,
        behind,
        asked: { length: n },
      } = await open(t, { isSilent: true }),
      from = Date.now();
    await ask(page).click();
    await part(page).getByText("CiteGuard can't be reached right now.").waitFor({ timeout: 9000 });
    assert.ok(Date.now() - from < 8000, "six seconds are enough");
    assert.equal(
      await says(page),
      `Has one of the ${n} studies behind your questions been withdrawn? CiteGuard can't be reached right now. That says nothing about the studies. Ask CiteGuard`,
    );
    assert.equal(await onPaper(page), "");
    assert.deepEqual(await logOf(page), [], "its bridge never opened, so no number has gone out");
    await comesBack(page);
    await ask(page).click();
    await allStand(page, n);
    assert.equal(await onPaper(page), SAYS.en.found(behind.length));
  });

  test("what comes after the page has changed says only what is true of the page as it is", async (t) => {
    const { page, cards, behind } = await open(t, { site: { wait: 700 } }),
      question = CARDS.get(cards.at(-1)).ask;
    await ask(page).click();
    await page.getByRole("button", { name: `Leave this out: ${question}` }).click();
    await settled(page);
    await page.waitForFunction(() => document.querySelector("#sheet .looked").textContent);
    assert.equal(await onPaper(page), SAYS.en.found(studiesOf(...cards.slice(0, -1)).length));
    await page.locator("#sheet .table details summary").click();
    await page.getByRole("button", { name: `Put it on: ${question}` }).click();
    assert.equal(await onPaper(page), SAYS.en.found(behind.length));
  });

  test("somebody who goes on while it looks finds the answer when they come back", async (t) => {
    const {
      page,
      behind,
      asked: { length: n },
    } = await open(t, { site: { wait: 500 } });
    await ask(page).click();
    await page.getByRole("button", { name: "Change something" }).click();
    await scene(page, "heard");
    await page.waitForFunction(
      (n) => JSON.parse(sessionStorage.getItem("hundred-visit")).visit.studies.length === n,
      n,
    );
    await page.goBack();
    await scene(page, "sheet");
    await page.waitForFunction(() => document.querySelector("#sheet .looked").textContent);
    assert.deepEqual(
      [await onPaper(page), await says(page)],
      [SAYS.en.found(behind.length), `${beside("en", n)}${SAYS.en.more}`],
    );
  });

  test("in a low window it comes into sight for whoever goes there by keys, before and after", async (t) => {
    const { page } = await open(t, { width: 1280, height: 600 }),
      print = page.locator("#sheet .takes .btn").first();
    await page.evaluate(() => scrollTo(0, 500));
    await print.focus();
    await tabTo(page, "Ask CiteGuard");
    await page.keyboard.press("Enter");
    await settled(page);
    const [top, bottom, bar] = await page.evaluate(() => {
      const { top, bottom } = document.activeElement.getBoundingClientRect();
      return [top, bottom, document.getElementById("guide").getBoundingClientRect().top];
    });
    assert.ok(
      top >= 0 && bottom <= bar,
      `what was found stands from ${top} to ${bottom}, and the bar begins at ${bar}`,
    );
    await tabTo(page, "Change something");
  });

  test("without a study behind the questions nobody is asked anything", async (t) => {
    const page = await openPage(t, world.sites, { kept: visitWith(BOTH), place: { scene: "sheet" } });
    await scene(page, "sheet");
    await page.waitForLoadState("networkidle");
    assert.deepEqual([await part(page).isVisible(), await onPaper(page)], [false, ""]);
  });

  test("by ear and by keys: the button says whom it asks, and what was found is said once", async (t) => {
    const { page, asked } = await open(t, { site: { wait: 400 }, before: listen });
    await page.evaluate(() => {
      globalThis.said.length = 0;
    });
    await ask(page).focus();
    assert.equal(`${await saidAfterName(page)} Ask CiteGuard`, SAYS.en.offer(asked.length));
    await page.keyboard.press("Enter");
    await settled(page);
    await hears(
      page,
      "button: Ask CiteGuard",
      "generic: …",
      "says: CiteGuard is looking.",
      `says: ${beside("en", asked.length)}${SAYS.en.more}`,
    );
    assert.equal(
      await page.evaluate(() => document.activeElement.closest(".still-stands") !== null),
      true,
      "the focus is where the button was",
    );
  });
}
