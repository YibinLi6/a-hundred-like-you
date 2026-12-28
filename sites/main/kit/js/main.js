// Starts the parts of the page. Each stands on its own: if one can't load, it says so in its place, and
// the others still work.

import { PlainError } from "./kit.js";
import { Lock } from "./your-file/lock.js";
import { startThree } from "./three/three.js";

const file = async (path) => {
  const reply = await fetch(new URL(path, import.meta.url));
  if (!reply.ok) throw new Error(`${path} answered ${reply.status}`);
  return reply;
};
const json = async (path) => (await file(path)).json();

let showProof = () => {};
const lock = new Lock(() => showProof()); // one for the whole page: once it is closed, nothing can be fetched

const parts = {
  three: startThree,
  life: async (part) => (await import("./life/steps.js")).startSteps(part, await json("../data/run.json")),
  limits: async (part) => (await import("./life/limits.js")).startLimits(part),
  noise: async (part) => (await import("./noise/noise.js")).startNoise(part, await json("../../catalogue/facts.json")),
  ask: async (part) => {
    const [{ startAsk }, { startAdd }] = await Promise.all([import("./ask/ask.js"), import("./ask/add.js")]);
    await startAsk(part, { lock, showDesk: startAdd(document.querySelector("[data-add]")) });
  },
  "your-file": async (part) => {
    const [{ startYourFile }, { startProof }, messy] = await Promise.all([
      import("./your-file/your-file.js"),
      import("./your-file/proof.js"),
      file("../example/messy.csv"),
    ]);
    showProof = startProof(part.querySelector("[data-proof]"), lock);
    startYourFile(part, { lock, messy: new Uint8Array(await messy.arrayBuffer()) });
    new IntersectionObserver((entries, observer) => {
      if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
      observer.disconnect();
      lock.prepare();
    }).observe(part);
  },
};

// What the parts show from the start is no news. A screen reader says it as soon as somebody has changed something.
const quiet = document.querySelectorAll('[role="status"][aria-live="off"]');
const speak = () => {
  for (const one of quiet) one.removeAttribute("aria-live");
};
for (const kind of ["click", "input"]) addEventListener(kind, speak, { capture: true, once: true });

for (const [name, start] of Object.entries(parts)) {
  const part = document.querySelector(`[data-${name}]`);
  start(part).catch((error) => {
    console.error(error);
    const place = part.querySelector("[data-trouble]"); // where only pictures are missing, the words say it all
    speak();
    if (place) place.textContent = whatHappened(error);
  });
}

function whatHappened(error) {
  if (lock.isClosed)
    return "You opened a file before this part was here, and now your browser lets nothing in. Please load the page again.";
  return error instanceof PlainError ? error.message : "This part did not load. Please load the page again.";
}
