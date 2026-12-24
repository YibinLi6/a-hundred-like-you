// The lines of a hospital's page. Each unfolds with a tap, which the browser does by itself. But where a
// link leads to a line, a browser only goes there. So this unfolds it.

/** Unfolds the line with this id, or the one it stands in. */
export function unfold(id) {
  if (!id) return;
  for (let line = document.getElementById(id)?.closest(".fold"); line; line = line.parentElement.closest(".fold")) line.open = true;
}

const unfoldNamed = () => unfold(location.hash.slice(1));
unfoldNamed();
addEventListener("hashchange", unfoldNamed);
// When the address stays the same, there is no hashchange. The visitor may have folded the line since.
document.addEventListener("click", (event) => unfold(event.target.closest?.("a[href^='#']")?.hash.slice(1)));
