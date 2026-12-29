// The main page in the installed Chrome, on sites that are served the way they will be online. A
// model that the tests write stands in for the AI, and everything between it and the page is real.

import { after, before, describe } from "node:test";
import { NEEDS_DATA } from "../needs.mjs";
import { openSites } from "./helpers/sites.mjs";
import { browser } from "./helpers/window.mjs";
import { answer } from "./parts/answer.mjs";
import { asked } from "./parts/asked.mjs";
import { asking } from "./parts/asking.mjs";
import { asksBack } from "./parts/asks-back.mjs";
import { cards } from "./parts/cards.mjs";
import { checkPart } from "./parts/check.mjs";
import { closest } from "./parts/closest.mjs";
import { comparePart } from "./parts/compare.mjs";
import { down } from "./parts/down.mjs";
import { ears } from "./parts/ears.mjs";
import { example } from "./parts/example.mjs";
import { figurePart } from "./parts/figure.mjs";
import { first } from "./parts/first.mjs";
import { fridge } from "./parts/fridge.mjs";
import { guide } from "./parts/guide.mjs";
import { handed } from "./parts/handed.mjs";
import { hospitalPart } from "./parts/hospital.mjs";
import { how } from "./parts/how.mjs";
import { inStudiesPart } from "./parts/in-studies.mjs";
import { languages } from "./parts/languages.mjs";
import { listenerPart } from "./parts/listener.mjs";
import { looks } from "./parts/looks.mjs";
import { manyPart } from "./parts/many.mjs";
import { movement } from "./parts/movement.mjs";
import { offers } from "./parts/offers.mjs";
import { paper } from "./parts/paper.mjs";
import { pulled } from "./parts/pulled.mjs";
import { questionsOnPage } from "./parts/questions.mjs";
import { secondTap } from "./parts/second-tap.mjs";
import { setup } from "./parts/setup.mjs";
import { sheet } from "./parts/sheet.mjs";
import { sowing } from "./parts/sowing.mjs";
import { story } from "./parts/story.mjs";
import { studies } from "./parts/studies.mjs";
import { studiesOnCards } from "./parts/studies-cards.mjs";
import { studiesInTheGuide } from "./parts/studies-guide.mjs";
import { twice } from "./parts/twice.mjs";
import { urgentPart } from "./parts/urgent.mjs";
import { walk } from "./parts/walk.mjs";
import { whosePart } from "./parts/whose.mjs";
import { withoutAi } from "./parts/without-ai.mjs";
import { wrongPart } from "./parts/wrong.mjs";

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

// Several windows at once, but each part has its own turn.
const part = (name, tests) => describe(name, { concurrency: 3, skip }, () => tests(world));

part("the first screen", first);
part("a sign that needs help now", urgentPart);
part("what the listener hears", listenerPart);
part("how it works", how);
part("movement", movement);
part("what it looks like", looks);
part("the AI settings", setup);
part("the guide", guide);
part("what the guide offers", offers);
part("what one yes brings", secondTap);
part("letters to our two desks", asked);
part("who did what", story);
part("what other websites sent back", handed);
part("what a desk asks back", asksBack);
part("our two desks without an AI", withoutAi);
part("a visit from end to end", walk);
part("by ear and by keys alone", ears);
part("what the visitor said, and the short questions", asking);
part("what nobody was asked about", closest);
part("a visit for somebody else", whosePart);
part("the answer", answer);
part("the same figure for other people", comparePart);
part("why there are so many hospitals", manyPart);
part("what studies call the range", inStudiesPart);
part("the page goes to the figure that the guide speaks of", figurePart);
part("the cards below it", cards);
part("the same figure on the check page", checkPart);
part("what to sow once the knee may kneel", sowing);
part("an unsure hand", twice);
part("the forty questions", questionsOnPage);
part("one hospital", hospitalPart);
part("what went well, what went wrong", wrongPart);
part("the sheet", sheet);
part("whether the studies behind it still stand", studies);
part("whether the studies behind a card still stand", studiesOnCards);
part("whether they still stand, asked of the guide", studiesInTheGuide);
part("the page for the fridge", fridge);
part("on paper", paper);
part("the visitor's language", languages);
part("when something is out of reach", down);
part("with a plug pulled", pulled);
part("the example", example); // after "what the guide offers": both send the same words to the same model, and that one counts them
