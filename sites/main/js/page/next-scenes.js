// What nobody sees before they have written or tapped something: from what the page has heard to what other websites sent
// back (scenes.js). It is fetched once somebody begins, so that the first screen is light.

import { el, fill } from "../../ui/dom.js";
import { t } from "../../ui/translate.js";
import { later } from "./later.js";

const NAMES = ["heard", "about", "answer", "pain", "found"];

/**
 * Returns { scenes, come() }: the scenes as Places wants them, and what fetches the rest of them all. `here` is scenes.js for
 * whoever goes straight to one of them: then all are there at once, and nobody sees another scene before it.
 */
export function nextScenes(page, here) {
  let made = here?.makeScenes(page) ?? null,
    coming = null,
    isAtTitle = false; // the scenes take the place of the words that waited, and of the title that somebody was at

  function come() {
    coming ??= import("./scenes.js").then(
      ({ makeScenes }) => {
        isAtTitle = document.activeElement.matches("h1[data-waits]");
        made ??= makeScenes(page);
      },
      (error) => {
        coming = null; // the next call tries again
        throw error;
      },
    );
    return coming;
  }

  function scene(name) {
    const section = document.getElementById(name),
      heading = el("h1", { class: "t-title", tabindex: "-1", dataset: { waits: "" } }),
      words = el("div", { style: { padding: "2rem var(--side)" } }, heading);
    /** For whoever is faster than the rest of the page. */
    const rest = later({ section, words, load: () => come().then(() => () => ({ show: begin })) });
    function begin() {
      page.places.again();
      if (isAtTitle) section.querySelector("h1").focus({ preventScroll: true });
      isAtTitle = false;
    }
    return {
      section,
      get title() {
        return made?.[name].title ?? "";
      },
      show(place) {
        if (made) return made[name].show(place);
        fill(heading, t`One moment.`);
        fill(section, words);
        page.stage.arrive();
        page.stage.stand(null);
        rest.show();
      },
      leave: () => made?.[name].leave?.(),
      news: () => made?.[name].news?.() ?? [],
    };
  }

  return { scenes: Object.fromEntries(NAMES.map((name) => [name, scene(name)])), come };
}
