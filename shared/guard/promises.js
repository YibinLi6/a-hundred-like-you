// How a language tells somebody how it will go for them, or what to do about the operation. There
// is a file for each of the ten languages. ../agents/phrases.js says how their phrases are written.
//
// Our agents have little to say about anybody's future. So whatever one says of the visitor, of
// somebody close to them or of the operation in the future tense counts as a promise, unless it is
// about using this page ("you will see", "you will be asked").
//
//   who      the visitor, somebody close to them, the joint, the operation
//   will     the words for the future. "Fut" stands for the ending that makes a verb one in
//            Spanish, French, Italian and Portuguese: podrfut is "podrá" (see FUTURE in advice.js)
//   may      being able to. With a time it is a promise too: "you can kneel after 6 weeks"
//   small    words that may stand in between, besides times
//   when     words that may open a sentence without a who: "en la boda bailará"
//   page     what one does with a page, a sheet, a card or a surgeon
//   done     a whole promise in one phrase
//   should   advice for or against the operation
//   order    the same as an order, which counts only at the start of a clause: "have the operation"
//   tip      an order that only a card may give: "wait until", "do it"
//   card     what else only a card may say: about medicines, or that somebody can kneel afterwards
//   no       words before it that take it back: "nobody can say whether you will kneel"
//   quiet    what only looks like one of these

import { LanguageFiles } from "../agents/language-files.js";
import english from "./promises/en.js";

/** Before a text in another language can be read, its words have to be fetched: PROMISES.learn(["es"]). */
export const PROMISES = new LanguageFiles(english, (code) => import(`./promises/${code}.js`), (code) => `The page can't tell a promise in "${code}", because the file did not load.`);
