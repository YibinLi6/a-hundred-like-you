// Writes the questions of a hospital's page. Three rules hold here. A figure never stands alone:
// what we would expect, England's figure and the number of people are always with it. Under 30 people
// there is no figure. And nothing says better or worse.

import { leavesOut } from "../../../../../kit/lib/catalogue.js";
import { html } from "./html.mjs";

/** Goes with a figure that lies outside the limits of chance in research/. */
const NOT_CHANCE = "Chance alone hardly explains the difference. It can also come from who answered.";

/**
 * From this many of 100 on, a difference looks large to a reader. Problems are rarer, so there half
 * of that does. Where chance could still make one, the page says how far chance alone can go.
 */
const LARGE = { goal: 10, overall: 10, worry: 5 };

/** Stands once for each joint, with its first figure. */
const EXPECTED = "What we expect is how it went for people across England who gave the same answers before their operation. Where chance alone hardly explains a difference, we say so.";

export const TOO_FEW = "That is too few to say something fair. That is why the desks add up.";

/** Goes with every word about answers that were recorded wrongly. */
export const RECORDS_ONLY = "This is about the records. It says nothing about care.";

/** Why a question has no figure here, for one question or for several. */
const WHY = {
  leftOut: (which) => `The answers to ${which} from this hospital are not used, because something seems to have gone wrong when they were recorded. ${RECORDS_ONLY}`,
  tooFew: (which) => `Fewer than 30 people answered ${which} here. ${TOO_FEW}`,
};

/** Next to a large figure these two words never part. */
export const OF_100 = "of\u00A0100";

const grouped = (number) => number.toLocaleString("en-GB");
const sentences = (...parts) => parts.filter(Boolean).join(" ");
/** A share under 1 or over 99 of 100 is said as such, never as 0 or 100. */
const ofHundred = (share) => (share <= 0 ? "Under 1" : share >= 100 ? "Over 99" : share);

/**
 * Questions of one kind: first those this desk can speak for, then the others with the reason.
 *
 * :param desk: { code, figures }
 * :param told: what the research says about this hospital, as { limits, reason }
 * :param heading: "h3", or "h4" where the questions of a kind have a title of their own
 */
export function questionsPart({ questions, desk, facts, told, heading }) {
  const state = (question) => {
    // The research names answers that seem to have been recorded wrongly by having no limits for them.
    if (leavesOut(question, desk.code) || (desk.figures[question.id] && told.limits && !told.limits[question.id])) return "leftOut";
    return desk.figures[question.id] ? "shown" : "tooFew";
  };
  const { shown = [], ...missing } = Object.groupBy(questions, state);
  return html`
    ${shown.map((question, i) => questionPart({ question, figure: desk.figures[question.id], england: facts[`${question.id}-everyone`].value, told, heading, first: i === 0 }))}
    ${Object.entries(missing).map(([why, those]) => html`<div class="missing">
      <p>${WHY[why](those.length === 1 ? "this question" : "these questions")}</p>
      <ul>${those.map(({ id, name }) => html`<li id="${id}"><b><span>${name}</span></b> ${facts[`${id}-everyone`].text} across England</li>`)}</ul>
    </div>`)}`;
}

function questionPart({ question, figure, england, told, heading, first }) {
  const { id, name, can, kind, traits, note } = question;
  const [, , expected, lower, upper, outside] = (!told.reason && told.limits?.[id]) || [];
  // Some worries have nothing to do with how people started out. There England's figure is what we expect.
  const alike = expected !== undefined && traits.length > 0;
  const large = expected !== undefined && Math.abs(figure.of100 - (alike ? expected : england)) >= LARGE[kind];
  const chance = outside ? NOT_CHANCE : large && `With this number of people, chance alone can put the figure anywhere from ${lower} to ${upper} of 100.`;
  return html`<article class="question" id="${id}">
      <header>
        <${heading} class="t-sub"><span>${name}</span></${heading}>
        <p class="figures">
          <span><b>${ofHundred(figure.of100)}</b> ${OF_100} here</span>
          <span>${alike ? html`<b>${ofHundred(expected)}</b> expected for people who started out like these` : html`<b>${ofHundred(england)}</b> ${OF_100} across England`}</span>
        </p>
      </header>
      ${hundred({ question, count: figure.of100, whose: "here" }, html`
        ${alike ? mark("expected", expected, "Expected") : mark("expected", england, "England")}
        ${figure.before !== undefined && mark("before", figure.before, "Before")}`)}
      <div class="notes">
        <p>${sentences(
          `About ${grouped(figure.people)} people answered here. The figure counts everyone who ${can}.`,
          figure.before !== undefined && `Before the operation it was ${String(ofHundred(figure.before)).toLowerCase()} of 100.`,
        )}</p>
        <p>${sentences(chance, (alike || note) && `Across England it was ${String(ofHundred(england)).toLowerCase()} of 100.`, note, alike && first && kind === "goal" && EXPECTED)}</p>
      </div>
    </article>`;
}

/** England's figure alone, where hardly anyone answered here. */
export function everyonePart({ question, facts }) {
  const { id, name } = question, england = facts[`${id}-everyone`].value;
  return html`<article class="question" id="${id}">
      <header>
        <h3 class="t-sub"><span>${name}</span></h3>
        <p class="figures"><span><b>${ofHundred(england)}</b> ${OF_100} across England</span></p>
      </header>
      ${hundred({ question, count: england, whose: "england" })}
    </article>`;
}

/** The place where line.js draws a hundred people. The words above it say the same. */
export const hundred = ({ question: { scene, joint }, count, whose }, marks) =>
  html`<div class="hundred" aria-hidden="true" data-scene="${scene}" data-joint="${joint}" data-count="${count}" data-whose="${whose}">${marks}</div>`;

/** A figure's place in the line. Near the right edge its name stands on the left. */
const mark = (kind, at, name) => html`<i class="${kind}${at > 90 && " left"}" style="--at:${at}">${name}</i>`;
