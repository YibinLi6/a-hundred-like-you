// How the page looks and moves.

import { testParts } from "./helpers/parts.mjs";
import { how } from "./parts/how.mjs";
import { looks } from "./parts/looks.mjs";
import { movement } from "./parts/movement.mjs";

testParts({ "how it works": how, "movement": movement, "what it looks like": looks });
