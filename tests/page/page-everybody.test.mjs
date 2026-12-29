// A visit by ear, by keys alone, and in other languages.

import { testParts } from "./helpers/parts.mjs";
import { ears } from "./parts/ears.mjs";
import { languages } from "./parts/languages.mjs";

testParts({ "by ear and by keys alone": ears, "the visitor's language": languages });
