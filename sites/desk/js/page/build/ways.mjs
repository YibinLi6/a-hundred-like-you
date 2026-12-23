// The end of every page here: why one hospital is not enough, and the way to all desks at once.

import { html } from "./html.mjs";

export function waysPart({ facts, main, open }) {
  const few = facts["typical-group-hospital-all-goals"].text;
  return html`<section class="ways" aria-labelledby="ways-title">
    <h2 class="t-poster" id="ways-title">One hospital has too few people like you.</h2>
    <p class="t-lead">A typical patient has ${few} people at their own hospital who started out like them, and ${facts["typical-group-england-all-goals"].text} across England. So the desks add up.</p>
    <p><a class="btn" href="${main}/">Ask all the desks at once</a></p>
    ${open}
    <div class="hundred few" aria-hidden="true" data-scene="arrive" data-joint="knee" data-of="${few}" data-count="${few}" data-whose="yours"></div>
  </section>`;
}
