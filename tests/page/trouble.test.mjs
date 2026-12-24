// What can go wrong on somebody's own computer: their network, their browser, their blockers, their hands, their
// clock. A test marked `todo` fails today, and its comment says what a person would notice. review/trouble.md has the
// whole list, with what to change and where.

import { after, before, describe } from "node:test";
import { NEEDS_DATA } from "../needs.mjs";
import { openSites } from "./helpers/sites.mjs";
import { browser } from "./helpers/window.mjs";
import { troubleHands } from "./parts/trouble-hands.mjs";
import { troubleKeeping } from "./parts/trouble-keeping.mjs";
import { troubleLeaving } from "./parts/trouble-leaving.mjs";
import { troubleNetwork } from "./parts/trouble-network.mjs";
import { troubleOlder } from "./parts/trouble-older.mjs";

const skip = NEEDS_DATA || (browser ? false : "needs Google Chrome");
const world = { sites: null };
let opening;

before(() => (opening = open()));
after(async () => {
  await opening.catch(() => {}); // Node doesn't wait for `before` when none of these tests is chosen, so this does.
  await browser?.close();
  await world.sites?.close();
});

async function open() {
  if (!skip) world.sites = await openSites();
}

const part = (name, tests) => describe(name, { concurrency: 3, skip }, () => tests(world));

part("what leaves the page", troubleLeaving);
part("a bad line", troubleNetwork);
part("an older or a stricter browser", troubleOlder);
part("what the tab keeps, the printer and the clock", troubleKeeping);
part("hands that do something else", troubleHands);
