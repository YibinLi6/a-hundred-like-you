// What the evidence desk and the recovery desk have from the hospital desks: the same copy of each file.

import { copyFile } from "node:fs/promises";
import path from "node:path";

const SAME = ["css/fold.css", "js/page/early.js", "js/page/fold.js", "js/page/speak.js"];

/** Puts them into a site that is being built. Its folders are there already. */
export const copySame = (out) => Promise.all(SAME.map((file) => copyFile(new URL(`../../../${file}`, import.meta.url), path.join(out, ...file.split("/")))));
