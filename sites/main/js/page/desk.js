// Another website, as a picture: somebody behind a desk that comes in from beyond the edge of the window, because
// it stands on another website. The desk has the website's name and address on it. What goes over it is a letter to
// that website (letters.js), or what it sent back (found.js).

import { CLERKS, FLOOR, reaching } from "../../ui/handover.js";
import { el } from "../../ui/dom.js";
import { SCENES } from "./figures.js";

/** Everybody wears what they wear in the guide's offer. On yellow a yellow jacket would be gone, and a yellow desk. */
export const clothes = (scene) => (scene === "arrive" ? SCENES.arrive : { ...FLOOR, ground: SCENES[scene].ground });

/** The address of a website. Where there is little room it goes on in the next line behind a dot. */
const address = (url) =>
  el(
    "a",
    { href: url, target: "_blank", rel: "noopener noreferrer" },
    new URL(url).host.split(".").flatMap((part, i) => (i > 0 ? [".", el("wbr"), part] : part)),
  );

/**
 * site      { kind, name, url, whose }. `whose` can be left out where it is said already
 * colours   what everybody wears: clothes(scene)
 * title     the element for the name, by its level: "h2", or "p" where it is no headline
 * isNew     whether they come in now
 * says      what the one behind it says, as an element
 * over      what goes over the desk
 */
export const deskOf = ({ kind, name, url, whose = null }, { colours, title, isNew = false, says = null }, ...over) =>
  el(
    "section",
    { class: isNew ? "from-site coming" : "from-site", dataset: { kind } },
    el(
      "div",
      { class: "clerk" },
      reaching({ who: CLERKS[kind], colours, atDesk: true }),
      el(
        "div",
        { class: "sign" },
        el(title, { class: "t-label" }, name),
        whose && el("p", { class: "whose" }, whose),
        el("p", {}, address(url)),
      ),
    ),
    says,
    el("div", { class: "leaves" }, over),
  );
