// The page of the recovery desk. Everything on it is there without scripts, so that somebody who is
// worried reads at once. This opens the guide.

import { countOnce } from "../../ui/once.js";
import { openGuide } from "./early.js";
import { unfoldOnPaper } from "./fold.js";
import "./language.js";

countOnce(document); // a double click on a line would fold it again
unfoldOnPaper();
openGuide(() => import("./voice.js"));
