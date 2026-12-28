// When a part of a page changes its size while the browser is telling others their new sizes, one of them
// hears of it too late. Safari writes that into its console, Chrome only tells the page. Our tests listen
// to the console, so this puts it there.

export const tellLoops = (page) =>
  page.addInitScript(() => {
    addEventListener("error", ({ message }) => {
      if (/^ResizeObserver loop/.test(message)) console.error(message);
    });
  });
