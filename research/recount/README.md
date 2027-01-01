# The figures, counted a second time

An AI that had not seen the project counted its figures again, the way a statistician would: from NHS England's six files and from
what the documents say.
**No script here uses the project's own counting code.** What came out is in [`review/statistician.md`](../../review/statistician.md).

## Run it yourself

You need Python 3.10 or later, Node, and one package. In the project folder:

```
npm run data
python -m pip install numpy
python research/recount/run_all.py
```

It takes one to three minutes. Two scripts look at the pages of the 256 hospitals: `cells.py` and `hospitals.py`. Run `npm run build`
first, or they are left out.

| Script | The question it answers |
| --- | --- |
| `records.py` | reads the files, and says what each column means. The other scripts use it |
| `codes.py` | Is every answer code read the right way round? |
| `figures.py` | The figures that visitors see most, counted again |
| `published.py` | Do we land on the figures that NHS England publishes itself? |
| `cells.py` | Do the hidden tables of the 256 desks add up to what is in the files? |
| `unseen.py` | The test on the year that nobody here had looked at, done again |
| `ranges.py` | "Give or take: 11 to 14", as the page said until 24 December: was it wide enough for people at one hospital, and for the year after? |
| `range_rule.py` | How much wider the range has to be, chosen on one pair of years and tried on the next. And from when on a group differs from everyone |
| `widths.py` | How much wider it has to be for each question, so that it held in both later years. And the figures of the test on 2025/26 with these ranges |
| `hospitals.py` | What each of the 256 desks calls usual, and whether chance is all that lies behind a difference |
| `missing.py` | Who isn't in the figures, and how far could that move them? |
| `age.py` | What does age change, for every figure that the page can show? |
| `groups.py` | "Why 12 and not 30?" The same figure for women, for men, for people with a disability and every other group that the page can count again |
| `compared.py` | Every row that the page can show in "Why 12 and not 30?", held against a count that has no code in common with the page or with the other scripts here. `compared.mjs` lets the page's own code say the rows |
| `rows.py` | Rows, operations and people: what is left out, and what may be counted twice |
| `claims.py` | The numbers behind three sentences: how much the start matters, how many had bad pain before, and which questions were misread |
| `next_year.py` | Writes down the figures for [the test on 2025/26](../NEXT-YEAR.md), rehearses it, and runs it with `--test` |
| `next_year_wider.py` | The same test once more, with the wider ranges that the page shows since 1 January 2027 |
| `compare.py` | Every other count in the catalogue, `facts.json` and `research/README.md`, held against ours |
| `forty.py` | Prints the table of the forty figures at the end of the review |

Each but the first and the last writes what it found into `results/`, and `next_year_wider.py` only when the new year is there. `compared.py` was written by another AI than the rest, which had
worked on the project's research before, but not on that part of the page.

## How it was done

1. `records.py` and `codes.py` were written and pushed first, before any figure was compared, in the commit "Read NHS England's
   files a second time, and prove from the files that every answer is read the right way round".
2. The figures in `figures.py` were typed in from the pages. `says` is the page, `counted` is us.
3. Nothing here counts with the project's code. Some scripts open its results, to hold them against ours: `compare.py` the
   catalogue and the facts, `cells.py` and `hospitals.py` what the desks publish.
4. What a column means was read from the words of the questionnaires, and `codes.py` proves it on the files. NHS England's
   [notes on the files](https://files.digital.nhs.uk/4D/CE1856/CSV%20Footnotes%20202324%20pdf%20for%20upload.pdf) agree with it. Its data
   dictionary is on a page that we could not open here.

Contains information from NHS England, licensed under the [Open Government Licence
v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).
