// What a desk that the hospital runs itself could add to a file that everybody can read. The numbers
// are this hospital's own: of how many people NHS England has to leave out the age and the sex.

import { bound } from "../../../../recovery/js/page/build/words.mjs";
import { html } from "./html.mjs";

/** Up to so many people are drawn one by one. Of a larger hospital a hundred stand for all. */
const ONE_BY_ONE = 100;
/** More people than this stand two deep, and on a phone twice as deep as elsewhere. */
const IN_A_ROW = 30;

const grouped = (number) => number.toLocaleString("en-GB");

/**
 * :param desk: { people, blanked } from usual.mjs
 * :param early: whether this comes at the top of the page, beside the hidden table
 */
export function ownDeskPart({ desk: { people, blanked }, facts, early }) {
  const drawn = Math.min(people, ONE_BY_ONE),
    deep = drawn > IN_A_ROW ? 2 : 1;
  const blank = blanked === people ? drawn : Math.max(1, Math.round((blanked / people) * drawn));
  return html`<section class="own-desk${early && " early"}" aria-labelledby="own-desk-title">
    <h2 class="${early ? "t-head" : "t-title"}" id="own-desk-title">What the hospital's own desk could add</h2>
    <figure>
      <figcaption>
        ${people > ONE_BY_ONE ? "A hundred" : `The ${people}`} people from this hospital as the public file shows them,
        blank where age and sex are left out.
      </figcaption>
      <div
        class="hundred"
        aria-hidden="true"
        style="--of:${drawn};--deep:${deep};--deeper:${deep * 2}"
        data-scene="arrive"
        data-joint="knee"
        data-of="${drawn}"
        data-count="${drawn}"
        data-blank="${blank}"
        data-whose="here"
      ></div>
    </figure>
    <div class="t-text">
      <p>
        NHS England's files leave out the age and sex of
        ${blanked === people ? `all ${grouped(people)}` : `${grouped(blanked)} of the ${grouped(people)}`} people from
        this hospital, so that nobody is recognised. A desk run by the hospital would know both, and could count them if
        the region blurs its total a little. It could also be quicker. The file for operations up to
        ${bound(facts["years-to"].text)} came out in ${bound(facts["files-newest-published"].text)}.
      </p>
    </div>
  </section>`;
}
