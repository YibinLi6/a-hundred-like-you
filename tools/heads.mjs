// When somebody sends a link to one of our pages, the chat shows a picture, a title and a sentence. It
// takes them from the head of the page and understands only whole web addresses. Ours differ between this
// computer and the real host. So a page names its picture "card.png", like in any link, and the build
// makes a whole address of that.

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { filesIn } from "./files.mjs";

const SHORT = /(<meta property="og:(?:image|url)" content=")([^"]+)/g;
const OWN = /<meta property="og:url" content="([^"]+)">/;

/**
 * Makes the addresses of a head whole. A page that search engines may list also tells them this address as
 * its own, so that they list it once, whatever hangs on the address that somebody took it from.
 *
 * :param address: where the page will be
 */
export function withWholeAddresses(page, address) {
  const whole = page.replace(SHORT, (_, before, short) => before + new URL(short, address).href);
  if (/<meta name="robots" content="noindex|<link rel="canonical"/.test(whole)) return whole;
  return whole.replace(OWN, (meta, own) => `${meta}<link rel="canonical" href="${own}">`);
}

/** Does that with every page in a folder that will be served at `origin`. */
export async function completeHeads(folder, origin) {
  for (const file of await filesIn(folder)) {
    if (!file.endsWith(".html")) continue;
    const page = await readFile(path.join(folder, file), "utf8"),
      complete = withWholeAddresses(page, `${origin}/${file}`);
    if (complete !== page) await writeFile(path.join(folder, file), complete);
  }
}
