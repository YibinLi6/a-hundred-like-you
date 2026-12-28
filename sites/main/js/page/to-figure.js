// The guide answers with a figure, and the page shows it. Wherever the visitor asked, at the cards or at the page for their
// appointment, the page goes back to the hundred for it. But it never moves under somebody who has gone on: who writes the
// next message, scrolls, or reads something they opened after they asked. They get a button that leads there.
//
// It makes no difference whether an agent answered or the page's own code. What counts is what the guide did (../visit.js
// and ../compare/comparison.js tell of it) and, once it has finished, which figures its words name.

import { el } from "../../ui/dom.js";
import { t } from "../../ui/translate.js";
import { readReference } from "../../guard/references.js";

/** What a visitor does who looks at something by themselves, */
export const OWN_WAYS = ["wheel", "touchmove", "pointerdown", "keydown"];
/** and keys that do nothing alone. With them somebody goes to another window, say. */
const ALONE = ["Alt", "AltGraph", "Control", "Meta", "Shift"];

/** Where a question has been answered, or the visitor has gone on from there. Before that the guide leads. */
const AFTER = ["answer", "sheet"];

/** `agents` and `guide` are those of voice.js. */
export function toFigure(page, { agents, guide }) {
  const { visit } = page,
    box = guide.element.querySelector("textarea");
  let stands = null; // { place, top, isWanted }: where they asked, or where the guide has taken them since. Null once they have gone on by themselves
  let missed = null; // the question whose figure the guide has, while the visitor has gone on
  let isCompared = false; // whether that figure is one for other people

  const stand = ({ top = null, isWanted = false } = {}) => {
    stands = { place: page.places.now, top, isWanted };
  };
  for (const own of OWN_WAYS)
    addEventListener(
      own,
      ({ target, key }) => {
        if (!ALONE.includes(key) && !target.closest?.("#guide, dialog")) stands = null;
      },
      { passive: true },
    );
  agents.on("change", ({ busy }) => {
    if (!busy) return;
    stand({ top: scrollY });
    missed = null;
    isCompared = false;
  });
  visit.on("change", ({ what, byGuide }) => {
    if (what !== "comparison" || !byGuide) return;
    isCompared = true;
    if (!isStill()) missed = visit.comparison.open.question;
  });

  const isNear = () => stands.top === null || Math.abs(scrollY - stands.top) < innerHeight / 2; // whoever drags the window's scroll bar does none of the OWN_WAYS
  /** Whether they are still where they were when they asked, and don't write anything. */
  const isStill = () =>
    stands?.place === page.places.now &&
    (stands.isWanted || (isNear() && !box.value.trim() && !document.querySelector("dialog[open]")));

  /** The figures in the guide's words that the page has, too. None when it speaks of a card or of a hospital. */
  function namedIn(parts) {
    const refs = parts.map(({ ref }) => ref && readReference(ref)).filter(Boolean);
    return refs.every(({ kind }) => kind === "number") ? refs.filter(({ question }) => visit.shown(question)) : [];
  }

  function go(question) {
    page.places.go({ scene: "answer", question });
    if (!isCompared) return;
    stand({ isWanted: true });
    visit.comparison.show(visit.comparison.open, { byGuide: true });
  }

  return {
    isStill,
    /** The guide has moved something, and not the visitor. */
    led: () => stand(),
    /** Whether the page may go to a figure now, because the guide does. */
    mayGo(question) {
      const { scene, question: theirs } = page.places.now;
      const isOver = Boolean(theirs) && visit.questions.get(theirs).joint !== visit.joint; // they have just said that it is the other joint
      if (!agents.busy || !AFTER.includes(scene) || isOver || isStill()) return true;
      missed = question;
      return false;
    },
    /** The guide has finished. Goes to the figure it has named, or returns the button for that, or null when there is nowhere to go. */
    after({ ok, error, parts }) {
      const { scene, view, question } = page.places.now;
      if (!ok || error || !AFTER.includes(scene)) return null;
      const named = namedIn(parts),
        here = named.filter((one) => one.question === question);
      const isShown = scene === "answer" && !view && (missed ? missed === question : here.length > 0);
      if (isShown && !isCompared && here.every(({ ref }) => ref.split(":").length === 2))
        visit.emit("change", { what: "figure" }); // of nobody else
      const wanted = isShown && !(missed && isCompared) ? null : (missed ?? (isCompared ? null : named[0]?.question));
      if (!wanted) return null;
      if (!missed && isStill()) return page.places.go({ scene: "answer", question: wanted }, { byGuide: true }) ?? null;
      return el("button", { class: "btn small", type: "button", onClick: () => go(wanted) }, t`Show me`);
    },
  };
}
