// Starts the page: the crowd first, so that there is something to see, then everything else.
// Whatever the visitor taps in between, js/early.js keeps until the rest is there.

import { countOnce } from "../ui/once.js";
import { giveUp, release, report } from "./early.js";
import { arrive } from "./page/arrive.js";
import { hospitalIn } from "./page/from-hospital.js";
import { ownLanguage } from "./page/language.js";
import { Stage } from "./page/stage.js";

// The names of all the other files stand in the page, where tools/preload.mjs has written them. So the
// browser can fetch them at once, but not before those that the first look needs.
document.head.append(document.getElementById("rest").content);

// On a busy computer this script can be faster than the page's styles, and without them everything has another size.
const isHere = (styles) => styles.sheet || new Promise((done) => ["load", "error"].forEach((end) => styles.addEventListener(end, done, { once: true })));
await Promise.all([...document.querySelectorAll("link[rel=stylesheet]")].map(isHere));

const hospital = hospitalIn(location.hash);
if (hospital !== null) history.replaceState(history.state, "", location.pathname + location.search);

let page = null;
countOnce(document);
const openLanguage = ownLanguage(), first = arrive();
const stage = new Stage(document.getElementById("stage"), { bar: document.getElementById("guide") });
stage.stand(first.stand);
document.getElementById("name").addEventListener("click", (event) => {
  if (!page || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  page.places.go({ scene: "arrive" });
});

// The drawings further down the page wait until the visitor comes near.
const below = document.getElementById("how");
new IntersectionObserver(([{ isIntersecting }], watch) => {
  if (!isIntersecting) return;
  watch.disconnect();
  import("./page/how.js").then(({ how }) => how(below), report);
}, { rootMargin: "50%" }).observe(below);

/**
 * "Watch an example": the address with ?example=margaret plays a recorded visit on this same page.
 * What open() returns:
 *   agents({ visit, base })   speaks in place of the real agents, with the methods and events of VisitAgents
 *   strip                     an element that stays at the top of the guide's bar
 *   note                      one line that says this is an example, for the printed sheet
 *   play(page)                begins, once the page is ready. `page` is what start() returns.
 */
async function openExample(base) {
  const name = new URLSearchParams(location.search).get("example");
  if (name === null) return null;
  const { open } = await import("../example/example.js");
  return open({ name, base });
}

try {
  const base = new URL("../", import.meta.url).href;
  const [{ start }, example] = await Promise.all([import("./page/start.js"), openExample(base)]);
  page = await start({ stage, arrive: first, base, example, hospital });
  await openLanguage(page);
  first.open(page);
  example?.play(page);
  release();
} catch (error) {
  report(error);
  giveUp(error.name === "PlainError" ? error.message : undefined);
}
