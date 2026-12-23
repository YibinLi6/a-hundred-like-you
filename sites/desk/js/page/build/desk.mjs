// Writes the page of one hospital's desk: who is speaking, its figures joint by joint, and what
// they can't say. All of it is in the page before any script runs.

import { cloth } from "./cloth.mjs";
import { html } from "./html.mjs";
import { everyonePart, questionsPart, RECORDS_ONLY, TOO_FEW } from "./question.mjs";
import { waysPart } from "./ways.mjs";

const JOINTS = ["knee", "hip"];
const KINDS = { goal: null, overall: "How they felt about it", worry: "Problems people reported" };

const LIMITS = [
  "It is what happened to other people, not a forecast for you.",
  "It is no verdict on the hospital. A difference can also come from who answered, from how the forms were filled in, and from things about people that the forms don't ask.",
  "Only people who answered both times are counted. Those who did badly may have answered less, or more. We can't tell.",
  "It is about six months after the operation. Many people go on improving after that.",
  "Only operations paid for by the NHS are in the records.",
  "The number of people is rounded to the nearest five. A figure from fewer than 30 people is not shown.",
  "We say that chance hardly explains a difference when chance alone would make one like it no more than 2 times in 1,000. With so many hospitals and questions, a few will still be chance.",
];

const OPEN = html`<p>Anyone can read what this desk publishes: <a href="own.json">its figures</a> and <a href="desk.json">its signed statement</a>, which names its hidden tables.</p>`;

const TOLD = "told the NHS what they could do before the operation, and again about six months after.";

const grouped = (number) => number.toLocaleString("en-GB");

/** "in the West Midlands", "in London" */
export const inRegion = (name) => (["London", "Yorkshire and the Humber"].includes(name) ? `in ${name}` : `in the ${name}`);

/**
 * What the page of one desk shows, by the places in index.html.
 *
 * :param desk: an entry of data/desks.json, with the desk's own `figures`, its `statement`, and the
 *     numbers of its hidden table for kneeling as `table`
 * :param region: { name, desks }
 * :param tested: research/results/hospital_limits.json, or null if it is not there
 */
export function deskPage({ desk, region, catalogue, facts, tested, main }) {
  const { name, town } = desk;
  const title = name.toLowerCase().includes(town.toLowerCase()) ? name : `${name}, ${town}`;
  const told = { limits: tested?.hospitals[desk.code], reason: tested?.do_not_compare[desk.code] };
  const joints = JOINTS.toSorted((a, b) => (peopleWith(b, desk) > 0) - (peopleWith(a, desk) > 0)); // its own figures first
  return {
    name,
    main,
    title,
    size: title.length <= 28 ? "t-poster" : title.length <= 48 ? "t-title" : "t-say",
    notice: desk.statement,
    all: `all ${region.desks.length} desks ${inRegion(region.name)}`,
    lead: lead(desk),
    cloth: cloth(desk.table, 18),
    joints: joints.map((joint) => jointPart({ joint, desk, catalogue, facts, told })),
    limits: LIMITS.map((limit) => html`<li>${limit}</li>`),
    ways: waysPart({ facts, main, open: OPEN }),
  };
}

/** How many people answered: the largest number behind any figure for the joint. */
export function peopleWith(joint, { figures }) {
  return Math.max(0, ...Object.entries(figures).filter(([id]) => id.startsWith(joint)).map(([, { people }]) => people));
}

/** Who answered, and when. The numbers of people lead to their answers. */
function lead(desk) {
  const [first, second] = JOINTS.map((joint) => ({ joint, people: peopleWith(joint, desk) })).filter(({ people }) => people > 0);
  const said = first
    ? html`<p class="t-lead">About <a href="#${first.joint}">${grouped(first.people)} people with a new ${first.joint}</a>${second && html` and <a href="#${second.joint}">${grouped(second.people)} with a new ${second.joint}</a>`} ${TOLD} They were operated on between April 2022 and March 2024.</p>`
    : html`<p class="t-lead">People operated on between April 2022 and March 2024 ${TOLD}</p>
    <p class="t-lead">From this hospital, fewer than 30 people with a new knee and fewer than 30 with a new hip answered. ${TOO_FEW}</p>`;
  return html`${said}
    ${desk.note && html`<p>${desk.note}</p>`}`;
}

function jointPart({ joint, desk, catalogue, facts, told }) {
  const questions = catalogue.questions.filter((question) => question.joint === joint);
  const of = (kind) => questions.filter((question) => question.kind === kind);
  if (peopleWith(joint, desk) === 0) {
    const alone = Object.keys(desk.figures).length > 0; // else the page has said so at the top
    return html`<section class="joint" id="${joint}" aria-labelledby="${joint}-title">
  <h2 class="t-head" id="${joint}-title" tabindex="-1">After a new ${joint}, across England</h2>
  ${alone && html`<p class="t-lead">Fewer than 30 people with a new ${joint} answered here. ${TOO_FEW}</p>`}
  <div class="everyone">${of("goal").map((question) => everyonePart({ question, facts }))}</div>
</section>`;
  }
  return html`<section class="joint" id="${joint}" aria-labelledby="${joint}-title">
  <h2 class="t-head" id="${joint}-title" tabindex="-1">After a new ${joint}</h2>
  ${told.reason && html`<p>For this hospital we can't say what to expect. ${told.reason} ${RECORDS_ONLY}</p>`}
  ${Object.entries(KINDS).map(([kind, title]) => html`
    ${title && html`<h3 class="t-head">${title}</h3>`}
    ${questionsPart({ questions: of(kind), desk, facts, told, heading: title ? "h4" : "h3" })}`)}
</section>`;
}
