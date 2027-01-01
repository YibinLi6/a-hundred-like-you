# How the figures will be tried on the next year

Written on 24 December 2026, before NHS England had published its final files for operations from April 2025 to March 2026.

**Everybody in those files gets the figure that our page shows today. Then we compare it with what they reported. What counts as
passed and what as failed stands below, and nobody changes it afterwards.**

It is the first test of the range beside each figure on a year that nobody knew when it was chosen. The figures themselves have
[passed one before](unseen-year.md).

## What is fixed

| What | File | SHA-256 |
| --- | --- | --- |
| The figures of all 24 goals, for every group that a visitor can land in, each with its range | [next_year_figures.json](recount/results/next_year_figures.json) | `c5bcc69159e03435843c2dc2ec052bb0e641bebd5d1d3b63858347846bfd23c8` |
| The test | [next_year.py](recount/next_year.py) | `bd267b041f396b12bda75eabff4b3595a3ecfe0f2b2d6ce43092a4de62f27702` |
| How the files are read, and what makes a figure and its range | [records.py](recount/records.py) | `5de01547d8e4b70d2521b343a339027210504c8d18ebaf60fcbf53cfd376d190` |

A SHA-256 is a fingerprint. Whoever changes one digit in a file gets another one. `sha256sum research/recount/next_year.py` shows
it, and one of our tests holds all three against this page.

In the file of the figures, `"0 yes woman": [10068, 1258, 12, 10, 15]` under `knee-kneel` means: of 10,068 women with a disability
who could not kneel before the operation, 1,258 could do it with little or no difficulty afterwards. The page says 12 of 100, give
or take: 10 to 15.

## Who is in the test

Everybody in NHS England's two final files for 2025/26 who had that knee or hip replaced for the first time and answered the
question. The answers that the page leaves out today, at the same hospital codes, are left out there too. Whoever left one of the
questions about themselves open gets the figure without it, as on the page.

Only the final files count. If NHS England puts out provisional ones first, nobody here opens them.

## What is worked out

1. **Off by.** The people are put into ten groups by the figure they were told. For each group: how far was that figure from what
   they reported? For a typical goal, which is the middle one of the 24. Next to it, what chance alone would leave.
2. **Skill.** The Brier skill score. 0 is telling everybody the average of the three years before, 100 would be perfect foresight.
3. **The range.** For how many of 100 people did the share of their own group in the new year lie between the two numbers that
   stood beside their figure? All goals together.

The figures are taken as they were before rounding, and the ranges as they are printed.

## Passed or failed

| | It has failed with | It was, in 2023/24 | It was, in 2024/25 |
| --- | --- | --- | --- |
| Off by, for a typical goal | more than 2 points | 1.3 | 0.9 |
| Skill, for any goal | less than 0 | 2.1 for the lowest | 1.6 for the lowest |
| The range held for, of 100 people | fewer than 90 | 97 | 96 |

**One of the three is enough to fail.** If none of them happens, the figures have passed.
[README.md](README.md) says 1.2 and not 1.3 for 2023/24, because it rounds each goal first.

- **Why 2 points?** Our first plan allowed 3. In the two years above it was 1.3 and 0.9, so 3 would let too much through.
- **Why 0?** Below 0 it would have been better to tell everybody the average.
- **Why 90, when the range is meant to hold for 95 of 100?** All figures of a year go up and down together, so one year can be a
  little off by bad luck. With other goals the last test could have given anything from 92 to 99.
- **Why does it need a new year?** The width of the range was chosen on 2023/24. When we tried it on 2024/25, we had seen that year.
  The two columns on the right are a rehearsal and no proof.

## What we expect

Fewer people could kneel in each of the three years, and fewer had little or no pain in the knee. If that goes on, the range will
again be too high for many people with these two goals. The page says so under both already. For the example in our README we say
12, and 10 to 15. In 2024/25 alone it was 11.

## How it is run

```
python research/recount/next_year.py --test
```

The two new files have to lie in `data/raw/` as `knee2526.csv` and `hip2526.csv`.

- **Once.** The result is committed as it comes out, before anybody looks for a reason. It is published here and on "Check our
  work", whatever it says.
- **Something new in the files.** If they have another column, or a code for an answer that no earlier file had, the script stops and
  names it. Then we write at the foot of this page what it means and where that is written. In `records.py` only the reading of the
  answers may change for it. Its new fingerprint is written there too, in a row like the one above, and the old one stays. When all
  this is committed the test is run, with `--explained`.
- **A question that is asked in other words, or with other answers,** can't be tested. That goal is left out, with `--without` and its
  name, and we say so. A goal is left out for no other reason.
- **Answers that look wrong at another hospital** stay in the test. Last time we found some only afterwards. What comes out without
  them is published as well, but it can't turn a failed test into one that passed.
- **A mistake in the script itself.** If one turns up afterwards, both results are published, the first one first.
- **Other figures on the page.** If we find a mistake before the new files come, we correct the page at once. Whatever changes there,
  and why, is written down below. The test is made with the figures named above all the same, and once more with the newer ones. Both
  results are published, and if either has failed, the page changes as the next table says.
- **No final files by the end of 2027.** Then "Check our work" says that the figures could not be tried on another year.

## What changes if it fails

| If this has failed | Then the page |
| --- | --- |
| Off by | says under every answer that the figures did not hold, and by how much. It counts only the newest year from then on, until its figures have held in a later one |
| The skill of a goal | shows the figure for everyone for this goal, and none for "people like you", until that has helped in a later year |
| The range | makes all ranges wider, by half a point at a time, until they would have held for 95 of 100 people in 2025/26. It says that they were too narrow |

The result stays on "Check our work", next to the one that passed.

**Passed or failed:** where the range of a goal held for fewer than 90 of 100 of its people, the page says so under that goal, as it
does for kneeling today. No range gets narrower after one good year.

**If it passes,** the page says so with these numbers. Then it counts all four years together, and a new page like this one fixes the
test for the year after.

## What it can't show

- **How it went for those who don't answer.** The new files leave them out as the old ones did. [README.md](README.md) says what we
  know about them.
- **Whether the other figures hold:** what went wrong, the four ages, and one hospital's figure. We will count them again. But
  nothing here says from when on they would have failed.
- **That this page is as old as it says.** The date in our history is our own word. Once the history is public, anybody can see that
  this page was there before the files were.
- **That there are no provisional figures yet.** We didn't look, so as not to see them. Whoever wrote this page had seen no figure
  for 2025/26.

---

# What happened

Nothing yet. Everything that is written below this line comes after the plan, with its date.

**1 January 2027: the page shows wider ranges.** Nobody here has seen a figure for 2025/26. Until now every range was the one for
chance alone, 1.5 points wider on each side. Over all goals that held, but in 2024/25 it held for only 71 of 100 people for
kneeling and for 73 for pain in the knee. We knew it, and still showed a range that was too narrow. Now each question has the
smallest half point, never less than 1.5, with which its range held for at least 95 of 100 people in 2023/24 and in 2024/25.
Eight questions got more, among them kneeling with 2.5 points and pain in the knee with 4.5. For the example in our README the
page now says 9 to 16. No figure has changed.

As the plan says, the test is made with the figures and ranges named above all the same, and once more with the wider ranges, which
are the ones that visitors see. Both results are published, and for both it is as above what counts as failed. The wider ranges
can pass more easily. That is why the first result still counts.

| What | File | SHA-256 |
| --- | --- | --- |
| The same figures, each with its wider range | [next_year_figures_wider.json](recount/results/next_year_figures_wider.json) | `1574b92490870e71c48de96ade5974b8953d03a56b5fa2e85ed752ffdbe0a966` |
| The test, once more with these | [next_year_wider.py](recount/next_year_wider.py) | `6ff57f8bf18406fb6682692040c4c4002f85b43fefb6d9ff99acd1d0a9fd05ab` |
