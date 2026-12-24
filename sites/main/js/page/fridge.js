// One more page, for the fridge: what to do in the months around the operation. Several websites fill it in
// together, one of them of another team. What it needs is loaded when somebody opens it.

import { el } from "../../ui/dom.js";
import { t } from "../../ui/translate.js";

const STYLES = "css/fridge.css";

function addStyles() {
  const link = el("link", { rel: "stylesheet", href: STYLES });
  const here = new Promise((done, failed) => {
    link.addEventListener("load", done, { once: true });
    link.addEventListener("error", () => failed(new Error(`${STYLES} did not load`)), { once: true });
  });
  document.head.append(link);
  return here.catch((error) => {
    link.remove();
    throw error;
  });
}

export function fridge(page) {
  const { stage } = page;
  const words = el("div", { class: "fridge-words" }, el("h1", { class: "t-title", tabindex: "-1" }, t`And one for the fridge.`));
  const kitchen = el("div", { class: "kitchen", style: { "padding-inline": "var(--side)" } }, words);
  const section = el("section", { class: "scene fridge", id: "fridge", hidden: true }, kitchen);
  document.getElementById("sheet").after(section);
  let opening = null, scene = null;

  /** The first time this fetches the rest. After a failure the next call tries again. */
  function open() {
    opening ??= Promise.all([import("./fridge-page.js"), addStyles()]).then(([{ fridgePage }]) => (scene = fridgePage(page, { section, kitchen, words })), (error) => {
      opening = null;
      throw error;
    });
    return opening;
  }

  async function show() {
    try {
      await open();
    } catch {
      const again = el("button", { class: "btn", type: "button", onClick: () => { note.remove(); show(); } }, t`Try again`);
      const note = el("div", {}, el("p", {}, t`This page did not load.`), again);
      words.append(note);
      return;
    }
    if (!section.hidden) scene.show();
  }

  return {
    section,
    title: t`For my fridge`,
    show() {
      stage.arrive();
      stage.stand(null);
      show();
    },
    leave: () => scene?.leave(),
  };
}
