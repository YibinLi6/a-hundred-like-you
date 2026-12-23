// Writes the page of one hospital's desk: who is speaking, its figures joint by joint, and what
// they can't say. All of it is in the page before any script runs.

import { bound } from "../../../../recovery/js/page/build/words.mjs";
import { cloth } from "./cloth.mjs";
import { html } from "./html.mjs";
import { ownDeskPart } from "./own-desk.mjs";
import { everyonePart, questionsPart, TOO_FEW } from "./question.mjs";
import { waysPart } from "./ways.mjs";
import { worriesPart } from "./worries.mjs";

const JOINTS = ["knee", "hip"];
const KINDS = ["goal", "overall", "worry"];

/** What anyone can read in this desk's folder. Some desks have no figures, and of some we can't say what is usual. */
const openPart = ({ speaks, compared }) => html`<p>Anyone can read what this desk publishes: ${speaks && html`<a href="own.json">its figures</a> and `}<a href="desk.json">its signed statement</a>, which names its hidden tables.${compared && html` We add <a href="usual.json">what is usual</a> next to its figures.`}</p>`;

const NO_VERDICT = "This is no ranking, and it says nothing about how good the care is. A difference can also come from who is operated on here, and from who answered.";

const grouped = (number) => number.toLocaleString("en-GB");

/** "the West Midlands", "London" */
export const called = (region) => (["London", "Yorkshire and the Humber"].includes(region) ? region : `the ${region}`);

/** "between April 2022 and March 2025" */
export const inTheseYears = (facts) => bound(`between ${facts["years-from"].text} and ${facts["years-to"].text}`);

/**
 * What the page of one desk shows, by the places in index.html.
 *
 * :param desk: an entry of data/desks.json, with the desk's own `figures`, its `statement`, the numbers
 *     of its hidden table for kneeling as `table`, what usual.mjs counted for it, as `usual` what its
 *     usual.json holds, and as `operated` the number of operations there, in the records or not
 * :param region: { name, desks }
 * :param all: how all figures of all desks lie next to what is usual, from usual.mjs
 */
export function deskPage({ desk, region, catalogue, facts, all, main }) {
  const { name, town } = desk;
  const title = name.toLowerCase().includes(town.toLowerCase()) ? name : `${name}, ${town}`;
  const joints = JOINTS.toSorted((a, b) => (peopleWith(b, desk) > 0) - (peopleWith(a, desk) > 0)); // its own figures first
  const speaks = joints.some((joint) => peopleWith(joint, desk) > 0), compared = speaks && !desk.usual.notCompared;
  const ownDesk = ownDeskPart({ desk, facts, early: !speaks });
  return {
    name,
    main,
    title,
    size: title.length <= 28 ? "t-poster" : title.length <= 48 ? "t-title" : "t-say",
    notice: desk.statement,
    all: `all ${region.desks.length} desks in ${called(region.name)}`,
    lead: lead(desk, facts),
    cloth: cloth(desk.table, 18),
    // Where the hospital has no figures of its own, there is little else to say about it.
    first: !speaks && ownDesk,
    joints: joints.map((joint) => jointPart({ joint, desk, catalogue, facts })),
    limits: limits({ desk, all, speaks, compared, facts, main }),
    last: speaks && ownDesk,
    ways: waysPart({ facts, main, open: openPart({ speaks, compared }) }),
  };
}

/** What stands at the end about the figures: those of this hospital, or only England's. */
function limits({ desk, all, speaks, compared, facts, main }) {
  const say = (text, link) => html`<li>${bound(text)}${link && html` ${link}`}</li>`;
  return [
    say("It is what happened to other people, not a forecast for you."),
    speaks && say("Hospitals can also differ in how the forms were filled in, and in things about people that the forms don't ask."),
    say("Only people who answered both times are counted. Those who did badly may have answered less, or more. We can't tell."),
    say(`NHS England counted ${grouped(desk.operated)} new hips and knees at this hospital in these years. The records hold ${grouped(desk.people)} of them. For the others, a form is missing or could not be matched, or it was not the first operation on that joint. Across England, the records hold ${facts["counted-share"].text} first operations.`,
      html`<a href="${main}/check/#unseen">What we know about the others</a>`),
    say("It is about six months after the operation. Many people go on improving after that."),
    say("Only operations paid for by the NHS are in the records."),
    speaks && say("The number of people is rounded to the nearest five. A figure from fewer than 30 people is not shown."),
    compared && say("We say that chance hardly explains a difference only where it would put no more than 2 of 1,000 hospitals so far out. Statisticians take such a wide limit when they look at many hospitals together, because chance puts some outside a narrow one."),
    compared && say(`Of the ${grouped(all.figures)} figures we compare on all our desks, ${grouped(all.outside)} lie outside the range. Chance alone would put about ${grouped(Math.round(all.byChance))} there. So some differences are real, and these figures can't say what they come from.`),
  ];
}

/** How many people the records hold: the largest number behind any figure for the joint. */
export function peopleWith(joint, { figures }) {
  return Math.max(0, ...Object.entries(figures).filter(([id]) => id.startsWith(joint)).map(([, { people }]) => people));
}

/**
 * Whose answers these are, out of how many operations. The numbers of people lead to their answers.
 *
 * More people answered than the records hold, because NHS England could not match every form with an
 * operation. So this page says what the records hold, and nowhere how many people answered.
 */
function lead(desk, facts) {
  const [first, second] = JOINTS.map((joint) => ({ joint, people: peopleWith(joint, desk) })).filter(({ people }) => people > 0);
  const outOf = `out of ${grouped(desk.operated)} new hips and knees here ${inTheseYears(facts)}.`;
  const said = first
    ? html`<p class="t-lead">The records hold about <a href="#${first.joint}">${grouped(first.people)} people with a new ${first.joint}</a>${second && html` and <a href="#${second.joint}">${grouped(second.people)} with a new ${second.joint}</a>`}, ${outOf} They told the NHS what they could do before, and again about six months after.</p>
    <p class="t-lead">${NO_VERDICT}</p>`
    : html`<p class="t-lead">People operated on here told the NHS what they could do before the operation, and again about six months after.</p>
    <p class="t-lead">The records hold fewer than 30 people with a new knee and fewer than 30 with a new hip, ${outOf} ${TOO_FEW}</p>`;
  return html`${said}
    ${desk.note && html`<p>${bound(desk.note)}</p>`}`;
}

function jointPart({ joint, desk, catalogue, facts }) {
  const questions = catalogue.questions.filter((question) => question.joint === joint);
  const of = (kind) => questions.filter((question) => question.kind === kind);
  if (peopleWith(joint, desk) === 0) {
    const alone = Object.keys(desk.figures).length > 0; // else the page has said so at the top
    return html`<section class="joint" id="${joint}" aria-labelledby="${joint}-title">
  <h2 class="t-head" id="${joint}-title" tabindex="-1">After a new ${joint}, across England</h2>
  ${alone && html`<p class="t-lead">The records hold fewer than 30 people with a new ${joint} from here. ${TOO_FEW}</p>`}
  <div class="everyone">${of("goal").map((question) => everyonePart({ question, facts }))}</div>
  ${worriesPart({ joint, questions: of("worry"), desk, facts })}
</section>`;
  }
  return html`<section class="joint" id="${joint}" aria-labelledby="${joint}-title">
  <h2 class="t-head" id="${joint}-title" tabindex="-1">After a new ${joint}</h2>
  ${desk.usual.notCompared && html`<p>${desk.usual.notCompared}</p>`}
  ${KINDS.map((kind) => html`
    ${kind === "overall" && html`<h3 class="t-head">How they felt about it</h3>`}
    ${kind === "worry" && worriesPart({ joint, questions: of(kind), desk, facts })}
    ${questionsPart({ questions: of(kind), desk, facts, heading: kind === "goal" ? "h3" : "h4" })}`)}
</section>`;
}
