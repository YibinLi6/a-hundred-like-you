// Starts the experiments of "Check our work". Each one stands alone: if one fails, the others work.

import { Count } from "../../count/count.js";
import { keepApart } from "../../js/apart.js";
import { memory } from "../../js/page/memory.js";
import { PlainError } from "../../kit/lib/plain-error.js";
import { el, fill, number } from "../../ui/dom.js";
import { countOnce } from "../../ui/once.js";
import { Blank } from "./blank.js";
import { Change } from "./change.js";
import { ATTACK, GOAL } from "./example.js";
import { five } from "./five.js";
import { openForLinks } from "./fold.js";
import { Hospital } from "./hospital.js";
import { hostile } from "./hostile.js";
import { Leaving } from "./leaving.js";
import { Lie } from "./lie.js";
import { load } from "./load.js";
import { OwnCount } from "./own-count.js";
import { Partners } from "./partners.js";
import { keepPlace } from "./place.js";
import { plugs } from "./plugs.js";
import { fails } from "./press.js";
import { Published, SITE } from "./published.js";
import { drawModels, MODELS, reading } from "./reading.js";
import { recipe } from "./recipe.js";
import { Taps } from "./taps.js";
import { Together } from "./together.js";
import { two } from "./two.js";
import { without } from "./without.js";
import { sayError, sayNobody } from "./words.js";
import { figureSeen } from "./your-figure.js";

const REGION = "north-east";
if (/[?&]example\b/.test(location.search)) keepApart("example"); // whoever comes from there counts her figure
const find = (selector) => document.querySelector(selector);

const started = [];
/**
 * Starts one part of the page. If it fails, `place` says why, the buttons of an experiment stay off, and `rest` goes:
 * a selector for what would stand there with nothing in it. The other parts go on.
 */
const start = (place, work, rest = null) =>
  started.push(
    work().catch((error) => {
      const experiment = find(place).closest(".try");
      for (const node of [find(place), experiment?.querySelector("[data-aloud]")])
        if (node) node.textContent = sayError(error);
      if (experiment) fails(...experiment.querySelectorAll(".soon"));
      if (rest) for (const node of document.querySelectorAll(rest)) node.hidden = true;
    }),
  );

// Here a second tap would take the first one back, or cut it short. In the first experiment everybody may press as fast as they like.
for (const id of ["blank", "change", "hospital", "tap"]) countOnce(document.getElementById(id));

openForLinks();
const letPlaceGo = keepPlace();

// The browser's Back button can bring this page back as it was. If the reader has started again on the main page
// since then, nothing of their visit may stand here any more.
const shown = JSON.stringify(memory.shown);
addEventListener("pageshow", ({ persisted }) => {
  if (persisted && JSON.stringify(memory.shown) !== shown) location.reload();
});

// The last experiment lists what leaves this page, so its recorder starts before anything else.
let taps;
const leaving = new Leaving({ onEntry: () => taps?.refresh() });

// From the nine files: somebody who counts their own records here needs the tables of all questions.
const counting = Count.open({ base: SITE.href, askEach: false });
const partnering = counting.then((count) => Partners.open(count));
/** What the regions add up to for the question of our example. Without a single region there is nothing to count with. */
const example = counting.then(async (count) => {
  const counted = await count.table(GOAL);
  if (!counted.regions.some(({ ok }) => ok)) throw new PlainError(sayNobody(counted.regions));
  return counted;
});
const numbers = load("check/numbers.json");
const facts = load("catalogue/facts.json");

two(find("[data-two]"));
plugs(find("#plug"));

start("#together [data-status]", async () => {
  const published = await Published.open();
  const together = new Together(find("#together"), published);
  offerOtherTables(published, together);
  if (published.source) showSource(published.source);
  await together.open(REGION, GOAL);
});

start("[data-five]", async () =>
  five({ table: find("[data-five]"), sure: find("[data-sure]") }, await example, REGION),
);

start(
  "#blank [data-file]",
  async () =>
    new Blank(
      find("#blank"),
      await facts.catch((cause) => {
        throw new PlainError("The numbers for these pictures can't be loaded right now. Load the page again.", {
          cause,
        });
      }),
    ),
);

start("#change [data-status]", () => new Change(find("#change"), find("#prints")).open(), "#change .bench");

start("[data-any-missing]", async () =>
  without({ table: find("[data-without]"), says: find("[data-any-missing]") }, await example),
);

start(
  "#count [data-status]",
  async () => {
    const {
      sources: { files },
    } = await numbers.catch((cause) => {
      throw new PlainError("The list of the files can't be loaded right now. Load the page again.", { cause });
    });
    const sources = files.map(({ copy, ...file }) => ({
      ...file,
      copy: { ...copy, address: new URL(`check/${copy.path}`, SITE).href },
    }));
    const count = await counting;
    new OwnCount(find("#count"), { count, sources, seen: figureSeen(count.catalogue) });
  },
  "#count :is(.loom, .note)",
);

start(
  "[data-no-recipe]",
  async () => {
    const { recipe: about } = await numbers.catch((cause) => {
      throw new PlainError("The formulas can't be loaded right now. Load the page again.", { cause });
    });
    recipe(find("[data-recipe]"), about);
  },
  "[data-recipe] dl",
);

start(
  "#hospital [data-status]",
  async () => new Hospital(find("#hospital"), await (await counting).table(ATTACK.goal)),
  "#hospital .court",
);

start("#lie [data-verdict]", async () => {
  const [count, partners] = await Promise.all([counting, partnering]);
  new Lie(find("#lie"), { count, partners });
});

start("[data-hostile] [data-card]", async () => hostile(find("[data-hostile]"), await partnering));

start(
  "#tap [data-status]",
  async () => {
    const [count, partners] = await Promise.all([counting, partnering, example]);
    taps = new Taps(find("#tap"), { count, partners, leaving });
    await taps.open();
  },
  "#tap :is(.press, .you, .floor)",
);

start("[data-no-results]", async () => {
  await reading(find("[data-reading]")).catch((cause) => {
    for (const part of document.querySelectorAll("[data-reading] .folds, .answers ul")) part.hidden = true;
    throw new PlainError("The results of our tests can't be loaded right now. Load the page again.", { cause });
  });
  // The build says whether our tests of the AI models are there.
  const { models } = await numbers.catch(() => ({}));
  if (models) drawModels(find("[data-models]"), await load(`check/${MODELS}`));
});

facts
  .catch(() => ({}))
  .then((known) => {
    for (const node of document.querySelectorAll("[data-fact]"))
      node.textContent = known[node.dataset.fact]?.text ?? "(a number that can't be loaded right now)";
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

/** The first experiment works with every region and every question, not only with the ones we chose. */
function offerOtherTables({ regions, catalogue }, together) {
  const form = find("[data-other-table]");
  find("[data-all-desks]").textContent = number(regions.reduce((total, region) => total + region.desks, 0));
  fill(
    form.elements.region,
    regions.map(({ id, name, desks }) => el("option", { value: id }, `${name}, ${desks} desks`)),
  );
  fill(
    form.elements.question,
    [
      ["knee", "Knee"],
      ["hip", "Hip"],
    ].map(([joint, label]) =>
      el(
        "optgroup",
        { label },
        catalogue.questions
          .filter((question) => question.joint === joint)
          .map(({ id, name }) => el("option", { value: id }, name)),
      ),
    ),
  );
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    find("#together").scrollIntoView();
    find("#together-title").focus({ preventScroll: true });
    together.open(form.elements.region.value, form.elements.question.value);
  });
}
