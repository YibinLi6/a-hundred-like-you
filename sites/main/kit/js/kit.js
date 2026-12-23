// The kit itself, in one place. The page adds nothing to its arithmetic.
//
// The path climbs from this file to the project's folder. On the site it climbs past the root, where
// an address stops, and finds the same files under /kit/lib/. So the tests in Node and the page in
// the browser run the very same modules.

export { answerFrom, FEWEST_PEOPLE, ofHundred } from "../../../../kit/lib/answer.js";
export { toBase64Url, toHex } from "../../../../kit/lib/bytes.js";
export { catalogueHash, parseCatalogue, questionOf } from "../../../../kit/lib/catalogue.js";
export { parseCsv } from "../../../../kit/lib/csv.js";
export { addUp, hide, secretsWith, toCounts } from "../../../../kit/lib/hide.js";
export { fingerprint, makeKeys } from "../../../../kit/lib/keys.js";
export { layoutOf } from "../../../../kit/lib/layout.js";
export { PlainError } from "../../../../kit/lib/plain-error.js";
export { FORMAT } from "../../../../kit/lib/region.js";
export { rowsToCount, tally } from "../../../../kit/lib/tally.js";
