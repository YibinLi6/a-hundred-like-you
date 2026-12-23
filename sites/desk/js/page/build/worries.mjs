// The head of the problems people reported, with all their figures in one short list. The answer to
// "What can go wrong?" leads here. Below it, a hospital's page has a hundred people for each line.

import { sayChance, sayShare } from "../../../../../shared/count/say-chance.js";
import { bound } from "../../../../recovery/js/page/build/words.mjs";
import { html } from "./html.mjs";

/**
 * Where too few people answered here, the list holds England's figures, and its title says so. Where we
 * can't say what is usual at a hospital, they stand next to its own.
 *
 * :param questions: the six worries of a joint
 * :param desk: { figures, usual }, as for questionsPart
 */
export function worriesPart({ joint, questions, desk, facts }) {
  const own = questions.filter(({ id }) => desk.figures[id]), isOwn = own.length > 0;
  const england = ({ id }) => sayShare(facts[`${id}-everyone`].value);
  const line = (question) => {
    const { id, name } = question, usual = desk.usual.figures[id];
    if (!isOwn) return html`<li><b>${england(question)}</b> <span>${name}</span></li>`;
    const { of100 } = desk.figures[id];
    return html`<li><b>${sayShare(of100)}</b> <a href="#${id}">${name}</a> <span>${usual ? html`<b class="range">${sayChance(question, of100, usual, facts.desks.text).range}</b> usual` : `${england(question)} across England`}</span></li>`;
  };
  return html`<h3 class="t-head" id="${joint}-worries"><span>Problems people reported${isOwn ? "" : ", across England"}</span></h3>
  <p>${bound(`Of 100 people${isOwn ? " operated on here" : ""}, about six months after a new ${joint}. One person can be in more than one line. Those who died or did not answer are in none. Ask your surgeon for your own risk.`)}</p>
  <ul class="worries">${(isOwn ? own : questions).map(line)}</ul>`;
}
