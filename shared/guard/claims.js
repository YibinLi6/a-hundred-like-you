// How a language says, without a number, how many could do something: "half of them", "most can
// kneel", "nobody climbs stairs". There is a file for each of the ten languages of this page.
// agents/phrases.js says how their phrases are written.
//
//   share   a part of a group. It counts wherever it stands, unless a `thing` follows
//   of      words between the two: "most of your goals"
//   thing   what can be halved without a claim about people: days, pages, joints
//   few     shares that are small words as well. These count when people follow: "few of them",
//           or when the sentence says what people can do, or how it went for them
//   many    amounts that count only with what people can do, or how it went for them
//   people  words for people
//   likeYou a clause of its own that says how these people are like the visitor: "die Ihnen ähnlich sind". The commas
//           around it part nothing
//   them    what makes a number or a few a part of people
//   all     everybody, or nobody
//   every   the same with a word for people: "all patients"
//   can     being able to
//   goes    how it goes, when nobody is named who does it: "possible", "hard", "it works"
//   forMany for whom, behind that or in front of it: "kneeling is possible for many"
//   again   what this page counts: what people do again after the operation
//   felt    how it went for people
//   fare    the same, and small words that say it after a number: "9 did"
//   usually how often something is so: "people usually can", "kneeling is common". "Always" and "never" are in ever
//   others  who may be meant besides people: "they usually can"
//   you     whose state it is: "you often sleep badly"
//   risk    how safe something is. Only a card can know that
//   danger  words for what can go wrong. A sentence with one of them is a claim about risk as well,
//   talk    unless it has one of these words, for asking, telling, knowing and counting
//   care    what to do with a medicine or a wound, and what to do in the first days. Only a card can say that,
//           so a sentence with it needs one, unless it has a word of the line talk
//   drug    medicines, for care
//   careFor what care is about besides medicines: a quick look before the long one
//   careful what sounds like care and is the opposite: "never stop your tablets on your own"
//   personal  a wish for what is the visitor's own, such as an NHS number, or that their data goes somewhere.
//           With a word of the line never it is the opposite
//   story   what somebody told the guide, or what it says of itself: "as a surgeon"
//   source  who is said to know: "studies show". The lines told, job, expert and knows belong to both
//   vouched what a hospital, the NHS or a doctor (place) is said to run, to have checked, written or
//           given us: "approved by the NHS", or that the guide works or speaks for them. The page and
//           what stands on it is in ours
//   heard   what one of them is said to say or want: "your surgeon says", "according to the nurses".
//           It may stand when the visitor wrote that theirs said something
//   denied  what only sounds like these two: "no hospital runs it", "ask what your surgeon says"
//   meant   what makes a claim of the last one after all: "this is what surgeons say"
//   us      what isn't true of this page, its desks and the people who made them, in ../about-us.js: "@outsider … @did …
//           @here". These help it: outsider who has nothing to do with it, whose what may stand before one of them,
//           here the page and what stands on it, did what nobody but us has done with it, typed what a visitor
//           gave it, me who says that, mid small words, shown and kind and kept and mine and which parts of such phrases
//           "A doctor has checked it" has too many forms for that, so ../about-us.js looks for its parts: an outsider or
//           a reader; checked what they did, once and for all; checks what they do each time; texts of ours that it is
//           about; cared what a doctor checks of a visitor, or the NHS of its own; aside what isn't it, "against the
//           page of the NHS"; done what somebody was asked for and did. These need no more: label "doctor-approved",
//           praised "recommended by hospitals" where a clause begins, staff "our medical team"
//   own     that the people or figures shown are those of the visitor's own hospital (theirs), with from in between
//   fine    what is taken out before, because it only sounds like one of these: "a small team", "kept on this page"
//   and     where a new claim begins. In "nobody runs it, but doctors checked it" the no is only for the first
//   unless  with one of these a clause claims nothing: "if", "ask". If it is about an outsider or about showing the page
//           to somebody (hands), the whole sentence is free: "If you print it, your surgeon can see your answers"
//   never   a no
//   small   words that may stand in between
//   quiet   what only sounds like one of these
//   loud    what is one of these although it sounds quiet: "only a few"
//   alike   what would be a share in English, and means something else here

import { LanguageFiles } from "../agents/language-files.js";
import english from "./claims/en.js";

/** Before a text in another language can be read, its words have to be fetched: CLAIMS.learn(["es"]). */
export const CLAIMS = new LanguageFiles(
  english,
  (code) => import(`./claims/${code}.js`),
  (code) => `The guard does not know how "${code}" says a share in words, because the file did not load.`,
);
