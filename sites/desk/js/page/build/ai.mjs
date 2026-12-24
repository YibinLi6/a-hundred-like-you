// The button in the header that says whether an AI is on. Where it is our free one, it says so before any
// script has run.

import { AI_BUTTON } from "../../../../../shared/ui/ai-button.js";
import { html } from "./html.mjs";

export const aiButton = (hasFreeAi) => html`<button type="button" id="ai"${hasFreeAi && html` data-on`}>${AI_BUTTON[hasFreeAi ? "on" : "off"]}</button>`;
