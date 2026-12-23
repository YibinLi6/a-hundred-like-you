// Writes the page of a region: its desks on a map, what they say when they are added up, and the
// list by name. The list says how many people answered, and it is never sorted by anything but names.

import { answerFrom } from "../../../../../kit/lib/answer.js";
import { addUp, toCounts } from "../../../../../kit/lib/hide.js";
import { layoutOf } from "../../../../../kit/lib/layout.js";
import { html } from "./html.mjs";
import { inRegion, peopleWith } from "./desk.mjs";
import { MAP, mapOf } from "./map.mjs";
import { patch } from "./patch.mjs";
import { hundred, OF_100 } from "./question.mjs";
import { waysPart } from "./ways.mjs";

const grouped = (number) => number.toLocaleString("en-GB");
const percent = (part, whole) => `${((part / whole) * 100).toFixed(1)}%`;
/** Names are sorted without the "The" some of them start with. */
const sortName = ({ name }) => name.replace(/^The /, "");

/**
 * What the page shows, by the places in region.html.
 *
 * :param region: { id, name, desks }, each desk with its `figures` and its hidden table as `table`
 * :param question: the question whose tables the map shows
 * :param all: all desks of England
 * :param ranking: what a list from best to worst would show, from research/results/hospitals.json
 */
export function regionPage({ region, question, catalogue, facts, all, ranking, main }) {
  const { desks } = region, where = inRegion(region.name);
  const { everyone } = answerFrom(layoutOf(catalogue, question), toCounts(addUp(desks.map(({ table }) => table))));
  const of100 = Math.round(everyone.share * 100);
  const byName = [...desks].sort((a, b) => sortName(a).localeCompare(sortName(b), "en"));
  return {
    main,
    title: `${desks.length} desks ${where}`,
    operations: facts[`operations-${region.id}`].text,
    map: map(desks, all),
    question: question.name,
    told: html`<span><b>${of100}</b> ${OF_100} ${where}</span> <span><b>${facts[`${question.id}-everyone`].value}</b> ${OF_100} across England</span>`,
    line: hundred({ question, count: of100, whose: "here" }),
    counted: `Added up, the ${desks.length} hidden tables hold the answers of ${grouped(everyone.people)} people with a new ${question.joint}. The figure counts everyone who ${question.can}.`,
    list: byName.map(listItem),
    chance: ranking.of_100_due_to_chance,
    question_id: question.id,
    ways: waysPart({ facts, main }),
  };
}

/** The list below the map leads to the same places, so the map is for eyes only. */
function map(desks, all) {
  const { places, around, names } = mapOf(desks, all);
  const at = ({ x, y }) => `left:${percent(x, MAP.width)};top:${percent(y, MAP.height)}`;
  return html`<div class="map" aria-hidden="true">
    ${around.map((place) => html`<i style="${at(place)}"></i>`)}
    ${desks.map(({ folder, name, table }, i) => html`<a href="${folder}/" tabindex="-1" style="${at(places[i])}"><img src="${patch(table, 18)}" alt="">${names.filter(({ desk }) => desk === i).map(({ town, side, small }) => html`<b class="${side}${!small && " wide"}">${town}</b>`)}<span>${name}</span></a>`)}
  </div>`;
}

function listItem(desk) {
  const [knee, hip] = ["knee", "hip"].map((joint) => peopleWith(joint, desk));
  const some = (people) => (people > 0 ? `about ${grouped(people)}` : "fewer than 30");
  const who = knee || hip ? `${some(knee)} people with a new knee, ${some(hip)} with a new hip` : "fewer than 30 people for each joint";
  return html`<li><a class="t-label" href="${desk.folder}/">${desk.name}</a> <span>${desk.town}: ${who}</span></li>`;
}
