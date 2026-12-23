// Writes the questions of a hospital's page. Three rules hold here. A figure never stands alone: the
// range that is usual, England's figure and the number of people are always with it. Under 30 people
// there is no figure. And nothing says better or worse.

import { leavesOut } from "../../../../../kit/lib/catalogue.js";
import { bound } from "../../../../recovery/js/page/build/words.mjs";
import { html } from "./html.mjs";

export const TOO_FEW = "That is too few to say something fair. That is why the desks add up.";

/** Goes with every word about answers that were recorded wrongly. */
export const RECORDS_ONLY = "This is about the records. It says nothing about care.";

/** Why a question has no figure here, for one question or for several. */
const WHY = {
  leftOut: (which) => `The answers to ${which} from this hospital are not used, because something seems to have gone wrong when they were recorded. ${RECORDS_ONLY}`,
  tooFew: (which) => `Fewer than 30 people answered ${which} here. ${TOO_FEW}`,
};

/** Goes with a figure below the range, for the questions and hospitals where research/way_of_asking.py found this. */
const THE_FORM = "Many of this hospital's forms seem to have been collected in another way than at most hospitals. Where that is so, people report this less often. So the difference may come from the form.";

/** Stands once for each joint, with its first figure. */
const HOW_TO_READ = "What is usual comes from everybody across England who gave the same answers before the operation. The range is where chance alone puts 95 of 100 hospitals with this many answers.";

/** Next to a large figure these two words never part. */
export const OF_100 = "of\u00A0100";

const grouped = (number) => number.toLocaleString("en-GB");
const sentences = (...parts) => bound(parts.filter(Boolean).join(" "));
/** A share under 1 or over 99 of 100 is said as such, never as 0 or 100. */
const ofHundred = (share) => (share <= 0 ? "Under 1" : share >= 100 ? "Over 99" : String(share));
const inside = (share) => ofHundred(share).toLowerCase();

/**
 * Questions of one kind: first those this desk can speak for, then the others with the reason.
 *
 * :param desk: { code, figures, answers }, the last from usual.mjs
 * :param formMatters: the ids of questions where a low figure here may come from the form
 * :param heading: "h3", or "h4" where the questions of a kind have a title of their own
 */
export function questionsPart({ questions, desk, facts, formMatters, heading }) {
  const state = (question) => (leavesOut(question, desk.code) ? "leftOut" : desk.figures[question.id] ? "shown" : "tooFew");
  const { shown = [], ...missing } = Object.groupBy(questions, state);
  return html`
    ${shown.map((question, i) => questionPart({
      question, facts, heading,
      figure: desk.figures[question.id],
      beside: desk.answers[question.id].beside,
      formMatters: formMatters.includes(question.id),
      first: i === 0,
    }))}
    ${Object.entries(missing).map(([why, those]) => html`<div class="missing">
      <p>${WHY[why](those.length === 1 ? "this question" : "these questions")}</p>
      <ul>${those.map(({ id, name }) => html`<li id="${id}"><b><span>${name}</span></b> ${facts[`${id}-everyone`].text} across England</li>`)}</ul>
    </div>`)}`;
}

/** `beside` is where the figure lies next to what is usual, or undefined at a hospital that is not compared. */
function questionPart({ question, figure, beside, facts, formMatters, heading, first }) {
  const { id, name, can, kind, traits, note } = question, england = facts[`${id}-everyone`].value;
  // Some worries have nothing to do with how people started out. There England's figure is what is usual.
  const alike = traits.length > 0;
  return html`<article class="question" id="${id}">
      <header>
        <${heading} class="t-sub"><span>${name}</span></${heading}>
        <p class="figures">
          <span><b>${ofHundred(figure.of100)}</b> ${OF_100} here</span>
          <span>${beside ? html`<b class="range">${beside.low} to ${beside.high}</b> usual ${alike ? "for people who started out alike" : "across England"}` : html`<b>${ofHundred(england)}</b> ${OF_100} across England`}</span>
        </p>
      </header>
      ${hundred({ question, count: figure.of100, whose: "here", range: beside }, html`
        ${beside ? html`<i class="usual"><b>Usual</b></i>` : mark("england", england, "England")}
        ${figure.before !== undefined && mark("before", figure.before, "Before")}`)}
      <div class="notes">
        <p>${sentences(
          `About ${grouped(figure.people)} people answered here. The figure counts everyone who ${can}.`,
          figure.before !== undefined && `Before the operation it was ${inside(figure.before)} of 100.`,
          beside && alike && first && kind === "goal" && HOW_TO_READ,
        )}</p>
        ${(beside || note) && html`<p>${sentences(
          beside && sayChance({ here: ofHundred(figure.of100), alike, desks: facts.desks.text, maybeTheForm: formMatters && figure.of100 < beside.low, ...beside }),
          // Where England's figure stands above already, only the note needs it: it is about people from everywhere.
          (note || (beside && alike)) && `Across England it was ${inside(england)} of 100.`,
          note,
        )}</p>`}
      </div>
    </article>`;
}

/** Whether chance alone can explain a figure. Being outside the range is not enough to say that it can't: see chance.mjs. */
function sayChance({ here, where, usual, low, high, alike, desks, maybeTheForm }) {
  const middle = alike ? `${inside(usual)} would be usual` : `${inside(usual)} is usual across England`;
  return {
    inside: `${here} is within what chance does: ${middle}, and chance alone puts a hospital with this many answers anywhere from ${low} to ${high}.`,
    outside: `${here} is outside what chance usually does: ${middle}, and chance alone puts most hospitals with this many answers between ${low} and ${high}. But with ${desks} hospitals and more than twenty goals each, it puts some outside.${maybeTheForm ? ` ${THE_FORM}` : ""}`,
    far: `Chance alone hardly explains the difference: ${middle}, and chance puts most hospitals with this many answers between ${low} and ${high}. ${maybeTheForm ? THE_FORM : "These figures can't say what does."}`,
  }[where];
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

/** The place where line.js draws a hundred people. The words above it say the same. `range` is the part of the line that is usual. */
export const hundred = ({ question: { scene, joint }, count, whose, range }, marks) =>
  html`<div class="hundred" aria-hidden="true"${range && html` style="--from:${range.low};--to:${range.high}"`} data-scene="${scene}" data-joint="${joint}" data-count="${count}" data-whose="${whose}">${marks}</div>`;

/** A figure's place in the line. Near the right edge its name stands on the left, because a phone has no room for it there. */
const mark = (kind, at, name) => html`<i class="${kind}${at > 75 && " left"}" style="--at:${at}">${name}</i>`;
