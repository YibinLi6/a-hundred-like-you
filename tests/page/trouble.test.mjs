// What can go wrong on somebody's own computer: their network, their browser, their blockers, their hands, their
// clock. A test marked `todo` fails today, and its comment says what a person would notice.

import { testParts } from "./helpers/parts.mjs";
import { troubleHands } from "./parts/trouble-hands.mjs";
import { troubleKeeping } from "./parts/trouble-keeping.mjs";
import { troubleLeaving } from "./parts/trouble-leaving.mjs";
import { troubleNetwork } from "./parts/trouble-network.mjs";
import { troubleOlder } from "./parts/trouble-older.mjs";

testParts({
  "what leaves the page": troubleLeaving,
  "a bad line": troubleNetwork,
  "an older or a stricter browser": troubleOlder,
  "what the tab keeps, the printer and the clock": troubleKeeping,
  "hands that do something else": troubleHands,
});
