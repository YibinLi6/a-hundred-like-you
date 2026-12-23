// Small helpers for sentences that several experiments share.

import { el } from "../../ui/dom.js";

/** "the North East", "London": a region's name in the middle of a sentence. */
export const theRegion = (name) => (["London", "Yorkshire and the Humber"].includes(name) ? name : `the ${name}`);

export const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);

/** "Kneel down and get up again" in the middle of a sentence. */
export const lower = (text) => text.charAt(0).toLowerCase() + text.slice(1);

/** Lets a long message or formula go on in a new line after a comma, without changing a character of it. */
export const breakable = (text) => text.split(/(?<=,)/).map((part) => [part, el("wbr")]);

/** What to say when something went wrong: our own plain message, or that it was not expected. */
export const sayError = (error) => (error.name === "PlainError" ? error.message : "Something went wrong here. Load the page again.");
