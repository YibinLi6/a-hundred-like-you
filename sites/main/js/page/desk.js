// Another website, as a picture: somebody behind a desk that comes in from beyond the edge of the window, because
// it stands on another website. The desk has the website's name and address on it. What goes over it is a letter to
// that website (letters.js), or what it sent back (found.js).

import { CLERKS, FLOOR, reaching } from "../../ui/handover.js";
import { el } from "../../ui/dom.js";
import { SCENES } from "./figures.js";

/** Everybody wears what they wear in the guide's offer. On yellow a yellow jacket would be gone, and a yellow desk. */
export const clothes = (scene) => (scene === "arrive" ? SCENES.arrive : { ...FLOOR, ground: SCENES[scene].ground });

const linkTo = (url, ...words) => el("a", { href: url, target: "_blank", rel: "noopener noreferrer" }, words);
/** The address of a website. Where there is little room it goes on in the next line behind a dot. */
const address = (url) =>
  linkTo(
    url,
    new URL(url).host.split(".").flatMap((part, i) => (i > 0 ? [".", el("wbr"), part] : part)),
  );

/**
 * Whose website it is, and its address, which shows in a wide window that this is another website. In a narrow one people
 * took it for spam, so there the words are the link. Another team's website keeps its address: it says who they are.
 */
const whoseAndWhere = ({ kind, url, whose }) =>
  whose && kind !== "partner"
    ? [
        el("p", { class: "whose if-wide" }, whose),
        el("p", { class: "if-wide" }, address(url)),
        el("p", { class: "whose if-narrow" }, linkTo(url, whose)),
      ]
    : [whose && el("p", { class: "whose" }, whose), el("p", {}, address(url))];

/**
 * site      { kind, name, url, whose }. `whose` can be left out where it is said already, `took` says how long it took to answer,
 *           and `by` who wrote what comes over the desk
 * colours   what everybody wears: clothes(scene)
 * title     the element for the name, by its level: "h2", or "p" where it is no headline
 * isNew     whether they come in now
 * says      what the one behind it says, as an element
 * went      what went there, where the three of one yes each say it for themselves
 * over      what goes over the desk
 */
export const deskOf = (
  { kind, name, url, whose = null, by = null, took = null },
  { colours, title, isNew = false, says = null, went = null },
  ...over
) =>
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
        whoseAndWhere({ kind, url, whose }),
        by && el("p", { class: "by" }, by),
        took && el("p", { class: "took" }, took),
      ),
    ),
    went && el("p", { class: "went" }, went),
    says,
    el("div", { class: "leaves" }, over),
  );
