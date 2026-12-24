# The attacks, to run again

Each program is one attack from [`../attack.md`](../attack.md). They need Node 22 and no network, and they hold no
key of anybody. Everything happens in temporary folders that are gone at the end.

## Without any download

The programs play ten hospitals themselves, with the public file in `kit/examples/veins` and the kit's own commands.
Where a program uses our own nine regions, it takes the totals that are in `research/results/`.

| Run | What it shows |
| --- | --- |
| `node review/attacks/late-desk.mjs` | one hospital's whole table without a key, if the others start again without it, also with noise |
| `node review/attacks/hidden-column.mjs` | an answer that is not in the public file, worked out for single records from the totals |
| `node review/attacks/one-person.mjs` | what the exact totals of our own nine regions tell a neighbour |
| `node review/attacks/liar.mjs` | one desk makes the whole region say what it likes |
| `node review/attacks/one-patient.mjs` | one patient's answers from two versions of the same year |
| `node review/attacks/own-figures.mjs` | which plain figures of our desks are about one to five people |
| `node review/attacks/visitor.mjs` | who notices that something is wrong, and what a visitor of our page sees |
| `node review/attacks/two-versions.mjs` | one desk signs two versions, and nobody can tell which one is right |
| `node review/attacks/rubbish.mjs` | random numbers that pass for a total |
| `node review/attacks/friends.mjs` | hospitals that work together, one more each time |
| `node review/attacks/left-out.mjs` | one hospital's table out of the totals, with "leaveOut". The kit refuses that now |
| `node review/attacks/noise.mjs` | how well noise hides one person, and what a second round or blurred figures of the person's own desk do to it |
| `node review/attacks/what-held.mjs` | attacks on the hiding itself that did not work |

## On all of our desks

These attack the 256 desks that we built ourselves from public records, as they are online. Run `npm ci`,
`npm run data` and `npm run build` first. Because the records are public, each program can say whether it was right.

| Run | What it shows |
| --- | --- |
| `node review/attacks/england/late-desk.mjs` | the forty tables of our desk for one hospital in the North East, without any key |
| `node review/attacks/england/hidden-column.mjs` | a column of NHS England's file that we had set aside, put back for single records: by anybody, by hospitals that work together, and with a total for each year |
| `node review/attacks/england/guess.mjs` | how much a region's total helps to guess about people in it, and what noise does to that |
| `node review/attacks/england/blanks.mjs` | how many of NHS England's blanks would come back if real hospitals counted everybody, tried with a sex that we make up |
| `node review/attacks/england/liar.mjs` | what one small desk could make our page say for all of England, and what the page says now that it compares the regions |
| `node review/attacks/england/own-figures.mjs` | which of the desks' plain figures are about one to five people, and whether that is right |
| `node review/attacks/england/left-out.mjs` | what our own "leaveOut" says about one hospital. It is only a rough estimate |
| `node review/attacks/england/silent-desk.mjs` | what the others' figures say about a desk that gives none. It is not much |
| `node review/attacks/england/held-back.mjs` | what they say about a figure that one desk holds back. With three desks it is sometimes certain, with ten or more no better than a guess |

`region.mjs`, `solve.mjs` and `england/built.mjs` are what they have in common. `region.mjs` says how to run an attack
against the kit as it was before the repairs.
