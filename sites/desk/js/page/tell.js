// Whoever finds a mistake on this page, first of all the hospital itself, can tell us at the home of
// our source code. The main site names its address in epoch.json. Until there is one, the lines that
// lead there have no link and are not shown.

const links = document.querySelectorAll(".tell a");

fetch(links[0].dataset.epoch)
  .then((response) => response.json())
  .then(({ source }) => {
    if (source?.startsWith("https://")) for (const link of links) link.href = `${source}/issues`;
  })
  .catch(() => {}); // nothing else on the page needs it
