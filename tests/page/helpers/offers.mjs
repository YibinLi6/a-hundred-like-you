// What the guide offers to ask, as a visitor gets to it.

/** The offer in the guide's bar. */
export const offer = (page) => page.locator("#guide .offer");

/**
 * Waits for an offer and brings its slips, and with them the button that sends them. Where they would have
 * covered the people, they come with one more tap. A tap sooner than this was meant for something else.
 */
export async function openSlips(page) {
  await offer(page).waitFor();
  await page.waitForTimeout(800);
  if (await page.locator(".slips").isVisible()) return;
  await offer(page).locator(".what").click();
  await page.waitForTimeout(800);
}
