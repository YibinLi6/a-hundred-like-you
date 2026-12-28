// The page of one hospital's desk. Its words are in the page already. This unfolds the line that a link
// leads to, draws the people, and opens the guide.

import { countOnce } from "../../ui/once.js";
import { openGuide } from "./early.js";
import "./fold.js";
import "./lines.js";

countOnce(document); // a double click on a line would fold it again
openGuide(() => import("./voice.js"));
