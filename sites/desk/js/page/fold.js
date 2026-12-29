// What unfolds on a desk's page: a question of a hospital, a card of our two other desks. A tap unfolds it,
// which the browser does by itself. But where a link leads to a line, a browser only goes there. So this
// unfolds it.

/** Unfolds the line with this id, or the one it stands in. */
export function unfold(id) {
  if (!id) return;
  for (let line = document.getElementById(id)?.closest(".fold"); line; line = line.parentElement.closest(".fold"))
    line.open = true;
}

/** Nobody can tap on paper. Cards and their sources are unfolded there, all that show. */
export function unfoldOnPaper() {
  const folded = [];
  addEventListener("beforeprint", () => {
    for (const line of document.querySelectorAll("details:not([open])")) {
      line.open = true;
      folded.push(line); // to the others, because some browsers say it twice
    }
  });
  addEventListener("afterprint", () => {
    for (const line of folded.splice(0)) line.open = false;
  });
}

const unfoldNamed = () => unfold(location.hash.slice(1));
unfoldNamed();
addEventListener("hashchange", unfoldNamed);
// When the address stays the same, there is no hashchange. The visitor may have folded the line since.
document.addEventListener("click", (event) => unfold(event.target.closest?.("a[href^='#']")?.hash.slice(1)));
