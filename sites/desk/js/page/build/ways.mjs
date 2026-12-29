// The end of every page here: why one hospital is not enough, the way to all desks at once, and the sentence
// that the licence of the records asks for.

import { html } from "./html.mjs";

export function waysPart({ facts, main }) {
  const few = facts["typical-group-hospital-all-goals"].text;
  return html`<section class="ways" aria-labelledby="ways-title">
    <h2 class="t-poster" id="ways-title">Most hospitals have too few people like you.</h2>
    <p class="t-lead">
      A typical patient has ${few} people at their own hospital who started out like them, and
      ${facts["typical-group-england-all-goals"].text} across England. So we add up all the hospitals.
    </p>
    <p><a class="btn" href="${main}/">Ask about all the hospitals at once</a></p>
    <p class="t-small">
      Contains information from NHS England, licensed under the current version of the
      <a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/" rel="noreferrer"
        >Open Government Licence</a
      >.
    </p>
    <div
      class="hundred few"
      aria-hidden="true"
      data-scene="arrive"
      data-joint="knee"
      data-of="${few}"
      data-count="${few}"
      data-whose="yours"
    ></div>
  </section>`;
}
