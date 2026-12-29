// Writes the questions of a hospital's page. Three rules hold here. A figure never stands alone: the
// range that is usual, England's figure and the number of people are always with it. Under 30 people
// there is no figure. And nothing says better or worse.
//
// A hospital in a region that agreed on noise blurs its own figures. Then each says how far it can be off.

import { leavesOut } from "../../../../../kit/lib/catalogue.js";
import { fewerThan } from "../../../../../kit/lib/own-check.js";
import { sayChance, sayShare, WHAT_IS_USUAL } from "../../../../../shared/count/say-chance.js";
import { bound } from "../../../../recovery/js/page/build/words.mjs";
import { html } from "./html.mjs";

export const TOO_FEW = "That is too few to say something fair. That is why we add up all the hospitals.";

/** Goes with every word about answers that were recorded wrongly. */
const RECORDS_ONLY = "This is about the records. It says nothing about care.";
/** Goes with every figure of a hospital in a region that agreed on noise. */
const BLURRED = "This hospital blurs its figures a little, so that nobody can be picked out.";

/** Stands in the place of every range at a hospital that is not compared with anything. */
export const sayNotCompared = (reason) =>
  `For this hospital we can't say what would be usual. ${reason} ${RECORDS_ONLY}`;

/** Why questions have no figure here, in a few words and in full. */
const WHY = {
  leftOut: {
    short: "Not used here",
    inFull: (which) =>
      `The answers to ${which} from this hospital are not used, because something seems to have gone wrong when they were recorded. ${RECORDS_ONLY}`,
  },
  tooFew: {
    short: "Too few here",
    inFull: (which, few) => `Fewer than ${few} people in the records answered ${which}. ${TOO_FEW}`,
  },
};

/** Next to a large figure these two words never part. */
export const OF_100 = "of\u00A0100";

const grouped = (number) => number.toLocaleString("en-GB");
const sentences = (...parts) => bound(parts.filter(Boolean).join(" "));
const inside = (share) => sayShare(share).toLowerCase();
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const lower = (text) => text.charAt(0).toLowerCase() + text.slice(1);

/**
 * A list of questions: first those this desk can speak for. The others follow in a line of their own,
 * and behind it are the reason and England's figures.
 *
 * :param desk: { code, figures, noise, usual }, the last being what its usual.json holds. `noise` is there only if
 *     its figures are blurred
 * :param speaks: whether it has any figure for this joint. If not, the page has said why above the list.
 * :param heading: "h3", or "h4" where the list has a title of its own
 * :param opens: whether this is the first list of the page. Its first line is unfolded from the start, so
 *     that everybody sees what is behind a line.
 */
export function questionsPart({ questions, desk, speaks, facts, heading, opens }) {
  if (!speaks)
    return questions.map((question, i) => everyonePart({ question, facts, heading, open: opens && i === 0 }));
  const state = (question) =>
    leavesOut(question, desk.code) ? "leftOut" : desk.figures[question.id] ? "shown" : "tooFew";
  const { shown = [], ...missing } = Object.groupBy(questions, state);
  const england = (why, those) =>
    html`<p>
        ${WHY[why].inFull(those.length === 1 ? "this question" : "these questions", fewerThan(desk.noise))} Across
        England it was like this:
      </p>
      ${those.map((question) => everyonePart({ question, facts, heading }))}`;
  if (!shown.length) return Object.entries(missing).map(([why, those]) => england(why, those));
  return html` ${shown.map((question, i) =>
    ownPart({
      question,
      facts,
      heading,
      figure: desk.figures[question.id],
      beside: desk.usual.figures[question.id],
      first: i === 0,
      open: opens && i === 0,
    }),
  )}
  ${Object.entries(missing).map(
    ([why, those]) =>
      html`<details class="fold missing">
        <summary><b class="t-label">${WHY[why].short}:</b> ${those.map(({ name }) => lower(name)).join(", ")}</summary>
        ${england(why, those)}
      </details>`,
  )}`;
}

/**
 * One line of a list: how many, what, and what is usual. A tap unfolds the rest below it.
 *
 * :param figure: how many of 100, and :param of: of which people
 * :param off: how far the figure can be off, if it is blurred
 * :param beside: what stands next to it, as markup. A part with the class "more" is for an unfolded line only.
 * :param range: the part of all shares from 0 to 100 that is usual, where we know it
 * :param rest: what is only there once the line is unfolded
 */
const line = (
  { question: { id, name }, heading, open, figure, of, off, beside, range },
  rest,
) => html`<details class="fold question" id="${id}"${range && html` style="--at:${figure};--from:${range.low};--to:${range.high}"`}${open && html` open`}>
      <summary><${heading}><span class="figure"><b>${sayShare(figure)}</b><span class="of"> ${OF_100} ${of}</span>${off && html` <span class="off">give or take ${off}</span>`}</span> <span class="what"><span class="name">${name}</span>${beside && html` <span class="beside">${beside}</span>`}</span></${heading}></summary>
      ${rest}
    </details>
    `;

/**
 * What became of those a figure does not count: "41 more could, but with more difficulty.", "29 could not."
 * No number is left alone at the end of a line.
 *
 * :param of100: how many of 100 are in each group of others, in the order of the catalogue
 */
export const sayOthers = ({ others }, of100) =>
  others.map(({ text }, i) => {
    const number = of100[i] || "fewer than 1 of 100";
    return bound(capital(text.replace("{n} ", `${number}\u00a0`).replace("{n}", number)));
  });

/** "30 of 100 could kneel down" sounds as if the other 70 could not. So those who came close are named, where the catalogue knows of some. */
function cameClose({ others = [] }) {
  const [, did] = /^\{n\} more (.+)$/.exec(others[0]?.text ?? "") ?? [];
  return did && `It leaves out those who ${did}`;
}

/** `beside` is where the figure lies next to what is usual, or undefined at a hospital that is not compared. */
function ownPart({ question, figure, beside, facts, heading, first, open }) {
  const { id, can, kind, traits, note } = question,
    england = facts[`${id}-everyone`].value;
  const chance = beside && sayChance(question, figure.of100, beside, facts.desks.text),
    alike = traits.length > 0,
    short = chance?.label.indexOf("usual") + "usual".length; // "would be usual"
  return line(
    {
      question,
      heading,
      open,
      figure: figure.of100,
      of: "here",
      off: figure.giveOrTake,
      range: beside,
      beside: chance
        ? html`<b class="range">${chance.range}</b>
            <span>${chance.label.slice(0, short)}<span class="more">${chance.label.slice(short)}</span></span>`
        : html`<b>${sayShare(england)}</b> <span><span class="more">${OF_100} </span>across England</span>`,
    },
    html`${hundred(
        { question, count: figure.of100, whose: "here" },
        html` ${beside ? html`<i class="usual"><b>Usual</b></i>` : mark("england", england, "England")}
        ${figure.before !== undefined && mark("before", figure.before, "Before")}`,
      )}
      <div class="notes">
        <p>
          ${sentences(
            `About ${grouped(figure.people)} people in the records answered this. The figure counts everyone who ${can}.`,
            cameClose(question),
            figure.before !== undefined && `Before the operation it was ${inside(figure.before)} of 100.`,
            beside && alike && first && kind === "goal" && WHAT_IS_USUAL,
          )}
        </p>
        ${
          (beside || note || figure.giveOrTake) &&
          html`<p>
            ${sentences(
              chance?.sentence,
              figure.giveOrTake && BLURRED,
              // Where the words about chance name England's figure already, only the note needs it: it is about people from everywhere.
              (note || (beside && (alike || beside.where === "inside"))) &&
                `Across England it was ${inside(england)} of 100.`,
              note,
            )}
          </p>`
        }
      </div>`,
  );
}

/** England's figure alone, and what became of the others. */
function everyonePart({ question, facts, heading, open }) {
  const { id, note } = question,
    england = facts[`${id}-everyone`].value;
  const others =
    question.others.length === 1 ? [100 - england] : ["next", "last"].map((which) => facts[`${id}-${which}`].value);
  return line(
    { question, heading, open, figure: england, of: "across England" },
    html`${hundred({ question, count: england, partly: others.slice(0, -1).reduce((sum, some) => sum + some, 0), whose: "england" })}
      <div class="notes">
        <p>${sentences(...sayOthers(question, others))}</p>
        ${note && html`<p>${bound(note)}</p>`}
      </div>`,
  );
}

/**
 * The place where line.js draws a hundred people. The words beside it say the same.
 *
 * :param partly: how many more could, but with more trouble, where we know it
 */
export const hundred = ({ question: { id, scene, joint }, count, partly, whose }, marks) =>
  html`<div
    class="hundred"
    aria-hidden="true"
    data-scene="${scene}"
    data-question="${id}"
    data-joint="${joint}"
    data-count="${count}"
    ${partly > 0 && html` data-partly="${partly}"`}
    data-whose="${whose}"
  >
    ${marks}
  </div>`;

/** A figure's place in the line. Near the right edge its name stands on the left, because a phone has no room for it there. */
const mark = (kind, at, name) => html`<i class="${kind}${at > 75 && " left"}" style="--at:${at}">${name}</i>`;
