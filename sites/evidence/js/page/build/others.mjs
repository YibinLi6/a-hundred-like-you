// The part of a page that is for people with a website of their own: its agent can ask this desk. It shows the
// address for it, one question, and what comes back, word for word. tests/partner-pages asks the desk itself,
// and compares.

import { t } from "../../../../../shared/ui/translate.js";
import { html } from "../../../../desk/js/page/build/html.mjs";
import { bound } from "../../../../recovery/js/page/build/words.mjs";
import { english } from "./languages.mjs";

/**
 * :param main: the address of our main site, which says where on another website the address goes
 * :param address: what the agent of another website calls
 * :param asks: what it asks
 * :param answer: what this desk answers, up to the source
 * :param ref: the card that it is from
 */
export const othersPart = ({ main, address, asks, answer, ref }) =>
  html`<section class="others" id="others" aria-labelledby="others-title">
    <div>
      <h2 class="t-title" id="others-title">${t`Other websites can ask this desk`}</h2>
      <p class="t-text">
        ${t`Does your website have an AI agent? Give it this address, and it can ask here what your visitors want to know.`}
      </p>
      <p class="address">${address.split("/").map((piece, i) => html`${i > 0 && html`/<wbr />`}${piece}`)}</p>
      <p class="t-text">
        ${t`What comes back is the words of a card, always with their source. Your visitors are asked before anything goes out, and you need no key from us.`}
      </p>
      <p><a class="btn line" href="${main}/kit/#add">${t`How to add it`}</a></p>
    </div>
    <dl>
      <dt>${t`Another website asks`}</dt>
      <dd class="t-text" ${english()}>${bound(asks)}</dd>
      <dt>${t`This desk answers`}</dt>
      <dd class="t-text" ${english()}>${bound(answer)}, on <a href="#${ref}">A&nbsp;Hundred Like You</a>.</dd>
    </dl>
  </section>`;
