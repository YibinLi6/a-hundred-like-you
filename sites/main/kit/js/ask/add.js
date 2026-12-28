// What other sites can add to their agents, ready to copy: our addresses, and what to tell an agent.

import { el, fill } from "../../../ui/dom.js";

/** Shows our own address, and returns a function that shows the one of a hospital's desk. */
export function startAdd(part) {
  const find = (name) => part.querySelector(`[data-${name}]`);
  write(find("england"), new URL("../people_like", location.href).href);
  find("origin").textContent = location.origin;
  showClub(find("club")).catch(() => {}); // the page is whole without it
  for (const button of part.querySelectorAll("[data-copy]"))
    button.addEventListener("click", () => copy(button, find(button.dataset.copy), find("copied")));
  return (name, address) => {
    find("desk-name").textContent = name;
    write(find("desk"), address);
  };
}

/** The way to a website that asks like this, if one is online. We made it up to show that. */
async function showClub(place) {
  const { examples } = await (await fetch(new URL("../epoch.json", location.href))).json(),
    address = examples["garden-club"];
  if (!address) return;
  place.firstElementChild.href = address;
  place.hidden = false;
}

/** An address that is too long for its line breaks after a slash. */
const write = (place, address) =>
  fill(
    place,
    address.split("/").flatMap((piece, i) => (i === 0 ? [piece] : ["/", el("wbr"), piece])),
  );

async function copy(button, place, aloud) {
  try {
    await navigator.clipboard.writeText(place.textContent);
  } catch {
    // some browsers don't let a page copy. Then the address is at least marked.
    return getSelection().selectAllChildren(place);
  }
  button.firstChild.data = "Copied";
  aloud.textContent = "Copied.";
  setTimeout(() => {
    button.firstChild.data = "Copy";
    aloud.textContent = "";
  }, 2000);
}
