// The first screen, and what has to be seen at once: the signs of an emergency.

import { testParts } from "./helpers/parts.mjs";
import { another } from "./parts/another.mjs";
import { first } from "./parts/first.mjs";
import { urgentPart } from "./parts/urgent.mjs";

testParts({
  "the first screen": first,
  "new words on the first screen after a visit": another,
  "a sign that needs help now": urgentPart,
});
