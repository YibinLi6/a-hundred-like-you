// On a phone people get what the words leave of the window. The guide's bar grows and shrinks with what it
// says, so the stylesheet does that sum (answer.css). What it can't know is how high the words are.

/** Tells the stylesheet: how far down people begin, how high the next step is, and what stands between the two. */
export function heights({ look, stand, next, words }) {
  function tell() {
    const people = stand.getBoundingClientRect(), last = next.getBoundingClientRect();
    look.style.setProperty("--above", `${people.top + scrollY}px`);
    look.style.setProperty("--between", `${last.top - people.bottom}px`);
    look.style.setProperty("--last", `${last.height}px`);
  }
  // What it says changes how high the page is. A browser that is just handing out sizes would keep that one back,
  // and Safari complains about it. So this waits for the next frame, and whoever writes the words calls tell().
  const sizes = new ResizeObserver(() => requestAnimationFrame(tell));
  for (const part of [document.querySelector(".top"), next, ...words]) sizes.observe(part);
  return { tell };
}
