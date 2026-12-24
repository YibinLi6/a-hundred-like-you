# The attacks, to run again

Each program is one attack from [`../attack.md`](../attack.md). They need Node 22 and nothing else: no network, no
data to download, no key of anybody. Ten real hospitals from `kit/examples/veins` play the desks with the kit's own
commands, in a temporary folder that is gone at the end. Where a program uses our own nine regions, it takes the
totals that are in `research/results/`.

| Run | What it shows |
| --- | --- |
| `node review/attacks/late-desk.mjs` | one hospital's whole table without a key, if the others start again without it |
| `node review/attacks/hidden-column.mjs` | an answer that is not in the public file, worked out for single records from the totals |
| `node review/attacks/one-person.mjs` | what the exact totals of our own nine regions say about single people |
| `node review/attacks/liar.mjs` | one desk makes the whole region say what it likes |
| `node review/attacks/one-patient.mjs` | one patient's answers from two versions of the same year |
| `node review/attacks/own-figures.mjs` | which plain figures of our desks are about one to five people |
| `node review/attacks/visitor.mjs` | who notices that something is wrong, and what a visitor of our page sees |
| `node review/attacks/two-versions.mjs` | one desk signs two versions, and nobody can tell which one is right |
| `node review/attacks/rubbish.mjs` | random numbers that pass for a total |
| `node review/attacks/friends.mjs` | hospitals that work together, one more each time |
| `node review/attacks/left-out.mjs` | one hospital's table out of the totals, with "leaveOut". The kit refuses that now |
| `node review/attacks/noise.mjs` | how well noise hides one person, and what a second round does to it |
| `node review/attacks/what-held.mjs` | attacks on the hiding itself that did not work |

`region.mjs` and `solve.mjs` are what they have in common. `region.mjs` says how to run an attack against the kit
as it was before the repairs.
