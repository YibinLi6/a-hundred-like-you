// What a page has of its guide before any script has run.

import { AI_BUTTON, ROOM } from "../../../../../shared/ui/ai-button.js";
import { t } from "../../../../../shared/ui/translate.js";
import { html } from "./html.mjs";

const isThere = () => html` data-on data-room="${ROOM}"`;

/** The button in the header that says whether an AI is on. Where it is our free one, it says so from the start. */
export const aiButton = (isOn) =>
  html`<button type="button" id="ai" ${isOn && isThere()}>${AI_BUTTON[isOn ? "on" : "off"]}</button>`;

/** The place of the guide. js/page/early.js, which can't import any words, finds here what to say to somebody who waits. */
export const guidePart = (name) =>
  html`<aside id="guide" aria-label="${name}">
    <p
      class="no-guide"
      role="alert"
      data-coming="${t`One moment. The guide is still on its way.`}"
      data-long="${t`This takes longer than it should. You can wait, or try again.`}"
      data-failed="${t`The guide could not be loaded. Everything on this page can be read without it.`}"
    >
      <span>${t`The guide hasn't loaded. Everything on this page can be read without it.`}</span>
      <a href="">${t`Try again`}</a>
    </p>
  </aside>`;
