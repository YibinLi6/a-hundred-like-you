// Writes the page of a region: its desks on a map, what they say when they are added up, and the
// list by name. The list says how many people the records hold, and it is never sorted by anything
// but names.

import { answerFrom } from "../../../../../kit/lib/answer.js";
import { addUp, toCounts } from "../../../../../kit/lib/hide.js";
import { layoutOf } from "../../../../../kit/lib/layout.js";
import { cloth } from "./cloth.mjs";
import { called, inTheseYears, peopleWith } from "./desk.mjs";
import { html } from "./html.mjs";
import { MAP, mapOf } from "./map.mjs";
import { patch } from "./patch.mjs";
import { hundred, OF_100, sayOthers } from "./question.mjs";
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
 */
export function regionPage({ region, question, catalogue, facts, all, main }) {
  const { desks } = region,
    where = `in ${called(region.name)}`,
    sum = addUp(desks.map(({ table }) => table));
  const { everyone } = answerFrom(layoutOf(catalogue, question), toCounts(sum));
  const of100 = Math.round(everyone.share * 100);
  const byName = [...desks].sort((a, b) => sortName(a).localeCompare(sortName(b), "en"));
  return {
    main,
    title: `${desks.length} hospitals ${where}`,
    operations: `${facts[`operations-${region.id}`].text} of the ${grouped(desks.reduce((all, { operated }) => all + operated, 0))}`,
    years: inTheseYears(facts),
    map: map(desks, all),
    question: question.name,
    told: html`<span><b>${of100}</b> ${OF_100} ${where}</span>
      <span><b>${facts[`${question.id}-everyone`].value}</b> ${OF_100} across England</span>`,
    line: hundred({ question, count: of100, whose: "here" }),
    counted: `Added up, the ${desks.length} hidden tables hold the answers of ${grouped(everyone.people)} people with a new ${question.joint}. The figure counts everyone who ${question.can}. ${sayOthers(
      question,
      everyone.others.map(({ of100 }) => of100),
    ).join(" ")}`,
    without: withoutOne(region, sum),
    list: byName.map(listItem),
    chance: facts["hospital-list-chance"].value,
    question_id: question.id,
    ways: waysPart({ facts, main }),
  };
}

/** What happens when a desk is missing: nobody can read the sum, and a visitor's answer goes on without this region. */
function withoutOne({ name, desks }, sum) {
  const missing = addUp(desks.slice(1).map(({ table }) => table)),
    region = called(name);
  return html`<div class="without">
    <div>
      <h3 class="t-sub">With one desk missing, the noise stays.</h3>
      <p>
        The noise only goes away when all ${desks.length} desks are in. With one missing, nobody can read the sum of
        ${region} from the others.
      </p>
      <p>
        A visitor still gets an answer. It is counted from the other eight regions, and it says that ${region} is left
        out.
      </p>
    </div>
    <div class="sums">
      ${[
        [sum, `All ${desks.length} added up: small numbers`],
        [missing, "One missing: still noise"],
      ].map(
        ([numbers, caption]) =>
          html` <figure>
            ${cloth(numbers, 18)}
            <figcaption>${caption}</figcaption>
          </figure>`,
      )}
    </div>
  </div>`;
}

/** The list below the map leads to the same places, so the map is for eyes only. */
function map(desks, all) {
  const { places, around, names } = mapOf(desks, all);
  const at = ({ x, y }) => `--x:${percent(x, MAP.width)};--y:${percent(y, MAP.height)}`;
  return html`<div class="map" aria-hidden="true">
    ${around.map((place) => html`<i style="${at(place)}"></i>`)}
    ${desks.map(({ folder, name, table }, i) => html`<a href="${folder}/" tabindex="-1" style="${at(places[i])}"><img src="${patch(table, 18)}" alt="" />${names.filter(({ desk }) => desk === i).map(({ town, side, small }) => html`<b class="${side}${!small && " wide"}">${town}</b>`)}<span>${name}</span></a>`)}
  </div>`;
}

function listItem(desk) {
  const [knee, hip] = ["knee", "hip"].map((joint) => peopleWith(joint, desk));
  const some = (people) => (people > 0 ? `about ${grouped(people)}` : "fewer than 30");
  const who =
    knee || hip
      ? `${some(knee)} people with a new knee, ${some(hip)} with a new hip`
      : "fewer than 30 people for each joint";
  return html`<li><a class="t-label" href="${desk.folder}/">${desk.name}</a> <span>${desk.town}: ${who}</span></li>`;
}
