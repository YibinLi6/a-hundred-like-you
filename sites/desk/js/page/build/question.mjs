// Writes the questions of a hospital's page. Three rules hold here. A figure never stands alone: the
// range that is usual, England's figure and the number of people are always with it. Under 30 people
// there is no figure. And nothing says better or worse.

import { leavesOut } from "../../../../../kit/lib/catalogue.js";
import { HOW_TO_READ, sayChance, sayShare } from "../../../../../shared/count/say-chance.js";
import { bound } from "../../../../recovery/js/page/build/words.mjs";
import { html } from "./html.mjs";

export const TOO_FEW = "That is too few to say something fair. That is why the desks add up.";

/** Goes with every word about answers that were recorded wrongly. */
const RECORDS_ONLY = "This is about the records. It says nothing about care.";

/** Stands in the place of every range at a hospital that is not compared with anything. */
export const sayNotCompared = (reason) => `For this hospital we can't say what would be usual. ${reason} ${RECORDS_ONLY}`;

/** Why a question has no figure here, for one question or for several. */
const WHY = {
  leftOut: (which) => `The answers to ${which} from this hospital are not used, because something seems to have gone wrong when they were recorded. ${RECORDS_ONLY}`,
  tooFew: (which) => `Fewer than 30 people in the records answered ${which}. ${TOO_FEW}`,
};

/** Next to a large figure these two words never part. */
export const OF_100 = "of\u00A0100";

const grouped = (number) => number.toLocaleString("en-GB");
const sentences = (...parts) => bound(parts.filter(Boolean).join(" "));
const inside = (share) => sayShare(share).toLowerCase();
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);

/**
 * Questions of one kind: first those this desk can speak for, then the others with the reason.
 *
 * :param desk: { code, figures, usual }, the last being what its usual.json holds
 * :param heading: "h3", or "h4" where the questions of a kind have a title of their own
 */
export function questionsPart({ questions, desk, facts, heading }) {
  const state = (question) => (leavesOut(question, desk.code) ? "leftOut" : desk.figures[question.id] ? "shown" : "tooFew");
  const { shown = [], ...missing } = Object.groupBy(questions, state);
  return html`
    ${shown.map((question, i) => questionPart({
      question, facts, heading,
      figure: desk.figures[question.id],
      beside: desk.usual.figures[question.id],
      first: i === 0,
    }))}
    ${Object.entries(missing).map(([why, those]) => html`<div class="missing">
      <p>${WHY[why](those.length === 1 ? "this question" : "these questions")}</p>
      <ul>${those.map(({ id, name }) => html`<li id="${id}"><b><span>${name}</span></b> ${facts[`${id}-everyone`].text} across England</li>`)}</ul>
    </div>`)}`;
}

/**
 * What became of those a figure does not count: "41 more could, but with more difficulty.", "29 could not."
 * No number is left alone at the end of a line.
 *
 * :param of100: how many of 100 are in each group of others, in the order of the catalogue
 */
export const sayOthers = ({ others }, of100) => others.map(({ text }, i) => {
  const number = of100[i] || "fewer than 1 of 100";
  return bound(capital(text.replace("{n} ", `${number}\u00a0`).replace("{n}", number)));
});

/** "30 of 100 could kneel down" sounds as if the other 70 could not. So those who came close are named, where the catalogue knows of some. */
function cameClose({ others = [] }) {
  const [, did] = /^\{n\} more (.+)$/.exec(others[0]?.text ?? "") ?? [];
  return did && `It leaves out those who ${did}`;
}

/** `beside` is where the figure lies next to what is usual, or undefined at a hospital that is not compared. */
function questionPart({ question, figure, beside, facts, heading, first }) {
  const { id, name, can, kind, traits, note } = question, england = facts[`${id}-everyone`].value;
  const chance = beside && sayChance(question, figure.of100, beside, facts.desks.text), alike = traits.length > 0;
  return html`<article class="question" id="${id}">
      <header>
        <${heading} class="t-sub"><span>${name}</span></${heading}>
        <p class="figures">
          <span><b>${sayShare(figure.of100)}</b> ${OF_100} here</span>
          <span>${chance ? html`<b class="range">${chance.range}</b> ${chance.label}` : html`<b>${sayShare(england)}</b> ${OF_100} across England`}</span>
        </p>
      </header>
      ${hundred({ question, count: figure.of100, whose: "here", range: beside }, html`
        ${beside ? html`<i class="usual"><b>Usual</b></i>` : mark("england", england, "England")}
        ${figure.before !== undefined && mark("before", figure.before, "Before")}`)}
      <div class="notes">
        <p>${sentences(
          `About ${grouped(figure.people)} people in the records answered this. The figure counts everyone who ${can}.`,
          cameClose(question),
          figure.before !== undefined && `Before the operation it was ${inside(figure.before)} of 100.`,
          beside && alike && first && kind === "goal" && HOW_TO_READ,
        )}</p>
        ${(beside || note) && html`<p>${sentences(
          chance?.sentence,
          // Where England's figure stands above already, only the note needs it: it is about people from everywhere.
          (note || (beside && alike)) && `Across England it was ${inside(england)} of 100.`,
          note,
        )}</p>`}
      </div>
    </article>`;
}

/** England's figure alone, where the records hold too few people from here, and what became of the others. */
export function everyonePart({ question, facts }) {
  const { id, name } = question, [england, ...others] = ["everyone", "next", "last"].map((which) => facts[`${id}-${which}`].value);
  return html`<article class="question" id="${id}">
      <header>
        <h3 class="t-sub"><span>${name}</span></h3>
        <p class="figures"><span><b>${sayShare(england)}</b> ${OF_100} across England</span></p>
      </header>
      ${hundred({ question, count: england, partly: others.slice(0, -1).reduce((sum, some) => sum + some, 0), whose: "england" })}
      <p class="t-small">${sayOthers(question, others).map((group, i) => html`${i > 0 && html` <br>`}${group}`)}</p>
    </article>`;
}

/**
 * The place where line.js draws a hundred people. The words beside it say the same.
 *
 * :param partly: how many more could, but with more trouble, where we know it
 * :param range: the part of the line that is usual
 */
export const hundred = ({ question: { id, scene, joint }, count, partly, whose, range }, marks) =>
  html`<div class="hundred" aria-hidden="true"${range && html` style="--from:${range.low};--to:${range.high}"`} data-scene="${scene}" data-question="${id}" data-joint="${joint}" data-count="${count}"${partly > 0 && html` data-partly="${partly}"`} data-whose="${whose}">${marks}</div>`;

/** A figure's place in the line. Near the right edge its name stands on the left, because a phone has no room for it there. */
const mark = (kind, at, name) => html`<i class="${kind}${at > 75 && " left"}" style="--at:${at}">${name}</i>`;
