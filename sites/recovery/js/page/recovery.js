// The page of the recovery desk. Everything on it is there without scripts, so that somebody who is
// worried reads at once. This opens the guide.

import { openGuide } from "./early.js";
import { unfoldOnPaper } from "./fold.js";
import "./language.js";

unfoldOnPaper();
openGuide(() => import("./voice.js"));
