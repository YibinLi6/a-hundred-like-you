// The list of goals. Which cards show is up to the style sheet, by the goal that is ticked. This says
// how many there are, and makes sure that a card somebody is led to is among them.

import { unfold } from "./fold.js";

const byId = (id) => document.getElementById(id);
const goals = document.querySelector(".goals");

/** Says to a screen reader how many cards a choice leaves. */
export function countCards() {
  goals.addEventListener("change", ({ target }) => {
    const count = [...document.querySelectorAll(".card")].filter((card) => target.id === "all" || card.classList.contains(target.id)).length;
    byId("count").textContent = `${target.labels[0].textContent}: ${count} ${count === 1 ? "card" : "cards"}`;
  });
}

/** Shows only these cards, as the choice "Your question", and unfolds the one that fits best. */
export function showFound(refs) {
  for (const card of document.querySelectorAll(".card")) card.classList.toggle("found", refs.includes(card.id));
  unfold(refs[0]);
  byId("found").parentElement.hidden = false;
  byId("found").checked = true;
}

/** Goes to a card. If the ticked goal hides it, all cards show again. */
export function showCard(ref) {
  const card = byId(ref);
  if (card.offsetParent === null) byId("all").checked = true;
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
