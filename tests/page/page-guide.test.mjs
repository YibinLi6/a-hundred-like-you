// The guide, our two other websites and the AI settings.

import { testParts } from "./helpers/parts.mjs";
import { asked } from "./parts/asked.mjs";
import { asksBack } from "./parts/asks-back.mjs";
import { citeGuardAfterATap } from "./parts/citeguard-itself.mjs";
import { guide } from "./parts/guide.mjs";
import { handed } from "./parts/handed.mjs";
import { handsOnPaper } from "./parts/hands-on-paper.mjs";
import { listenerPart } from "./parts/listener.mjs";
import { offers } from "./parts/offers.mjs";
import { secondTap } from "./parts/second-tap.mjs";
import { setup } from "./parts/setup.mjs";
import { story } from "./parts/story.mjs";
import { withoutAi } from "./parts/without-ai.mjs";

testParts({
  "the AI settings": setup,
  "the guide": guide,
  "what the listener hears": listenerPart,
  "what the guide offers": offers,
  "what one yes brings": secondTap,
  "what CiteGuard does after a tap": citeGuardAfterATap,
  "letters to our two desks": asked,
  "who did what": story,
  "what other websites sent back": handed,
  "hands and papers": handsOnPaper,
  "what a desk asks back": asksBack,
  "our two desks without an AI": withoutAi,
});
