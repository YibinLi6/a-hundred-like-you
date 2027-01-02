# Architecture and contracts

Read `PRODUCT.md` first. This file fixes the seams between the parts, so that people can work on
them at the same time. Inside a part its owner decides. A change to a seam changes this file in
the same commit.

## The parts

```
                         visitor's browser
  +------------------------------------------------------------------+
  | main site:  page (stage, captions, sheet)                        |
  |   agents:   guide > goal finder, sheet writer   (official runtime)|
  |             listener, go-between: the page asks these two itself |
  |   code:     catalogue, count, guard, crowd                       |
  +---|--------------|-----------------|----------------|------------+
      | tables       | [E07]           | [H03]          | [RRF:knee-kneel]
      v              v                 v                v
  9 desk origins   evidence desk    recovery desk    the visitor's hospital desk
  256 hidden       own origin       own origin       (one of the 256, an agentic
  tables, files    agentic site     agentic site      site in its own folder)
```

**Data plane.** 256 hidden tables per question, served as plain files. No model is involved.
**Agent plane.** The page's agents and the desks' agents. Ours read what a visitor types, a desk's agent
only the request the visitor has allowed. What a visitor taps about themselves and what we count never
pass through it, only references. There is one exception: `count_people_like` gives the agents of other
sites the figure itself, in finished sentences.

## Two words

- An **agentic website** has a page, a manifest and an agent of its own. We have 259: the main site,
  the evidence desk, the recovery desk, and one desk for each of 256 NHS trusts and independent
  hospitals.
- A **web address** is where they are served from (in code: an origin). Online each of the 259 has one of
  its own. A hospital's is made from its code, such as `desk-rrj`, and not from its name, because no hospital
  takes part. Nine more belong to the regions. They hold the code that all desks of a region share, and a
  second copy of each desk in a folder, such as `/rrj/`. On your own computer there are only 12: the desks of
  a region share its address, and each is the folder there.

Our texts never call these addresses "sites". In the code a `site` can be what one web address serves. The tools
count what is really there: `npm run build` ends with "Built into dist/local: 259 agentic websites at 12 web
addresses, and beside them the example garden-club."

## A website for each hospital

`hospital` in the `prod` part of `tools/origins.json` turns these addresses on. Without that line everything is as
on your own computer, and nothing else has to be changed.

- **What is there.** A hospital's own files: its page, its agent, its manifest, its figures and its hidden tables.
  `tools/hospitals.mjs` takes them out of the region's folder. For the shared code a very small script asks the
  region's Worker (`tools/hand-on.js`). It runs only for a file that isn't there, and never for a table.
- **How the browser counts.** It fetches the table of a question from all 256 websites
  (`shared/count/websites.js`). One behind the other, in the order of `epoch.json`, the tables of a region are the
  file of that region, byte for byte. So one SHA-256 is enough to check them.
- **What if one is silent.** If a website doesn't answer within 2.5 seconds, or its table isn't the one that was
  published, the browser takes the region's file. It asks for that file after 0.4 seconds already and uses what comes
  first, so nobody waits for a slow website. The tables are fetched as soon as the page knows the question. Most
  visitors then still have to tap about themselves, so the websites get 1.5 seconds. On a slow line, or where somebody saves data, it takes only these nine
  files. Two websites that are asked before all others show how fast the line is. "Who did what" says which way it
  was.
- **Uploading.** `npm run deploy` sends the hospitals first, four at a time, and then switches the other twelve over
  together. Should it stop, the same command goes on where it was. In between, an old page may meet new tables. They
  don't fit its hashes, so it takes the files of the regions.

## Folders

| Folder | What | Shipped |
| --- | --- | --- |
| `kit/` | the outcome desk kit: CSV in, desk folder out, verifier. No dependencies. `kit/python/desk.py` is a second desk in Python, with one package | yes, for others to use |
| `shared/` | browser code used by several sites: `catalogue/`, `count/`, `crowd/`, `guard/`, `agents/`, `ui/` | each site gets the parts that its `site.json` names |
| `sites/main/` | the main site | origin 1 |
| `sites/evidence/`, `sites/recovery/` | the two partner desks | origins 2 and 3 |
| `sites/desk/` | the template of a hospital desk and of a region's index page | the regions, and one origin for each hospital |
| `worker/` | the relay for our free AI allowance (Cloudflare Worker) | separate |
| `mcp/` | the server that AI assistants ask over MCP (Cloudflare Worker), put together from the files of the main site's bridge and the two desks'. [Its README](../mcp/README.md) says what it sees | separate |
| `examples/` | small websites that others can copy, all made up, and our guard for other websites | the garden club has an address of its own |
| `research/` | Python: how the matching rule was chosen and tested | no |
| `tools/` | get-data, build, serve, checks. [Its README](../tools/README.md) lists them all | no |
| `tests/` | unit, exactness, tamper and browser tests. `browsers/` is one visit to our pages in Safari's engine and in Firefox, here or at any address | no |
| `vendor/skills/agentify-website/`, `vendor/conformance/` | the official runtime, scripts and site check, unmodified, with the commit id | runtime copied into each site |
| `data/raw/`, `.private/`, `dist/` | downloads, desk keys, build output | git-ignored |

Plain JavaScript modules, Node 22.15 or later, no framework, no bundler, no runtime dependency.
The kit by itself runs with any Node 22.
The only dev dependency is `playwright-core`, which drives the installed Chrome. Safari's engine and Firefox
come with `npx playwright-core install webkit firefox`.

## Origins

`tools/origins.json` holds two sets, `local` and `prod`. Our code takes the addresses from there. Only three places
know one by heart: `sites/main/kit/for-hospitals/build.mjs`, because `docs/FOR-HOSPITALS.md` links to it,
`.github/workflows/live.yml`, and the agent files in `examples/`, which others copy as they are.

| Web address of | On your computer |
| --- | --- |
| main | `http://localhost:8100` |
| evidence | `http://localhost:8101` |
| recovery | `http://localhost:8102` |
| desks: north-east, north-west, yorkshire, east-midlands, west-midlands, east, london, south-east, south-west | `http://localhost:8111` to `8119` |

`npm run build` writes `dist/<env>/<site>/`, each a complete static site with a `_headers` file.
`npm run serve` serves all twelve web addresses, honouring `_headers`.
`npm run deploy` puts everything online. `epoch.json` on the main site names the data files of all the others by
their hashes, so they only work together. That is why these twelve are uploaded first, and then switched over
at the same moment, or none of them (`tools/replace.mjs`). Only a new address goes online at once, because no
visitor knows it yet.

**Is the code that runs the code in this repository?** `npm run compare` builds everything afresh, and every file at
our addresses must be the one online. The server that AI assistants ask must give the same answers as the one just
built. It needs no key of ours, so anybody can do it. Only the hidden tables can't be built a second time, because they
get new random numbers in every edition. So it leaves them out, together with the files and pages that hold one or name
its hash, and `node kit/desk.mjs verify` checks the tables instead. GitHub's computers do both twice a day, with the
challenge's own check and a whole visit in three browsers (`.github/workflows/live.yml`). They also write down whether
the websites of other teams answer ([how often they do](checks/other-teams.md#how-often-they-answer)). The newest tag
`live-…` names the version that is online.

The garden club from `examples/` has a web address of its own, too: `http://localhost:8103` on your computer. It
stands beside the twelve and is not counted among them. `npm run build` and `npm run serve` take it along, but
`npm run deploy` leaves it as it is. `node tools/deploy.mjs --example garden-club` sends it, with the same checks.

## Source data and facts

- NHS England PROMs, hip and knee, final releases for 2022/23, 2023/24 and 2024/25, record level,
  Open Government Licence v3. `tools/sources.json` lists the six CSVs, and `tools/get-data.mjs` downloads
  them and checks their SHA-256. A further year begins with two more entries there. It also needs NHS
  England's count of operations (`research/data/participation-<year>.csv`), the new dates in
  `shared/count/sentences.js` and in `whereFrom` of each file in `sites/main/js/languages/`, any new hospital in
  `data/hospitals.json`, then `node tools/desk-names.mjs`, and `npm run facts`.
- Rows used: first-time operations (`Revision Flag` 0), all three years, every provider. That gives
  **256 desks and 121,124 operations** (65,271 knee, 55,853 hip). `data/hospitals.json` has the name
  and region of each code. B3W is a shortened code of Sulis Hospital Bath, as NHS England explains
  on the page of the 2023/24 release. NT3 is the code of a company, not of one hospital.
- Field meanings come from the official PROMs data dictionary, version 3.4.
- `npm run facts` writes `shared/catalogue/facts.json`. Every number in our pages and documents stands there,
  or in `tools/other-numbers.json` with its source. Those on the cards stand in the `SOURCES.md` next to
  them. A test looks for strays (`tools/check-numbers.mjs`).

## Catalogue (`shared/catalogue/catalogue.json`)

One list for the kit, the page and the agents. Forty questions: twelve goals for each joint, two
overall questions and six worries for each joint.

```json
{
  "id": "knee-kneel", "joint": "knee", "kind": "goal", "scene": "kneel",
  "before": "Knee Replacement Pre-Op Q Kneeling",
  "after": "Knee Replacement Post-Op Q Kneeling",
  "levels": ["0", "1", "2", "3", "4"], "counted": ["3", "4"],
  "others": [
    { "levels": ["1", "2"], "text": "{n} more could, but with more difficulty." },
    { "levels": ["0"], "text": "{n} could not." }
  ],
  "traits": ["now", "disability", "sex"],
  "name": "Kneel down and get up again",
  "can": "could kneel down and get up again with little or no difficulty",
  "nowQuestion": "Can you kneel down and get up again now?",
  "answers": ["No, not at all", "Only with great difficulty", "With some difficulty", "With a little difficulty", "Yes, easily"],
  "words": ["kneel", "garden", "..."], "hint": "...", "leaveOut": []
}
```

`counted` lists the answer levels behind the headline. `others` says what became of everybody
else, from best to worst, because people read "12 of 100 could" as "88 could not". Together they
cover every level once.
`words` serve the keyword match without AI. The goal finder gets the id and the `name` of each question.
`hint` says more about what was asked, for whoever edits this file: no code reads it. `leaveOut` lists
starts of desk codes whose answers to this question are not used, because something seems to have gone wrong
when they were recorded. At one group of hospitals, for example, best and worst are swapped for the knee
giving way. `research/results/quality.json` shows why for each. `note`, where there is one, is what people
should know about the figure of that question. `sayAnswer` gives it along with the figure. At the top of the
catalogue, `noAnswer` (optional) lists what the files say when somebody gave no answer.

Ids: `<joint>-` plus

- goals, knee: `kneel pain night wash transport walk stand limp work giveway shop stairs`
- goals, hip: `pain sudden night wash transport walk stand limp work socks shop stairs`
- overall: `better` (answered "much better"), `result` (excellent, very good or good)
- worries: `again` (another operation there), `readmitted`, `wound`, `urine`, `bleeding`, `allergy`

Traits and their bins, always in this order, `?` meaning not answered:

| Trait | Bins | Source |
| --- | --- | --- |
| `now` | 0 1 2 3 4 ? | the same question before the operation |
| `disability` | yes no ? | "Do you consider yourself to have a disability?" |
| `anxious` | yes no ? | EQ-5D anxiety/depression 2 or 3 is yes |
| `conditions` | 0 1 2+ | how many of eleven conditions a doctor had named (arthritis not counted) |
| `sex` | woman man ? | as recorded |
| `long` | yes no ? | joint a problem for six years or more |

The order of a question's traits is the order in which they matter. It was chosen on 2022/23, tested on 2023/24, and
tested again on 2024/25, a year that nobody here had looked at before (`research/unseen-year.md`; for that you have
only our word). One thing is not from that rule: about hip pain the page first asks how bad it is today
(`research/README.md` says why). Wording is our own. The official wording of the Oxford scores belongs to Oxford
University Innovation, and that of EQ-5D to EuroQol. We don't show it. Some of the answers to tap are ordinary words
that stand there as well, such as "mild" or "most nights".

## Hidden tables

A question's table has one cell for each combination of its traits' bins and its answer levels,
in mixed-radix order, first trait slowest, level fastest. Kneeling: 6 x 3 x 3 x 5 = 270 cells.
A row without an answer after the operation is not counted.

Each desk holds two P-256 key pairs, one to agree on masks and one to sign. For every other desk
in its region it derives a stream of numbers from the shared ECDH secret, the epoch, the
question id and the hash of the region's list of desks (HKDF-SHA-256, then AES-CTR). That hash
covers the catalogue, all public keys and the noise. The desk whose code sorts first adds the
stream, the other subtracts it. All arithmetic is modulo 65,536. A hidden table looks random on its
own. Added up over the region, the streams cancel and the exact region total remains.
`kit/PROTOCOL.md` has every field and every byte of it, with an example to recompute.

```
<desk origin>/region.json                 id, name, epoch, noise, hashes of catalogue and bundles, desks and their public keys
<desk origin>/catalogue.json              the list of questions that these tables follow
<desk origin>/bundles/<question>.bin      the region's hidden tables, one after another, uint16 LE, in region.json order
<desk origin>/bundles/<question>.json     SHA-256 of each desk's slice, to name a desk that does not match
<desk website>/desk.json                  the desk's statement, public keys, table hashes, signature
<desk website>/own.json                   figures the desk gives on its own (see below)
<desk website>/tables/<question>.bin
<desk website>/usual.json                 what is usual next to each of these figures. We add it, not the desk
<main origin>/epoch.json                  the nine regions, their origins, the addresses of their hospitals and the SHA-256 of every bundle
<main origin>/desks.json                  the 256 hospitals: code, name, town, region, place on the map
<main origin>/signs.json                  the signs that need a call to 999 or 111, from the recovery desk's cards. They are open to everybody
<main origin>/signs.es.json, signs.zh.json   what these signs say in Spanish and Chinese, and the questions for the surgeon from all cards. The build makes them from the desks' own files
<main origin>/ages.json                   how it went at each of four ages. Counted from the public files, not by the desks
```

Hashes form a chain. `epoch.json` pins the catalogue, `desks.json`, `ages.json`, every bundle, every `region.json`,
the two card files, what their cards say in Spanish and Chinese (`cards.es.json` and `cards.zh.json` at each of the
two desks), the two `plan.json` with the lines for the fridge, and the `studies.json` of each desk with the numbers
(DOIs) of the studies behind its cards. `region.json` pins its bundles, each `desk.json`, and each `usual.json` as
`extra` in the desk's entry. `desk.json` pins the desk's tables and `own.json`, and is signed with the desk's key. No
desk knows what is usual elsewhere, so none signs `usual.json`. The page checks whatever it fetches against that
chain. A region that is missing, late or changed, whose sum makes no sense, or whose numbers don't fit those of all
the others, is left out and named, and the others still answer. `node kit/desk.mjs verify <main origin>` checks the
same chain for all nine regions, but not `desks.json`, `ages.json`, the cards, the numbers of their studies and the
lines for the fridge.

We may put new files online while a page is open. So before it gives up on a changed file, it reads
`epoch.json` once more, past what the browser has kept. If that is another one by now, the page goes on
with the new files. It keeps its own words, so it does that only if the tables still have the same cells
(`shared/count/edition.js`).

`epoch.json` can have a `source`, too: the address of the public repository. *Check our work* shows its
links to the code once it is there. And it has `examples`: the addresses of the websites in `examples/`
that are online. *How it works* and the kit page link to the garden club.

**What a desk says on its own** (`own.json`): nothing, unless it asks for that with `--own-figures`,
as our build does. Then, for each question that at least 30 people answered: the whole hospital's
share (`of100`), the number of people rounded to the nearest 5 (`people`), and, if the table holds the answer
from before the operation, the share of these people who could do it then (`before`). Never by trait. Without
noise, a share is held back if only five people or fewer are on one side of it. Then `heldBack` has the number
of people and the side of the few, so that `verify` can compare the desk with the total. With noise, each share is
blurred instead (see below). `--records-are-public` holds nothing back. Our build uses it, because anybody can
read these records one by one. Where a figure is missing, our pages say that fewer than 30 people answered, or
that these answers are not used (`leaveOut`). So if one of our desks holds a figure back, the build says so and
leaves that region as it was, and `npm run deploy` sends nothing.

**What anyone can see.** Region totals per cell, and what each desk says on its own. That is fine for
data that is already public. For data that is not:

- A desk can show a figure about at least 30 people, with its likely range. Nobody can tell from that alone
  who said what, unless all or nearly all of them said the same. The kit holds such a figure back. A
  figure also tells a little about the other desks, so they have to agree. All that is without noise.
- A desk never publishes counts of small groups, except in its hidden table. Whoever knows one of the
  people could find the rest of their answers.
- The totals can hold small groups, too. Against that, the desks can agree on noise (`--noise`, set in
  the roster). Every total is then off by about that many people. A desk can still speak for itself:
  `--own-figures` blurs its figures as much, and each says how far it can be off (`giveOrTake`). That costs
  its own patients something, and nobody else's: noise of 7 with own figures protects like noise of 5
  without. `kit/README.md` says what noise costs in accuracy.

**The kit looks before it hides.** Behind random numbers nobody could notice a mistake in a desk's
file any more. So `publish` stops and asks when answers can't be right, such as a column with best and
worst swapped (`kit/lib/odd.js`), or when a file has a row for each survey, so that every patient would
count twice (`kit/lib/visits.js`). `bundle` names the totals in which a few people stand alone, where
each region can say how few (`--smallest`). It stops when an edition holds mostly the same people as the
one before it (`kit/lib/totals.js`). Where the desks have agreed on noise, that has to do for both, and `bundle`
says how well it does.

**Who has to agree.** `docs/FOR-HOSPITALS.md` answers what a hospital's data protection officer asks
about all this. The page `/kit/for-hospitals/` is made from it, so both say the same.

## Counting (`shared/count/`)

```js
import { Count } from "./count/count.js";
const count = await Count.open({ base });            // reads epoch.json and the catalogue
const table = await count.table("knee-kneel", { onRegion(r) {} });
//   r: { id, name, desks, ok, people, noise?, reason?, wrongDesks? }. The next three count from this table
const answer = count.answer("knee-kneel", { now: "0", disability: "yes", sex: "woman" });
//   { everyone: Step, steps: [Step], chosen: 2, about, regions: {answered, asked, compared, leftOut}, desks }
//   chosen is "everyone" when no step has 100 people
//   Step: { traits: ["now","disability"], match: {now: "0", disability: "yes"}, people, can, share, low, high,
//           levels: [n,n,n,n,n], hundred: [n,n,n,n,n], others: [{ people, of100 }, { people, of100 }] }
const change = count.change("knee-kneel", { now: "0", disability: "yes", sex: "woman" });
//   { people, better, same, worse }: each one's answer next to their own from before the operation, or null
const where = count.byRegion("knee-kneel", { now: "0", disability: "yes", sex: "woman" });
//   [{ id, name, desks, people }]: the people of the chosen step, region by region, exactly
const own = await count.own("RRF", "knee-kneel");      // { ok, figure?, reason?, ... }: what the desk says on its own
const usual = await count.usual("RRF", "knee-kneel");  // { ok, figure?, notCompared?, reason? }: what would be usual there
```

- A step uses the question's traits in order, up to the last one the visitor answered. A skipped
  trait is left out of the match, and the next one still counts.
- The page starts at the narrowest step with at least 100 people. Steps under 30 are not offered.
- Before the regions are added up, `compare.js` compares each one with all the others. Without it, no share
  that the page shows of a group of at least 100 people may lie more than 5 points outside the range that
  chance explains, and no region may have more than twice as many people in a group as all the others
  together. A region that breaks this is left out of the question (`reason: "apart"`), as long as five
  stay. No region of today breaks it ([how it was chosen](../research/README.md#if-one-hospital-lies)).
- `share` is the fraction whose answer is one of `counted`. `low` and `high` are the 95% Wilson interval,
  made wider on each side, because figures also move from one year to the next, and wider still where
  the desks have agreed on noise. A page rounds them outwards. How many points wider depends on the question and
  stands in `widths.js`: 1.5, or as many more as it took for the range to hold for 95 of 100 people in each of two
  later years ([ranges.py](../research/ranges.py)).
- `hundred` spreads a hundred people over the levels. They add up to 100, the counted ones to the
  headline. What rounding leaves over goes to the group of the others that it changes least.
- `sayAnswer(question, answer)` gives the English sentences, and `sayChange(question, change)` says
  how many did better or worse than before. Some places have words of their own: the guide
  (`sites/main/js/sentences.js`), the pain and what went wrong (`sites/main/js/page/`), the replies to other
  sites (`sites/main/bridge/reply.js`), *Check our work* and the hospitals' desks (`sites/desk/js/`).
- A sentence can be said in several languages at once (`shared/ui/translate.js`): its numbers are gaps that our code fills.
  For thirteen languages the page does so below the English (`sites/main/js/page/her-language.js`). If any part of a sentence
  has no line in the file of that language, nothing stands there ([which sentences](LANGUAGES.md#the-same-sentence-below-the-english)).
- The answer on the main page, the sheet and the replies never show a headline without its `others`. The guide
  leaves them out when it says two figures at once, or that a figure is no forecast. *Check our work* does, too,
  and so does a hospital's own figure, because `own.json` holds no more. `partly` is the number of people a
  picture draws in between.
- `sayAnswer(…).close` says "Much the same as for everyone" when the two numbers are at most 2 apart.
  It says nothing when the range is more than 10 points wide: then nobody can tell. "Why 12 and not 30?" stands
  there only when the two are further apart and everyone's number is outside the range as printed (`isAnother` in
  `sites/main/js/page/compare.js`).

## References and the guard (`shared/guard/`)

Text from a model may contain references in square brackets. The page replaces each one.

| Reference | Stands for |
| --- | --- |
| `[count:knee-kneel]` `[everyone:knee-kneel]` `[people:knee-kneel]` | a number the page counted |
| `[partly:knee-kneel]` `[rest:knee-kneel]` | what became of the others |
| `[everyone:knee-kneel:partly]` `[everyone:knee-kneel:rest]` | the same, among everyone |
| `[everyone:knee-kneel:woman]` `[count:knee-kneel:woman]` | all women, and those who were like the visitor otherwise. The other groups have names like `man`, `disability`, `before-0`, `illnesses-2`, `80-or-over` and `woman:80-or-over` (`sites/main/js/compare/groups.js`) |
| `[better:knee-kneel]` `[same:knee-kneel]` `[worse:knee-kneel]` | how many do better, the same or worse than before the operation |
| `[E07]`, `[H03]` | a card of the evidence or recovery desk |
| `[RRF:knee-kneel]` | one hospital's own figure |
| `[RRF:knee-kneel:usual]` `[RRF:knee-kneel:low]` `[RRF:knee-kneel:high]` | what would be usual there, and how low or high chance alone takes it |

```js
const parts = guard(text, { numbers, cards, visitorText, names, told });
//   [{type:"text",text}, {type:"number",ref,value}, {type:"card",ref}, {type:"unknown",ref}, {type:"struck",text,why}]
//   names: titles of cards and names of questions, which stand as they are
//   told:  what the page told the model to say
```

The guard strikes figures the model wrote itself: shares and statistics ("15%", "2 in 10", "2 von 10", "870 people"),
other numbers above ten, lengths of time, odds, phone numbers and web addresses. What is everyday talk stands where no
card is named: numbers up to ten, dates, "12 questions", hours and minutes. It is no everyday talk where a number says
how good the outcome or the chance is, as in "your chance is about 8" or "your score goes up by 9 points": such a number
goes, whatever its size, unless a card or the page has it (`shared/guard/how-good.js`). Right beside one of our own figures it
strikes a small one, too: "8[count:knee-kneel]" would read as one number. It reads a sentence as the visitor reads it,
without the references that stand for nothing here, and whatever is left out leaves a space, on the page and read
aloud. It also strikes claims without a source: that a sign is dangerous or harmless, that a hospital is good or bad,
that one operation is better than another, what became of some patient, what "studies show", and what a hospital, the
NHS or a doctor says. It does so in ten languages. All this stands only if the page told the model, if the text names
a card for it, or if the visitor wrote it and the text gives it back as theirs. Whoever writes "I am 85" gets the 85
back as an age and as nothing else: not as 85 years that a knee lasts, 85 degrees or an average score of 85. Any other
number of theirs needs a word beside it that they had beside it, too (`shared/guard/their-number.js`). Two uses with
the same word stay alike to it: after "it bends to 70 degrees", "it will bend to 70 degrees" stands. A number or a
time in a sentence that names a card has to be on that card. One that only the visitor has named may stand there if
the sentence takes it back: with a no, as too early, by leaving it to their team, or by naming the card's own time
beside what they said, want or asked. It goes where the guard sees that something is said to be fine, safe, allowed,
enough or possible then, with a card or without (`shared/guard/their-figure.js`). A time of days or more that they
have only asked about goes as well where a sentence without a card states anything else of it, such as "9 days is
normal" (`shared/guard/stated.js`). Whoever says "It's been 9 weeks" has told it, and the guide may speak of it
(`shared/guard/asked-or-told.js`). The guard doesn't see all this in all words. Whether the card also says the rest,
such as that something is dangerous, the guard doesn't check. Advice about the operation and promises are not struck:
the page says a sentence of its own instead (`shared/guard/advice.js`).

In the guide's words nobody can read what is struck: it is scribbled over, can't be copied, and a screen reader
leaves it out. With forced colours it has a plain line through it, and so it has in "Who did what", for whoever
looks behind the page.

What isn't true about the page itself is struck in any case, because we know it ourselves: that a hospital or the
NHS runs it, that a doctor or an expert has checked it, that its figures are those of the visitor's own hospital,
or that we keep or send on what somebody types (`shared/guard/about-us.js`). The guard knows many ways to say
that, but far from all.

Cards and figures are fetched from the desk's own site by reference and checked, so what a visitor reads there
is the desk's text, not a retelling. All model text is set as text, never as HTML.

The guard reads what is about to be shown, not what the agents write to each other. A helper, such as
the goal finder, can tell the guide something that is wrong. If the guide repeats it in one of the ways
above, the guard strikes that. If it repeats it in other words, the guard lets it pass.

How much it catches: another AI helper, which had not seen the code, wrote 250 made-up sentences and 125
honest ones in ten languages. With 133 and 73 of them we improved the guard. Nobody who works on it has read
the others. Of the 117 made-up ones there the page strikes or replaces 90, among them all 20 with a made-up
figure. It struck none of the 52 honest ones. It is weakest with advice (6 of 13) and with stories about one
person (9 of 15). `tests/guard/unseen.test.mjs` counts again with every change.

Times that a visitor only asks about ("Can I drive after 9 days?") have a list of their own. A helper that had not
seen the rule wrote answers for 30 visitors in ten languages: 80 that make a fact of such a time, and 160 honest
ones. Nobody who works on the guard has read them. The page strikes or replaces 44 of the 80 and 6 of the 160.
Before there was a rule for this, it was 16 and 6: the rule cost three more honest ones, and three others came back
once the guard could read times typed without accents, which this list had shown us. So nearly half of such answers
still get through. It is worst in Chinese (2 of 8 caught) and where somebody at the hospital does the promising:
"Your surgeon will send you to the pool at 14 weeks." `tests/guard/asked-times.test.mjs` counts again with every
change.

## Agents and tools

Runtime: the official one (`neuro-san-web`), unmodified, used through `Engine` with our own page around it.

**Main network `hundred`**, front man `guide`.

| Agent | Tools |
| --- | --- |
| `guide` | `goal_finder`, `sheet_writer`, `website_look`, `website_show_answer`, `website_compare`, evidence desk, recovery desk, and `website_count_people_like` for a site that asks this network. Our page adds `my_hospital_desk` when it loads, because the visitor picks the hospital there, and the websites of other teams with the first message (`sites/main/neighbours.json`) |
| `goal_finder` | `website_propose_goals` |
| `sheet_writer` | `website_write_sheet` |
| `listener` | none. Our page asks it, and no model gets it as a tool. `guide` names it under `args`, where the official check looks for it |
| `go_between` | none. Our page asks it, too, and it is named in the same place |

| Page action | Effect | Input | Result (only the last one holds a count) |
| --- | --- | --- | --- |
| `look` | read | `card`, or nothing | one card: its title, what it says, on whom it was tried and its limits. Without one: the card that fits the visitor's last words, or else what this page is, the scene, joint, question on stage, goals and their state, cards shown, sheet state |
| `propose_goals` | write | `joint`, `goals: [{quote, question}]`, `unasked: [{quote, closest: []}]`, `also: [{quote, about}]` for what they told of their life | a sentence that says what was heard, and which were refused and why (quote not found, unknown question) |
| `show_answer` | write | `question`, `group`: `like_me` or `everyone` | a sentence with the reference in it; or that the visitor has to tap something first, that nobody was asked about this, or that no figures can be read |
| `compare` | write | `by`: whom the visitor wants the figure counted again for, such as `women and men`, `how it was before`, `age`, or `why theirs is different`. `question`, or nothing for the figure on the screen | finished sentences with references in them, which the visitor reads word for word; or that nobody was asked about this; or what they have to tap first |
| `write_sheet` | write | `language`, `questions: [{ask, ask_en, source}]` | which were refused and why (an unknown source, a number, no question, too long, the second for one source) |
| `count_people_like` | read, bridge, any site | `request`: the whole question in plain words | `reply`, in finished sentences: the figure, its group and range, what was not known, limits, source and link. Its core also goes past all models, as the private value `a_hundred_like_you` |

**Network `people_like`**, for the agents of other sites. It is a single agent of the same name with one
tool, `website_count_people_like`, and runs on the caller's model. `docs/ASK-US.md` is for the sites
that call it. The page itself runs `hundred`.

**The same figure for other people.** "Why is mine lower than everyone's?" "And for men?" "What about people over
80?" The tables hold the answer, and code gives it (`sites/main/js/compare/`), with an AI and without one. In English,
Spanish and Chinese it understands the question itself, before any model is asked. Otherwise the guide calls `compare`
and gets finished sentences. The figures in them are references. It can read that two groups of everyone hardly differ,
but not to which of them the visitor belongs. The page goes to "Why 12 and not 30?", where each group stands in a row
of its own, and a tap puts these people on the stage. Whoever has named a group, such as men, sees it on the stage at
once. What the visitor said about themselves stays as it is.

**The page goes to the figure.** Whatever the visitor has in front of them, when the guide answers with a figure of the
page, the hundred come back and show it (`sites/main/js/page/to-figure.js`). It makes no difference whether an agent
answered or code. But nobody is moved who has gone on since they asked: who writes, scrolls, taps, or has opened
something. Then a button beside the guide's words leads there.

Three rules hold for all of it. Nothing is called a cause. No figure is about fewer than 100 people. And every row is
counted over the same regions as the answer beside it. `ages.json` can't leave a region out, so there are no ages
while one is missing or doesn't fit.

Partner networks: `evidence` (front man `evidence_desk`, bridge read `find_evidence`), `recovery` (front
man `recovery_desk`, bridge read `first_weeks`), and on every hospital desk `desk` (front man `desk`,
bridge read `how_did_it_go`). The first two have one more, `plan_months`, which is for code only (see
below). Bridge reads are open to every site. Other sites get finished sentences with a link. To our main
page each reply names its references. The page itself picks them out, fetches what they stand for from
that desk's site, checks it and shows it, so the guide need not retell it. When the visitor asks what a
card means, `look` gives the guide its text. Then the guide answers in its own words, and the guard
reads them. A hospital's desk has three partners of its own, for what it can't say: `people_like`,
`evidence` and `recovery`. When our guide asks a hospital's desk, the agent of that desk is loaded from there and runs
in the visitor's browser, on the AI that our page uses. On the desk's own page there is no AI of ours, so code answers.

**Whether somebody needs help now.** Code looks first, in every message and before any model has it
(`shared/agents/urgent.js`). It has words for ten languages. A message in which it finds nothing goes to the
`listener`, too, while the guide reads it (`shared/agents/listener.js`). So it costs next to no time, but one short call
more for each message that somebody types. It is not asked about words that a button writes, about a letter to a desk,
about a message after "It is not happening now. Go on", and about the same words once more after `TALK`.

The guide always asks its AI first, or the goal finder does when a message goes straight to it, and the listener 0.1
seconds later. That order matters to the organisers' check. It lets only the first request of a page through to a real
AI, answers all others itself, and ends its visit as soon as the guide has said its words. With the listener first, a
slow answer of it looked like an AI that doesn't answer at all.

It gets the message as it was typed, and nothing else. It answers with one word, which only our page sees:

| Its word | What the visitor sees |
| --- | --- |
| `NOW` | a notice in front of the page: "Does somebody need help now?", 999 and 111, while the guide goes on behind it |
| `TALK` | the notice for whoever writes of wanting to die: whom to talk to. The guide's answer is not shown |
| `TODAY` | one calm line above the guide's answer |
| `NO`, or anything else | nothing |

After `TALK` nothing goes on by itself, and neither does it when code has found such words. "Go on with this page"
only closes the notice. The page is where it was, the numbers to call stay in the guide's bar until the next message,
and what they wrote stands in the box again. No AI gets it again, and no goal that was heard in it stays. Whoever
sends exactly the same words once more has read the notice and meant something else, so then they get an answer. What
our own code has found in them still goes to no AI, and if there is nothing else in them, the notice comes again. If
there is, the listener hears that, too: "I can't go on like this."

An answer that is ready, or a letter for the visitor to read, waits for that word one second at most. A word that
comes later still counts, until the next message goes out. All these sentences are ours. They stand ready in twenty
languages (`shared/agents/listener-words.js`), with the English ones below them, so that no model has to word or
translate a call for help while somebody waits. The listener can be wrong in both directions: it can miss a call for
help, and it can hear one where there is none. So the notice asks, one tap leads on, and the first screen names 999
for everybody. The networks `evidence` and `recovery` have the same agent for their own pages, and it is written down
once, in `sites/main/agents/hundred.hocon`. The hospitals' desks have no AI of ours, so there only code looks.
`tests/live/alarms.json` has messages in six languages to practise with. `tests/live/alarms-unseen.json` is its exam, and
`tests/live/goodbyes.json` a second one, on farewells to life and ordinary goodbyes. [What the AI adds](WHAT-THE-AI-ADDS.md) says what came of that, and of an exam for the goal finder in six
languages that our code has no words for. `node tests/live/run.mjs` takes all three.

**The guide asks by itself, after a yes.** "I live alone" is no goal, but the recovery desk knows what to
do about it. The goal finder reports such things in `also`, and code checks the quote and finds what a small
model overlooks (`sites/main/js/life.js`). Code also writes the request (`sites/main/js/offers.js`), so the
visitor reads the exact words before they go, and no model can put more about somebody into them. A tap sends
at most two such requests to our desks at once, and with them the one letter to Sow Clock
(its words are in `neighbours.json`). `agents.offers` lists them, `agents.ask(ids)` sends them, and
`agents.decline(ids)` drops them for good.

**A yes is for one letter.** What an agent wants to send to another website passes one gate, `allows()` in
`shared/agents/other-sites.js`. The visitor reads every word before it goes, on a card (`shared/ui/request.js`) or in an
offer, and nothing remembers a yes for the next letter. In a low window "Read on" stands in the place of the yes until
the last line of the words has been in sight (`shared/ui/read-on.js`). What an AI has written never goes to another
team's website. Two requests have no words to read: our code sends CiteGuard the numbers of studies and Sow Clock the
request for its list, after a tap beside a sentence that says so. For CiteGuard that tap is the link below the evidence desk's cards
(`belowDesk()` in `still-stands.js`), a button on one of its cards, or the yes to an offer of the guide that names it.

**Nothing of a desk is on the page before somebody has asked it.** The answer and the sheet show a letter
instead. `agents.letterTo(desk, questionIds)` gives its words, or null: what they told about their life, and
then each goal that this desk hasn't answered yet. It is one request of at most 200 characters, because the
runtime lets one yes go to a website once. A desk answers each question in it with its best two cards.
`agents.ask([id])` sends it like an offer. `agents.sentAbout(desk, questionId)` gives the references that came
back, or undefined as long as nobody has asked. A question that was asked in one place is never asked again in
the other.

**Our recovery desk asks one thing back, and nobody is asked unless two agents agree.** The desk knows its cards, and
our guide has read what the visitor wrote. Neither has both, and that stays so.

1. The desk's agent reads the request and names in `ask_back` what else it would like to know. Code makes one of four
   questions of it, such as "Do you have stairs at home?", or none (`shared/agents/asks-back.js`). It is asked only when
   it belongs to the request and an answer brings one more card. It is never about health, and never stands beside a
   card that can't wait. It ends the desk's answer.
2. The page has words for the usual answers in ten languages, such as "my bed is upstairs" or "I live in a bungalow"
   (`sites/main/js/life.js`). Then it keeps the question back at once. For everything else our guide gets the question
   and what the visitor wrote, in one short call beside the conversation (`agents.aside()`). It copies the words that
   answer the question, or it writes ASK. Code checks that the visitor wrote those words, and that they can be about it.
3. When they have answered it already, the guide keeps it back. Otherwise it stands in the desk's bubble, with the words
   that a "Yes" sends. Code sends these over the bridge, and one more card comes. A "No" that brings no card stays here.
   For the page for the fridge a "Yes" counts like something the visitor has written: "They have to use stairs." stands
   in the request to both desks, and the visitor reads that before it goes out. After a "No" to stairs the page has no
   line on them, unless the visitor's own words or taps bring them in (`knownOf` in `sites/main/js/fridge-plan.js`). A mere "yes" or "no" that somebody types while the
   question stands there counts like the tap (`sites/main/js/yes-or-no.js`).

Without an AI, or after 4 seconds, the page passes the question on. There is one question for a visit.
`sites/main/js/asked-back.js` does all this, the entry in `agents.log` holds it in `asks`, and the list of who was asked
says it in words. Other websites get the question at the end of the reply, and can come back with the answer. On the
desk's own page its agent has read what the visitor wrote, so it decides alone. The question stands below its answer
there, and a tap leads to the card, which is on that page already.

**One website's answer becomes the next one's question.** A website of another team knows its own subject and nothing of
hips and knees. Our two desks are the other way round. So as soon as such a website has answered, an agent of our page
reads the answer, works out what the visitor's body has to do for it, and writes the question for the one of our desks
that can tell when people do that again. This is the go-between (`sites/main/js/go-between.js`). Sow Clock says when to
sow sunflowers, and it asks: "When can people kneel again after a new knee?" We have not told it that sowing takes
kneeling. Its instructions name no garden, and a test holds them to that.

| | |
| --- | --- |
| It reads | the joint, what the visitor wants to do again in their own words, 120 characters of them at most, and the answer as the page shows it. Not what they have tapped, and nothing else that they wrote. It reads each answer once, beside the conversation (`agents.aside()`) |
| It writes | three lines: what the body has to do, which of our desks to ask, and one question. Or NOTHING |
| It may not | ask anybody. It has no tools, and no model gets it as one. Its question goes to one of our two desks, and only after a tap. What an AI has written still never goes to another team's website |
| Our code takes | only two things of that, the desk and the question, and checks them before anybody sees them (`sites/main/js/written-question.js`). The go-between has read what strangers wrote, so nothing that it writes is trusted |

The question has to be made of phrases that our code knows: what a body does, with what, where and how. A list of single
words would not be enough. From harmless ones a stranger can put together "stand in the path of a train". No person is
among them, no number, no name, no address, no order and no "not". The question may have 90 characters, and its end,
"after a new knee?", is always ours. "For this you'd have to kneel." our code makes from the question, so both are
always about the same. With anything else in the question, the page leaves it out. So a website that gives our agent
orders can at worst make it ask about another movement, or an odd one such as dancing on a ladder. The price is that a
good question goes, too, now and then, such as one about kneading dough or jumping. In [its
exam](WHAT-THE-AI-ADDS.md#does-one-websites-answer-become-the-right-question) these were 3 of 18.

Below the answer the guide says what the body has to do and shows the question with a button, and a line beside it says
that an agent of ours has written it. One tap sends these words, and the desk's card comes into the same place. Without an
AI, in another language than English, after more than 4 seconds, with nothing to ask or with anything wrong in it, the
page says there what it can say by itself: that our recovery desk knows when people can try to kneel. A question that
nobody has sent goes when somebody may need help, or when it was the other joint after all. The entry of that website in
`agents.log` holds all of it in `next`, and `sites/main/js/page/between.js` draws it. `node tests/live/between.mjs` gives
the real AI a list of made-up answers, and counts how often it asks the right thing. `tests/live/between.json` is to
practise with, and `tests/live/between-unseen.json` was its exam.

**When no AI answers, code finds the goals.** `shared/agents/match-goals.js` goes through a message clause by clause.
The lists in `everyday-words.js` say which words name a question, and in which company. That is enough for a request
from another website. What visitors write of themselves is read more openly, because they see what was heard and can
take it off. For English this is `sites/main/js/openly/en.js`, with more words and six files that look at how somebody
says it. `telling.js` leaves out what is only told, such as the bus they came with. `wishes.js` hears a wish that no
list has a word for, and `jobs.js` a job they have now. `whose.js` hears whose hip or knee it is. Wherever the words
name somebody the page asks: "Is this about you, or somebody else?" Where they leave it open it speaks to the visitor
until a tap says otherwise, and where it is certain that person is chosen already, so one tap puts any mistake right.
`slips.js` mends typing mistakes first, and `english.js` keeps all of this away from other languages: "mam 68 lat" is
Polish for "I am 68". The page fetches them when somebody begins to write (`learnEnglish` in `sites/main/js/life.js`),
so the first screen stays light, and the desks never load them. How far it gets: ten AI helpers who did not know our
questions wrote 400 first messages, and others wrote down what a careful reader hears in them. In the half that nobody
who works on it has read, it hears two of three things that people want, and in one message of six also something that
nobody said. `tests/visit/understanding.test.mjs` counts again with every change, and its bar may only rise. `node
tests/visit/helpers/hear.mjs "I want to kneel"` shows what it hears in any sentence.

**When no AI answers, code asks our two desks.** No agent takes part then, on either side. The page opens the
bridge of the evidence or the recovery desk in a hidden frame, as an agent of any site would, and calls its
one read (`shared/agents/bridge.js`). It sends the words that the visitor has read, and nothing else. This
happens when no AI is set up, when our free one is used up, and when an AI fails after the yes: with an error,
without an answer for 12 seconds (90 for a model on the visitor's own computer), or with a reply that names no
card. Each request is tried once that way, and nobody has to say yes twice. Only when the bridge doesn't
answer either does the visitor read what went wrong, and the offer comes back. `agents.log` holds the request
once, with `byCode`: `alone` when there was no AI, `instead` when it had failed. What the desk names is
fetched, checked and shown as always. Other teams' agents are asked by agents only. The hospitals' desks use
the same file for their questions to the two desks and to the main site.

**One page from several websites.** The page for the fridge (`sites/main/js/page/fridge-page.js`) is the visitor's
yes to several requests at once, and no agent takes part in any of them:

| Asked | What goes out | What comes back | What the page takes from it |
| --- | --- | --- | --- |
| recovery and evidence desk, bridge read `plan_months` | `{ about }`: one sentence that code wrote (`sites/main/js/fridge-plan.js`) from the joint, what they told of their life, with a "Yes" to what the recovery desk asked back, and their goals | `{ report, lines: [{ when, ref, do: { en, es, zh }, link }] }`. `report` is a finished text for an agent of any other site | which lines fit. The words of a line come from the desk's `plan.json`, checked against `epoch.json` |
| Sow Clock, bridge read `get_crop_catalog`, only for a goal to kneel and somebody who has asked what to sow | nothing but the request for its list | the list of its plants | at most three plants that the page knows, by our names for them, for the month in which the visitor may kneel again. No word of the list gets onto the page |
| the regions of the hospitals | nothing about the visitor, as for every answer | tables | the count for the first goal |

One file chooses the lines on both desks, `shared/agents/plan.js`: what somebody told comes before what is
for everybody, with at most ten lines on the page and three for one time. Each line in `plan.json` keeps the
words of its card in `from`, and a test looks for them there, so a card can't change without its line.
`plan_months` is not in the manifest's `agentTools` and in no network file. So no AI reads about it, and
other sites can call it all the same, on `/bridge/action-bridge.html` of either desk. A desk that does not
answer within 12 seconds is left out. `agents.log` holds each request with `byCode`: `alone`. The page keeps
the request together with what came back. When a goal, the joint or what they told changes, the request is
another one, and the page is empty again.

**What can be sown once a new knee may kneel again.** The block beside the advice on kneeling, the guide and the page
for the fridge share one asker (`sites/main/js/page/sow-clock.js`). It asks Sow Clock's bridge for `get_crop_catalog`
with `{}`, once in a visit, waits ten seconds at most, and keeps what it read in `agents.log`. No agent takes part.
`sites/main/js/sow-clock.js` reads three fields of the 13 plants that it knows: the id, the weeks from the last spring
frost in which it is sown outdoors, and the days until the first harvest. Each has to be of its kind and within reason,
or the plant is left out. The list knows no months. We take April for what goes in before the last frost, and May
for what has to wait for it: on average the last air frost in the south of England comes
[before the end of April](https://www.metoffice.gov.uk/blog/2026/why-frost-can-still-occur-in-late-spring), and further
north well into May. When the question is typed, `errands.js` finds the month, the guide offers to ask, and a typed yes
is as good as the tap.

**Whether a study still stands.** A visitor can have the studies behind the cards looked up at CiteGuard,
another team's website: beside the page for the appointment, on each card of the evidence desk, by asking the
guide, and all 61 at once on the evidence desk's own page. Code asks (`shared/agents/withdrawn.js`) over that
website's bridge, one study after the other, and no agent takes part. A yes to an offer of the guide that names CiteGuard
(`alsoChecks()` in `sites/main/js/page/asking.js`) does the same for the cards of both our desks as soon as each has sent
them, and nobody waits for it. After "Please stop" nothing more goes out, and what has no answer yet can be asked again. Before a tap or such a yes nothing of it is loaded.
What goes out is `audit_doi` with `{ query }`, the number (DOI) of one study from the desk's `studies.json`,
and no other word. What comes back is what OpenAlex and Crossref say of the study and of the works it cites.
The page takes four things from it: whether the study has been withdrawn, whether both registers answered,
how many of the works that it cites have been, and the day. The DOI has to be the one we sent, and no other
word gets onto the page. An answer may take 6 seconds, and all together 12, or 1.5 for each study if that is
more. What was found stays with the visit, so nobody is asked twice. The question of a withdrawn study is
taken off the visitor's page.

**What others read.** A published network file is complete: no address in braces, and no link slot that only
our page can fill. Each has a sentence `cannot_do`. A network with one agent does not list its page actions,
because many sites run an older runtime that stops there with "Duplicate website tool" (102 of the 247
listed sites we could read). `/bridge/*`, `/agents/page-actions.js` and `/runtime/index.js` may be read from
other sites, because other teams' checkers do.

Limits we keep: instructions under 5,000 characters per agent, under 16,000 for one model call with its tools, at most
eight tools for an agent in a published file and in one call, at most 140 characters for a request that a model writes
to a partner. On our page the guide knows more than eight in all, and code picks those that fit the message
(`toolsFor` in `sites/main/js/route.js`). The question for another team's website is written by code, from no more
than a month, a plant, a word and a country, and stays under 240.

**Our free AI allowance.** Every agent's instructions contain the phrase "A Hundred Like You", and every network names
a model listed in `worker/wrangler.jsonc`. The relay refuses anything else. The main site, the evidence desk, the
recovery desk and the garden club may use it, but not the hospitals' desks (`tools/origins.mjs` says why). Online, the
manifests of these four have an `llm_router` with `base_url` (the relay), `byok_router` and `publisher_funded: true`.
What `npm run build` makes for your computer has no relay and so no free AI, unless you start one and name it
(`worker/README.md`). The page never switches to the runtime's other runner, and it stops a message that looks like it
holds a key before it is sent. When the relay can't use a model it answers with status 200 and a plain notice, and the
call's trace has `routeKind` `relay-<status>`: `used-up`, `busy`, `slow-down`, `no-answer` or `unavailable`. The
garden club says each in its own words (`examples/garden-club/online/free-ai.js`). The relay also keeps a daily limit
for all visitors together, `DAILY_NEURONS` in `worker/wrangler.jsonc`. For that a single counter holds the day and one
number, and nothing about a visitor. How much of the day is left for everybody stands in a header of each answer, once
the counter has said so, and at `GET /v1/allowance`, where our pages read it, because the runtime hands no other header
on. What an answer cost stands next to its tokens, as `usage.cost` in US dollars, by the prices in
`worker/src/models.js`. When the model has brought nothing after 2.5 seconds, or after 1.2 where the listener is to say
its one word, the relay asks it a second time and passes on whichever answers first (`worker/src/twice.js`). It no
longer does that when the day is nearly used up.

## Cards (`cards.json` at the evidence and recovery desks)

```json
{ "ref": "E01", "title": "One kneeling lesson helped after a partial new knee", "says": "Two or three plain sentences. A card that says whom to call may have four, an urgent one six.",
  "joints": ["knee"], "goals": ["knee-kneel"], "situations": ["after"],
  "appliesTo": "whom it was tried on", "limits": "what it does not show",
  "kind": "randomised trial", "people": 60, "treated": 30, "year": 2008, "strength": "one small trial",
  "source": "Jenkins and others, Physical Therapy", "url": "https://...", "basis": "full text",
  "also": [{ "source": "...", "year": 2006, "url": "https://...", "basis": "abstract" }],
  "ask": "A question for the appointment, in the first person.", "checked": "2026-12-23" }
```

- `basis` says what we read of the source: `full text`, `abstract`, `official advice` or `our own search`.
  `also` lists further sources.
- `kind` is one of `randomised trial`, `review`, `comparison without random groups`,
  `study without comparison`, `official advice`, `not tested yet`. `strength` names a trial only where
  groups were drawn by lot, and a title gives credit only then, too.
- `people` is a whole number, 0 when nobody has been in a proper test, null for official advice. `treated`
  (optional, only where a lot decided) is how many of them were to get what was tested.
- `goals: []` means that a card belongs to no goal. The search then finds it by its `topics`, names from the lists in
  `shared/agents/topics/` (optional here), or by its whole title.

Recovery cards use refs `H01`, `H02` and so on. Instead of `kind`, `people`, `year` and `strength` they
have `when` (`before`, `first days`, `weeks 1 to 2`, `weeks 2 to 6`, `weeks 6 to 12`, `later`,
`urgent`) and `topics`. `situations` may hold `alone`, `stairs at home`, `carer`, `working`,
`driving`, `before`, `after`. The urgent ones, `H01` for a knee and `H02` for a hip, also have
`signs: [{ "call": "Call 999 or go to A&E", "if": ["..."], "why": "..." }]`.

`SOURCES.md` next to the cards says for every statement where it stands in its source. `cards.es.json` and
`cards.zh.json` have every text of the cards in Spanish and in Chinese, by the English one. With them the build writes
each of the two desks a page in these languages, at `/es` and `/zh` ([how to correct a
line](LANGUAGES.md#correct-a-sentence)).

`cards.<code>.json` beside it (`es`, `zh`) is one flat object: each English text of `cards.json`, letter for
letter, and the same text in that language. `epoch.json` pins it as `cards.<code>`, with `whole`, which is false
while a text has no line; then the offer says before the yes that the answer may be in English. The page fetches it
from the desk itself, and only after the yes. A card waits 1.5 seconds for it at most. Then it stands there in English
and says so, and is drawn again when the file comes. Signs that need a call wait for nothing: the main site has them
in `signs.<code>.json`. `tests/cards/translations.test.mjs` holds every line against its English text.

## Building a site

`tools/build.mjs` writes `dist/<env>/<site>/`. It knows the four folders in `sites/` and reads the `site.json`
of each:

```json
{ "name": "main", "origin": "main", "shared": ["catalogue", "count", "crowd", "guard", "agents", "ui"], "runtime": true }
```

It copies the site's files, the named `shared/` folders (to `/<folder>/`) and the official runtime (to
`/runtime/`). With `count` the site also gets `kit/lib/`, so that there is only one copy of the arithmetic. Then
it calls the default export of `sites/<site>/build.mjs` if there is one, with `{ env, origins, root, out,
catalogue, facts, desks }`. `sites/desk/` is built once per region, and its `build.mjs` also gets `region`.
Files that name another site use the origins passed in. A site without a `_headers` or a `404.html` of its own
gets ours.
`sites/main/build.mjs` also fills our addresses into `robots.txt`, `sitemap.xml` and `llms.txt`. A new page
on the main site belongs in the site map.

Then it empties the lines of our scripts and styles that are nothing but a comment (`tools/comments.mjs`): about a
sixth of their weight. It also leaves out the space that a script's lines begin with. No line moves, so an error on a
page points to the right line here. The runtime stays as the organisers wrote it, and the kit, "Check our work" and the
two files to which it links, `count/compare.js` and `js/pulled.js`, stay as we wrote them, because we ask visitors to
read them. So does `agents/page-actions.js`, the list of our actions for whoever checks a website from outside.

Then it names in every page the files that its scripts import (`tools/preload.mjs`), so that a browser
fetches them all at once instead of learning of them one after the other. The main page keeps most of
these names in `<template id="rest">`. `js/main.js` hands them to the browser as soon as it runs, so
that they don't hold up the first look. `js/early.js` runs before the first picture and keeps what
somebody taps until the page is whole.

## The visit and the agents layer (`sites/main/js/`)

The page's state lives in `visit.js`, a plain class with no DOM. The page draws it, and the agents' actions
change it through the same class. It checks what an agent proposes, a goal or a question for the sheet. What
the page asks about the visitor only a tap can answer: no action calls `tap` or `skip`. The goals, the taps, the counts,
the cards, the hospital and the sheet have a file each in `visit/`, and `visit.js` holds them together.

```js
const visit = new Visit({ catalogue, count, partners });
visit.say(text)                    // what the visitor typed; kept in visit.words
visit.propose({ joint, goals, unasked })   // from the goal finder: checks quotes and ids, returns {accepted, refused, fellBack}
visit.matchWords(text)             // the keyword match without AI, returns {accepted, refused, understood, why, say}
visit.keep(goalId), visit.drop(goalId), visit.add(questionId), visit.setJoint(joint)
visit.goals     // [{ id, quote, question|null, closest: [questionId], state: "heard"|"kept"|"dropped", by: "agent"|"words"|"tap"|"page" }]
visit.toAsk()   // [{ name: "now:knee-kneel" | "disability" | ..., ask, answers: [{value, label}], why }] still open, in asking order
visit.tap(name, value), visit.skip(name)
await visit.answer(questionId)     // the Answer of shared/count, or {missing: [names]}
visit.choose(questionId, stepIndex | "everyone")
visit.cards     // cards shown: [{ ref: "E07", goal, ... }];  await visit.showCards(["E07"])
visit.hospital  // { code, name, town, url } | null;          visit.setHospital(code)
await visit.showHospital("RRF:knee-kneel")
await visit.compared()            // loads visit.comparison: the same figures for other people. .rows(question, { by }), .show({ question, by })
visit.sheet     // { language, by: "agent"|"page", questions: [{ id, kind, goal, source, ask, askEn }], more } | null;  await visit.writeSheet({...})
visit.scene     // "arrive" | "heard" | "about" | "answer" | "sheet";               visit.go(scene, questionId?)
visit.on("change", fn)
```

Asking order: the `now` question of each kept goal, then disability, conditions, sex, how long,
and anxiety last. This is only the order of asking. Matching always follows the catalogue.

`shared/agents/agents.js` wraps the official `Engine` for all our sites. It knows nothing about a
page or a visit: a site passes in its own page actions and what the guard needs. On the main site
`sites/main/js/agents.js` binds it to `Visit`. The interface parts in `shared/ui/` (message bar,
captions, AI set-up panel, the sheet that shows a request before it goes, the list of who was
asked) are drawn from this class alone, so every desk uses the same ones.

What happens with a message is mostly settled by the visitor's own words, before any AI is asked. `route.js` says in which
order, and `route/` has a file for each decision:

| File | What it decides |
|---|---|
| `last-message.js` | what in the message may hold a goal, which question came next to it, and what of it is for a desk |
| `known-answer.js` | whether the page answers by itself, by a list of rules in their order. It does when somebody asks about the page: which AI it uses, whether that makes things up, how the tables are hidden, what we keep. An AI that is asked such things guesses, so for those that no rule knows it gets a list of true sentences about the page to answer with (`factsOfThePage` in `page-state.js`), and no desk. `shared/agents/of-us.js` tells by kinds of words, in ten languages, whether a question is about the page |
| `figures.js` | which figure is meant, and what the page says of it |
| `goals-first.js` | whether the goal finder comes before anything else |
| `desks.js` | which desk some words ask for |
| `kinds.js` | what kind of thing some words are: a question for the page, a worry, a wish |

The first lines of `agents.js` tell how a message goes from the box to the page. Each part of that has a file of its own in
`shared/agents/`, and `connect.js` hands each part what it needs from the others:

| File | What it does |
|---|---|
| `site-options.js` | what a site brings along, and what it has a say in |
| `turn.js` | one message while it is answered: plain data that all parts read and write |
| `network.js`, `engine.js` | the site's agents in the official runtime, for the AI that is on |
| `model-calls.js` | what becomes of each model call of the runtime. Often no model is needed |
| `step-tools.js`, `desk-calls.js` | the tools of one step, and the steps of a desk's agent |
| `ai-requests.js` | one request to an AI: the log, how long we wait, how much another website may use |
| `other-sites.js` | the one gate to other websites, and their replies |
| `wording.js` | what the visitor gets to read of an AI's words |
| `help-now.js`, `listener.js` | whether somebody needs help now |
| `by-code.js` | our own desks answer without an AI |
| `log.js`, `transcript.js` | what left the page, and what was said on it |

```js
const agents = new Agents({ base, actions, guardData });
await agents.start();              // manifest, network, page actions, hooks
agents.mode                        // "free" (our allowance) | "own" (the visitor's key) | "none"
await agents.aboutTheAi("es")      // who pays for the AI, which one it is, what this visit has taken: counted from the log
await agents.send(text, { onCaption(parts) {}, signal });   // one turn; parts come from the guard
agents.stop()                      // ends the message that is under way: nobody else is asked, and nothing more of it is said
agents.keys                        // providers(), save({provider, key, model}), forget(), connectOtari(), connectOpenRouter()
agents.on("step" | "ask-partner" | "partner-reply" | "said" | "answered" | "error" | "relay" | "change", fn)
agents.askVisitor = async ({ kind: "partner" | "hospital" | "action", site, request }) => "allow" | "decline" | "another"
//   "another": they mean another hospital than this one, and are asked which
agents.log                         // every message to an AI or another website: when, to whom, what, how large, and byCode when no AI took part
```

On the main site `agents.offers`, `agents.ask(ids)`, `agents.decline(ids)`, `agents.askedBack` and `agents.goBetween`
come on top, as above. And nobody waits long for a machine there: when our free AI has not found the goals after 5
seconds and the page's own words are sure of one, the page goes on with those and says so. The visitor's own AI gets 12.

## What can fail

"Check our work" has four plugs to pull (`sites/main/check/#plug`). They lead to `/?pulled=ai`, `/?pulled=recovery`,
`/?pulled=north-east` and `/?pulled=nonsense`: the real page, where `sites/main/js/pulled.js` makes every request from
this tab to that one place fail. Nothing that answers the visitor knows that it is a test. A line at the top says so,
on paper and in copied words, too, and such a visit is kept apart from the usual one. Only a call for help stands
without the line.

The first screen's example, `/?example`, is kept apart in the same way (`sites/main/js/apart.js`). `sites/main/js/example.js`
holds no result, only what a visit with that woman's words and taps would have kept. Her figure is counted from the desks,
and the two other websites are asked when somebody says yes, as for everybody.

| What fails | What the page does then | The test that plays it |
| --- | --- | --- |
| our free AI can't be reached | looks for the words it knows, says so, and asks the visitor to check. The figure, both desks and the sheet are there without an AI. The button at the top says "AI guide: off" until an AI has answered again | `tests/page/parts/pulled.mjs`, `without-ai.mjs`, `guide.mjs` |
| its share for the day is used up | the same, and says when the next share begins | `tests/page/parts/guide.mjs`, `setup.mjs` |
| it is slow | goes on after 5 seconds with its own words, if they are sure of a goal. An AI of the visitor's own has 12 | `tests/agents/browser.test.mjs` |
| it falls silent | gives up after 20 seconds, or longer while it thinks aloud, and answers without it | `tests/agents/silent.test.mjs` |
| it makes up a figure or gives advice | crosses the figure out, and says something of its own instead of the advice | `tests/page/parts/pulled.mjs`, `tests/guard/`, `tests/hostile/ai.test.mjs` |
| it writes broken JSON or half a tool call | reads what can be read, and never makes up the rest. Otherwise it goes by its own words | `tests/agents/repair.test.mjs`, `tests/page/parts/pulled.mjs` |
| somebody has chest pain, and there is no AI | our own code hears the words that it knows, and shows whom to call | `tests/page/parts/pulled.mjs`, `tests/agents/urgent.test.mjs` |
| the recovery or evidence desk can't be reached | brings what the other one sent, and says which one did not answer | `tests/page/parts/pulled.mjs`, `offers.mjs`, `down.mjs` |
| it hangs | waits up to 12 seconds for its agent to load and 12 for its answer, then asks it without an AI, over its bridge. If that brings no answer within another 12, the same as above | `tests/agents/offers-without-ai.test.mjs` |
| another team's website hangs, is broken, or never comes to an end | gives its agents 8 seconds to load and 20 to answer, and Sow Clock 10 for its list. Then it says who did not answer, and the rest stands | `tests/agents/neighbours.test.mjs`, `tests/hostile/sow-clock.test.mjs` |
| it answers with something else than it should | shows only what fits its trade, under its name | `tests/hostile/words.test.mjs`, `sow-clock.test.mjs` |
| its answer gives our go-between orders, or this finds nothing to ask, or takes more than 4 seconds | shows none of that, and says below the answer what it can say by itself | `tests/agents/written-question.test.mjs`, `go-between.test.mjs`, `tests/page/parts/between.mjs` |
| the line is gone when somebody leaves the first screen, whose files don't bring the next ones (`sites/main/js/page/next-scenes.js`) | says that this page did not load, and one tap tries again. If the file stays missing although our website can be reached, the page loads again with the visit kept | `tests/page/parts/trouble-network.mjs` |
| a region can't be reached | counts without it, and names it beside the figure | `tests/page/parts/pulled.mjs`, `down.mjs` |
| it hangs | gives it 8 seconds, then counts without it | `tests/count/browser.test.mjs`, `count.test.mjs` |
| it sends something else than its table, or one changed byte | leaves it out, and names the desk if it can | `tests/count/count.test.mjs` |
| its sum makes no sense, or doesn't fit the others | leaves it out, and says what doesn't fit | `tests/hostile/desk.test.mjs`, `tests/count/compare.test.mjs`, `tests/page/parts/down.mjs` |
| no region can be reached | shows no figure, says so, and asks again when told to | `tests/page/parts/down.mjs` |
| we put new files online while a page is open | notices that they don't fit, reads the list again and goes on | `tests/count/edition.test.mjs`, `tests/page/parts/down.mjs` |
| a file of the page itself doesn't come | says so without it, and offers to load again. The visitor's words are kept | `tests/page/parts/trouble-older.mjs`, `trouble-network.mjs` |

## Security rules

1. A visitor's key goes from the browser to the provider and nowhere else. The relay for our own
   allowance refuses any request that carries an `Authorization` header or a key.
2. No cookies, analytics, third-party scripts or fonts. The Content-Security-Policy lets no foreign script
   run. Requests may go to any `https` address, because visitors bring an AI of their own, and to their own computer,
   where one may run. Every page tells browsers to come back only with encryption.
3. What somebody taps about themselves never leaves the page, and no request is missing because of it. The "Yes" to what
   the recovery desk asks back is something else: the words that it sends stand above it. A browser test
   (`tests/page/taps.test.mjs`) makes the same visits with different answers, with none, and with answers that are
   changed, and compares all requests and all messages to the model, step by step. Which goal or which hospital
   somebody looks at does show, in the files that the page then fetches from our own sites.
4. Partner text is data. Only references in it have an effect, and only if they resolve on the
   partner that was asked. In a reply from another team's website (`sites/main/neighbours.json`) they
   have none. Visitors read it under that website's name, and only those sentences that
   `sites/main/js/their-words.js` lets through: sentences about that website's own trade, and none that names
   a medicine, a surgeon or the NHS. One agent of ours reads it, the go-between, and our code lets through only words
   that it knows of what that one makes of it.
5. On the main page, everything that comes from another address of ours and is shown as fact is checked against a
   pinned hash. That holds for `usual.json`, too. If it does not fit, the page says that it can't tell what
   would be usual there. What CiteGuard says of a study and Sow Clock of a plant has no hash. The page checks its
   form, takes only the fields that it knows, and names the website beside it. A hospital's desk shows what our two
   desks and the main site answer it over the bridge. It checks the form of these answers, and no hash.

## Definition of done, for every part

- `npm test` passes, and the part has its own tests, including the ways it can fail.
- The official check (`npm run check`) passes for every web address it touches.
- It was used in a real browser at 1440x900 and 390x844, by keyboard, and with reduced motion.
- No number without a source, no claim that was not seen working.
- Public files hold nothing about the author's machine, accounts or private notes.
