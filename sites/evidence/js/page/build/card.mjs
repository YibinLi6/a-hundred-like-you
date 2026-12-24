// Writes one research card: what was found, everyone it was tried on, and what it doesn't show.

import { html } from "../../../../desk/js/page/build/html.mjs";
import { bound, withCalls } from "../../../../recovery/js/page/build/words.mjs";

/** Up to this many people everyone is drawn. Beyond, a figure stands for ten, a hundred and so on. */
const MOST = 3000;
/** Up to this many figures fit into two rows. Beyond the second number they need the whole window. */
const FEW = 82, SOME = 400;

/** Those who were to get what was tested are shown at it, by the goal of the card. Else they hold a hand up. */
const AT_IT = {
  kneel: { poses: "kneel kneelOne kneelReach", who: "on their knees" },
  walk: { poses: "walk walkScarf walk walkStick", who: "who are walking" },
  limp: { poses: "walk walkScarf walk walkStick", who: "who are walking" },
};
const HAND_UP = { poses: "handUp", who: "with a hand up" };

/** What the two facts are called. Most cards are about a study, some about advice or a search. */
const NAMES = {
  study: ["Who took part", "What it doesn't show"],
  "official advice": ["Whom it is for", "Its limits"],
  "our own search": ["Where we looked", "What it doesn't show"],
};
const READ = { "full text": "We read all of it.", abstract: "Only its summary is free to read.", "official advice": "", "our own search": "" };

const grouped = (number) => number.toLocaleString("en-GB");
const sentence = (text) => `${text[0].toUpperCase()}${text.slice(1)}.`;
const onOneLine = (text) => text.replaceAll(" ", "\u00a0");

export function cardPart(card, goals) {
  const { ref, title, says, appliesTo, limits, ask, people } = card;
  const each = people > MOST ? 10 ** Math.ceil(Math.log10(people / MOST)) : 1, figures = Math.round(people / each);
  const [who, but] = NAMES[card.basis] ?? NAMES.study;
  const look = people === null ? "advice" : people === 0 ? "nobody" : figures <= FEW ? "few" : figures <= SOME ? "some" : "many";
  return html`<article class="card ${look} ${goals.join(" ")}" id="${ref}" aria-labelledby="${ref}-title">
  <header>
    <h2 class="t-head" id="${ref}-title" tabindex="-1">${bound(title)}</h2>
    <p class="t-text">${withCalls(says)}</p>
  </header>
  ${peoplePart(card, { each, figures })}
  <dl>
    <div><dt>${who}</dt><dd>${bound(appliesTo)}</dd></div>
    <div><dt>${but}</dt><dd>${withCalls(limits)}</dd></div>
    <div><dt>You could ask</dt><dd>${bound(ask)}</dd></div>
    <div class="source"><dt>Source</dt><dd>${sources(card)}</dd></div>
  </dl>
</article>
`;
}

function peoplePart({ strength, people, treated, goals }, { each, figures }) {
  const words = (line, more) => html`<figcaption><b class="t-label">${sentence(strength)}${line && html` ${line}`}</b>${more && html` <span>${more}</span>`}</figcaption>`;
  if (people === null) return html`<figure>${words(null, "This is advice and not a test, so there are no people to show.")}</figure>`;
  if (people === 0) return html`<figure>${words("Nobody stands here.", "If there had been a test, everyone who took part would.")}<div class="people"></div></figure>`;
  const { poses, who } = AT_IT[goals[0].replace(/^(knee|hip)-/, "")] ?? HAND_UP;
  const all = onOneLine(`${grouped(people)} people`);
  const here = each === 1 ? html`${all}<span class="here">, all of them here</span>.` : html`${all}. <span class="here">Each figure stands for ${grouped(each)}.</span>`;
  const groups = treated && html`The ${grouped(treated)} ${who} were picked by chance to get what was tested. <span class="whole">The other ${grouped(people - treated)} were not.</span>`;
  return html`<figure>
    ${words(here, groups)}
    <div class="people" aria-hidden="true" data-figures="${figures}"${treated && html` data-treated="${Math.round(treated / each)}" data-poses="${poses}"`}></div>
  </figure>`;
}

function sources({ ref, source, year, url, basis, also = [] }) {
  if (!(basis in READ)) throw new Error(`Nothing here says how much was read when a card's basis is "${basis}".`);
  // Every study has a year. Some official pages give none.
  const link = ({ source, year, url }) => html`<a href="${url}">${bound(source)}</a>${year && html`, ${year}`}`;
  return html`${link({ source, year, url })}. ${READ[basis]}${also.length > 0 && html` Also ${also.map((one, i) => html`${i > 0 && "; "}${link(one)}`)}.`} <a href="sources#${ref}">Our notes</a>`;
}
