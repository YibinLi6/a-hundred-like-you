// What the evidence desk and the recovery desk have in common, most of it with the hospital desks: the same copy
// of each file.

import { copyFile } from "node:fs/promises";
import path from "node:path";

const SAME = {
  desk: ["css/fold.css", "js/page/early.js", "js/page/fold.js", "js/page/speak.js"],
  evidence: ["css/both.css", "js/page/language.js"],
};

/** Puts them into a site that is being built. Its folders are there already. */
export const copySame = (out) =>
  Promise.all(
    Object.entries(SAME).flatMap(([site, files]) =>
      files.map((file) =>
        copyFile(new URL(`../../../../${site}/${file}`, import.meta.url), path.join(out, ...file.split("/"))),
      ),
    ),
  );
