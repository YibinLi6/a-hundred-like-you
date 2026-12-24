// The button in the header that says whether an AI is on. Where it is our free one, it says so before any
// script has run.

import { SETUP_WORDS } from "../../../../../shared/ui/setup.js";
import { html } from "./html.mjs";

export const aiButton = (hasFreeAi) => html`<button type="button" id="ai"${hasFreeAi && html` data-on`}>${SETUP_WORDS[hasFreeAi ? "on" : "off"]}</button>`;
