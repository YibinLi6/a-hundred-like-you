// The part of the evidence desk's page where CiteGuard, another team's website, can look up whether one of the studies
// behind the cards has been withdrawn (../standing.js). A small sheet stands there for each of them.

import { t, together } from "../../../../../shared/ui/translate.js";
import { html } from "../../../../desk/js/page/build/html.mjs";

/**
 * :param count: how many studies there are
 * :param site: CiteGuard, as neighbours.json of our main page has it
 */
export const standingPart = ({ count, site: { name, url } }) =>
  html`<section
    class="standing pair"
    id="standing"
    aria-labelledby="standing-title"
    data-name="${name}"
    data-url="${url}"
  >
    <h2 class="t-title" id="standing-title">${t`Has one of our ${count} studies been withdrawn?`}</h2>
    <div>
      <div class="says t-text" id="standing-says" tabindex="-1">
        <p>
          ${together(t`A journal withdraws a study when its results can't be relied on.`, t`CiteGuard, another team's website, can look it up. We send it only the numbers of the studies.`)}
        </p>
      </div>
      <button class="btn" type="button" aria-describedby="standing-says">${t`Ask CiteGuard`}</button>
      <div class="sheets" aria-hidden="true">${Array.from({ length: count }, () => html`<span></span>`)}</div>
    </div>
  </section>`;
