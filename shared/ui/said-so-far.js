// Everything said so far, in a panel that the bar of the guide opens.

import { calm, el, fill } from "./dom.js";
import { panel } from "./panel.js";
import { inTheirLanguage, nodesOf, whyOf } from "./parts.js";
import { langOf, moment } from "./translate.js";

/** Returns { open, update }. `agents`, `say` and `card` are those of guide.js, and `name` is that of the panel. */
export function saidSoFar({ agents, say, card, name }) {
  const list = panel({ name, title: say.all });
  /** What a reference stands for. It is on the page below this panel, which has to be gone before the page can go there. */
  const below = (ref) => {
    const known = card(ref);
    return (
      known && {
        ...known,
        onClick(event) {
          list.close();
          known.onClick?.(event);
        },
      }
    );
  };

  function draw() {
    const time = (at) => moment(new Date(at), { hour: "2-digit", minute: "2-digit" });
    fill(
      list.body,
      agents.transcript.length === 0
        ? el("p", { class: "t-lead" }, say.nothing)
        : el(
            "ol",
            { class: "talk" },
            agents.transcript.map(({ who, at, text, parts }) =>
              el(
                "li",
                { class: `by-${who}` },
                el("p", { class: "talk-who" }, say.who[who], " ", el("time", { datetime: at }, time(at))),
                el(
                  "div",
                  {},
                  el(
                    "p",
                    { dir: "auto", lang: text && langOf(text) },
                    text ?? nodesOf(inTheirLanguage(parts), { card: below, isScribbled: true }),
                  ),
                  parts && whyOf(parts) && el("p", { class: "why" }, whyOf(parts)),
                ),
              ),
            ),
          ),
    );
  }

  function open() {
    draw();
    list.open();
    list.element.scrollTo({ top: list.element.scrollHeight, behavior: calm() ? "instant" : "smooth" });
  }

  // A link in the list leads to something on the page below it.
  list.body.addEventListener("click", (event) => {
    if (event.target.closest("a")) list.close();
  });

  return {
    open,
    update() {
      if (list.element.open) draw();
    },
  };
}
