# Attacking our own desks

24 December 2026. An AI model did this, made by the same company as the one that helped to write the kit. **No
cryptographer has looked at it.** We attacked only our own code and files. Each program is in [attacks/](attacks/).

Each hospital hides its counts under random numbers. They cancel out only when all hospitals of a region are added up.
One person packs the files of all of them and puts them online. No hospital took part. We built all desks ourselves
from records that NHS England publishes without names, and we did not try to find out who anybody is. So every program
can say whether it was right, and it finds nothing that is not public already. We asked what would happen if the
records were not public.

**In short.** We found no way through the hiding itself. But exact totals give people away, a mistake can open one
hospital's table, and one dishonest hospital can make its region's total say anything. So a hospital can use this for
answers that it has never published only with noise in the totals, with no second round without a hospital that has
published, and with a second person who checks its counts. What was small and certain is repaired. And our page now
compares the regions with each other, so a lie can move its figures far less than on that day.

## The four that matter

**1. The table of a hospital that comes late can be read, without any key.** *Who, and when:* whoever packs the region,
or anybody else who has the first files. One hospital has published, but its folder does not arrive, or the packer says
so, and the others start again without it. That was our own advice. *What we got:* we did this with our desks of the
twelve hospitals in the North East. The first tables minus the new total are the forty tables of the missing one. All
6,325 counts were right, and 450 of them were one single person. In a smaller test with noise of 5 people, about 10 of
180 counts were right, by chance. *To close it:* the advice is corrected. To make it impossible, each hospital has to
hide its table a second time, and hand over that second key only when all folders are in. That is a new file format, and
one more step for every hospital. *Until then:* "If a hospital has published, never start again without it. The old
tables minus the new total would be its own counts."

**2. Exact totals give people away.** *Who, and when:* anybody with a public file about the same patients. We took one
column out of NHS England's file, whether somebody felt anxious or low, as if only the hospitals knew it. *What we
got:* a short program put it back within seconds, from nothing but the totals of our nine regions. It was certain for
3,973 of 121,124 patients, and never wrong. In the North East it was 483 of 8,403, and it would be 1,192 with a total
for each single year. If nine of the twelve hospitals there work together, they find out 382 of the 473 patients of
the others. A guess about anybody in the North East is right 73 times of 100. Without that region's total it is 67.
Somebody who knows how a patient managed before and after needs no file: that is enough for at least 726 patients. *To
close it:* noise. With noise of 10 nobody is certain any more, and the guess is right 69 times. But a figure about 100
to 299 people is then off by about 16 of 100. *Until then:* "The total is public and exact. Whoever knows a patient,
or has a public file about the same patients, can find answers in it."

**3. One hospital could make our page say anything.** *Who, and when:* any hospital on the list, or somebody who got into
its computer. The last one to publish can even add up all the others first. *What we got:* we lied with the key of the
smallest desk in the North East. It has 57 of the 4,620 knee patients there. Our page then told a visitor "97 of 100"
instead of "36 of 100", for all of England. (The visitor could not use a car or bus before getting a new knee, had a
disability and felt anxious or low.) The kit's checks and the page found nothing odd. The kit now notices a lie that
does not fit the plain figures of the desks. But this one only moves good results from one group to another. *What has
changed since:* our page compares the nine regions before it adds them up. If one region alone moves a figure further
than chance and honest differences do, the page leaves it out and says so. The same lie now gives "38 of 100", without
the North East. *What is left:* a hospital that knows this can lie a little less. For half of all visitors the figure
then moves by no more than 7 points, at worst by 18, and in small groups by more
([how we measured it](../research/README.md#if-one-hospital-lies)). Where there is only one region, there is nothing to
compare. *To close it:* there are proofs that a hidden number is an honest one, but they are a big change. Cheaper: a
second person at the hospital counts again before the key is deleted. *Until then:* "One false table can make its
region's total say anything, and nobody sees whose it is."

**4. The same year published twice shows what changed, down to one patient.** *Who, and when:* anybody who kept both
versions. A patient objects, or a mistake is corrected, and the region publishes again. A message of the kit advised
that, against its own README. Or a hospital goes back to an old copy of its private file. *What we got:* we took one
patient out. The difference was exactly this patient, with all answers, in all three questions. *To close it:* only
the rule helps. Each year is published once, and patients are asked before they are counted. *Until then:* "Nobody can
be taken out later. A new total without a patient would show exactly that patient's answers."

## Smaller ones

| What can happen, and through whom | What we got | What it costs to close | Until then, say |
| --- | --- | --- | --- |
| Whoever writes the questions lets one leave out nearly all hospitals. | The "total" was one hospital's table, 264 patients. All checks were content. | Closed. The kit refuses such questions. | |
| Real hospitals count people whose sex NHS England has blanked out. Anybody takes the public file away from the total. | About 205 of 16,021 blanks filled in. We had to make up the sex for this test. | Noise, or count them as "not known", as we do. | "What is blanked out in public must not be in an exact total." |
| Anybody reads a hospital's own figure that is close to 0 or 100. | 1,155 of 13,729 are about 1 to 5 people, 129 about one. All 129 are right. | Closed. The kit holds a figure back if only five people or fewer are on one side of it. Our own desks keep theirs, because their records are public. | |
| Somebody who knows all other answers looks for one person behind weak noise. | With noise of 1, 99 of 100 guesses are right. With 5 it is 67, and 73 after a second round. | More noise, and worse figures for small groups. | The kit now says how often a guess is right. |
| A hospital sends random numbers, by mistake or not. | They pass for a total 56 of 100 times if a table has two counts, never if it has 60. | One more count in each table that has to add up to 0. | "With few counts, nobody can tell a broken total from a real one." |
| A hospital signs two versions, or the web host stays with last year's. | Each reader's check is content. Our page notices the host, not the hospital. | A public list of all versions. | "Compare the hash of `region.json` with another reader's." |
| Whoever runs our websites changes a table. | That took no key. Our page showed the false figure. `verify` found it. | The page checks the signatures itself, and loads more. | "Our page trusts our own website. Check us with `verify`." |

## Sentences that said more than is true

Some of our own sentences promised too much. They are corrected, in the README, in the architecture and on the pages
for readers and for hospitals:

- that nobody has to be blanked out. That holds only if the total is a little blurred.
- that all hospitals can start again when one drops out. First somebody has to ask whether it has published.
- that a figure gives nobody away unless all said the same. Nearly all is enough.
- that our page names a desk that doesn't fit. It names one whose table was changed on the way, and not one that lied.

And our texts for hospitals had not mentioned a public file about the same patients, one company that handles several
hospitals, two versions of one year, and a patient who objects. Now they do.

## What held, what is only thought through, and what we did not look at

**Run.** Everything above under "What we got". And this held: all 1,022 sums of one to nine of ten hospitals look like
random numbers. No random numbers come twice: not in another edition, for another question, with another list, or for
a key turned around. One bit changed in each of 58 files was noticed 174 of 174 times, and a folder from another
edition 10 of 10 times. If one hospital gives no figure because it has too few patients, the others' figures say
little about it: we were off by about 7 patients, where there were 6 to 28.

**Only thought through.** Swapping keys without changing the list number would take about 2 to the power of 80 tries.
That is less than today's standards ask for, and still out of reach. `usual.json` needs each hospital's records, so
with real hospitals we could not make it. We have not tried out any of the larger changes that would close something.

**Not looked at.** The building blocks themselves (P-256, AES, SHA-256), how long the program takes and what that
tells, viruses, the web hosts and browsers, how the kit is delivered, the AI agents, and the law. We played all
hospitals ourselves. Nobody tried to talk a real person into a mistake.
