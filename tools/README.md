# Tools

What builds, serves, checks and publishes our websites. Each program says at its top what it does and
how to start it.

| Program | What it does |
| --- | --- |
| `get-data.mjs`, or `npm run data` | downloads the files from NHS England that everything is counted from. `sources.json` lists them |
| `build.mjs`, or `npm run build` | builds all our websites into `dist/`, and beside them the made-up garden club from `examples/` |
| `serve.mjs`, or `npm run serve` | serves them on this computer, the way the real host does |
| `check-sites.mjs`, or `npm run check` | puts them through the challenge's own check, in a fresh copy or, with `-- --live`, as they are online. With `-- --example garden-club` it is the club's turn |
| `compare.mjs`, or `npm run compare` | builds everything afresh and compares it with what is online, file by file, and asks our server for AI assistants the same as the one it has built. It needs no key of ours, so it leaves the hidden tables to `node kit/desk.mjs verify` |
| `check-live.mjs` | compares the files, for `compare.mjs` and `deploy.mjs` |
| `check-neighbours.mjs` | says whether a visitor of ours can ask the websites of other teams today. They are listed in `sites/main/neighbours.json`. With `--studies` it has CiteGuard, one of them, look up all studies behind our cards |
| `strangers-log.mjs` | says how often these websites have answered and how fast. GitHub's computers ask them twice a day with `tests/live/strangers.mjs`, and this adds up what they wrote down |
| `facts.mjs`, or `npm run facts` | works out the numbers in our texts and writes `shared/catalogue/facts.json`. `noise-facts.mjs` adds what noise costs, and `own-noise-facts.mjs` what it costs if a desk then shows figures of its own |
| `pictures.mjs`, or `npm run pictures` | takes all still pictures again: what a link to us shows in a chat, those in the README, and the one for our entry. `pictures/` holds the posters, which are pages, and the visits to our real pages |
| `deploy.mjs`, or `npm run deploy` | puts the websites online: first the hospitals, a few at a time, then the other twelve addresses at the same moment. If it stops, it goes on where it was. With `-- --example garden-club` it sends the club, and nothing else. With `-- --ask` it also sends the server for AI assistants, from `mcp/` |
| `build-desks.mjs` | runs the outcome desk kit for every hospital. The build does that by itself |
| `ages.mjs` | counts how it went at each age, for the page's "What was it at my age?". The build does that by itself, and no desk has a part in it |
| `check-numbers.mjs` | finds numbers in our texts that nobody can account for. `other-numbers.json` holds those that come from elsewhere |
| `crowd-weight.mjs` | weighs the drawn people as somebody sees them who only glances: do the counted ones come first in every scene? |
| `desk-names.mjs` | writes `data/desks.json`, the hospitals with their names as people know them |
| `npm run layout` | lays out our JavaScript with Prettier, which `npx` fetches for it. `.prettierignore` names what stays as somebody wrote it: the word lists and the drawings |

They share these:

| File | What is in it |
| --- | --- |
| `records.mjs` | reads the files from NHS England |
| `regions.mjs` | the nine regions of England |
| `origins.mjs`, `origins.json` | our web addresses, on this computer and online, and those of the garden club and of the server for AI assistants |
| `ask.mjs` | builds that server for `deploy.mjs`, and compares what it answers online with the build, there and for `compare.mjs` |
| `epoch.mjs` | writes `epoch.json`, which names the data files of this edition by their hashes |
| `signs.mjs` | writes what the main site says from our desks' cards by itself: when to call 999 or 111, and the questions for the surgeon in other languages |
| `headers.mjs` | the headers that our websites send |
| `comments.mjs` | empties the lines of our scripts that only explain the others, and lets each line begin at the left edge: a browser has no use for either |
| `preload.mjs` | names in every page the files its scripts import, so that a browser fetches them all at once |
| `heads.mjs` | writes whole addresses into the heads of our pages, for the picture that a link to them shows |
| `listed.mjs` | writes robots.txt and sitemap.xml for every website of ours that has none of its own |
| `favicon.ico` | our icon for programs that ask for it by this name. It is shared/ui/icon.svg, 32 by 32 |
| `missing.mjs` | finds files that a page or a script asks for and nobody has made |
| `leftovers.mjs` | finds what must never go online, such as a private key |
| `replace.mjs` | uploads the websites of the hospitals one by one, and new versions of the other twelve, which it then switches over together, or not at all |
| `hospitals.mjs` | takes each hospital's own files out of its region, for the address of its own |
| `hand-on.js` | runs at these addresses, and hands on the files that all hospitals share |
| `cloudflare.mjs` | the commands of Cloudflare's own tool |
| `agentic.mjs` | says how many agentic websites there are at how many web addresses |
| `files.mjs` | hashes, JSON, copies, and one build at a time |
| `not-found.html` | the page for an address where there is nothing |
