// When one of the page's scripts can't be loaded, or a browser is too old to read them, no other script could say so.
// So this one needs none of them, and comes before them all.

addEventListener(
  "error",
  ({ target, error }) => {
    if (target.localName !== "script" && !(error instanceof SyntaxError)) return;
    let why = "This page could not load all of its parts. Check your connection and load the page again.";
    try {
      new RegExp("(?<!a)b");
    } catch {
      why = "This browser is too old for this page. Please try another one, or a newer phone or computer.";
    } // Safari before 16.4
    document.querySelector("[data-status]").textContent = why;
  },
  { capture: true },
);
