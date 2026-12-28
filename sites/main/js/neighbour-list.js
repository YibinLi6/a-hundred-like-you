// The websites of other teams that a visitor of ours can ask, from ../neighbours.json. The page shows them,
// neighbours.js lets the guide ask them, and the manifest gets their addresses from the same file. So a new one
// needs an entry there and no code. Nothing of theirs is loaded before somebody asks them.
//
// The fields of an entry:
//   name               what it is called. Its makers are not named here: a link to their page credits them
//   url, page          the address of its agents' network, and the page a visitor can open
//   for                what one asks it about, in our words: "Ask it …"
//   goals              our goals it goes with, by their ids
//   question, tried    a question for it, word for word as it goes out, and the day it last had an answer.
//                      tools/check-neighbours.mjs tells whether it can be asked today
//   reads              for whoever writes questions for it: what it lets the agents of other websites read. They
//                      know no more than that, whatever its own page can do
//   speaksOf           what it may speak of here, in ten languages. No sentence of its answers is shown without one
//                      of these words: their-words.js
//   itsWords, errands  for errands.js
//
// Those in the list "byCode" are never asked by an AI, and no sentence goes to them: our code runs an `action` on
// their bridge. The other fields are the same. An entry in the list "neighbours" can have an `action`, too, for those of
// its errands that are `byCode`.

const PATIENCE = 3000; // ms
const lists = new Map(); // the address of the page's folder > the promise of its list

/** The name an agent of ours knows one by: the last part of its network's address. */
export const slotOf = ({ url }) => new URL(url).pathname.split("/").at(-1);

// Who it is, as Partners.siteOf() tells it of our own desks.
const siteOf = ({ name, url, page }) => ({ host: new URL(url).host, kind: "partner", name, short: name, url: page });

async function read(base) {
  const reply = await fetch(new URL("neighbours.json", base), { signal: AbortSignal.timeout(PATIENCE) });
  if (!reply.ok) throw new Error(`neighbours.json answered ${reply.status}`);
  const { neighbours, byCode = [] } = await reply.json();
  return {
    // The request is the id, as with the guide's offers, so that no tap can send other words.
    neighbours: neighbours.map((one) => ({
      ...one,
      id: one.question,
      request: one.question,
      quote: null,
      site: siteOf(one),
    })),
    byCode: byCode.map((one) => ({ ...one, site: siteOf(one) })),
  };
}

/** The file, or empty lists while it can't be read. Then the next call tries again. */
function listsAt(base) {
  const folder = String(base);
  if (!lists.has(folder)) {
    lists.set(
      folder,
      read(folder).catch((error) => {
        lists.delete(folder);
        console.warn(`The list of other teams' websites did not load, so nobody is asked there. ${error.message}`);
        return { neighbours: [], byCode: [] };
      }),
    );
  }
  return lists.get(folder);
}

/**
 * The list for the page in a folder: [{ id, quote, request, site, … }], as VisitAgents.offers has them, with all
 * fields of the file. It never fails. While the file can't be read it is empty.
 */
export const neighboursAt = async (base) => (await listsAt(base)).neighbours;

/** One of those that our code asks, by its name, with all fields of the file and its `site`. Null while the file can't be read. */
export const byCodeAt = async (base, name) => (await listsAt(base)).byCode.find((one) => one.name === name) ?? null;
