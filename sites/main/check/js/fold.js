// What only some readers want to know is folded: one line with its name, and a press opens it. A link or an address
// that leads into such a part opens it, too. Not every browser does that by itself.

const open = (id) => {
  for (
    let part = id && document.getElementById(id)?.closest("details");
    part;
    part = part.parentElement.closest("details")
  )
    part.open = true;
};

/** From now on nobody is led to something that is folded. */
export function openForLinks() {
  const forAddress = () => open(location.hash.slice(1)); // no name of ours has a letter that an address would write in another way
  forAddress();
  addEventListener("hashchange", forAddress);
  // The address doesn't change if somebody follows the same link again.
  document.addEventListener("click", ({ target }) => {
    const link = target.closest("a[href^='#']");
    if (link) open(link.hash.slice(1));
  });
}
