// From the visitor's words to the answer, and all that stands around it.

import { testParts } from "./helpers/parts.mjs";
import { answer } from "./parts/answer.mjs";
import { asking } from "./parts/asking.mjs";
import { cards } from "./parts/cards.mjs";
import { checkPart } from "./parts/check.mjs";
import { closest } from "./parts/closest.mjs";
import { comparePart } from "./parts/compare.mjs";
import { down } from "./parts/down.mjs";
import { example } from "./parts/example.mjs";
import { figurePart } from "./parts/figure.mjs";
import { hospitalPart } from "./parts/hospital.mjs";
import { inStudiesPart } from "./parts/in-studies.mjs";
import { manyPart } from "./parts/many.mjs";
import { pulled } from "./parts/pulled.mjs";
import { questionsOnPage } from "./parts/questions.mjs";
import { twice } from "./parts/twice.mjs";
import { walk } from "./parts/walk.mjs";
import { whosePart } from "./parts/whose.mjs";
import { wrongPart } from "./parts/wrong.mjs";

testParts({
  "a visit from end to end": walk,
  "what the visitor said, and the short questions": asking,
  "what nobody was asked about": closest,
  "a visit for somebody else": whosePart,
  "the answer": answer,
  "the same figure for other people": comparePart,
  "why there are so many hospitals": manyPart,
  "what studies call the range": inStudiesPart,
  "the page goes to the figure that the guide speaks of": figurePart,
  "the cards below it": cards,
  "the same figure on the check page": checkPart,
  "an unsure hand": twice,
  "the forty questions": questionsOnPage,
  "one hospital": hospitalPart,
  "what went well, what went wrong": wrongPart,
  "when something is out of reach": down,
  "with a plug pulled": pulled,
  "the example": example,
});
