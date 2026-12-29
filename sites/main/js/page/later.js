// A scene that the first look can do without. The rest of it comes when somebody goes there, or a little before.

import { el } from "../../ui/dom.js";
import { tell } from "../../ui/ears.js";
import { t } from "../../ui/translate.js";

const MISSING = t`This page did not load.`;

/** Whether our website can be reached. Loading the page without a line would leave the visitor with nothing. */
const canBeReached = () =>
  fetch(location.pathname, { cache: "no-store" }).then(
    ({ ok }) => ok,
    () => false,
  );

/**
 * section  where the scene stands
 * words    the part of it that is there from the start, with its title. When the rest does not load, it says so here
 * load     fetches the rest: a promise of a function that makes the scene, { show(), leave?() }
 *
 * Returns { isHere, come(), show(), leave() }. After a failure the next call tries again.
 */
export function later({ section, words, load }) {
  let coming = null,
    make = null,
    scene = null,
    note = null;

  function come() {
    coming ??= load().then(
      (rest) => {
        make = rest;
      },
      (error) => {
        coming = null;
        throw error;
      },
    );
    return coming;
  }

  /** The scene may have a title of its own. Whoever is at the one from before goes over to that. */
  function begin() {
    const isAtTitle = words.contains(document.activeElement);
    scene ??= make();
    scene.show();
    if (isAtTitle && !section.contains(document.activeElement))
      section.querySelector("h1").focus({ preventScroll: true });
  }

  async function wait(tap) {
    if (note?.contains(document.activeElement)) words.querySelector("h1").focus({ preventScroll: true });
    note?.remove();
    try {
      await come();
    } catch {
      // In Safari a script that another one needs stays missing until the page is loaded again. The visit is kept.
      if (tap && (await canBeReached())) return location.reload();
      note = el(
        "div",
        { class: "unloaded" },
        el("p", {}, MISSING),
        el("button", { class: "btn", type: "button", onClick: wait }, t`Try again`),
      );
      words.append(note);
      tell(MISSING);
      return;
    }
    if (!section.hidden) begin();
  }

  return {
    get isHere() {
      return make !== null;
    },
    come,
    show: () => (make ? begin() : wait()),
    leave: () => scene?.leave?.(),
  };
}
