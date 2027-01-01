// The quiet button on a card of the evidence desk: whether the studies behind that card have been withdrawn. What it
// finds is the same visit's as on the page for the appointment (studies.mjs), so nobody is asked twice.

import assert from "node:assert/strict";
import test from "node:test";
import { THEIRS } from "../../agents/helpers/citeguard.mjs";
import { hears, listen, saidAfterName } from "../helpers/ears.mjs";
import { goTo } from "../helpers/looks.mjs";
import { CARDS, cardsFor, cardsOn, numbersOf, studiesOf } from "../helpers/studies.mjs";
import { visitWith } from "../helpers/visits.mjs";
import { ready, scene, textOf } from "../helpers/window.mjs";
import { BOTH, comesBack, day, logOf, LOOKED, openWith } from "./studies.mjs";

const PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true };

/** Below the answer: E01 rests on one study, E02 on two, E03 on three. */
const KNEELING = {
  kept: visitWith(["knee-kneel"], { cards: ["E01", "E02", "E03"], taps: { sex: "woman", disability: "yes" } }),
  place: { scene: "answer", question: "knee-kneel" },
};
/** What the two desks have sent, on two sheets of paper. */
const HANDED = {
  kept: visitWith(["knee-kneel"], { cards: ["E01", "H01"] }),
  place: { scene: "answer", view: "found", refs: ["E01", "H01"], question: "knee-kneel" },
};

const on = (page, ref) => page.locator(`#card-${ref} .studies`),
  says = (page, ref) => textOf(page, `#card-${ref} .studies`);
const ask = (page, ref) => on(page, ref).getByRole("button");
/** Waits until CiteGuard has nothing to look up any more. */
const settled = (page) =>
  page.waitForFunction(
    () => {
      const all = [...document.querySelectorAll("article .studies, .leaf .studies")];
      return (
        all.length > 0 &&
        all.every(
          (one) => !one.style.minHeight && ![...one.querySelectorAll("button")].some(({ disabled }) => disabled),
        )
      );
    },
    null,
    { timeout: 25_000 },
  );

const SAYS = {
  en: {
    one: "Has this study been withdrawn? Ask CiteGuard, another team's website",
    three: "Has one of the 3 studies behind this card been withdrawn? Ask CiteGuard, another team's website",
    found: `This study has not been withdrawn. ${LOOKED}`,
    all: `None of the 3 studies behind this card has been withdrawn. ${LOOKED}`,
  },
  es: {
    one: "¿Se ha retirado este estudio? Preguntar a CiteGuard, la página web de otro equipo",
    three:
      "¿Se ha retirado alguno de los 3 estudios en los que se basa esta ficha? Preguntar a CiteGuard, la página web de otro equipo",
    found: `Este estudio no ha sido retirado. CiteGuard, la página web de otro equipo, lo consultó el ${day("es-ES")}.`,
    all: `Ninguno de los 3 estudios en los que se basa esta ficha ha sido retirado. CiteGuard, la página web de otro equipo, lo consultó el ${day("es-ES")}.`,
  },
  zh: {
    one: "这项研究被撤回了吗？问另一个团队的网站CiteGuard",
    three: "这张卡片依据的3项研究中，有被撤回的吗？问另一个团队的网站CiteGuard",
    found: `这项研究没有被撤回。CiteGuard是另一个团队的网站，它在${day("zh-CN")}查过。`,
    all: `这张卡片依据的3项研究都没有被撤回。CiteGuard是另一个团队的网站，它在${day("zh-CN")}查过。`,
  },
};

/** What a card says in English when none of its studies has been withdrawn. */
const foundOn = (ref) => {
  const { length: n } = numbersOf(ref);
  return n === 1
    ? SAYS.en.found
    : `${n === 2 ? "Neither" : "None"} of the ${n} studies behind this card has been withdrawn. ${LOOKED}`;
};

export function studiesOnCards(world) {
  async function open(t, { kept, place, ...options } = KNEELING) {
    const { page, went } = await openWith(t, world, { kept, place, ...options });
    await scene(page, place.view ?? place.scene);
    await page.locator(".studies").first().waitFor({ state: "attached" });
    return { page, went };
  }

  for (const code of Object.keys(SAYS))
    for (const [name, size] of [
      ["a laptop", {}],
      ["a phone", PHONE],
    ]) {
      test(`${code}, on ${name}: each card has one quiet button, and speaks only of its own studies`, async (t) => {
        const { one, three, found, all } = SAYS[code],
          { page, went } = await open(t, { ...KNEELING, code, ...size });
        if (size.isMobile) {
          assert.equal(await on(page, "E01").isVisible(), false, "a card that is folded shows its head only");
          for (const ref of ["E01", "E03"]) await page.locator(`#card-${ref} summary`).press("Enter");
        }
        assert.deepEqual(
          [await says(page, "E01"), await says(page, "E03"), went],
          [one, three, []],
          "before the tap nothing of another website is loaded",
        );
        await ask(page, "E01").click();
        await settled(page);
        assert.equal(await says(page, "E01"), found);
        assert.equal(await ask(page, "E01").count(), 0, "it has said all it can");
        assert.deepEqual(
          [await says(page, "E03"), (await logOf(page)).map(([what]) => what)],
          [three, [numbersOf("E01")[0]]],
          "nobody has asked about the others",
        );
        if (size.isMobile)
          assert.equal(
            await page.locator("#card-E01 details").evaluate((details) => details.open),
            true,
            "the card stays unfolded",
          );
        await ask(page, "E03").press("Enter");
        await settled(page);
        assert.equal(await says(page, "E03"), all);
        assert.deepEqual(
          (await logOf(page)).map(([what]) => what),
          [numbersOf("E01")[0], numbersOf("E03").join(", ")],
        );
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
      });
    }

  test("what a card has learned stands on the page for the appointment, too, and the other way round", async (t) => {
    const { page } = await openWith(t, world, {
      kept: visitWith(BOTH, { asked: BOTH, taps: { sex: "woman", disability: "yes" } }),
      place: { scene: "sheet" },
    });
    const box = page.locator("#sheet .still-stands");
    await box.getByRole("button").waitFor();
    // The two cards with a question on that page: the one on kneeling, and the one on sleep.
    const cards = (await cardsOn(page)).filter((ref) => numbersOf(ref).length > 0),
      asked = numbersOf(...(await cardsFor(page))),
      n = asked.length,
      refs = BOTH.map((id) => cards.find((ref) => CARDS.get(ref).goals.includes(id)));
    const goToCard = async (i) => {
      await goTo(page, { scene: "answer", question: BOTH[i] });
      await scene(page, "answer");
      await on(page, refs[i]).waitFor();
    };
    await goToCard(0);
    await ask(page, refs[0]).click();
    await settled(page);
    await goTo(page, { scene: "sheet" });
    await scene(page, "sheet");
    const known = numbersOf(refs[0]).length,
      words = await textOf(page, "#sheet .still-stands");
    assert.ok(
      words.startsWith(
        `${known} of the ${n} studies behind your questions ${known === 1 ? "was looked up, and it has not" : "were looked up, and none of them has"} been withdrawn. ${LOOKED} The page says so, too. Ask about the other `,
      ),
      words,
    );
    await box.getByRole("button", { name: "Ask about the other" }).click();
    await page.waitForFunction(
      (n) => document.querySelector("#sheet .still-stands").innerText.trim().startsWith(`None of the ${n} studies`),
      n,
    );
    await page.reload();
    await ready(page);
    for (const [i, ref] of refs.entries()) {
      await goToCard(i);
      assert.equal(await says(page, ref), foundOn(ref), "a reload keeps it");
    }
    const first = numbersOf(refs[0]);
    assert.deepEqual(
      (await logOf(page)).map(([what]) => what),
      [first.join(", "), asked.filter((doi) => !first.includes(doi)).join(", ")],
      "nobody asks twice about the same study",
    );
  });

  test("while it looks for one card, the buttons of the others wait", async (t) => {
    const { page } = await open(t, { ...KNEELING, site: { wait: 900 } });
    await ask(page, "E03").click();
    assert.match(await says(page, "E03"), /^CiteGuard has looked up 0 of 3\./);
    assert.deepEqual([await ask(page, "E03").count(), await ask(page, "E01").isDisabled()], [0, true]);
    await page.waitForFunction(() =>
      /^CiteGuard has looked up 2 of 3\. 10\./.test(
        document.querySelector("#card-E03 .studies").innerText.replace(/\s+/g, " ").trim(),
      ),
    );
    await settled(page);
    assert.deepEqual([await says(page, "E03"), await ask(page, "E01").isEnabled()], [SAYS.en.all, true]);
  });

  test("a withdrawn study is told first on its card, and nobody is told to ask what comes from it", async (t) => {
    const { page } = await open(t, {
      ...KNEELING,
      site: { about: { [numbersOf("E01")[0]]: { isRetracted: true }, [numbersOf("E02")[1]]: { isRetracted: true } } },
    });
    const card = () => textOf(page, "#card-E01"),
      { title, ask: question } = CARDS.get("E01");
    assert.ok((await card()).startsWith(title) && (await card()).includes(question));
    await ask(page, "E01").click();
    await page.locator("#card-E01 .withdrawn").waitFor();
    assert.ok(
      (await card()).startsWith(`This study has been withdrawn. Don't rely on it. ${LOOKED} ${title}`),
      await card(),
    );
    assert.deepEqual([(await card()).includes(question), await on(page, "E01").isVisible()], [false, false]);
    assert.equal(
      await page.evaluate(() => document.activeElement.className),
      "withdrawn",
      "whoever listens or goes by keys is where it stands",
    );
    assert.equal(
      await page.locator("#card-E01 .studies").textContent(),
      "",
      "nothing else is said of it, not even where nobody sees it",
    );
    const [top, bar] = await page.evaluate(() =>
      [document.activeElement.getBoundingClientRect(), document.getElementById("guide").getBoundingClientRect()].map(
        ({ top }) => top,
      ),
    );
    assert.ok(top >= 0 && top < bar, "and sees it");
    // Of several studies behind a card it is the second one. Then it is named.
    await ask(page, "E02").click();
    await page.locator("#card-E02 .withdrawn").waitFor();
    const { source, year } = CARDS.get("E02").also[0];
    assert.ok(
      (await textOf(page, "#card-E02")).startsWith(
        `A study behind this card has been withdrawn. Don't rely on the card. ${source}, ${year} ${LOOKED}`,
      ),
      await textOf(page, "#card-E02"),
    );
    await goTo(page, { scene: "sheet" });
    await scene(page, "sheet");
    const paper = await textOf(page, "#sheet .table .paper");
    for (const ref of ["E01", "E02"]) assert.ok(!paper.includes(CARDS.get(ref).ask), `${ref} is off the paper`);
    assert.ok(
      paper
        .replaceAll("’", "'")
        .includes(`This study has been withdrawn: ${studiesOf("E01")[0].name}. Don't rely on it.`),
      paper,
    );
  });

  test("a work that it cites, half an answer and none: the card says what each of them means", async (t) => {
    const [first, second, third] = numbersOf("E03");
    const { page } = await open(t, {
      ...KNEELING,
      site: {
        about: {
          [first]: { referencesScanned: 85, retractedReferences: [{ title: THEIRS }] },
          [second]: { crossrefChecked: false },
          [third]: { doi: "10.1/another" },
        },
      },
    });
    await ask(page, "E03").click();
    await settled(page);
    const { source, year } = CARDS.get("E03");
    assert.equal(
      await says(page, "E03"),
      `2 of the 3 studies behind this card were looked up, and none of them has been withdrawn. ${LOOKED} ${source}, ${year}: one of the 85 works that it cites has been withdrawn. For 1 of them it could only look in one of two registers of research. That alone does not make a study wrong. It gave no answer about the other one. That says nothing about it. Ask about the other one`,
    );
    await comesBack(page);
    await ask(page, "E03").click();
    await settled(page);
    assert.match(await says(page, "E03"), /^None of the 3 studies behind this card has been withdrawn\./);
    assert.doesNotMatch(await page.content(), /pills/);
  });

  test("when CiteGuard doesn't answer, the card says that this means nothing, and its button is there again", async (t) => {
    const { page } = await open(t, { ...KNEELING, isSilent: true });
    await ask(page, "E01").click();
    await page.getByText("CiteGuard can't be reached right now.").first().waitFor({ timeout: 9000 });
    await settled(page);
    assert.equal(
      await says(page, "E01"),
      "CiteGuard can't be reached right now. That says nothing about the study. Ask CiteGuard, another team's website",
    );
    assert.equal(
      await says(page, "E02"),
      "Has one of the 2 studies behind this card been withdrawn? Ask CiteGuard, another team's website",
      "about that one nobody has asked",
    );
    await comesBack(page);
    await ask(page, "E01").click();
    await page.waitForFunction(() =>
      /not been withdrawn/.test(document.querySelector("#card-E01 .studies").textContent),
    );
    assert.equal(await says(page, "E01"), SAYS.en.found);
  });

  test("on what the desks have sent, one link below the cards asks about their studies, and the card says what was found", async (t) => {
    const { page, went } = await open(t, HANDED),
      leaves = page.locator("#found .leaf");
    for (const button of await leaves.getByRole("button", { name: /^Read more/ }).all()) await button.click();
    assert.deepEqual([await page.locator("#found .studies:visible").count(), went], [0, []]);
    await page.locator("#found .check-studies button").click();
    await page.locator("#found .studies:visible", { hasText: "withdrawn" }).waitFor();
    await settled(page);
    assert.equal(await textOf(page, "#found .studies:visible"), SAYS.en.found);
    await goTo(page, KNEELING.place);
    await scene(page, "answer");
    await on(page, "E01").waitFor();
    assert.equal(await says(page, "E01"), SAYS.en.found, "below the answer it says the same");
  });

  test("on a phone the link to a withdrawn study can be tapped while its card is folded", async (t) => {
    const { page } = await open(t, {
      ...KNEELING,
      ...PHONE,
      site: { about: { [numbersOf("E02")[1]]: { isRetracted: true } } },
    });
    await page.locator("#card-E02 summary").press("Enter");
    await ask(page, "E02").click();
    await page.locator("#card-E02 .withdrawn a").waitFor();
    await page.locator("#card-E02 summary").press("Enter");
    const isOnTop = await page.locator("#card-E02 .withdrawn a").evaluate((link) => {
      link.scrollIntoView({ block: "center", behavior: "instant" });
      const { left, top, width, height } = link.getClientRects()[0];
      return link.contains(document.elementFromPoint(left + width / 2, top + height / 2));
    });
    assert.ok(isOnTop);
  });

  test("on paper a card has no button, and says what was found", async (t) => {
    const { page } = await open(t);
    await ask(page, "E01").click();
    await settled(page);
    await page.emulateMedia({ media: "print" });
    assert.deepEqual([await on(page, "E01").isVisible(), await on(page, "E03").isVisible()], [true, false]);
  });

  test("by ear and by keys: whom it asks, that it looks, and what it found, each once", async (t) => {
    const { page } = await open(t, { ...KNEELING, site: { wait: 400 }, before: listen });
    await ask(page, "E03").focus();
    assert.equal(await saidAfterName(page), "Has one of the 3 studies behind this card been withdrawn?");
    await page.evaluate(() => {
      globalThis.said.length = 0;
    });
    await ask(page, "E01").focus();
    assert.equal(await saidAfterName(page), "Has this study been withdrawn?");
    await page.keyboard.press("Enter");
    await settled(page);
    await hears(
      page,
      "button: Ask CiteGuard, another team's website",
      "paragraph: …",
      "says: CiteGuard is looking.",
      `says: ${SAYS.en.found}`,
    );
    assert.equal(
      await page.evaluate(() => document.activeElement.closest("#card-E01 .studies") !== null),
      true,
      "the focus is where the button was",
    );
  });
}
