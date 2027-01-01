// What a visitor can say yes to: what the guide offers to ask, and the letters that wait on the page.

/** The offer in the guide's bar. */
export const offer = (page) => page.locator("#guide .offer");

/** On a phone nothing is offered at a number before the button to the next one has been in sight. So this goes down there, as a visitor does. */
export async function downToNext(page) {
  await page.locator("#answer:not(.asking) .next .btn").waitFor();
  await page.evaluate(() => {
    const { bottom } = document.querySelector("#answer .next").getBoundingClientRect(),
      { top } = document.getElementById("guide").getBoundingClientRect();
    scrollBy({ top: Math.max(0, Math.ceil(bottom - top)) + 8, behavior: "instant" });
  });
}

/**
 * Waits for an offer and brings its slips, and with them the button that sends them. Where they would have
 * covered the people, they come with one more tap. A tap sooner than this was meant for something else.
 */
export async function openSlips(page) {
  await offer(page).waitFor();
  await page.waitForTimeout(800);
  if (await page.locator(".slips").isVisible()) return;
  await offer(page).locator(".what").click();
  await page.waitForTimeout(1600); // the yes stands where the finger was
}

/** Says yes to the slips. In a low window that takes one tap more: "Read on" comes first, until all the words have been in sight. */
export async function sayYes(page) {
  const button = (name) => offer(page).getByRole("button", { name });
  const on = button(/^(Read on|Seguir leyendo|继续往下看)$/);
  while (await on.isVisible()) {
    await on.click();
    await page.waitForTimeout(1600); // the yes stands where the finger was
  }
  await button(/^(Ask( both)?|Preguntar( a las dos)?|去问|两个都问)$/).click();
}

/** Answers when the guide shows what it would send. A tap sooner than this was meant for something else. */
export async function answerRequest(page, name = "Send it") {
  const button = page.locator("dialog.request[open]").getByRole("button", { name });
  await button.waitFor();
  await page.waitForTimeout(800);
  await button.click();
}

/** The link below the evidence desk's cards that has another team's tool check their studies. Only a tap asks CiteGuard. */
export const checkStudies = (page) =>
  page
    .locator("#found")
    .getByRole("button", { name: /^(Have another team's tool|Que la herramienta de otro equipo|请另一个团队的工具)/ })
    .evaluate((button) => button.click());

/** Waits until both desks have answered, has their studies checked, and waits until CiteGuard has answered, too. */
export const threeAnswered = async (page) => {
  await checkStudies(page);
  await page.locator("#found h1", { hasText: "Three other websites have answered." }).waitFor();
};

/** What the AI of our two desks was given to read with these words in it, but for what its own tools brought it. */
export const readByDesks = (model, words) =>
  model
    .askedAbout(words)
    .filter(
      ({ last, tools }) =>
        last.role === "user" && ["website_find_evidence", "website_first_weeks"].some((tool) => tools.includes(tool)),
    )
    .map(({ last }) => last.content);

/** The letters in a part of the page, with their one button. */
export const letter = (page, part) => page.locator(`${part} .letters`);

/**
 * Says yes to them, and waits for what comes back. With a click such as screen readers send: one of the mouse counts there only a
 * second after the last one in the same place (once.js), and a key goes to the title of the scene if the page turns to that just then.
 */
export async function askHere(page, part) {
  await letter(page, part)
    .locator("button:enabled")
    .evaluate((button) => button.click());
  await letter(page, part).waitFor({ state: "detached" });
}
