// The two pages that somebody can print, and whether the studies behind them still stand.

import { testParts } from "./helpers/parts.mjs";
import { fridge } from "./parts/fridge.mjs";
import { paper } from "./parts/paper.mjs";
import { sheet } from "./parts/sheet.mjs";
import { sowing } from "./parts/sowing.mjs";
import { studiesOnCards } from "./parts/studies-cards.mjs";
import { studiesInTheGuide } from "./parts/studies-guide.mjs";
import { studies } from "./parts/studies.mjs";

testParts({
  "what to sow once the knee may kneel": sowing,
  "the sheet": sheet,
  "whether the studies behind it still stand": studies,
  "whether the studies behind a card still stand": studiesOnCards,
  "whether they still stand, asked of the guide": studiesInTheGuide,
  "the page for the fridge": fridge,
  "on paper": paper,
});
