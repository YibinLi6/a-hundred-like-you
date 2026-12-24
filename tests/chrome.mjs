// Opens the browser of our tests: Chrome or Chromium where the challenge's own check looks for them, or what
// the variable CHROME names.

import { chromium } from "playwright-core";
import { ChromeSession } from "../vendor/conformance/chrome_session.mjs";

/** :param options: what Playwright's launch() takes */
export async function openChrome(options) {
  const executablePath = ChromeSession.locate(null);
  if (!executablePath) throw new Error("There is no Chrome here. If yours isn't in the usual place, put its path into the variable CHROME.");
  return chromium.launch({ executablePath, ...options });
}
