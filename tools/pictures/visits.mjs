// Pictures of the real pages. Each walks through them the way a visitor does, by tapping what is there.

/** A button in the scene that is on the page now. */
const button = (page, name) => page.locator("main > section:not([hidden])").getByRole("button", { name }).first();

export const VISITS = {
  /**
   * The first example on the page, from a woman with a disability who can't kneel. Our texts have the same one. The guide
   * has noticed that she lives alone, and holds out the letters it would like to send.
   */
  async answer(page) {
    await page.locator("#arrive textarea").fill(await page.locator("[data-example]").first().textContent());
    // With a key: the page takes a second click in the same place, a moment after the first, for a slip of the hand.
    for (const name of ["Find people like me", /^Yes, go on/, "No, not at all", "Most nights", "Yes", "A woman"])
      await button(page, name).press("Enter");
    await button(page, /^Next: /).waitFor();
    await page.locator(".offer .slips").waitFor();
  },
};
