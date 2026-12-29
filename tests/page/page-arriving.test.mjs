// The first screen, and what has to be seen at once: the signs of an emergency.

import { testParts } from "./helpers/parts.mjs";
import { first } from "./parts/first.mjs";
import { urgentPart } from "./parts/urgent.mjs";

testParts({ "the first screen": first, "a sign that needs help now": urgentPart });
