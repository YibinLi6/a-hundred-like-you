// What a page was doing when its test failed. Tests run on other people's computers, and some faults come
// once in a hundred runs, so this is often all there is to see of them.

const LAST = 20; // requests

/** :return: a function that describes the page, in lines */
export function watch(page) {
  const requests = new Map(),
    start = performance.now();
  page.context().on("request", (request) => {
    if (!request.url().startsWith("data:")) requests.set(request, { from: performance.now() });
  });
  for (const end of ["requestfinished", "requestfailed"]) {
    page.context().on(end, (request) => {
      if (requests.has(request)) Object.assign(requests.get(request), { to: performance.now(), end });
    });
  }
  return async () => {
    const now = performance.now(),
      ago = (at) => `${((now - at) / 1000).toFixed(1)} s ago`;
    const look = await page
      .evaluate(() => {
        const text = (element) => element?.innerText.replace(/\s+/g, " ").trim().slice(0, 300);
        return {
          scene: document.querySelector("main > section:not([hidden])")?.id,
          place: history.state?.place,
          focus: document.activeElement?.outerHTML.slice(0, 120),
          guide: document.getElementById("guide")?.className,
          says: text(document.getElementById("guide")),
          dialogs: [...document.querySelectorAll("dialog[open]")].map(text),
          window: [innerWidth, innerHeight, Math.round(scrollY)],
        };
      })
      .catch((error) => ({ gone: error.message.split("\n")[0] }));
    return [
      `The page, opened ${ago(start)}: ${JSON.stringify(look)}`,
      `Its frames: ${page
        .frames()
        .map((frame) => frame.url())
        .join(" ")}`,
      ...[...requests]
        .slice(-LAST)
        .map(
          ([request, { from, to, end }]) =>
            `${ago(from)}, ${to ? `${Math.round(to - from)} ms` : "not finished"}${end === "requestfailed" ? ", failed" : ""}: ${request.method()} ${request.url().slice(0, 140)}`,
        ),
    ].join("\n");
  };
}
