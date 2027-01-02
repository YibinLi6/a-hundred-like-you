# Outcome desk kit

With this kit, hospitals count their patients' answers together, and none shows the others its own. Each
hospital publishes its counts behind random numbers. Alone, such a table looks like noise. Add up the
tables of all hospitals in a region, and the random numbers cancel out. The exact total is left.

- **For whom?** For whoever looks after a hospital's patient questionnaires. You know your way around Excel,
  and you don't mind typing a command.
- **What do I need?** A CSV with your patients' answers, at least two more hospitals, and Node 22 or later.
  Node is a free program that runs the kit. If it is not on your computer, get it from
  [nodejs.org](https://nodejs.org), or ask your IT department.
- **How long does it take?** We guess ten minutes to see it work, and an afternoon with a file of your own.
  No hospital has timed it yet. Agreeing with the others takes much longer than that.

**A website from a table.** One command turns a table of answers and a small file with the questions into a
website with an agent of its own, such as [veins.like-you.workers.dev](https://veins.like-you.workers.dev).
[A website from a table](#a-website-from-a-table) says how.

**To begin**, open a command line in this folder. On Windows, open the folder, type `cmd` into its address
bar and press Enter. On a Mac, right-click the folder and choose Services, then "New Terminal at Folder".
Now type `node --version`. If it answers with v22 or more, you can start. The kit itself needs no installing.

**Why together?** The answers show how it went for people like you. But one hospital alone often has too few
people like you to say anything fair, and hospitals can't simply hand their patient records to each other.
Nobody has to run a server or a central database for this. A hospital's *desk* is a folder of files on any web
host. Anyone can add the tables up, in a web page too, and anyone can check them. The kit makes these files. For one table of
your own it also makes [a website with an agent](#a-website-from-a-table). The pages of our own desks are in
`sites/desk` in our repository.

- [Why not simply publish the records?](#why-not-simply-publish-the-records)
- [See it work](#see-it-work)
- [In the United States](#in-the-united-states)
- [A website from a table](#a-website-from-a-table)
- [From a CSV to a published region](#from-a-csv-to-a-published-region)
- [A desk in Python](#a-desk-in-python)
- [Your own questions](#your-own-questions)
- [What the hiding protects, and what it does not](#what-the-hiding-protects-and-what-it-does-not)
- [Noise, for data that is not public](#noise-for-data-that-is-not-public)
- [Editions](#editions)
- [Starting a group, leaving it, joining it](#starting-a-group-leaving-it-joining-it)
- [A desk's own figures](#a-desks-own-figures)
- [The files](#the-files)
- [Use it in a page or a program](#use-it-in-a-page-or-a-program)
- [Limits](#limits)

## A website from a table

One hospital, or anybody with a table of answers, can make a website of their own without the others:

```bash
node desk.mjs site --catalogue examples/veins/catalogue.json --answers examples/veins/fina-prom-eng-apr-10-mar-11-pre-post-ta12.csv --name "Varicose veins" --source "Answers without names that patients in England gave the NHS, from operations between April 2010 and March 2011." --address https://veins.example.org --out my-site
```

`my-site` is the whole website: a page, an agent with one action, the network file and the runtime of the
[agentify-website](https://github.com/cognizant-ai-labs/agentic-web) toolkit. Any web host can serve it.
The kit needs the folder `vendor/skills/agentify-website` of our repository, or give its `runtime` folder with
`--runtime`. [veins.like-you.workers.dev](https://veins.like-you.workers.dev) was made this way.

A visitor writes what they want to do again, in any language. The agent finds the question, and the visitor taps
how it is for them now. The numbers were counted when the website was made, and the page looks them up, so the AI
writes none of them. We gave the agent of our example
[20 messages](https://github.com/YibinLi6/a-hundred-like-you/blob/main/tests/visit/fixtures/veins-messages.json) that
it had never seen, in English, Spanish, German, Polish and Urdu. Another AI, DeepSeek, had written them. It
found the right question for 19. But where the words left open how somebody was, it often guessed. So the page
only marks what the agent has understood, and asks.

Every answer says from how many people it was counted, the likely range and how old the answers are. The
assistant of another website can ask the same and gets the same sentence.

- **No records go into the folder**, and no figure for fewer than 30 people.
- **Without `--records-are-public`** it holds one figure per question, for everybody. With it, figures for
  people who were alike before, and alike in the catalogue's other traits, each beside everybody's. Use it only
  for answers that anybody can already read one by one.
- **The AI.** `--router` is the address of an AI that needs no key from your visitors. Without it, each visitor
  uses a key of their own, and without either the page still works: they tap a question.

Add to a question in the catalogue `"name"`, `"can"` and `"answers"`, words for each earlier answer, and the
page reads well. `"was"` words them for the sentence, such as "could do none of it". `"event"` at the top names
the treatment, and `"who"` on a trait words its bins. `node desk.mjs site --help` lists the options.

## Why not simply publish the records?

NHS England does that, without names. A desk has three things that a public file can't have:

- **It needs no blanks, if the total is a little blurred.** To protect people, NHS England blanks out
  their age and sex where five or fewer people of a hospital share them. In its files for three years,
  that is 13 of 100 people, and everybody at the 11 hospitals with fewer than 30. It is the right thing
  to do with a public file. A hidden table can count every one of them. But an exact total next to a
  public file about the same people can undo the blanks.
- **It can be quicker.** The files about operations up to March 2025 came out in April 2026. Hospitals that
  have agreed on everything can publish as soon as they have the answers. No hospital has done it yet.
- **It knows more.** The files don't say, for example, whether a new knee was full or partial. The
  hospital knows that.

What a region's total can still tell about somebody is
[further down](#what-the-hiding-protects-and-what-it-does-not).

## See it work

```sh
node examples/eyes/run.mjs
```

Three eye clinics make their keys, publish their answers and get added up. The script shows every
command it runs. The clinics do not exist, and all answers are made up.

**The kit does not care what is asked.** To show that, here are real answers to a questionnaire about
varicose veins, published by NHS Digital, which is now part of NHS England. They are old: the operations
were from April 2010 to March 2011. The ten hospitals with the most answers in the file play the desks.
This is the last figure in the output:

```console
$ node examples/veins/run.mjs
  now=4      59 of 100          94 of 160 people   likely range 51 to 67
```

`now=4` stands for people whose veins had kept them from all sport, hobbies and social life. 59 of 100 of
them were not held back any more after the operation.

## In the United States

You may have the answers already. Since 1 July 2024, hospitals in Medicare's Inpatient Quality Reporting
program have to ask patients before and after a planned first hip or knee replacement with a hospital stay:
in the 90 days before surgery, and again 300 to 425 days after it. That goes for patients of 65 or over in
fee-for-service Medicare, and for at least half of them the answers have to be complete. More about it is on
[this page](https://www.aaos.org/registries/quality-collaborations/iqr-resources) of the American Academy of
Orthopaedic Surgeons and in [these
slides](https://www.aahks.org/wp-content/uploads/2024/11/Health-Policy-Fellow-Update-PRO-PM-AAHKS-Plate-10-29-24.pdf)
of the American Association of Hip and Knee Surgeons. With this kit, hospitals could count such answers together,
and tell the next patient how it went for people like them.

Here are three made-up US hospitals, and how their patients were about a year after they got a new knee:

```console
$ node examples/knees-us/run.mjs
  now=3      56 of 100          92 of 165 people   likely range 48 to 64
```

`now=3` stands for people who had a lot of difficulty getting up from a chair before surgery. 56 of 100 of
them had little or none a year later. One of the hospitals has a row for each patient. The other two have a
row for each survey and a date of birth instead of an age, and one of them writes 9999 for no answer. Their
[own words](#if-your-file-has-a-row-for-each-survey) tell the kit what that means.

- **It doesn't report to Medicare.** The kit does not replace anything you have to send in.
- **No hospital has tried it.** The columns are made up, too. We don't know which ones Medicare or a registry
  wants.
- **The questions are not in it.** The three topics also come up in the questionnaire
  [KOOS, JR.](https://www.hss.edu/files/hss-koos-jr.pdf), which nobody may change. Ask your patients with the
  original.
- **Real answers of this kind are not public.** For those we suggest at least ten hospitals, and
  [noise](#noise-for-data-that-is-not-public) protects people as well. The example has neither, to keep it short.
  Ask your privacy officer first. What [our three pages for hospitals](https://a-hundred.like-you.workers.dev/kit/for-hospitals/)
  say about the law is about the United Kingdom.

## From a CSV to a published region

A region is a group of at least three desks that are added up together. In real life each clinic
does its steps on its own computer. Here you play all three. Run the commands in this folder.

**1. Each desk makes its keys.**

```sh
node desk.mjs keys --code NORTH --name "North Eye Clinic" --out try/north
node desk.mjs keys --code SOUTH --name "South Eye Clinic" --out try/south
node desk.mjs keys --code WEST --name "West Eye Clinic" --out try/west
```

Each desk now has two files. `desk.private.json` never leaves the desk. `desk.public.json` goes to
whoever makes the region's list, by any means, such as email. Everybody's file has the same name, so that
person puts each one into a folder of its own.

**2. One person joins the shared files into a list, the roster.**

```sh
node desk.mjs roster --region example --name "Example clinics" --catalogue examples/eyes/catalogue.json --out try/roster.json try/north/desk.public.json try/south/desk.public.json try/west/desk.public.json
```

The roster goes to every desk, together with the catalogue, which holds the questions. The command
prints a **list number**.

**3. The desks make sure that they all have the same list.** When a desk runs `publish` without
`--list`, it sees its own copy of the list, with the number. It also sees what was counted, and which
answers in its file are not in the catalogue or don't look right. Nothing is written yet, so everything
can still be put right. Then every desk does two things itself:

- It makes sure that every name in the list is a real clinic.
- It reads the list number to every other desk, for example in a video call. Read it out, and don't share
  the screen: it also shows the desk's own counts.

Do not skip this step, and do not leave it to the person who made the list. Somebody who gives one
desk a list with false keys, or with clinics that do not exist, can uncover that desk's tables.

**4. Each desk publishes.** Put in the list number where it says so.

```sh
node desk.mjs publish --private try/north/desk.private.json --roster try/roster.json --catalogue examples/eyes/catalogue.json --answers examples/eyes/made-up-north.csv --site try/site --list "LIST NUMBER"
node desk.mjs publish --private try/south/desk.private.json --roster try/roster.json --catalogue examples/eyes/catalogue.json --answers examples/eyes/made-up-south.csv --site try/site --list "LIST NUMBER"
node desk.mjs publish --private try/west/desk.private.json --roster try/roster.json --catalogue examples/eyes/catalogue.json --answers examples/eyes/made-up-west.csv --site try/site --list "LIST NUMBER"
```

The command writes the desk's folder, such as `try/site/north`. Everything in that folder is made to be
public. Before that, it shows you how many people answered each question, and how many of 100 gave
an answer that counts, before and after treatment. Look at these numbers. Once they are hidden, nobody
can notice a mistake in them any more. The command itself stops and asks you in two cases:

- **Answers are not in the catalogue.** They count as no answer. If that happens to more than 5 of 100
  answers in a column, you see one of them. Most often it is only spelled in another way. If all is as
  it should be, add `--accept-unknown`.
- **Answers don't look right.** People with good answers to the other questions have bad ones in this
  column, more than two in three have none, or all have the same one. Best and worst may be swapped in
  your file, or a "no" was left blank. Both happened in the records that this kit was made for. If all is
  as it should be, add `--accept-odd`.

It can't notice everything. In files like ours, with twelve questions, it finds nearly every swapped
column from 50 people on. With three questions it takes about 200. At our 256 hospitals it asks about no
column that is sound.

**5. One person packs the region.** Put the folders of all desks side by side, then:

```sh
node desk.mjs bundle --roster try/roster.json --catalogue examples/eyes/catalogue.json --site try/site
```

This puts the tables of all desks for one question into one file, so that a page can fetch them in one
go. It also checks every signature, every table and every sum, and says which desk is missing or sent
files that don't fit. It can't tell whether a desk counted honestly. And it tells you what the totals
could give away once they are online. Once all is well, each desk deletes its `desk.private.json`. The
next edition gets new keys.

**6. Put the folder `try/site` online**, on any web host. If pages on other sites should read it,
the host has to send the header `Access-Control-Allow-Origin: *` with the `.json` and `.bin` files.

**7. Anyone can check the region and add it up**, from a folder or from its web address.

```sh
node desk.mjs verify try/site
node desk.mjs combine try/site --question read --with "now=not at all"
```

```text
Read a newspaper
Counted: people who could read a newspaper easily or with a little difficulty
Added up from 3 desks in 1 region

  everyone         76 of 100         217 of 285 people   likely range 70 to 81
  now=not at all   34 of 100           19 of 56 people   likely range 22 to 48

From one region nobody can see whether a desk made its numbers up.
```

The likely range is where the figure would most likely land if many more people had answered (the
95% Wilson interval).

## A desk in Python

If your data team works with Python, a desk can use [`python/desk.py`](python/desk.py). It is one file, and it
needs Python 3.10 or later with one package. These lines take the place of the ones for NORTH above:

```console
$ pip install cryptography
$ python python/desk.py keys --code NORTH --name "North Eye Clinic" --out try/north
$ python python/desk.py publish --private try/north/desk.private.json --roster try/roster.json --catalogue examples/eyes/catalogue.json --answers examples/eyes/made-up-north.csv --site try/site
$ python python/desk.py publish --private try/north/desk.private.json --roster try/roster.json --catalogue examples/eyes/catalogue.json --answers examples/eyes/made-up-north.csv --site try/site --list "LIST NUMBER"
$ python python/desk.py open try/site --csv try/totals.csv
```

The first `publish` is only a look at the list and at the counts. `open` checks a packed region and adds it up,
from a folder or from its web address. Making the list and packing the region, steps 2 and 5, stay with
`desk.mjs`. The files are the same, so one region can have desks of both kinds. But stay with one of the two for
a whole edition, because each keeps its own note of what it published.

It does less than `desk.mjs`. Your file has to be in UTF-8, have one row for each patient, use the words of the
catalogue, and have no line with sums. If yours is different, open it on our
[kit page](https://a-hundred.like-you.workers.dev/kit/#your-file) together with your group's catalogue.
The page writes a small `answers.csv` that this desk can read. The desk in Python doesn't notice when a patient has
two rows, or when best and worst are swapped in a column. It gives no figures of a desk's own, but it opens
regions in which other desks do, with noise or without.

An AI wrote its first version from our documents alone, without a look at our code. What the documents lacked
then is in [PROTOCOL.md](PROTOCOL.md) now, for all who want to write a program of their own.

## Your own questions

The catalogue is a JSON file that says which questions to count and how. Every desk of a region
uses the same one. [`examples/eyes/catalogue.json`](examples/eyes/catalogue.json) is a complete one to start
from. Texts must match the CSV letter by letter. All of them need quotation marks, numbers too.

**`questions`** is a list. Each question has:

| Field | Meaning |
| --- | --- |
| `id` | A short name in small letters, digits and hyphens. It becomes a file name. |
| `after` | The column with the answers after treatment. |
| `before` | The column with the answers before treatment, if there is one. |
| `levels` | All possible answers after treatment. Anything else in the column counts as no answer, and `publish` tells you about it. |
| `counted` | The levels that the headline counts, such as "with a little difficulty" and "easily". |
| `others` | Optional, but people need it: they read "76 of 100 could" as "24 could not". It says what became of everybody else, from best to worst. A list of groups, each with its `levels` and a `text` with `{n}` for the number, such as "{n} more could, but with more difficulty." Every level has to be in `counted` or in one of the groups, and only once. |
| `best` | Only if `counted` holds the bad answers, such as "still in severe pain". The best of the levels, which is the first or the last of them. `publish` needs it to notice when best and worst are swapped. |
| `traits` | What makes two people alike for this question, the most important first. The list may be empty. |
| `name`, `can` | Words for people: "Read a newspaper", "could read a newspaper easily or with a little difficulty". |
| `joint` | Only if your answers come in several files with different columns, such as knees and hips. It says which file the question belongs to. Then every question needs one. Tell `publish` which file is which: `--answers knee=knees.csv`. |
| `leaveOut` | Only if you know that some desks' answers to this question are unusable. A list of their codes, or how the codes start. At least three desks have to be left, or none, and two questions about the same answers have to leave out the same desks. Otherwise a total, or the difference of two, would be one desk's own table, so `roster` and `publish` refuse it. |

**`traits`** describes the traits by name. There are three kinds. All of them have `bins`, the
groups that people are sorted into.

| Kind | Fields | Example |
| --- | --- | --- |
| The same question, asked before treatment | `bins`: its levels, and `"?"` for no answer. Or groups of its levels, with a `map` as in the next line. | `now` |
| A column | `column`, and a `map` from each bin to the values that belong in it. One bin is `"?"`. | `drives` |
| How many columns say yes | `countOf`: the columns. `equals`: the value that means yes. Anything else counts as no. The bins are `"0"`, `"1"` and so on, without a gap. The last one needs a `+`, such as `"2+"`, if somebody can have more than that. | `conditions` |

**`rows`** is optional. `column` and `keep` say which rows to count, such as first operations only.
`publish` tells you how many rows it left out, and what they say in that column. If no row is left to
count, it stops. `deskColumn` names a column with the desk's code. If the file has that column,
publishing stops when it finds another desk's rows.

**`noAnswer`** is optional, too. It lists what your files say when somebody gave no answer, such as
`["9", "n/a"]`. Then `publish` does not take that for an unknown answer. An empty cell means no
answer, unless one of your `levels` or a `map` has the empty text `""` in it.

You can add fields of your own, such as texts for your page. The kit ignores them.

**Ages and other numbers** have to go into groups, because a table has no room for every age. In a `map`,
each number needs an entry of its own, such as `"65 to 74": ["65", "66", "67"]` and so on. Our
[kit page](https://a-hundred.like-you.workers.dev/kit/#your-file) writes that for you: open your file there,
choose the column with the ages, and save `catalogue.json`. Or make a column with groups in Excel. If the
age is in `C2`, this does it: `=IF(C2="","",IF(C2<65,"under 65",IF(C2<75,"65 to 74","75 or more")))`.
All desks need the same groups, so agree on them first.

### If your file has other words

Every desk uses the same catalogue. But your file may say "Treppe nachher" where the catalogue says "Stairs,
after". You need not change your file. Write down once what your own words mean, in a file such as
`words.json`, and give it to `publish` with `--words words.json`:

```json
{
  "columns": { "Stairs, after": "Treppe nachher" },
  "answers": { "Stairs, after": { "kein Problem": "no trouble", "geht nicht": "cannot do it", "9": "" } }
}
```

The catalogue's name of the column always comes first. Under `columns`, your own name for it follows. Under
`answers`, your own answers stand on the left and the catalogue's on the right. `""` means that somebody did
not answer. What is the same in both need not be in there. The kit page writes this file for you as well, if
you open your group's catalogue there next to your own file. It also makes a small `answers.csv` in the
catalogue's words. No names and no dates of birth are in it, and the desk in this kit needs no `--words` for it.

### If your file has a row for each survey

Then a patient stands in the file twice, once from before the treatment and once from after it. The kit
takes each row for a person, so `publish` stops when it sees such a file. Say in the same `words.json` which
rows belong together:

```json
{
  "visits": { "patient": "MRN", "column": "Survey", "before": "Pre-op", "after": "Post-op 1 year" },
  "ages": { "Age": { "born": "DOB", "on": "Surgery Date" } },
  "columns": { "Stairs, before": "Knee Stairs, before", "Stairs, after": "Knee Stairs, after" }
}
```

`patient` is the column with the patient's number, and `column` the one that says which time it was. The kit
makes one row out of the two, leaves out the rows from other times, and tells you how many. The answers in
"Knee Stairs" are then in "Knee Stairs, before" and "Knee Stairs, after". What stands in only one of the rows,
such as the date of surgery, is taken from there. If somebody was treated twice, use a column that has another
number for each treatment.

`ages` is for a file with a date of birth instead of an age. It makes a new column, here "Age", with the age
on the day of surgery. The kit reads dates such as 2024-07-31, 7/31/2024, 31/7/2024, 31.7.2024 and
31-JUL-2024. The kit page finds all of this by itself and writes it into `words.json` for you.

Are before and after in two files? Copy one below the other in Excel first, and add a column that says which
is which. Such a column also helps if your file only has the date of each survey. If that date is in `G2` and
the day of surgery in `E2`, this makes it: `=IF(G2<=E2,"before",IF(G2-E2<300,"too early","after"))`.

### After a change

The roster is made for one exact catalogue. After any change to it, make a new roster (step 2).

Every trait multiplies the number of cells in the table and makes the groups smaller. Two or three
for each question are usually enough.

## What the hiding protects, and what it does not

Somebody who has all published files can read the region's totals, and whatever a desk chooses to
say about itself. As far as we know, the table of a single desk can't be worked out. That goes for the web
host and for the person who packs the region, too, as long as all of these answers are published only once. It also
holds when some desks work together, as long as at least two others stay out of it. All they can work out
then is what those others have together.

It does **not** protect against these:

- **The totals themselves.** They are public and exact, and a cell may hold a single person. Somebody
  who knows a lot about that person could find the rest of their answers there. Larger regions and
  fewer traits help. So does noise, see below.
- **A public file about the same people.** It shows who is in each group, record by record, and an exact
  total adds what the file leaves out or blanks out. Where a whole group gave the same answer, it is the
  answer of each of these records. With several totals, one find leads to the next, as in a sudoku. The
  file may also come out later than the total. Fewer traits help, and so does noise.
- **All other desks together.** If every other desk takes its own table away from the total, the last
  desk's table is left. With three desks, two are enough for that. A company that handles the
  questionnaires of several hospitals counts as all of them, because it has their answers. For answers
  that are not public, we suggest at least ten desks that belong to different owners.
- **Desks that do not exist.** Somebody could put clinics into the list that they made up, and then
  play all the other desks alone. So every desk has to make sure that each name is a real clinic.
- **False keys in the list.** That is why every desk has to compare the list number with every other
  desk itself.
- **A desk that makes numbers up.** The signature shows who published a table. It can't show that the
  table is true, and one false table is enough to make its region's total say anything. A hidden table can
  hold any number, also less than nobody, and the desk that publishes last can work out what all the others
  have together. `verify` notices only what contradicts the desks' own figures, if they give any. Whoever
  adds up several regions can compare them first, because honest ones differ by little. `combine` doesn't do
  that, and says so. Our main site compares its nine regions and leaves out one that doesn't fit. A small
  lie still gets through there.
- **A desk that publishes rubbish.** Then nothing cancels, and the region can't be added up. `verify`
  notices that, unless a table has only a few cells. But nobody can prove which desk it was, because
  every hidden table looks like rubbish. All have to start again with new keys and a new list.
- **Two versions for two readers.** A desk can sign twice, and a web host can show each reader another
  version, or last year's. Each is sound in itself, so `verify` is content with it. To notice that, compare
  the SHA-256 of `region.json` with another reader's.
- **A private file that gets out.** Whoever has it can uncover the tables that this desk published with
  it, also after years. That is why every edition gets new keys, and the old file gets deleted.
- **Two editions compared.** What changed in between can be read. A round that was given up because a desk
  was missing is an edition, too. There is [a simple rule](#starting-a-group-leaving-it-joining-it) that
  avoids it.
- **Time.** What is online stays online. If anyone ever builds a large quantum computer, it could
  work out the keys from the roster, and uncover old tables with them.

The method is a known one. Its name is secure aggregation, and this paper describes it well:
Bonawitz and others, [Practical Secure Aggregation for Privacy-Preserving Machine
Learning](https://doi.org/10.1145/3133956.3133982), 2017. This kit is a small version of it for
tables that are published once. **No cryptographer has reviewed the code yet.** One AI has reviewed it,
another has attacked our desks, and we closed what we could. `docs/KIT-REVIEW.md` in our repository says
what they found, and what is still open. Have a person review the code before you use it for answers that
are not public, and ask whoever is responsible for data protection. We wrote [three pages for
them](https://a-hundred.like-you.workers.dev/kit/for-hospitals/).

## Noise, for data that is not public

Exact totals can give a person away. With noise, every desk counts a few people too many or too few
in each cell, at random. For that, give `--noise 5` to the `roster` command. In each cell the
region's total is then off by about 5 people (this is the standard deviation).

Each desk adds a small share, and the shares together give exactly the agreed noise. (A share is the
difference of two draws from a Poisson distribution. Each draw has a mean of the noise squared,
divided by 2 and by the number of desks.)

What it costs and what it gives, measured on the data this kit was made for: 40 questions about
121,124 hip and knee operations, from 256 desks in 9 regions.

| Noise | How often somebody guesses right whether one person took part | Epsilon | "Of 100" is off by, for groups of 100 to 299 people | 300 to 999 | 1,000 to 2,999 | 3,000 or more |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 | always | none | 0 | 0 | 0 | 0 |
| 5 | 67 of 100 times | 3.8 | 6.0 | 2.5 | 1.0 | 0.2 |
| 10 | 59 of 100 times | 1.8 | 15.8 | 4.7 | 1.9 | 0.5 |
| 20 | 54 of 100 times | 0.8 | 25.7 | 9.1 | 3.6 | 1.0 |

The guess is made by somebody who knows the answers of everyone else in the region. Tossing a coin is
right 50 of 100 times. A person can be in 20 tables here, which makes guessing easier. With noise,
`bundle` tells you how often this guess is right with your own questions. Epsilon is the measure that
researchers use for the same thing (differential privacy, with a delta of 0.00001). The smaller it is,
the better a person is hidden. The other columns show the middle case. In the worst 5 of 100 cases,
the figure is off by about two to six times as much, or more.

So noise works for large groups and ruins small ones. If you need it, use few traits.

**The table is right for somebody who is in the data once, in one edition.** Whoever is in it more
often is easier to find:

- With two operations and noise of 5, the guess is right 74 of 100 times. If both times the person gave
  the same answers, it is right 81 of 100 times.
- Every further edition with the same person in it adds up like that, too. After two editions the guess
  is right 74 of 100 times, after four editions 81 of 100 times.

What else to know about noise:

- **Noise protects the totals. It does not protect a desk from all the others together.** With 12
  desks and noise of 5, one desk's share is only about 1.4 people in a cell.
- **A desk can leave out its share, and nobody can see that.** The total then carries less noise than was
  agreed. If 3 of 12 desks did so, noise of 5 would be 4.3. With more desks, a few of them matter less.
- Everyone can see how much noise was agreed. It is part of what each desk signs, and the likely
  range gets wider to match.
- **A desk can speak for itself all the same.** Its own figures are blurred, too, and each says how far
  it can be off. That costs its patients something: noise of 7 with such figures protects like noise
  of 5 without. So settle [who wants to speak](#own-figures-with-noise) before you settle the noise.
- The same edition always has the same noise. A new edition draws new noise. So start one only when
  there are new answers.

## Editions

Every roster starts a new edition with random numbers of its own.

**Make new keys for every edition.** The list is a new one anyway. Each desk makes its keys in a new
folder and hands on the new `desk.public.json`. Once the region is packed and checked, every desk
deletes its private file, also from its backups. After that, the file can't uncover the old tables for
anybody any more, not even for the desk itself.
`publish` stops if a private file has published another edition before.

**The private file remembers what was published.** In one edition a desk can publish one set of
answers, and only one. If it published two different tables behind the same random numbers, anyone
could subtract one from the other. The random numbers would be gone, and what changed at that desk
would be left. So `publish` notes in the private file what it published, and refuses anything else for
that edition. The note can only help if there is one such file:

- Never go back to an old copy of the private file. The note would be missing.
- Never publish one edition from two computers. Each would know only half of it.

**Anyone who keeps two editions can take one total away from the other.** What is left is what changed
in between. If one person was added, it is that person. If one desk was added or left, it is that
desk's table. The next section says how to keep clear of that.

**The kit stops where it can notice a second edition of the same people**, and says what is safe instead:

| Command | It stops when |
| --- | --- |
| `roster` | the old list for a region with the same id is still there |
| `publish` | the desk's private file, or its folder in `--site`, holds another edition of this region |
| `bundle` | more than half of the answers seem to be the same as in the last edition. It finds that one in `--site`, or you name it with `--last`. |

With new keys, new folders and no last edition at hand, there is nothing left to notice. So `publish` and
`bundle` ask you, too.

## Starting a group, leaving it, joining it

One rule makes most of this easy: **make one edition for each period, such as a year of operations,
and count nobody's answers in two editions.** Then there is nothing to find by comparing them. They can
still be added up, like regions. For that, keep the questions as they are, and give each edition an id of
its own, such as `lakes-2026` and `lakes-2027`.

**Before the first step**, the clinics agree on the questions, the period, the noise, a closing day, and
who makes the list and packs the region. That person can't open a table, as long as every desk checks the
list itself, and nobody publishes the same answers twice. But they have all hidden tables before anybody
else does. So never start a second round only because they say that a desk is missing. Three clinics are
the least that works. For answers that are not public, we suggest at least ten that belong to different
owners. If you are many more, make several regions. Then a clinic that is late holds up its own region
only.

**Before it goes online**, everyone looks at the total. NHS England blanks out age and sex where five or
fewer people of a hospital share them. Take the same rule: in each cell of the total there is nobody, or
there are at least six people. `bundle` names the questions that break it. If your own rule is stricter,
tell it so: with `--smallest 8` it names groups of up to seven. Then start again with fewer traits, more
clinics or [noise](#noise-for-data-that-is-not-public). Questions with two or three traits will hardly ever
pass. In our own regions none does, and we can live with that only because the records are public. So if
yours are not, plan with noise, or with one trait at most.

**A group can be large enough and still give everybody in it away**: when all of them gave the same answer.
Say a total shows eight people who were alike before and after their operation, and all eight had said that they
felt anxious or low. Whoever knows one of them that well now knows this, too. Our own regions, made from public
records, have such groups. `bundle` names the questions with them.

**A desk is missing on the closing day.** Without its table the random numbers don't cancel. First ask that
desk itself, by phone, whether it has run `publish` with this list. Don't leave that to the person who packs.

- **It has not.** Then it deletes its private file, so that it can't do so later either. The others make new
  keys and a new list without it, and publish again. For each of them that is a few commands.
- **It has, or nobody knows.** Then the others must not start again without it. Whoever has its folder and
  the first ones of all the others can add them up. If they take the new total away, the table of the missing
  desk is left, exact to the last person and without any key. So wait for its folder, or give up this period.

**A desk wants to leave.** What is online stays online. It also goes on working, because all files are
in the region's folder. Do not make a second edition of the same answers without that desk: the old total
minus the new one would be its table. It simply does not take part in the next period.

**A new desk wants to join.** It joins with the next period. If the others published the same answers
again, the new total minus the old one would be the newcomer's table. Most of the time `bundle` notices that
and stops, if you show it the last edition with `--last`. The newcomer's older answers can go into a region
of newcomers, if there are enough of them.

**A desk finds a mistake.** A corrected edition shows everybody what was corrected, in the same way. If
that would give people away, let the edition stand, say next to the figure what is wrong with it, and do it
right in the next period.

**A patient wants to be taken out.** Once the total is online, that would do harm: the old total minus the
new one would be this one person, with all their answers. So ask people before you count them, and leave out
whoever objects before the desk publishes.

## A desk's own figures

Normally a desk says nothing about itself. With `--own-figures`, `publish` also writes them into
`own.json`, for everybody to read. In a region with noise they are [blurred, too](#own-figures-with-noise).
Without noise, `own.json` holds this for each question that at least 30 people answered there:

| Field | Meaning |
| --- | --- |
| `people` | How many people answered, rounded to the nearest 5. |
| `of100` | How many of 100 gave one of the `counted` answers. |
| `before` | How many of 100 of the same people could do it before treatment. It is only there if the question has a trait with that answer, such as `now`. |

**What a real clinic can say about itself** is this: one figure for each question, if at least
30 people answered it. Such a figure is about all of them together, so nobody can tell from it who
said what. There are two exceptions. If all of them said the same, everybody knows what each one said.
And close to 0 or 100, only a few people are left on one side. Of 35 people, "3 of 100" is exactly
one. Put the likely range next to each figure, because with 30 people chance alone moves it a lot.
`likelyRange` in `lib/answer.js` works it out.

**So `publish` holds some figures back.** If only 5 people or fewer gave an answer that counts, or only 5
or fewer gave another one, the desk gives no figure for this question. If that is so only for `before`,
only `before` is missing. NHS England blanks out age and sex by the same number. `publish` shows you which
figures these are, and writes nothing as long as you leave `--list` out. If your own rule wants more than
5 people, leave `--own-figures` out.

**What is held back is not a secret.** `own.json` lists it under `heldBack`, such as
`"infection": { "people": 105, "few": "counted" }`. Here about 105 people answered, and 5 or fewer of
them gave an answer that counts. With `"others"`, 5 or fewer gave another one. `verify` needs that to
compare the desk with the total. The exact total minus the figures of all other clinics can show how many
it was: with three clinics sometimes for certain, with ten or more hardly. The clinic's other figures can
show it, too, if several questions count the same column.

**If anybody can read the answers anyway**, `--records-are-public` holds nothing back. Use it only if anybody
can already read these answers one by one, as in the records that NHS England publishes. We use it for our
256 desks. Never use it for answers that only your clinic has.

**Never publish counts of small groups**, such as drivers with both diabetes and glaucoma. Where only a
few people are alike, somebody who knows one of them could find the rest of their answers. The hidden
table is the place for such counts.

**Rounding does not make a desk's figures secret.** At a small desk, often only one or two exact results
fit them. And they say something about the others, too. When all other desks of a region give their
figures, what is left of the exact totals shows roughly how the last desk did, even if that one said
nothing. So without noise, use this only for answers that are public anyway, or if every desk of the
region agrees.

### Own figures with noise

Exact figures of one desk would undo the noise that the region agreed on. So there, `--own-figures` blurs them.
Each count behind them gets noise of its own, as much as a cell of the total. `own.json` says how much
that is, and holds this for each question:

| Field | Meaning |
| --- | --- |
| `people` | How many people answered, blurred and rounded to the nearest 5. |
| `of100` | How many of 100 gave one of the `counted` answers, blurred. |
| `giveOrTake` | How far `of100` can be from the exact figure. It is no further off 95 of 100 times. |

So a hospital can say "36 of 100, give or take 4". Never show `of100` without its `giveOrTake`. It is only
about the noise. How much chance moves a figure comes on top, as above.

There is no `before`. Nothing is held back for being about a few people, because the noise hides them. The kit
leaves a figure out if fewer than 30 people would be behind it, or if the noise could move it by more than 20
of 100. It decides that from the blurred numbers, so a gap tells nobody anything more.

**Own figures cost your patients something.** Each one is another number that they are in. So it gets easier
to find out whether one of them took part. This table goes with [the one above](#noise-for-data-that-is-not-public),
where no desk gives figures of its own:

| Noise | How often somebody guesses right, if the person's desk gives own figures | Epsilon | Such a figure is off by, for 100 to 299 people | 300 to 999 | So many of our 256 desks could give any |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 5 | 74 of 100 times | 5.8 | 1.6 | 0.7 | 240 |
| 7 | 67 of 100 times | 3.9 | 2.2 | 0.9 | 233 |
| 10 | 62 of 100 times | 2.6 | 3.1 | 1.3 | 226 |
| 20 | 56 of 100 times | 1.2 | 5.0 | 2.5 | 191 |

**Noise of 7 with own figures protects like noise of 5 without.** If somebody had two operations and gave the
same answers both times, noise of 5 lets the guess be right 90 of 100 times with own figures, and 81
without. How often it is right for somebody with one operation, `publish` works out for your own questions, before it writes
anything.

**Each desk can decide this alone.** Its own figures cost its own patients something, and nobody else's.

**A desk that stays silent gives little away.** If all others speak, the total minus their figures is about
the silent one. In our own data that showed the result of one hospital to within 2.2 of 100 without noise, in
the middle case. With noise of 5 it was 8.6 of 100, and whoever simply took the result of the whole region
for it was nearer, to within 3 of 100. Its patients lose nothing by it.

**Decide before you see the figures.** Whoever speaks only when the noise is kind paints a wrong picture. And
know two limits. Nobody can see whether a desk has really blurred its own figures. And nobody can be less than
nobody, so a figure about a very rare answer is a little too high on average.

## The files

```text
site/
  region.json             the roster, plus the hash of every desk.json and of every file in bundles/
  catalogue.json          the questions
  bundles/read.bin        the region's tables for one question, one desk after the other
  bundles/read.json       the hash of each desk's part of that file
  north/desk.json         who the desk is, its public keys, the hash of each of its tables, signed
  north/own.json          the desk's own figures, or that it gives none
  north/tables/read.bin   one hidden table
```

All hashes are SHA-256 in hex. Every JSON file apart from the catalogue and the lists in `bundles/`
names its `format`, `outcome-desk/1`.

Whoever packs the region can put more files into the desks' folders, such as what is usual in other
hospitals. No desk signs those. So give their hashes in the desk's entry in `region.json`, as
`"extra": { "usual.json": "6f0c..." }`, and `verify` checks them as well.

A **table** has one cell for each combination of trait bins and answer level. The first trait turns
slowest and the level fastest, in the order of the catalogue. A cell is two bytes, low byte first.
With `now` (6 bins), `conditions` (3 bins) and 5 levels, a table has 90 cells and 180 bytes.

To add up a region, add the tables cell by cell, and start again at 0 after 65,535. That is all.
In Python:

```python
import json, struct, sys
from pathlib import Path

site, question = Path(sys.argv[1]), sys.argv[2]
desks = json.loads((site / "region.json").read_text("utf-8"))["desks"]
bundle = (site / "bundles" / f"{question}.bin").read_bytes()

numbers = struct.unpack(f"<{len(bundle) // 2}H", bundle)
cells = len(numbers) // len(desks)
print([sum(numbers[cell::cells]) % 65536 for cell in range(cells)])
```

With noise, a cell can fall below zero. Read sums above 49,151 as negative: take 65,536 away. This
short program trusts the files. Compare them with their hashes first if they come from somebody else.

**How a table is hidden.** If you want to write a kit of your own, [PROTOCOL.md](PROTOCOL.md) has every field and
every byte, with an example to recompute. This is the heart of it:

1. Two desks make a shared secret from one's private and the other's public `agree` key: ECDH on the
   curve P-256, 32 bytes.
2. HKDF with SHA-256 turns it into a 32-byte key for one question of one edition. The salt is the
   edition's name (`epoch`). The info is `outcome-desk/1|hide|<roster hash>|<question>|<code>|<code>`,
   with the two codes in sorted order.
3. AES-256 in counter mode, started at 0, turns the key into random bytes, two for each cell.
4. The desk whose code sorts first adds these numbers to its counts. The other one subtracts them.
   Everything is modulo 65,536. Each desk does this with every other desk of the region.

The **roster hash** stands for everything that the desks agreed on. With another desk, another key,
other questions or other noise, all random numbers are different ones. The hash is SHA-256 over the
roster as JSON without spaces, in UTF-8, with letters such as ü as they are. The roster has these
fields in this order: `format`, `id`, `name`, `epoch`, `catalogue`, `noise`, `desks`, and each desk has
`code`, `name`, `agree`, `sign`. All of that is in `region.json`. Leave out what `region.json` has on
top: `bundles`, and the `sha256` and `extra` of each desk. Every `desk.json` names the same hash as `roster`. The
list number is its first 40 digits.

The catalogue hash is taken over the catalogue in the same compact form, exactly as `JSON.stringify`
writes it in JavaScript. That matters if you use another language, because JavaScript does not keep every
key where the file has it. Keys that are whole numbers, such as `"0"` and `"12"`, come first, from small
to large. All others follow in the order of the file.

The signature is ECDSA on P-256 with SHA-256, over `desk.json` in compact form without its `signature`.
Public keys are raw points, private keys PKCS 8, all in base64url.

This section is enough to open a table. `tests/second-look/second_look.py` in our repository was written
from it alone, with nothing but Python's standard library. It opens tables of our desks, and finds
in every cell what a direct count of the records gives.

## Use it in a page or a program

Everything in `lib/` runs in browsers and in Node, without a build step.

```js
import { answerFrom, ofHundred } from "./lib/answer.js";
import { openRegion, webReader } from "./lib/open.js";

const { total } = await openRegion(webReader("https://desks.example"));
const { question, layout, counts } = await total("read");
const { everyone } = answerFrom(layout, counts);
console.log(`${ofHundred(everyone.share)} of 100 people ${question.can}, counted from ${everyone.people}.`);
everyone.others.forEach(({ of100 }, i) => console.log(question.others[i].text.replace("{n}", of100)));
```

```text
76 of 100 people could read a newspaper easily or with a little difficulty, counted from 285.
19 more could, but with more difficulty.
5 could not.
```

`openRegion` stops with a plain message if a file is cut short, out of date or changed. The questions
and every bundle have to be the ones that `region.json` names. But whoever runs the host could replace
`region.json` along with them. If your page should trust a region only as you have checked it, keep the
SHA-256 of its `region.json` and hand it over: `openRegion(read, { pinned: "6f0c..." })`.

`checkRegion` in `lib/check.js` does everything that `verify` does, with the signatures of all desks.

`makeDesk` in `lib/key-files.js` makes the two key files of a desk, as `keys` does. In a page, use it
only to try things out. Whoever runs the page could keep a copy of the keys.

## Limits

- A region needs at least 3 desks. With two, each could work out the other's table. For answers that
  are not public, we suggest at least ten.
- One cell of a region's total has room for 49,151 people. A larger total can start again at 0 and look
  like a small number, and nobody would notice. No desk knows how large the others are. So `publish`
  stops when a desk has more than its share in one cell: 49,151 divided by the number of desks. Then use
  one more trait, or make two regions, such as one for each half of the year. Any number of regions can be
  added up afterwards. If the whole region has no more than 49,151 people, nothing can go wrong, and
  `--accept-large` goes on.
- Noise needs some of this room: 10 times as many people as `--noise` says. And one cell of a single desk
  never holds more than 32,767 people.
- A table has at most 20,000 cells.
- The CSV needs column names in its first line. Apart from that, it can be just as Excel saves it: as "CSV",
  "CSV UTF-8" or "Unicode text", with commas, semicolons or tabs between the values. `publish` tells you how
  it has read the file. It leaves out empty lines, and a line with sums, which begins with a word such as
  "Total".

## Licence

Apache License 2.0, see [LICENSE](LICENSE). The answers of the eye clinics and of the three US hospitals are
made up and free to use.

`examples/veins` contains information from NHS Digital, now part of NHS England, licensed under the
current version of the [Open Government
Licence](https://www.nationalarchives.gov.uk/doc/open-government-licence/). It is the file "2010/11
Finalised varicose vein patient-level data" from [this
page](https://www.data.gov.uk/dataset/684bc07b-ff17-4f3d-8560-a52f52216353/finalised_patient_reported_outcome_measures_proms_in_england),
unchanged.
