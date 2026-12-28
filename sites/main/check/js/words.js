// Small helpers for sentences that several experiments share.

import { el } from "../../ui/dom.js";

/** "the North East", "London": a region's name in the middle of a sentence. */
export const theRegion = (name) => (["London", "Yorkshire and the Humber"].includes(name) ? name : `the ${name}`);

const IN_WORDS = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];

/** "one region", "eight regions". */
export const sayRegions = (n) => (n === 1 ? "one region" : `${IN_WORDS[n]} regions`);

/** What becomes of the other regions, after a word about those that are left out. */
export const sayOthers = (n) =>
  n === 0
    ? "Now there is none left to count."
    : n === 1
      ? "The other one still counts."
      : `The other ${IN_WORDS[n]} still count.`;

/** What stands where a count should be if not one region is in. The reasons are those of Count.table. */
export const sayNobody = (regions) =>
  regions.every(({ reason }) => reason === "changed")
    ? "Our numbers may be changing right now, so none of them is used. Load the page again in a minute."
    : "None of the regions can be reached right now. Check your connection and load the page again.";

export const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);

/** "Kneel down and get up again" in the middle of a sentence. */
export const lower = (text) => text.charAt(0).toLowerCase() + text.slice(1);

/** Lets a long message or formula go on in a new line after a comma, without changing a character of it. */
export const breakable = (text) => text.split(/(?<=,)/).map((part) => [part, el("wbr")]);

/** What to say when something went wrong: our own plain message, or that it was not expected. */
export const sayError = (error) =>
  error.name === "PlainError" ? error.message : "Something went wrong here. Load the page again.";
