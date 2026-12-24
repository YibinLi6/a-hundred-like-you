// Starts the experiments of "Check our work". Each one stands alone: if one fails, the others work.

import { Count } from "../../count/count.js";
import { memory } from "../../js/page/memory.js";
import { PlainError } from "../../kit/lib/plain-error.js";
import { el, fill, number } from "../../ui/dom.js";
import { Blank } from "./blank.js";
import { Change } from "./change.js";
import { GOAL } from "./example.js";
import { five } from "./five.js";
import { hostile } from "./hostile.js";
import { Leaving } from "./leaving.js";
import { Lie } from "./lie.js";
import { load } from "./load.js";
import { OwnCount } from "./own-count.js";
import { Partners } from "./partners.js";
import { keepPlace } from "./place.js";
import { fails } from "./press.js";
import { Published, SITE } from "./published.js";
import { drawModels, MODELS, reading } from "./reading.js";
import { recipe } from "./recipe.js";
import { Taps } from "./taps.js";
import { Together } from "./together.js";
import { two } from "./two.js";
import { without } from "./without.js";
import { sayError } from "./words.js";

const REGION = "north-east";
const find = (selector) => document.querySelector(selector);

const started = [];
/** Starts one part of the page. If it fails, `place` says why, the buttons of an experiment stay off, and the other parts go on. */
const start = (place, work) => started.push(work().catch((error) => {
  const experiment = find(place).closest(".try");
  for (const node of [find(place), experiment?.querySelector("[data-aloud]")]) if (node) node.textContent = sayError(error);
  if (experiment) fails(...experiment.querySelectorAll(".soon"));
}));

const letPlaceGo = keepPlace();

// The last experiment lists what leaves this page, so its recorder starts before anything else.
let taps;
const leaving = new Leaving({ onEntry: () => taps?.refresh() });

const counting = Count.open({ base: SITE.href });
const partnering = counting.then((count) => Partners.open(count));
const numbers = load("check/numbers.json");
const facts = load("catalogue/facts.json");

two(find("[data-two]"));

start("#together [data-status]", async () => {
  const published = await Published.open();
  const together = new Together(find("#together"), published);
  const question = theirQuestion(published) ?? GOAL;
  offerOtherTables(published, together, question);
  if (published.source) showSource(published.source);
  await together.open(REGION, question);
});

start("[data-five]", async () => five({ table: find("[data-five]"), sure: find("[data-sure]") }, await (await counting).table(GOAL), REGION));

start("#blank [data-file]", async () => new Blank(find("#blank"), await facts.catch((cause) => {
  throw new PlainError("The numbers for these pictures can't be loaded right now. Load the page again.", { cause });
})));

start("#change [data-status]", () => new Change(find("#change"), find("#prints")).open());

start("[data-any-missing]", async () => without({ table: find("[data-without]"), says: find("[data-any-missing]") }, await (await counting).table(GOAL)));

start("#count [data-status]", async () => {
  const { sources: { files } } = await numbers.catch((cause) => {
    throw new PlainError("The list of the files can't be loaded right now. Load the page again.", { cause });
  });
  const sources = files.map(({ copy, ...file }) => ({ ...file, copy: { ...copy, address: new URL(`check/${copy.path}`, SITE).href } }));
  new OwnCount(find("#count"), { count: await counting, sources });
});

start("[data-no-recipe]", async () => {
  const { recipe: about } = await numbers.catch((cause) => {
    find("[data-recipe] dl").hidden = true;
    throw new PlainError("The formulas can't be loaded right now. Load the page again.", { cause });
  });
  recipe(find("[data-recipe]"), about);
});

start("#lie [data-verdict]", async () => {
  const [count, partners] = await Promise.all([counting, partnering]);
  new Lie(find("#lie"), { count, partners });
  hostile(find("[data-hostile]"), partners);
});

start("#tap [data-status]", async () => {
  const [count, partners] = await Promise.all([counting, partnering]);
  taps = new Taps(find("#tap"), { count, partners, leaving });
  await taps.open();
});

start("[data-no-results]", async () => {
  await reading(find("[data-reading]")).catch((cause) => {
    for (const part of document.querySelectorAll("[data-reading] .part:not(.answers, .floor), .answers ul")) part.hidden = true;
    throw new PlainError("The results of our tests can't be loaded right now. Load the page again.", { cause });
  });
  // The build says whether our tests of the AI models are there.
  const { models } = await numbers.catch(() => ({}));
  if (models) drawModels(find("[data-models]"), await load(`check/${MODELS}`));
});

facts.catch(() => ({})).then((known) => {
  for (const node of document.querySelectorAll("[data-fact]")) node.textContent = known[node.dataset.fact]?.text ?? "(a number that can't be loaded right now)";
});

// The last thing to change its height by itself is the first experiment, when its opening is over.
Promise.all([...started, document.fonts.ready]).then(() => setTimeout(letPlaceGo, 3000));

/** Shows the links to our source code. Until it is published they stay hidden. */
function showSource(address) {
  for (const link of document.querySelectorAll("[data-source]")) {
    link.href = `${address}${link.dataset.source}`;
    link.parentElement.hidden = false;
  }
}

/**
 * Whoever comes from an answer on the main page checks that one. This tab still knows it. An address with it
 * would stay in the browser's history, where others could read what somebody asked about.
 */
function theirQuestion({ catalogue }) {
  const last = memory.read()?.visit?.question;
  return catalogue.questions.find(({ id }) => id === last)?.id;
}

/** The first experiment works with every region and every question, not only with the ones we chose. */
function offerOtherTables({ regions, catalogue }, together, question) {
  const form = find("[data-other-table]");
  find("[data-all-desks]").textContent = number(regions.reduce((total, region) => total + region.desks, 0));
  fill(form.elements.region, regions.map(({ id, name, desks }) => el("option", { value: id }, `${name}, ${desks} desks`)));
  fill(form.elements.question, [["knee", "Knee"], ["hip", "Hip"]].map(([joint, label]) => el("optgroup", { label },
    catalogue.questions.filter((one) => one.joint === joint).map(({ id, name }) => el("option", { value: id }, name)))));
  form.elements.question.value = question;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    find("#together").scrollIntoView();
    find("#together-title").focus({ preventScroll: true });
    together.open(form.elements.region.value, form.elements.question.value);
  });
}
