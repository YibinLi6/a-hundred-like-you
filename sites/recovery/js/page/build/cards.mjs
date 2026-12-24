// Writes the cards of the recovery desk: the advice for each stage, and the signs that need a call.

import { html } from "../../../../desk/js/page/build/html.mjs";
import { bound, withCalls } from "./words.mjs";

/**
 * What the person does on a card, by the first of its topics that is named here. No picture may show
 * what the card advises against: nobody bends down to a sock, sits in a bath or carries shopping.
 */
const PICTURES = {
  "getting ready": "cook", "living alone": "read", "looking after": "helped",
  "how long in hospital": "walkFrame", passenger: "ride", stairs: "climb", painkillers: "paper",
  wound: "bareFoot", clots: "holdKnee", shower: "towel", sleeping: "sleep", swelling: "deckChair",
  constipation: "clasped", precautions: "sit", further: "walkStick", housework: "restBroom",
  driving: "atStop", "back to work": "bag", kneeling: "kneelReach", recovery: "chat", "first steps": "guided",
  flying: "wave", sex: "close", sport: "danced", "numb skin": "holdHip",
  "the operation itself": "awake", packing: "pullTrolley",
};
export const pictureOf = ({ ref, topics }) => {
  const topic = topics.find((topic) => Object.hasOwn(PICTURES, topic));
  if (!topic) throw new Error(`Nothing here says what the person does on card ${ref}.`);
  return PICTURES[topic];
};

export function cardPart(card, picture) {
  const { ref, title, says, limits, ask, appliesTo } = card;
  return html`<article class="card" id="${ref}" aria-labelledby="${ref}-title">
      ${picture}
      <div>
        <h3 class="t-sub" id="${ref}-title" tabindex="-1">${bound(title)}</h3>
        <p class="t-text">${withCalls(says)}</p>
        <p>${withCalls(limits)}</p>
      </div>
      <p class="whom"><b>Whom it is for</b> ${bound(appliesTo)}</p>
      <dl>
        <dt>You could ask</dt><dd>${bound(ask)}</dd>
        <dt>Whose advice</dt><dd>${sources(card)}</dd>
      </dl>
    </article>
    `;
}

const link = ({ source, url }) => html`<a href="${url}">${source}</a>`;

function sources({ source, url, also = [] }) {
  return html`${link({ source, url })}${also.length > 0 && html`<details><summary>${also.length} more<span class="ears"> sources</span></summary><ul>${also.map((one) => html`<li>${link(one)}</li>`)}</ul></details>`}`;
}

/**
 * What the signs of the first list are about. Everyone looks for their own, and twelve in a row are
 * hard to search. A sign that fits nowhere else is about the last.
 */
const ABOUT = [
  { name: () => "Breathing and heart", fits: /breath|chest|heart/ },
  { name: (joint) => `${joint[0].toUpperCase()}${joint.slice(1)} and leg`, fits: /\b(knee|hip|leg)\b/ },
  { name: () => "Looking or feeling very ill", fits: /./ },
];
const list = (signs) => html`<ul class="t-text">${signs.map((sign) => html`<li>${sign}</li>`)}</ul>`;

function sortedList(signs, joint) {
  const parts = Map.groupBy(signs, (sign) => ABOUT.find(({ fits }) => fits.test(sign)));
  return html`<div class="parts">${ABOUT.filter((part) => parts.has(part)).map((part) => html`<div><h5 class="t-label">${part.name(joint)}</h5>${list(parts.get(part))}</div>`)}</div>`;
}

const button = (number) => html`<p class="dial"><a class="btn" href="tel:${number}">Call ${number}</a></p>`;

/** An urgent card. On a phone each group begins with a button for the number to call. */
export function signsPart({ ref, joints: [joint], signs, limits, ...card }) {
  return html`<article class="signs for-${joint}" id="${ref}" aria-labelledby="${ref}-title">
      <h3 class="t-head" id="${ref}-title" tabindex="-1">After a new ${joint}</h3>
      ${signs.map(({ call, if: those, why }, i) => html`<div class="group">
        <h4 class="t-sub">${call} if</h4>
        ${button(numberIn(call))}
        ${i === 0 ? sortedList(those, joint) : list(those)}
        <p class="reason">${why}</p>
      </div>`)}
      <div class="group">
        <h4 class="t-sub">Not sure?</h4>
        ${button(numberIfNotSure(limits))}
        <p class="t-text">${limits}</p>
        <div class="whose">Whose advice: ${sources(card)}</div>
      </div>
    </article>
    `;
}

function numberIn(call) {
  const [number] = call.match(/999|111/) ?? [];
  if (!number) throw new Error(`"${call}" on an urgent card names no number to call.`);
  return number;
}

/** Whom to call then stands in the words of the card. */
function numberIfNotSure(limits) {
  const [, number] = limits.match(/not sure whether to call 999, call (\d+)/) ?? [];
  if (!number) throw new Error(`An urgent card doesn't say whom to call if one is not sure: "${limits}"`);
  return number;
}

/** What is always in view: signs that both urgent cards have, in few words. */
const ALWAYS = [
  { number: "999", words: "it gets hard to breathe, your chest or upper back hurts, or you can't stop shivering.", signs: ["it gets hard to breathe", "your chest or upper back hurts", "can't stop shivering"] },
  { number: "111", words: "your leg throbs or cramps, the wound leaks, or you feel hot, cold or shivery.", signs: ["leg throbs or cramps", "the wound leaks", "hot, cold or shivery"] },
];

/** Every sign must stand on both urgent cards with the same number, or the page would say something else than the advice. */
export function callPart(urgent) {
  for (const { number, signs } of ALWAYS) {
    for (const sign of signs) {
      const wrong = urgent.find((card) => !card.signs.some(({ call, if: those }) => call.includes(number) && those.some((one) => one.includes(sign))));
      if (wrong) throw new Error(`The top of the page says to call ${number} for "${sign}", and card ${wrong.ref} does not.`);
    }
  }
  return ALWAYS.map(({ number, words }) => html`<p>${words} <a href="tel:${number}">Call ${number}</a></p>
  `);
}
