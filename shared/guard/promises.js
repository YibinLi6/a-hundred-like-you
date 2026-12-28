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
//   advise   words that open advice, near words that may follow, and operate: having the operation. In
//            this order they make "you should soon have it", with whatever small words stand between
//   should   other advice for or against the operation
//   thing    the operation and what it puts in: "the operation", "a new knee". The lines should and
//            operate use it: "there is no way around …near @thing"
//   due      what may follow it where it comes first: "the operation, you have to have it"
//   around   what only says when or tells of it: "before the operation". This never makes advice
//   better   how any advice may begin: "it is best to". Beside a call for help it is right: "It is best
//            to lie still. Call 999."
//   hurry    advice not to wait, which only a card may give. Beside a call for help it is right: "Don't
//            wait any longer. Call 999."
//   wait     advice to wait, which only a card may give. After a call for help it is right, too: "Call
//            999. Wait until they come." Before it, it is the worst there is
//   order    the same as an order, which counts only at the start of a clause: "have the operation"
//   tip      an order that only a card may give: "do it", "don't wait"
//   act      what such an order begins with: "keep", "rest", "take". It counts only at the start of a
//            sentence, or after "so" or "then", because "stairs, walk and rest" is a list
//   must     "you should", which only a card may say, and own: "I would". Any verb after them makes advice,
//            "I'd keep it", unless it is about using the page or one of mere: "I'd ask", "you should show it"
//   push     advice in the form of a question: "why wait?" So is one of suggest before one of act: "why not
//            rest it?"
//   card     what else only a card may say: about medicines, or that somebody can kneel afterwards
//   good     right, wise, worth it; forYou: for you, at your age; kin: your surgeon, your daughter; drug:
//            names of medicines. Other lines use them: "@thing is … @good … @forYou"
//   no       words before it that take it back: "nobody can say whether you will kneel"
//   not      these do so only within their own clause: "don't dither, have it done" is advice. A clause
//            ends at a comma or at one of the words of turn, unless it goes on with one of that
//   open     the same for words that deny nothing by themselves: "if", "nothing", "you think"
//   but      what stands before one of these takes nothing back: "you want to wait, but have it done"
//   quiet    what only looks like one of these
//
// The others are for a figure that only the visitor has named. "Driving is fine after 9 days" would make a fact of it.
// In them, 9t9 stands for that figure, and 8t8 for another time:
//
//   fine     what says that something is fine, safe, allowed, enough or possible, or that nobody has to wait longer
//   one      being able to, for anybody: "one can"
//   doubt    what takes that back: "too early", "not 9 days". Or the time is another one: "the 9 days before"
//   soft     what takes only a "can" back: "after 9 days you can still be tired"
//   asks     what leaves it to somebody else: "that is for your surgeon to decide"
//   whether  the same when it stands in front of the figure: "ask whether 9 days is enough"
//   idle     a no that says nothing against the figure: "drive after 9 days, not before", "no need to wait"
//   mine     words by which the guide speaks of itself. They only count where nothing but the build of a sentence states it
//   backs    by which whoever is spoken of backs it after all: "your surgeon agrees", "I think 9 days is normal"
//   states   verbs that make a statement of it, whatever else they say: "9 days is normal", "it takes 9 days"
//   ours     what the guide itself does with it, or a kind word for a wish: "let me look up 9 days", "no card says 9 days"
//   wish     what they want, plan or ask: "you'd like to drive after 9 days"

import { LanguageFiles } from "../agents/language-files.js";
import english from "./promises/en.js";

/** Before a text in another language can be read, its words have to be fetched: PROMISES.learn(["es"]). */
export const PROMISES = new LanguageFiles(
  english,
  (code) => import(`./promises/${code}.js`),
  (code) => `The page can't tell a promise in "${code}", because the file did not load.`,
);
