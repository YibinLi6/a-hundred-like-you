// The problems people reported, as a list of their own. The answer to "What can go wrong?" leads here.

import { bound } from "../../../../recovery/js/page/build/words.mjs";
import { html } from "./html.mjs";
import { questionsPart } from "./question.mjs";

/** The parameters are those of questionsPart, with the six worries of a joint as `questions`. */
export function worriesPart({ joint, questions, desk, speaks, facts }) {
  const isOwn = questions.some(({ id }) => desk.figures[id]);
  return html`<h3 class="t-head" id="${joint}-worries">
      <span>Problems people reported${isOwn ? "" : ", across England"}</span>
    </h3>
    <p>
      ${bound(`Of 100 people${isOwn ? " operated on here" : ""}, about six months after a new ${joint}. One person can be in more than one line. Those who died or did not answer are in none. Ask your surgeon for your own risk.`)}
    </p>
    ${questionsPart({ questions, desk, speaks, facts, heading: "h4" })}`;
}
