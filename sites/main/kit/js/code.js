// Program text, one element for each line. Where a line is too long for the page, the rest of it is
// moved in, so that it still reads as one line.

import { el } from "../../ui/dom.js";

/** :param before: tells for a line how many signs from the left its second half begins */
export const codeLines = (text, before) =>
  text
    .split("\n")
    .map((line) => el("span", { class: "line", style: { "--indent": `${before(line)}ch` } }, line || " "));
