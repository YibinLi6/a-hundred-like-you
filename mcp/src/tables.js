// The tables of our main site, read once for all questions of the next few minutes. Count checks each of them against
// its hash, and asks again only for what did not come. Nothing about a question stays here.

import { Words } from "../agents/words.js";
import { Count } from "../count/count.js";
import { SITES } from "./sites.js"; // written by build.mjs

const FRESH = 3 * 60_000; // ms after which new tables on our websites are noticed at the latest

/** Count asks for a file afresh when it doesn't fit the others. A browser calls that "reload". Cloudflare refuses the word. */
const fetchFile = (address, { cache, ...options } = {}) =>
  fetch(address, { ...options, ...(cache && { cache: "no-store" }) });

async function open() {
  // A Worker may send only so many requests for one question, so it takes the nine files.
  const count = await Count.open({ base: `${SITES.main}/`, fetch: fetchFile, askEach: false });
  return { count, words: new Words(count.catalogue) };
}

let opened = null, // the promise of { count, words }
  until = 0;

/** Resolves to { count, words }. */
export function openTables() {
  if (opened && Date.now() < until) return opened;
  const now = open();
  opened = now;
  until = Date.now() + FRESH;
  now.catch(() => {
    if (opened === now) opened = null; // so that the next question tries again
  });
  return now;
}
