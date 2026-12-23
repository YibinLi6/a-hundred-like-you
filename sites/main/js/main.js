// Starts the page: the crowd first, so that there is something to see, then everything else.
// Whatever the visitor does in between is done as soon as the rest is there.

import { countOnce } from "../ui/once.js";
import { arrive } from "./page/arrive.js";
import { hospitalIn } from "./page/from-hospital.js";
import { Stage } from "./page/stage.js";

const NOT_LOADED = "The page could not load all of its parts. Please check your connection.";
/** After so many milliseconds somebody who waits for the rest of the page hears why, and later that it may be stuck. */
const SLOW = 600, STUCK = 12000;

const hospital = hospitalIn(location.hash);
if (hospital !== null) history.replaceState(history.state, "", location.pathname + location.search);

let page = null, failed = false;
const waiting = [];

function act(what) {
  if (page) return what(page);
  waiting.push(what);
  if (waiting.length > 1) return;
  const tell = (text, options) => { if (!page && !failed) first.trouble(text, options); };
  setTimeout(tell, SLOW, "One moment. The rest of the page is still on its way.");
  setTimeout(tell, STUCK, "This takes longer than it should. You can wait, or try again.", { again: true });
}

countOnce(document);
const first = arrive(act);
const stage = new Stage(document.getElementById("stage"), { bar: document.getElementById("guide") });
stage.stand(first.stand);
document.getElementById("name").addEventListener("click", (event) => {
  if (!page || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  page.places.go({ scene: "arrive" });
});
const settings = document.getElementById("ai");
settings.addEventListener("click", () => { if (!page) act(() => settings.click()); });

// The drawings further down the page wait until the visitor comes near.
const below = document.getElementById("how");
new IntersectionObserver(([{ isIntersecting }], watch) => {
  if (!isIntersecting) return;
  watch.disconnect();
  import("./page/how.js").then(({ how }) => how(below), (error) => console.error(error));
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
  first.trouble("");
  example?.play(page);
  for (const what of waiting.splice(0)) what(page);
} catch (error) {
  console.error(error);
  failed = true;
  first.trouble(error.name === "PlainError" ? error.message : NOT_LOADED, { again: true });
}
