# Attacking our own desks

24 December 2026. An AI model did this, made by the same company as the one that helped to write the kit. **No
cryptographer has looked at it.** We attacked only our own code and files. Each program is in [attacks/](attacks/).

Each hospital hides its counts under random numbers. They cancel out only when all hospitals of a region are added
up. One person packs the files of all of them and puts them online.

**In short.** The hiding itself held. But mistakes around it can open one hospital's table, the exact totals give
people away, and one dishonest hospital can make a total say anything. So answers that nobody has published need
three things: noise in the totals, no second round without a hospital that has published, and a second person at
each hospital who checks its counts. What was small and certain is repaired on this branch.

## The four that matter

**1. The table of a hospital that comes late can be read, without any key.** *Who, and when:* whoever packs the
region, or anybody else who has the first tables. One hospital has published, but its folder does not arrive, or the
packer says so, and the others start again without it. That was our own advice. *What we got:* with ten real
hospitals, the first tables minus the new total are the tenth one's table. All 180 counts were right, down to a
single person among 269 patients. With noise of 5 people, fewer than 10 of 180 were. *To close it:* the advice is
corrected. To make it impossible, each hospital has to hide its table a second time, and hand over that second key
only when all folders are in. That is a new file format, and one more step for every hospital. *Until then:* "If a
hospital has published, never start again without it. The old tables minus the new total would be its own counts."

**2. Exact totals give people away.** *Who, and when:* anybody who knows how a patient managed before and after the
operation. Or anybody with a public file about the same patients, and then they need to know nobody. *What we got:*
the real totals of our nine regions tell such a neighbour for certain whether somebody had said that they were
anxious or depressed. That holds for at least 77 people in the North East and 726 in all regions. In one group all
8 people had said so, and our rule "nobody, or at least six people" finds nothing wrong with that. Next to a public
file: we took one column out of the records of 2,322 people with varicose veins, and got it back for 23 of them,
without a mistake. *To close it:* noise, which spoils figures about small groups. With noise of 10, a figure about
100 to 299 people is off by about 16 of 100. Or only one trait for each question. *Until then:* "The total is public
and exact. Whoever knows a patient, or has a public file about the same patients, can find answers in it."

**3. One hospital can make the total say anything.** *Who, and when:* any hospital on the list, or somebody who got
into its computer. The last one to publish can add up all the others first. *What we got:* a hospital with 176 of
2,322 patients turned "59 of 100" into "100 of 100". The kit's checks and our page found nothing odd. If all
hospitals also give plain figures of their own, the kit now notices this lie. It does not notice one that only moves
good results from one group to another. *To close it:* there are proofs that a hidden number is an honest one, but
they are a big change. Cheaper: a second person counts again before the key is deleted. *Until then:* "One false
table can make the total say anything, and nobody sees whose it is."

**4. The same year published twice shows what changed, down to one patient.** *Who, and when:* anybody who kept both
versions. A patient objects, or a mistake is corrected, and the region publishes again. A message of the kit advised
that, against its own README. Or a hospital goes back to an old copy of its private file. *What we got:* we took one patient out. The difference
was exactly this patient, with their answers before and after and on anxiety, in all three questions. *To close it:*
only the rule helps: each year is published once, and patients are asked before they are counted. *Until then:*
"Nobody can be taken out later. A new total without a patient would show exactly that patient's answers."

## Smaller ones

| What can happen, and through whom | What we got | What it costs to close | Until then, say |
| --- | --- | --- | --- |
| Whoever writes the questions lets one leave out nearly all hospitals. Its "total" is one hospital's table. | Exactly that table, 264 patients. All checks were content. | It is closed. The kit refuses such questions. | |
| Anybody reads a hospital's own figure that is close to 0 or 100. | 801 of our 8,507 are about 1 to 5 people for certain, 83 about one. The records are public, so no harm is done. | A small rule in the kit. Our desks would lose these 801. | "Close to 0 or 100, a figure can be about one person." |
| All other hospitals work together, or one company handles their questionnaires. | With nine friends, 21 of the tenth's 174 patients were found out. | No code can. | "One company with several hospitals counts as all of them." |
| Somebody who knows all other answers looks for one person behind weak noise. | With noise of 1, 99 of 100 guesses are right. With 5 it is 67, and 73 after a second round. | More noise, and worse figures for small groups. | The kit now says how often a guess is right. |
| A hospital sends random numbers, by mistake or not. | They pass for a total 56 of 100 times if a table has two counts, and never if it has 60. | One more count in each table that has to add up to 0. | "With few counts, nobody can tell a broken total from a real one." |
| A hospital signs two versions, or the web host stays with last year's. | Each reader's check is content. Our page notices the host, but not the hospital. | A public list of all versions. | "Compare the hash of `region.json` with another reader's." |
| Whoever runs our websites changes a table. | That took no key. Our page showed the false figure. `verify` found it. | The page checks the signatures itself, and loads more. | "Our page trusts our own website. Check us with `verify`." |

## Sentences that say more than is true

The kit's README and the two pages for hospitals are corrected on this branch. They had not mentioned a public file
about the same patients, groups in which all say the same, a company with several hospitals, two versions, and a
patient who objects. These sentences are in files that others look after:

- `README.md`: "On its own each table is noise, so nobody has to be blanked out." Better: "On its own each table is
  noise. The total can still give people away, so real hospitals would blur it a little." The page *Check our work*
  says the same as the first one.
- `sites/main/kit/js/life/steps.js`: "If one drops out, all start again with new keys." Better: "If one drops out,
  ask whether it has published. If it has, nobody may start again without it."
- The same file and `docs/ARCHITECTURE.md`: "Nobody can tell from it who said what, unless all of them said the
  same." Better: "... unless all or nearly all of them said the same."
- `README.md`: `count.js` "names the desk that doesn't fit". Better: "names the desk whose table was changed on the
  way". It can't name one that lied.

## What held, what is only thought through, and what we did not look at

**Held, by running it.** All 1,022 sums of one to nine of ten hospitals look like random numbers. No random numbers
come twice: not in another edition, for another question, with another list, or for a key turned around. One bit
changed in each of 58 files was noticed 174 of 174 times, and a folder from another edition 10 of 10 times.

**Only thought through.** Swapping keys without changing the list number would take about 2 to the power of 80 tries.
That is less than today's standards ask for, and still out of reach. NHS England's blanks could be undone if real
hospitals counted everybody: in the question about kneeling, 116 people are the only blanked one in their group.
`usual.json` needs each hospital's records, so with real hospitals we could not make it.

**Not looked at.** The building blocks themselves (P-256, AES, SHA-256), how long the program takes and what that
tells, viruses, the web hosts and browsers, how the kit is delivered, the AI agents, and the law. We played all
hospitals ourselves. Nobody tried to talk a real person into a mistake.
