// The page of one hospital's desk. Its words are in the page already. This draws the people, shows
// where to tell us about a mistake, and opens the guide.

import { openGuide } from "./early.js";
import "./lines.js";
import "./tell.js";

openGuide(() => import("./voice.js"));
