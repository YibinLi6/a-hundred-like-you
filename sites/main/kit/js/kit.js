// The kit itself, in one place. The page adds nothing to its arithmetic.
//
// The path climbs from this file to the project's folder. On the site it climbs past the root, where
// an address stops, and finds the same files under /kit/lib/. So the tests in Node and the page in
// the browser run the very same modules.

export { dateReader, withAges } from "../../../../kit/lib/ages.js";
export { answerFrom, FEWEST_PEOPLE, ofHundred } from "../../../../kit/lib/answer.js";
export { jsonText } from "../../../../kit/lib/bytes.js";
export { catalogueHash, parseCatalogue, questionOf } from "../../../../kit/lib/catalogue.js";
export { parseCsv } from "../../../../kit/lib/csv.js";
export { addUp, hide, secretsWith, toCounts } from "../../../../kit/lib/hide.js";
export { makeDesk } from "../../../../kit/lib/key-files.js";
export { layoutOf } from "../../../../kit/lib/layout.js";
export { PlainError } from "../../../../kit/lib/plain-error.js";
export { looksTheSame, slipsIn } from "../../../../kit/lib/slips.js";
export { sumsIn } from "../../../../kit/lib/sums.js";
export { editionOf, makeRoster } from "../../../../kit/lib/region.js";
export { noRoomFor, rowsToCount, tally } from "../../../../kit/lib/tally.js";
export { cleanName, howMany, listed } from "../../../../kit/lib/text.js";
export { textOf } from "../../../../kit/lib/text-file.js";
export { aboutTogether, onePerPatient, visitsIn } from "../../../../kit/lib/visits.js";
export { columnsIn, inTheirWords } from "../../../../kit/lib/words.js";
