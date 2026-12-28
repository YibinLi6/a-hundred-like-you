// "Can I trust these studies?" The guide offers to have CiteGuard look them up, with one tap or a typed yes. Code
// understands it, asks and answers, so no AI hears of it (tests/agents/withdrawn-guide.test.mjs has the turns).

import assert from "node:assert/strict";
import test from "node:test";
import { hears, listen } from "../helpers/ears.mjs";
import { goTo } from "../helpers/looks.mjs";
import { numbersOf, studiesOf } from "../helpers/studies.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { caption, scene, textOf, withoutAi, write } from "../helpers/window.mjs";
import { comesBack, day, logOf, LOOKED, openWith } from "./studies.mjs";

const PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true };
const KNEELING = {
  kept: visitWith(["knee-kneel"], { cards: ["E01", "E02"], taps: { sex: "woman", disability: "yes" } }),
  place: { scene: "answer", question: "knee-kneel" },
};
const [{ name: NAME }] = studiesOf("E01");

const SAYS = {
  en: {
    asks: "Are these studies any good?",
    yes: "Yes, please",
    tells: "Each card says how many people were studied, and what to keep in mind. ",
    offer:
      "CiteGuard, another team's website, can look up whether a study has been withdrawn, and only the numbers of the studies go there. Shall I ask it?",
    button: "Ask CiteGuard",
    found: `None of these 3 studies has been withdrawn. ${LOOKED}`,
  },
  es: {
    asks: "¿Puedo fiarme de estos estudios?",
    yes: "Sí, por favor",
    tells: "En cada ficha se dice a cuántas personas se estudió y qué hay que tener en cuenta. ",
    offer:
      "CiteGuard, la página web de otro equipo, puede consultar si un estudio ha sido retirado, y allí solo se envían los números de los estudios. ¿Le pregunto?",
    button: "Preguntar a CiteGuard",
    found: `Ninguno de estos 3 estudios ha sido retirado. CiteGuard, la página web de otro equipo, lo consultó el ${day("es-ES")}.`,
  },
  zh: {
    asks: "这些研究可靠吗？",
    yes: "好的",
    tells: "每张卡片都写着研究了多少人，以及要注意什么。",
    offer: "CiteGuard是另一个团队的网站，可以查一项研究有没有被撤回，发给它的只有研究的编号。要我去问吗？",
    button: "问CiteGuard",
    found: `这3项研究都没有被撤回。CiteGuard是另一个团队的网站，它在${day("zh-CN")}查过。`,
  },
};

/** What the guide says, without its buttons. Curly apostrophes count as straight ones. */
const line = (page) =>
  caption(page)
    .then(() => textOf(page, "#guide .sub"))
    .then((text) => text.replaceAll("’", "'"));
const button = (page, name = SAYS.en.button) =>
  page.locator("#guide .caption").getByRole("button", { name, exact: true });

export function studiesInTheGuide(world) {
  async function open(t, options = {}) {
    const { page, went } = await openWith(t, world, { ...KNEELING, ...options });
    if (!options.place) {
      await scene(page, "answer");
      await page.locator("#card-E01").waitFor({ state: "attached" });
    }
    if (!options.isWithoutAi) await page.locator("#ai[data-on]").waitFor();
    return { page, went };
  }
  async function tell(page, words) {
    await write(page, words);
    await page.keyboard.press("Enter");
  }
  /** Asks, and waits for the offer. */
  async function offered(t, { words = SAYS.en.asks, ...options } = {}) {
    const { page, went } = await open(t, options);
    await tell(page, words);
    await button(page, SAYS[options.code ?? "en"].button).waitFor();
    return { page, went };
  }

  for (const code of Object.keys(SAYS))
    for (const [name, size] of [
      ["a laptop", {}],
      ["a phone", PHONE],
    ]) {
      test(`${code}, on ${name}: it says who would look and what goes there, and one tap brings what was found`, async (t) => {
        const { asks, tells, offer, button: ask, found } = SAYS[code],
          { model } = world.sites,
          before = model.askedAbout(asks).length;
        const { page, went } = await offered(t, { code, words: asks, ...size });
        assert.equal(await line(page), `${tells}${offer}`);
        assert.deepEqual(
          [went, await logOf(page)],
          [[], []],
          "before the tap nobody is asked, and nothing of another website is loaded",
        );
        const [low, high] = await page.evaluate(() => [
          document.querySelector("#guide").getBoundingClientRect().top,
          innerHeight,
        ]);
        assert.ok(low > high * 0.3, "the bar leaves the answer in sight");
        await button(page, ask).click();
        await page.waitForFunction(
          (text) => document.querySelector("#guide .sub").textContent.replace(/\s+/g, " ").includes(text),
          found.slice(0, 12),
        );
        assert.equal(await line(page), found);
        assert.equal(await button(page, ask).count(), 0);
        assert.deepEqual(
          (await logOf(page)).map(([what]) => what),
          [numbersOf("E01", "E02").join(", ")],
        );
        assert.equal(model.askedAbout(asks).length, before, "no AI has heard of it");
        if (code === "en") {
          assert.match(
            (await textOf(page, "#card-E01 .studies")) || (await page.locator("#card-E01 .studies").textContent()),
            /^This study has not been withdrawn\./,
            "the card says it, too",
          );
          await tell(page, "Has this study been withdrawn?");
          await page.waitForFunction(() => document.querySelectorAll("#guide .sub").length > 0);
          assert.equal(await line(page), found, "asked once more, the guide knows it");
          assert.equal((await logOf(page)).length, 1);
        }
      });

      if (!size.isMobile)
        test(`${code}: a typed yes is as good as the tap`, async (t) => {
          const { asks, yes, found } = SAYS[code],
            { page, went } = await offered(t, { code, words: asks });
          assert.deepEqual(went, []);
          await tell(page, yes);
          await page.waitForFunction(
            (text) => document.querySelector("#guide .sub").textContent.replace(/\s+/g, " ").includes(text),
            found.slice(0, 12),
          );
          assert.equal(await line(page), found);
          assert.deepEqual(
            (await logOf(page)).map(([what]) => what),
            [numbersOf("E01", "E02").join(", ")],
          );
        });
    }

  test("a no is a no, and a yes to something else is none to this", async (t) => {
    const { page, went } = await offered(t);
    await tell(page, "No thanks");
    await caption(page);
    await tell(page, "Yes");
    await caption(page);
    assert.deepEqual([went, await logOf(page)], [[], []]);
  });

  test("without an AI it is the same", async (t) => {
    const { page, went } = await offered(t, { before: withoutAi, isWithoutAi: true });
    assert.equal(await line(page), `${SAYS.en.tells}${SAYS.en.offer}`);
    assert.deepEqual(went, []);
    await button(page).click();
    await page.waitForFunction(() => /^None of these/.test(document.querySelector("#guide .sub").textContent));
    assert.equal(await line(page), SAYS.en.found);
  });

  test("when CiteGuard doesn't answer, the guide says that this means nothing, and offers it again", async (t) => {
    const { page } = await offered(t, { isSilent: true });
    await button(page).click();
    assert.match(await textOf(page, "#guide .doing"), /^CiteGuard is looking\./);
    await page.waitForFunction(() => /can.t be reached/.test(document.querySelector("#guide .sub").textContent), null, {
      timeout: 9000,
    });
    assert.equal(await line(page), "CiteGuard can't be reached right now, and that says nothing about the studies.");
    await comesBack(page);
    await button(page).click();
    await page.waitForFunction(() => /^None of these/.test(document.querySelector("#guide .sub").textContent));
    assert.equal(await line(page), SAYS.en.found);
  });

  test("a withdrawn study comes first, and what got no answer can be asked about again", async (t) => {
    const [first, second] = numbersOf("E01", "E02");
    const { page } = await offered(t, {
      site: { about: { [first]: { isRetracted: true }, [second]: { doi: "10.1/another" } } },
    });
    await button(page).click();
    await page.waitForFunction(() =>
      /^This study has been withdrawn/.test(document.querySelector("#guide .sub").textContent),
    );
    assert.equal(
      await line(page),
      `This study has been withdrawn: ${NAME}. Don't rely on it. ${LOOKED} It gave no answer about 1 more, and that says nothing about it.`,
    );
    await comesBack(page);
    await button(page, "Ask about the other one").click();
    await page.waitForFunction(
      () =>
        document.querySelector("#guide .sub").checkVisibility() &&
        !/no answer/.test(document.querySelector("#guide .sub").textContent),
    );
    assert.equal(await line(page), `This study has been withdrawn: ${NAME}. Don't rely on it. ${LOOKED}`);
  });

  test("whoever has gone on isn't called back: it stands in the list of all that was said, and on the card", async (t) => {
    const { page } = await offered(t, { site: { wait: 500 } });
    await button(page).click();
    await goTo(page, { scene: "heard" });
    await scene(page, "heard");
    await page.waitForFunction(() => JSON.parse(sessionStorage.getItem("hundred-visit")).visit.studies.length === 3);
    await page.waitForTimeout(300);
    assert.equal(await page.locator("#guide .caption").isVisible(), false);
    assert.equal(
      await page.evaluate(
        () => JSON.parse(sessionStorage.getItem("hundred-visit")).agents.transcript.at(-1).parts[0].text,
      ),
      SAYS.en.found,
    );
  });

  test("where the desks' cards stand large, it means the studies behind those", async (t) => {
    const { page } = await open(t, {
      kept: visitWith(["knee-kneel"], { cards: ["E01", "E02", "H01"] }),
      place: { ...KNEELING.place, view: "found", refs: ["E01", "H01"] },
    });
    await scene(page, "found");
    await tell(page, "Has this study been withdrawn?");
    await button(page).click();
    await page.waitForFunction(() => /^This study has not/.test(document.querySelector("#guide .sub").textContent));
    assert.equal(await line(page), `This study has not been withdrawn: ${NAME}. ${LOOKED}`);
    assert.deepEqual(
      (await logOf(page)).map(([what]) => what),
      numbersOf("E01"),
    );
  });

  test("while the card has it looked up already, the guide waits for that and asks only for the rest", async (t) => {
    const { page } = await open(t, { site: { wait: 900 } });
    await page.locator("#card-E01 .studies button").click();
    await tell(page, SAYS.en.asks);
    await button(page).click();
    await page.waitForFunction(() => /^None of these/.test(document.querySelector("#guide .sub").textContent), null, {
      timeout: 20_000,
    });
    assert.deepEqual(
      (await logOf(page)).map(([what]) => what),
      [numbersOf("E01").join(", "), numbersOf("E02").join(", ")],
    );
  });

  test("by ear and by keys: the offer, that it looks, and what it found, each once", async (t) => {
    const { page } = await offered(t, { site: { wait: 400 }, before: listen });
    await page.waitForTimeout(500);
    await page.evaluate(() => {
      globalThis.said.length = 0;
    });
    await button(page).focus();
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => /^None of these/.test(document.querySelector("#guide .sub").textContent));
    await hears(
      page,
      "button: Ask CiteGuard",
      "…: …",
      "says: CiteGuard is looking.",
      `says: ${SAYS.en.found.replace("'", "’")}`,
    );
  });
}
