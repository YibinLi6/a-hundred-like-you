// Opens every link on the cards and in their notes, and says what does not answer. For papers it also
// checks that the link leads to the author and the year that the card names. It needs the internet and
// about two minutes, so it is not part of "npm test". Run it with: node tests/cards/links.mjs

import { setTimeout as wait } from "node:timers/promises";
import { shelves, sourcesOf } from "./shelf.mjs";

const PAUSE = 1000; // milliseconds between two requests to one site, so that we are no burden
const PATIENCE = 30_000;
const LIBRARY = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?retmode=json";
const PAPER = /^https:\/\/(pubmed|pmc)\.ncbi\.nlm\.nih\.gov\/(?:articles\/PMC)?(\d+)\/$/;
const COPY = /^https:\/\/web\.archive\.org\/web\/(\d{14})\/(.+)$/;
const HUMAN_CHECK = /checking your browser|just a moment|are you (?:a )?human|captcha/i;

const problems = [];
const wrong = (refs, url, what) => problems.push(`${[...refs].join(", ")}: ${url}\n    ${what}`);

const ask = (url) =>
  fetch(url, {
    headers: { "user-agent": "Mozilla/5.0 (compatible; link check)" },
    signal: AbortSignal.timeout(PATIENCE),
  });

/** Every address, with the cards that use it. */
function everyLink() {
  const links = new Map();
  const add = (url, ref) => links.set(url, (links.get(url) ?? new Set()).add(ref));
  for (const { desk, cards, notes, sections } of shelves) {
    for (const card of cards) for (const { url } of sourcesOf(card)) add(url, card.ref);
    for (const { ref, text } of [...sections, { ref: `notes on ${desk}`, text: notes }]) {
      for (const [, url] of text.matchAll(/\]\((https?:[^)\s]+)\)/g))
        if (!links.has(url) || ref.length === 3) add(url, ref);
    }
  }
  return links;
}

/** Null when the page is there, or what is wrong with it. */
async function open(url) {
  try {
    const response = await ask(url);
    const title = /<title[^>]*>([^<]*)/i.exec(await response.text())?.[1].trim() ?? "";
    if (HUMAN_CHECK.test(title)) return `the site wants to see a human ("${title}"), so open this one by hand`;
    if (!response.ok) return `answered with ${response.status}`;
    return /not found|\b404\b/i.test(title) ? `says "${title}"` : null;
  } catch (error) {
    return `no answer (${error.cause?.code ?? error.name})`;
  }
}

/** The same for a copy in the Internet Archive, which has a service that tells scripts what it keeps. When
 * that service itself runs out of time, we open the copy. */
async function lookUpCopy(url) {
  const [, timestamp, page] = COPY.exec(url);
  try {
    const answer = await ask(
      `https://archive.org/wayback/available?url=${encodeURIComponent(page)}&timestamp=${timestamp}`,
    );
    const {
      archived_snapshots: { closest },
      error,
    } = await answer.json();
    if (error) return open(url);
    return closest?.timestamp === timestamp && closest.status === "200" ? null : "the archive does not know this copy";
  } catch {
    return "the archive does not answer, so try again later";
  }
}

// All sites at the same time, and the links of one site one by one. Whatever fails gets a second try.
async function visit(links) {
  const sites = Map.groupBy(links.keys(), (url) => new URL(url).host);
  await Promise.all(
    [...sites.values()].map(async (urls) => {
      for (const url of urls) {
        const look = COPY.test(url) ? lookUpCopy : open;
        const trouble = (await look(url)) && (await wait(10 * PAUSE), await look(url));
        if (trouble) wrong(links.get(url), url, trouble);
        await wait(PAUSE);
      }
    }),
  );
}

/** What the library's data service says about its papers, by number. */
async function recordsOf(library, numbers) {
  const answer = await ask(`${LIBRARY}&db=${library === "pubmed" ? "pubmed" : "pmc"}&id=${numbers.join(",")}`);
  return (await answer.json()).result ?? {};
}

const plain = (name) => name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

async function comparePapers(links) {
  const papers = [...links.keys()].flatMap((url) => {
    const [, library, number] = PAPER.exec(url) ?? [];
    return library ? [{ url, library, number }] : [];
  });
  const named = Map.groupBy(
    shelves.flatMap(({ cards }) => cards.flatMap(sourcesOf)),
    ({ url }) => url,
  );
  for (const [library, group] of Map.groupBy(papers, (paper) => paper.library)) {
    const records = await recordsOf(
      library,
      group.map(({ number }) => number),
    );
    for (const { url, number } of group) {
      const record = records[number];
      if (!record || record.error) wrong(links.get(url), url, "the library does not know this paper");
      else
        for (const { source, year } of named.get(url) ?? []) {
          const years = [record.pubdate, record.epubdate].map((date) => Number(date?.slice(0, 4)));
          const author = record.authors[0]?.name ?? "";
          if (!plain(author).startsWith(plain(source.split(/ and |,/)[0])))
            wrong(links.get(url), url, `the card names "${source}", the library "${author}"`);
          if (!years.includes(year)) wrong(links.get(url), url, `the card says ${year}, the library ${record.pubdate}`);
        }
    }
    await wait(PAUSE);
  }
  return papers.length;
}

const links = everyLink();
// PMC shows every script a page that looks for a human. We don't try to pass it: its papers are only looked up.
const pages = new Map([...links].filter(([url]) => PAPER.exec(url)?.[1] !== "pmc"));
await visit(pages);
const papers = await comparePapers(links);

console.log(
  `${links.size} links. Visited: ${pages.size}. Papers looked up in the library: ${papers}. Problems: ${problems.length}.`,
);
for (const problem of problems) console.log(`- ${problem}`);
process.exitCode = problems.length ? 1 : 0;
