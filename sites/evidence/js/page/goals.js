// The choices of a joint and of a goal. Which cards show is up to the style sheet, by what is ticked. This says
// how many there are, and makes sure that a card somebody is led to is among them.

import { t } from "../../ui/translate.js";
import { unfold } from "./fold.js";

const byId = (id) => document.getElementById(id);
const isShown = (card) => card.offsetParent !== null;
const tick = (...ids) => {
  for (const id of ids) byId(id).checked = true;
  openGoals(false);
};

function openGoals(isOpen) {
  const goals = document.querySelector(".goals");
  goals.classList.toggle("open", isOpen);
  goals.querySelector("button").setAttribute("aria-expanded", isOpen);
}

/** So long the line below is empty before it says the same once more, in milliseconds. Otherwise a screen reader would find nothing new in it. */
const EMPTY = 100;
let again = 0;

/** Says to a screen reader how many cards a choice leaves. */
function sayCount({ labels }) {
  clearTimeout(again);
  const count = [...document.querySelectorAll(".card")].filter(isShown).length;
  byId("count").textContent = t`${labels[0].textContent}: ${count === 1 ? t`1 card` : t`${count} cards`}`;
}
export const countCards = () =>
  document.querySelector(".opening").addEventListener("change", ({ target }) => sayCount(target));

/** The topics fold with what is chosen, and whoever only listens hears what that is. */
function settle(input) {
  if (!document.querySelector(".goals").matches(".open")) return;
  openGoals(false);
  byId("count").textContent = "";
  clearTimeout(again);
  again = setTimeout(sayCount, EMPTY, input);
}

/**
 * On a phone only the chosen goal shows, and a button for the others. So the first card is in sight. A choice folds them
 * again. The arrow keys choose whatever they pass, so there it takes the space bar, Enter or the button.
 */
export function foldGoals() {
  const goals = document.querySelector(".goals");
  let key = null; // the one that is held down
  goals.querySelector("button").addEventListener("click", () => {
    const isOpen = !goals.classList.contains("open");
    openGoals(isOpen);
    if (isOpen) goals.querySelector(":checked").focus();
  });
  goals.addEventListener("keydown", (event) => {
    key = event.key;
    const input = event.target;
    if (!input.matches("input") || !["Enter", " "].includes(key)) return;
    if (input.checked) settle(input);
    else if (key === "Enter") input.click(); // the space bar does that by itself when it is let go, if the input is still in sight then
  });
  goals.addEventListener("keyup", () => {
    key = null;
  });
  goals.addEventListener("focusout", ({ relatedTarget }) => {
    if (!goals.contains(relatedTarget)) key = null; // it is let go somewhere else
  });
  // An arrow key makes a click, too. So does a screen reader, without any key.
  goals.addEventListener("click", ({ target }) => {
    if (target.matches("input") && !key?.startsWith("Arrow")) settle(target);
  });
}

/** Shows only these cards, as the choice "Your question", and unfolds the one that fits best. */
export function showFound(refs) {
  for (const card of document.querySelectorAll(".card")) card.classList.toggle("found", refs.includes(card.id));
  unfold(refs[0]);
  byId("found").parentElement.hidden = false;
  tick("found", "both");
}

/** Goes to a card. If what is ticked hides it, all cards show again. */
function showCard(ref) {
  const card = byId(ref);
  if (!isShown(card)) tick("all", "both");
  card.scrollIntoView();
}

/** An address such as /#E07 leads to a card, whatever is ticked. It is unfolded already: fold.js has seen the address, too. */
export function followAddress() {
  const follow = () => {
    const ref = location.hash.slice(1);
    if (ref && byId(ref)?.matches(".card")) showCard(ref);
  };
  addEventListener("hashchange", follow);
  follow();
}
