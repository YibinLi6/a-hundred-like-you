// Whether one of the studies behind the evidence desk's cards has been withdrawn. After one tap CiteGuard, another team's
// website, looks up all of them. Its stand-in says what the real one said on 24 December 2026.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { inRoot } from "../../../tools/files.mjs";
import { CITEGUARD, citeGuard, THEIRS } from "../../agents/helpers/citeguard.mjs";
import { openIn } from "../../agents/helpers/neighbour.mjs";
import { hears, listen, saidAfterName } from "../../page/helpers/ears.mjs";
import { FINGER, PHONE, visit, when, WIDE } from "../helpers/browser.mjs";

const read = (file) => JSON.parse(readFileSync(inRoot("sites", "evidence", file), "utf8"));
const CARDS = read("cards.json"),
  DOIS = read("studies.json"),
  ALL = Object.keys(DOIS).length,
  { origin } = new URL(CITEGUARD.url);
const doiOf = (ref) => DOIS[CARDS.find((card) => card.ref === ref).url];
const day = (region) =>
  new Intl.DateTimeFormat(region, { day: "numeric", month: "long", year: "numeric" }).format(new Date());
/** Two of the studies cite a work that has been withdrawn. */
const REVIEW = "Saueressig and others, JAMA Network Open, 2021",
  TRIAL = "Jepson and others, Clinical Rehabilitation, 2016";

const LANGUAGES = {
  "the evidence desk": {
    title: `Has one of our ${ALL} studies been withdrawn?`,
    offer:
      "A journal withdraws a study when its results can't be relied on. CiteGuard, another team's website, can look it up. We send it only the numbers of the studies.",
    ask: "Ask CiteGuard",
    none: `None of our ${ALL} studies has been withdrawn.`,
    looked: `CiteGuard, another team's website, looked on ${day("en-GB")}.`,
    cites: (name, works) => `${name}: one of the ${works} works that it cites has been withdrawn.`,
    alone: "That alone does not make a study wrong.",
  },
  "the evidence desk in Spanish": {
    title: `¿Se ha retirado alguno de los ${ALL} estudios que citamos?`,
    offer:
      "Una revista retira un estudio cuando no es posible fiarse de sus resultados. CiteGuard, la página web de otro equipo, puede consultarlo. Allí solo se envían los números de los estudios.",
    ask: "Preguntar a CiteGuard",
    none: `Ninguno de los ${ALL} estudios que citamos ha sido retirado.`,
    looked: `CiteGuard, la página web de otro equipo, lo consultó el ${day("es-ES")}.`,
    cites: (name, works) => `${name}: uno de los ${works} trabajos que cita ha sido retirado.`,
    alone: "Eso por sí solo no significa que un estudio esté mal.",
  },
  "the evidence desk in Chinese": {
    title: `我们引用的${ALL}项研究中，有被撤回的吗？`,
    offer: "如果一项研究的结果不可靠，期刊会把它撤回。另一个团队的网站CiteGuard可以查。发给它的只有这些研究的编号。",
    ask: "问CiteGuard",
    none: `我们引用的${ALL}项研究都没有被撤回。`,
    looked: `CiteGuard是另一个团队的网站，它在${day("zh-CN")}查过。`,
    cites: (name, works) => `${name}：它引用的${works}篇论文中，有一篇已被撤回。`,
    alone: "仅凭这一点，不能说明一项研究是错的。",
  },
};

const part = (page) => page.locator("#standing"),
  says = (page) =>
    part(page)
      .locator(".says")
      .innerText()
      .then((text) => text.replace(/\s+/g, " ").trim());
const ask = (page, name) => part(page).getByRole("button", { name });
/** The small sheets, one for each study: how many got a tick, a cross, or nothing yet. */
const sheetsIn = (page) =>
  part(page)
    .locator(".sheets span")
    .evaluateAll((all) =>
      ["stands", "gone", ""].map((what) => all.filter(({ className }) => className === what).length),
    );
const settled = (page) =>
  page.waitForFunction(
    () =>
      !document.querySelector("#standing.looking") && document.querySelector("#standing .says").textContent.length > 0,
    null,
    { timeout: 40_000 },
  );
/** Everything of CiteGuard's that the page has loaded. */
const loadedOf = (page) =>
  page.evaluate(
    (origin) =>
      performance
        .getEntriesByType("resource")
        .map(({ name }) => name)
        .filter((name) => name.startsWith(origin)),
    origin,
  );

/** Opens the desk with a stand-in for CiteGuard. `site` says what is different about it, as citeGuard() takes it. */
const at = (desk, viewport, visitor, { site, isSilent = false, ...options } = {}) =>
  visit(
    desk,
    viewport,
    async (page) => {
      await openIn(page.context(), citeGuard(site), { isSilent });
      await page.locator("#guide form").waitFor(); // from now on its list can say who was asked
      await visitor(page);
    },
    options,
  );

describe("whether the studies behind the evidence desk's cards still stand", when, () => {
  for (const [desk, { title, offer, ask: button, none, looked, cites, alone }] of Object.entries(LANGUAGES)) {
    for (const [size, viewport, options] of [
      ["a laptop", WIDE, {}],
      ["a phone", PHONE, FINGER],
    ]) {
      test(`${desk}, on ${size}: one tap, and every study is looked up`, () =>
        at(
          desk,
          viewport,
          async (page) => {
            assert.equal(
              await part(page)
                .locator("h2")
                .innerText()
                .then((text) => text.replace(/\s+/g, " ")),
              title,
            );
            assert.equal(await says(page), offer);
            assert.deepEqual(
              [await loadedOf(page), await sheetsIn(page), await page.locator("#asked").isVisible()],
              [[], [0, 0, ALL], false],
              "before the tap nothing of another website is loaded",
            );
            await ask(page, button).click();
            await settled(page);
            const said = await says(page);
            assert.ok(said.replaceAll(" ", "").startsWith(`${none}${looked}`.replaceAll(" ", "")), said);
            for (const [name, works] of [
              [REVIEW, 85],
              [TRIAL, 36],
            ])
              assert.ok(said.includes(cites(name, works)), said);
            assert.ok(said.endsWith(alone), said);
            assert.deepEqual([await sheetsIn(page), await part(page).getByRole("button").count()], [[ALL, 0, 0], 0]);
            assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);

            // The review stands on two cards. The first of them says what the withdrawn trial means for it.
            await part(page).getByRole("link", { name: REVIEW }).click();
            await page.waitForFunction(() => document.getElementById("E11").open);
            assert.equal(await page.evaluate(() => location.hash), "#E11");
            if (desk === "the evidence desk")
              assert.match(
                await page.locator("#E11").innerText(),
                /Another trial in the same review was withdrawn in 2024\. It is not one of these\s8\./,
              );
          },
          options,
        ));
    }
  }

  test("it counts up while it looks, and nothing below moves up under a second tap", () =>
    at(
      "the evidence desk",
      WIDE,
      async (page) => {
        // Everything in one look: between two looks it can be through.
        const look = () =>
          page.evaluate(() => [
            document.querySelector("#standing.looking") !== null,
            document.getElementById("others").getBoundingClientRect().top + scrollY,
            document.querySelector("#standing .says").textContent,
          ]);
        const [, before] = await look(),
          seen = [];
        await ask(page, "Ask CiteGuard").dblclick();
        for (let [isLooking, below, text] = await look(); isLooking; [isLooking, below, text] = await look()) {
          const found = /^CiteGuard has looked up (\d+)\sof\s(\d+)\.10\./.exec(text);
          if (found) seen.push(found.slice(1).map(Number));
          assert.ok(Math.abs(below - before) < 1, `it was at ${before}, and is at ${below}`);
          await page.waitForTimeout(100);
        }
        assert.ok(
          seen.length > 3 && seen.at(-1)[0] > seen[0][0] && seen.every(([, all]) => all === ALL),
          JSON.stringify(seen),
        );
        assert.deepEqual(await sheetsIn(page), [ALL, 0, 0]);
      },
      { site: { wait: 20 } },
    ));

  test("Who did what has each number that went out, once, and says that no AI took part", () =>
    at("the evidence desk", WIDE, async (page) => {
      await ask(page, "Ask CiteGuard").click();
      await settled(page);
      assert.equal(await page.locator("#asked").innerText(), "Who did what");
      await page.locator("#asked").click();
      const list = await page.locator("dialog.asked[open]").innerText();
      for (const words of ["CiteGuard", "somebody else's website", new URL(origin).host, "No AI took part."])
        assert.ok(list.includes(words), words);
      const [sent, back] = await page
        .locator("dialog.asked[open] q")
        .evaluateAll((all) => all.map((one) => one.textContent))
        .then(([sent]) => [sent.split(", "), list]);
      assert.deepEqual([...sent].sort(), Object.values(DOIS).sort());
      for (const doi of sent) assert.ok(back.includes(`${doi}: not withdrawn`), doi);
    }));

  test("what somebody asks before the guide is there stands in the list, too", () =>
    at("the evidence desk", WIDE, async (page) => {
      let letIn;
      const later = new Promise((resolve) => {
        letIn = resolve;
      });
      await page.route("**/js/page/voice.js", async (route) => {
        await later;
        await route.continue();
      });
      await page.reload();
      await ask(page, "Ask CiteGuard").click();
      await settled(page);
      assert.equal(await page.locator("#asked").isVisible(), false);
      letIn();
      await page.locator("#asked").click();
      assert.equal(
        await page
          .locator("dialog.asked[open] blockquote q")
          .first()
          .textContent()
          .then((text) => text.split(", ").length),
        ALL,
      );
    }));

  test("a withdrawn study is told first, and its card says it where there was how sure anyone can be", () =>
    at(
      "the evidence desk",
      WIDE,
      async (page) => {
        const sure = page.locator("#E07 .sure"),
          before = await sure.innerText();
        await ask(page, "Ask CiteGuard").click();
        await settled(page);
        const { source, year, ask: question } = CARDS.find(({ ref }) => ref === "E07"),
          said = await says(page);
        assert.ok(
          said.startsWith(
            `One of our ${ALL} studies has been withdrawn. This study has been withdrawn: ${source}, ${year}. Don't rely on it. CiteGuard, another team's website, looked on`,
          ),
          said,
        );
        assert.deepEqual(await sheetsIn(page), [ALL - 1, 1, 0]);
        assert.notEqual(before, await sure.innerText());
        assert.equal(await sure.innerText(), "A study behind this card has been withdrawn. Don't rely on the card.");
        await part(page)
          .getByRole("link", { name: `${source}, ${year}` })
          .click();
        await page.waitForFunction(() => document.getElementById("E07").open);
        assert.ok(
          !(await page.locator("#E07").innerText()).includes(question),
          "nobody is told to ask what comes from it",
        );
      },
      { site: { about: { [doiOf("E07")]: { isRetracted: true } } } },
    ));

  test("without an answer about some of them it speaks only of the others, and asks again only for those", () =>
    at(
      "the evidence desk",
      WIDE,
      async (page) => {
        await ask(page, "Ask CiteGuard").click();
        await settled(page);
        const said = await says(page);
        assert.ok(
          said.startsWith(
            `CiteGuard has looked up ${ALL - 2} of ${ALL}. It found none that has been withdrawn. CiteGuard, another team's website, looked on`,
          ),
          said,
        );
        assert.ok(
          said.endsWith(
            "For 1 of them it could only look in one of two registers of research. It gave no answer about the other 2. That says nothing about them.",
          ),
          said,
        );
        assert.deepEqual(await sheetsIn(page), [ALL - 2, 0, 2]);
        await page.context().unroute(`${origin}/**`);
        await openIn(page.context(), citeGuard());
        await ask(page, "Ask about the other 2").click();
        await settled(page);
        assert.ok((await says(page)).startsWith(`None of our ${ALL} studies has been withdrawn.`), await says(page));
        await page.locator("#asked").click();
        const sent = await page
          .locator("dialog.asked[open] blockquote q")
          .evaluateAll((all) => all.map((one) => one.textContent.split(", ")));
        assert.deepEqual(
          sent.map(({ length }) => length),
          [ALL, 2],
        );
        assert.deepEqual(new Set(sent[1]), new Set([doiOf("E01"), doiOf("E02")]));
        assert.doesNotMatch(
          await page.content(),
          new RegExp(THEIRS.split(" ").at(-1)),
          "no word of theirs is on the page",
        );
      },
      {
        site: {
          about: {
            [doiOf("E01")]: { doi: "10.1/another" },
            [doiOf("E02")]: { isRetracted: "perhaps" },
            [doiOf("E03")]: { crossrefChecked: false },
          },
        },
      },
    ));

  test("when CiteGuard doesn't answer, it says that this means nothing, and its button is there again", () =>
    at(
      "the evidence desk",
      PHONE,
      async (page) => {
        await ask(page, "Ask CiteGuard").click();
        await page.getByText("CiteGuard can't be reached right now.").first().waitFor({ timeout: 10_000 });
        assert.equal(await says(page), "CiteGuard can't be reached right now. That says nothing about the studies.");
        assert.deepEqual(
          [
            await sheetsIn(page),
            await ask(page, "Ask CiteGuard").isVisible(),
            await page.locator("#asked").isVisible(),
          ],
          [[0, 0, ALL], true, false],
          "no number has gone out",
        );
      },
      { ...FINGER, isSilent: true },
    ));

  test("it is said what goes there, that it looks, and what it has found, each once", () =>
    at(
      "the evidence desk",
      WIDE,
      async (page) => {
        await listen(page);
        await page.reload({ waitUntil: "networkidle" });
        await page.locator("#guide form").waitFor();
        await ask(page, "Ask CiteGuard").focus();
        assert.equal(
          await saidAfterName(page),
          LANGUAGES["the evidence desk"].offer,
          "whoever comes with the Tab key hears what goes there",
        );
        await page.evaluate(() => {
          globalThis.said.length = 0;
        });
        await page.keyboard.press("Enter");
        await settled(page);
        await hears(
          page,
          "generic: CiteGuard is looking.",
          `says: None of our # studies has been withdrawn. ${LANGUAGES["the evidence desk"].looked} …`,
        );
        assert.equal(
          await page.evaluate(() => document.activeElement.className),
          "says t-text",
          "whoever goes by keys is where it stands",
        );
      },
      { site: { wait: 10 } },
    ));

  test("on paper it stands only once there is something to tell", () =>
    at("the evidence desk", WIDE, async (page) => {
      await page.emulateMedia({ media: "print" });
      assert.equal(await part(page).isVisible(), false);
      await page.emulateMedia({ media: "screen" });
      await ask(page, "Ask CiteGuard").click();
      await settled(page);
      await page.emulateMedia({ media: "print" });
      assert.equal(await part(page).isVisible(), true);
    }));
});
