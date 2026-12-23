// The page of one hospital's desk. Its words are in the page already. This unfolds the line that a link
// leads to, draws the people, and opens the guide.

import { openGuide } from "./early.js";
import "./fold.js";
import "./lines.js";

openGuide(() => import("./voice.js"));
