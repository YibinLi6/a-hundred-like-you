// Opens the browser of our tests: Chrome or Chromium where the challenge's own check looks for them, or what
// the variable CHROME names.
//
// It finds nothing but this computer. Where a page asks another website, the test itself answers, but Chrome
// may knock at the real one before that. So no test needs the internet, and none reaches it.

import { chromium } from "playwright-core";
import { ChromeSession } from "../vendor/conformance/chrome_session.mjs";

const ONLY_HERE = [
  "--no-proxy-server",
  "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE *.localhost, EXCLUDE 127.0.0.1",
];
/**
 * Our tests open thousands of windows. They leave the graphics card alone, so every computer draws them in the same way,
 * and none stands still because its driver does.
 */
const WITHOUT_ITS_CARD = "--disable-gpu";

/**
 * :param online: true where somebody wants to look at a website on the internet, and not at one on this computer
 * :param options: what Playwright's launch() takes
 */
export async function openChrome({ args = [], online = false, ...options } = {}) {
  const executablePath = ChromeSession.locate(null);
  if (!executablePath)
    throw new Error(
      "There is no Chrome here. If yours isn't in the usual place, put its path into the variable CHROME.",
    );
  return chromium.launch({
    executablePath,
    args: [WITHOUT_ITS_CARD, ...(online ? [] : ONLY_HERE), ...args],
    ...options,
  });
}
