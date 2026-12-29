/**
 * Windows with a single column, as .pair in ui.css has it. The answer has so much to say below the people
 * that a phone would need sixteen screens for all of it. So there, what nobody needs at once waits
 * behind one tap.
 */
export const NARROW = new EventTarget();

const query = matchMedia("(max-width: 62rem)"),
  paper = matchMedia("print");
NARROW.matches = query.matches;
query.addEventListener("change", () => {
  if (paper.matches || query.matches === NARROW.matches) return; // a sheet of paper is narrow, too, but the window has stayed as it was
  NARROW.matches = query.matches;
  NARROW.dispatchEvent(new Event("change"));
});

// Nobody can tap on paper, so what waits behind a tap lies open there.
const opened = [];
addEventListener("beforeprint", () => {
  for (const one of document.querySelectorAll("#answer details:not([open])")) {
    one.open = true;
    opened.push(one); // to the others, because some browsers say it twice
  }
});
addEventListener("afterprint", () => {
  for (const one of opened.splice(0)) one.open = false;
});
