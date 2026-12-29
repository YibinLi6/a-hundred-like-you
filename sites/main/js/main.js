// Starts the page: the crowd first, so that there is something to see, then everything else.
// Whatever the visitor taps in between, js/early.js keeps until the rest is there.

import { countOnce } from "../ui/once.js";
import { apart, giveUp, isExample, release, report } from "./early.js";
import { arrive } from "./page/arrive.js";
import { hospitalIn } from "./page/from-hospital.js";
import { ownLanguage } from "./page/language.js";
import { Stage } from "./page/stage.js";

// The names of all the other files stand in the page, where tools/preload.mjs has written them. So the
// browser can fetch them at once, but not before those that the first look needs.
document.head.append(document.getElementById("rest").content);

// On a busy computer this script can be faster than the page's styles, and without them everything has another size.
const isHere = (styles) =>
  styles.sheet ||
  new Promise((done) => ["load", "error"].forEach((end) => styles.addEventListener(end, done, { once: true })));
await Promise.all([...document.querySelectorAll("link[rel=stylesheet]")].map(isHere));

const hospital = hospitalIn(location.hash);
if (hospital !== null) history.replaceState(history.state, "", location.pathname + location.search);

let page = null;
countOnce(document);
const openLanguage = ownLanguage(),
  first = arrive();
const stage = new Stage(document.getElementById("stage"), { bar: document.getElementById("guide") });
// A hundred people who walk in need all that a slow processor has, and so does the rest of the page. There they wait until it is
// whole. Where a few frames in a row are on time the processor has time for them, and they come in at once.
const IN_A_ROW = 3;
let onTime = 0,
  last = 0;
requestAnimationFrame(function look(now) {
  if (page || isExample) return;
  onTime = now - last < 34 ? onTime + 1 : 0;
  last = now;
  if (onTime < IN_A_ROW) requestAnimationFrame(look);
  else stage.stand(first.stand);
});
document.getElementById("name").addEventListener("click", (event) => {
  if (!page || isExample || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  page.places.go({ scene: "arrive" });
});

// The drawings further down the page wait until the visitor comes near.
const below = document.getElementById("how");
new IntersectionObserver(
  (changes, watch) => {
    if (!changes.at(-1).isIntersecting) return; // a phone that is busy tells of several at once
    watch.disconnect();
    import("./page/how.js").then(({ how }) => how(below), report);
  },
  { rootMargin: "50%" },
).observe(below);

try {
  const kept = (await apart) || null;
  const base = new URL("../", import.meta.url).href;
  const { start } = await import("./page/start.js");
  page = await start({ stage, arrive: first, base, hospital, kept });
  await openLanguage(page);
  first.open(page);
  delete document.documentElement.dataset.example;
  release();
} catch (error) {
  report(error);
  giveUp(error.name === "PlainError" ? error.message : undefined);
}
