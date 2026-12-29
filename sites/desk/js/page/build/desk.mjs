// Writes the page of one hospital's desk: who is speaking, its figures joint by joint, and what
// they can't say. All of it is in the page before any script runs.

import { fewerThan, MOST_OFF } from "../../../../../kit/lib/own-check.js";
import { WHAT_THE_RANGE_IS } from "../../../../../shared/count/say-chance.js";
import { bound } from "../../../../recovery/js/page/build/words.mjs";
import { guidePart } from "./ai.mjs";
import { cloth } from "./cloth.mjs";
import { html } from "./html.mjs";
import { ownDeskPart } from "./own-desk.mjs";
import { questionsPart, TOO_FEW } from "./question.mjs";
import { waysPart } from "./ways.mjs";
import { worriesPart } from "./worries.mjs";

const JOINTS = ["knee", "hip"];

const NO_VERDICT =
  "This is no ranking, and it says nothing about how good the care is. A difference can also come from who is operated on here, and from who answered.";

const grouped = (number) => number.toLocaleString("en-GB");

/** "the West Midlands", "London" */
export const called = (region) => (["London", "Yorkshire and the Humber"].includes(region) ? region : `the ${region}`);

/** Whoever finds a mistake, first of all the hospital itself, can tell us where our source code is, once that is public. */
const tellUs = (source) =>
  source && html` <span class="tell">Is something wrong here? <a href="${source}/issues">Tell us</a></span>`;

/** "between April 2022 and March 2025" */
export const inTheseYears = (facts) => bound(`between ${facts["years-from"].text} and ${facts["years-to"].text}`);

/**
 * What the page of one desk shows, by the places in index.html.
 *
 * :param desk: an entry of data/desks.json, with the desk's own `figures`, its `statement`, the numbers
 *     of its hidden table for kneeling as `table`, what usual.mjs counted for it, as `usual` what its
 *     usual.json holds, and as `operated` the number of operations there, in the records or not. If its
 *     figures are blurred, `noise` says by how much, as in its own.json
 * :param region: { name, desks }
 * :param all: how all figures of all desks lie next to what is usual, from usual.mjs
 * :param source: the address of our source code, once there is one
 */
export function deskPage({ desk, region, catalogue, facts, all, main, source }) {
  const { name, town } = desk;
  const title = name.toLowerCase().includes(town.toLowerCase()) ? name : `${name}, ${town}`;
  const joints = JOINTS.toSorted((a, b) => (peopleWith(b, desk) > 0) - (peopleWith(a, desk) > 0)); // its own figures first
  const speaks = joints.some((joint) => peopleWith(joint, desk) > 0),
    compared = speaks && !desk.usual.notCompared;
  const ownDesk = ownDeskPart({ desk, facts, early: !speaks });
  return {
    name,
    main,
    title,
    size: title.length <= 28 ? "t-title" : title.length <= 48 ? "t-say" : "t-head",
    notice: desk.statement,
    tell: tellUs(source),
    count: facts["agentic-websites"].text,
    all: `all ${region.desks.length} hospitals in ${called(region.name)}`,
    lead: lead(desk, facts),
    cloth: cloth(desk.table, 18),
    // Where the hospital has no figures of its own, there is little else to say about it.
    first: !speaks && ownDesk,
    joints: joints.map((joint, i) => jointPart({ joint, desk, catalogue, facts, opens: i === 0 })),
    limits: limits({ desk, all, speaks, compared, facts, main, source }),
    last: speaks && ownDesk,
    ways: waysPart({ facts, main }),
    guide: guidePart("Ask this desk"),
  };
}

/** What stands at the end about the figures: those of this hospital, or only England's. The two that matter most are in sight. */
function limits({ desk, all, speaks, compared, facts, main, source }) {
  const say = (text) => html`<li>${bound(text)}</li>`;
  return html`<ul>
      ${say("It is what happened to other people, not a forecast for you.")}
      <li>
        Only people who answered both times are counted.
        <a href="${main}/check/#unseen">Nobody knows how it went for the others.</a>
      </li>
    </ul>
    <details class="fold">
      <summary><span class="t-label">More about these figures</span></summary>
      <ul>
        ${say(`NHS England counted ${grouped(desk.operated)} new hips and knees at this hospital in these years. The records hold ${grouped(desk.people)} of them. For the others, a form is missing or could not be matched, or it was not the first operation on that joint. Across England, the records hold ${facts["counted-share"].text} first operations.`)}
        ${say(`Of people who needed help with the form, fewer could do these things than of others who started out alike. If that were so for everybody who is missing, a typical figure for all of England would be lower by ${facts["points-if-worse"].text} of 100.`)}
        ${say("Only operations paid for by the NHS are in the records.")}
        ${say("It is about six months after the operation. The records say nothing about later.")}
        ${say("The records don't say whether a knee was full or partial.")}
        ${speaks && say("Hospitals can also differ in how the forms were filled in, and in things about people that the forms don't ask.")}
        ${speaks && say(desk.noise ? `Every number about the people from here is blurred a little, so that nobody can be picked out. Most figures are no further from the exact one than their “give or take”. A figure that can be off by more than ${MOST_OFF} of 100 is not shown.` : "The number of people is rounded to the nearest five. A figure from fewer than 30 people is not shown.")}
        ${compared && say(`${WHAT_THE_RANGE_IS} We say that chance hardly explains a difference only where it would put no more than 2 of 1,000 hospitals so far out. Statisticians take such a wide limit when they look at many hospitals together, because chance puts some outside a narrow one.`)}
        ${compared && say(`Of the ${grouped(all.figures)} figures we compare on all our hospital websites, ${grouped(all.outside)} lie outside the range. Chance alone would put about ${grouped(Math.round(all.byChance))} there. So some differences are real, and these figures can't say what they come from.`)}
        <li>
          Anyone can read what this desk publishes: ${speaks && html`<a href="own.json">its figures</a> and `}<a
            href="desk.json"
            >its signed statement</a
          >, which names its hidden
          tables.${compared && html` We add <a href="usual.json">what is usual</a> next to its figures.`}
        </li>
      </ul>
    </details>
    ${source && html`<p class="t-label">${tellUs(source)}</p>`}`;
}

/** How many people the records hold: the largest number behind any figure for the joint. */
export function peopleWith(joint, { figures }) {
  return Math.max(
    0,
    ...Object.entries(figures)
      .filter(([id]) => id.startsWith(joint))
      .map(([, { people }]) => people),
  );
}

/**
 * Whose answers these are, out of how many operations. The numbers of people lead to their answers.
 *
 * More people answered than the records hold, because NHS England could not match every form with an
 * operation. So this page says what the records hold, and nowhere how many people answered.
 */
function lead(desk, facts) {
  const [first, second] = JOINTS.map((joint) => ({ joint, people: peopleWith(joint, desk) })).filter(
    ({ people }) => people > 0,
  );
  const outOf = `out of ${grouped(desk.operated)} new hips and knees here ${inTheseYears(facts)}.`;
  const said = first
    ? html`<p class="t-lead">
          The records hold about
          <a href="#${first.joint}">${grouped(first.people)} people with a new ${first.joint}</a
          >${second && html` and <a href="#${second.joint}">${grouped(second.people)} with a new ${second.joint}</a>`},
          ${outOf} They told the NHS what they could do before, and again about six months after.
        </p>
        <p class="t-lead">${NO_VERDICT}</p>`
    : html`<p class="t-lead">
          People operated on here told the NHS what they could do before the operation, and again about six months
          after.
        </p>
        <p class="t-lead">
          The records hold fewer than ${fewerThan(desk.noise)} people with a new knee and fewer than
          ${fewerThan(desk.noise)} with a new hip, ${outOf} ${TOO_FEW}
        </p>`;
  return html`${said} ${desk.note && html`<p>${bound(desk.note)}</p>`}`;
}

/** What people could do and how they felt about it, and then what went wrong, as lines that unfold. */
function jointPart({ joint, desk, catalogue, facts, opens }) {
  const questions = catalogue.questions.filter((question) => question.joint === joint),
    worries = questions.filter(({ kind }) => kind === "worry");
  const speaks = peopleWith(joint, desk) > 0,
    alone = !speaks && Object.keys(desk.figures).length > 0; // else the page has said so at the top
  return html`<section class="joint" id="${joint}" aria-labelledby="${joint}-title">
    ${opens && speaks && html`<p class="in-short">${bound(`About ${grouped(peopleWith(joint, desk))} people. No ranking.`)}</p>`}
    <h2 class="t-head" id="${joint}-title" tabindex="-1">After a new ${joint}${speaks ? "" : ", across England"}</h2>
    ${alone && html`<p class="t-lead">The records hold fewer than ${fewerThan(desk.noise)} people with a new ${joint} from here. ${TOO_FEW}</p>`}
    ${opens && speaks && desk.usual.notCompared && html`<p>${desk.usual.notCompared}</p>`}
    ${!opens && html`<p>${bound(`Of 100 people${speaks ? " operated on here" : ""}, about six months after.`)}</p>`}
    ${questionsPart({ questions: questions.filter(({ kind }) => kind !== "worry"), desk, speaks, facts, heading: "h3", opens })}
    ${worriesPart({ joint, questions: worries, desk, speaks, facts })}
  </section>`;
}
