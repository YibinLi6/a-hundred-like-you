# Outcome desk kit

Many hospitals ask patients the same questions before and after an operation. The answers show how
it went for people like you. But one hospital alone often has too few people like you to say
anything fair, and hospitals can't simply hand their patient records to each other.

With this kit, each hospital counts its own answers and publishes the counts behind random numbers.
One hospital's table looks like noise. Add up the tables of all hospitals in a region, and the
random numbers cancel out. The region's total is left, exact to the last person.

Nobody runs a server or a central database. A hospital's *desk* is a folder of files on any web
host. Anyone can add the tables up, in a web page too, and anyone can check them.

You need Node 22 or later. There is nothing to install.

- [See it work](#see-it-work)
- [From a CSV to a published region](#from-a-csv-to-a-published-region)
- [Your own questions](#your-own-questions)
- [What the hiding protects, and what it does not](#what-the-hiding-protects-and-what-it-does-not)
- [Noise, for data that is not public](#noise-for-data-that-is-not-public)
- [Editions](#editions)
- [The files](#the-files)
- [Use it in a page or a program](#use-it-in-a-page-or-a-program)
- [Limits](#limits)

## See it work

```sh
node example/run.mjs
```

Three eye clinics make their keys, publish their answers and get added up. The script shows every
command it runs. The clinics do not exist, and all answers are made up.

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
whoever makes the region's list, by any means, such as email.

**2. One person joins the shared files into a list, the roster.**

```sh
node desk.mjs roster --region example --name "Example clinics" --catalogue example/catalogue.json --out try/roster.json try/north/desk.public.json try/south/desk.public.json try/west/desk.public.json
```

The roster goes to every desk, together with the catalogue, which holds the questions. The command
prints a **list number**.

**3. The desks make sure that they all have the same list.** They read the list number to each other,
for example in a video call. When a desk runs `publish` without `--list`, it sees its own copy of
the list, with the number, and nothing is published yet. Do not skip this step, and do not leave it to the person who made the list. Somebody who
gives one desk a list with false keys can uncover that desk's tables.

**4. Each desk publishes.** Put in the list number where it says so.

```sh
node desk.mjs publish --private try/north/desk.private.json --roster try/roster.json --catalogue example/catalogue.json --answers example/made-up-north.csv --site try/site --list "LIST NUMBER"
node desk.mjs publish --private try/south/desk.private.json --roster try/roster.json --catalogue example/catalogue.json --answers example/made-up-south.csv --site try/site --list "LIST NUMBER"
node desk.mjs publish --private try/west/desk.private.json --roster try/roster.json --catalogue example/catalogue.json --answers example/made-up-west.csv --site try/site --list "LIST NUMBER"
```

The command counts the answers and shows the counts to you, so you can see whether they make sense.
Then it writes the desk's folder, such as `try/site/north`. Everything in that folder is safe to
send around.

**5. One person packs the region.** Put the folders of all desks side by side, then:

```sh
node desk.mjs bundle --roster try/roster.json --catalogue example/catalogue.json --site try/site
```

This puts the tables of all desks for one question into one file, so that a page can fetch them in
one go. It also checks everything, and says which desk is missing or wrong.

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
```

The likely range is where the figure would most likely land if many more people had answered (the
95% Wilson interval).

## Your own questions

The catalogue is a JSON file that says which questions to count and how. Every desk of a region
uses the same one. [`example/catalogue.json`](example/catalogue.json) is a complete one to start
from. Texts must match the CSV letter by letter.

**`questions`** is a list. Each question has:

| Field | Meaning |
| --- | --- |
| `id` | A short name in small letters, digits and hyphens. It becomes a file name. |
| `after` | The column with the answers after treatment. |
| `before` | The column with the answers before treatment, if there is one. |
| `levels` | All possible answers after treatment. Anything else in the column counts as no answer. |
| `counted` | The levels that the headline counts, such as "with a little difficulty" and "easily". |
| `traits` | What makes two people alike for this question, the most important first. The list may be empty. |
| `name`, `can` | Words for people: "Read a newspaper", "could read a newspaper easily or with a little difficulty". |
| `joint` | Only if your answers come in several files with different columns, such as knees and hips. It says which file the question belongs to. |
| `leaveOut` | Only if you know that some desks' answers to this question are unusable. A list of their codes, or how the codes start. |

**`traits`** describes the traits by name. There are three kinds. All of them have `bins`, the
groups that people are sorted into.

| Kind | Fields | Example |
| --- | --- | --- |
| The same question, asked before treatment | `bins`: its levels, and `"?"` for no answer | `now` |
| A column | `column`, and a `map` from each bin to the values that belong in it. One bin is `"?"`. | `drives` |
| How many columns say yes | `countOf`: the columns. `equals`: the value that means yes. The last bin may be open, such as `"2+"`. | `conditions` |

**`rows`** is optional. `column` and `keep` say which rows to count, such as first operations only.
`deskColumn` names a column with the desk's code. If the file has that column, publishing stops
when it finds another desk's rows.

You can add fields of your own, such as texts for your page. The kit ignores them.

The roster is made for one exact catalogue. After any change to it, make a new roster (step 2).

Every trait multiplies the number of cells in the table and makes the groups smaller. Two or three
for each question are usually enough.

## What the hiding protects, and what it does not

Somebody who has all published files can read two things: the region's totals, and the few rounded
figures a desk gives about itself. The table of a single desk can't be worked out. That goes for the
web host and for the person who packs the region, too. It also holds when some desks work together,
as long as at least two others stay out of it.

It does **not** protect against these:

- **The totals themselves.** They are public and exact, and a cell may hold a single person. Somebody
  who knows a lot about that person could find the rest of their answers there. Larger regions and
  fewer traits help. So does noise, see below.
- **All other desks together.** If every other desk takes its own table away from the total, the last
  desk's table is left. So a region should not consist of one company and a single hospital from
  outside.
- **A desk that makes numbers up.** The signature shows who published a table. It can't show that the
  table is true.
- **False keys in the list.** That is why the desks have to compare the list number.
- **A private file that gets out.** Whoever has it can uncover this desk's tables, also the ones
  already online. New keys only help for the next edition.
- **Two editions compared.** What changed in between can be read. See [Editions](#editions).
- **Time.** What is online stays online. If anyone ever builds a large quantum computer, it could
  work out the keys from the roster, and uncover old tables with them.

The method is a known one. Its name is secure aggregation, and this paper describes it well:
Bonawitz and others, [Practical Secure Aggregation for Privacy-Preserving Machine
Learning](https://doi.org/10.1145/3133956.3133982), 2017. This kit is a small version of it for
tables that are published once. **Nobody outside the project has reviewed the code yet.** Have that
done before you use it for answers that are not public, and ask the person who is responsible for
data protection.

## Noise, for data that is not public

Exact totals can give a person away. With noise, every desk counts a few people too many or too few
in each cell, at random. For that, give `--noise 5` to the `roster` command. In each cell the
region's total is then off by about 5 people (this is the standard deviation).

No single desk has to be trusted with this. Each one adds a small share, and the shares together
give exactly the agreed noise. (A share is the difference of two draws from a Poisson distribution.)

What it costs and what it gives, measured on the data this kit was made for: 40 questions about
75,436 hip and knee operations, from 249 desks in 9 regions.

| Noise | How often somebody guesses right whether one person took part | "Of 100" is off by, for groups of 100 to 299 people | 300 to 999 | 1,000 to 2,999 | 3,000 or more |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 0 | always | 0 | 0 | 0 | 0 |
| 5 | 67 of 100 times | 6.9 | 3.1 | 0.9 | 0.3 |
| 10 | 59 of 100 times | 13.9 | 5.1 | 1.9 | 0.6 |
| 20 | 54 of 100 times | 22.3 | 9.2 | 3.0 | 1.3 |

The guess is made by somebody who knows the answers of everyone else in the region. Tossing a coin
is right 50 of 100 times. A person can be in 20 tables here, which makes guessing easier. The other
columns show the middle case. In the worst 5 of 100 cases, the figure is off by about three to five
times as much, or more.

So noise works for large groups and ruins small ones. If you need it, use few traits.

- **Noise protects the totals. It does not protect a desk from all the others together.** With 12
  desks and noise of 5, one desk's share is only about 1.4 people in a cell.
- Everyone can see how much noise was agreed. It is part of what each desk signs, and the likely
  range gets wider to match.
- Desks in a region with noise give no figures of their own. Those would undo it.
- The same edition always has the same noise. A new edition draws new noise. Somebody who collects
  many editions of the same answers can average it away, so start one only when there are new answers.

## Editions

Every roster starts a new edition with random numbers of its own. In one edition a desk can publish
one set of answers, and only one. If it published two different tables behind the same random
numbers, anyone could subtract one from the other. The random numbers would be gone, and what
changed at that desk would be left. So `publish` notes in the private file what it published, and
refuses anything else for that edition. Do not go back to an old copy of the private file: the note
would be missing.

You need a new edition when:

- **A desk drops out, or finds a mistake.** The region can't be added up without it. Make a new
  roster, and have every desk publish again.
- **New answers come in.** Same thing: a new roster, and everyone publishes.

**Anyone who keeps two editions can take one total away from the other.** What is left is what changed
in between. If one person was added, it is that person. If one desk left, it is that desk's table. So
wait until there are many new answers. And let every desk decide before the first edition is complete:
after that, leaving gives its table away.

A desk's `own.json` gives its own figure for each question: a share, and the number of people
rounded to the nearest 5. Questions with fewer than 30 answers are left out. Rounding does not make
these numbers secret. At a small desk the exact count can be worked out from them. And when all other
desks of a region give their figures, what is left of the total says roughly how the last one did.
With `--without-own` a desk gives none.

## The files

```text
site/
  region.json             the roster, plus the hash of every desk.json and every bundle
  catalogue.json          the questions
  bundles/read.bin        the region's tables for one question, one desk after the other
  bundles/read.json       the hash of each desk's part of that file
  north/desk.json         who the desk is, its public keys, the hash of each of its tables, signed
  north/own.json          the desk's own figures
  north/tables/read.bin   one hidden table
```

All hashes are SHA-256 in hex. Every JSON file apart from the catalogue and the lists in `bundles/`
names its `format`, `outcome-desk/1`.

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

With noise, a cell can fall below zero. Read sums above 49,151 as negative: take 65,536 away.

**How a table is hidden**, if you want to write a kit of your own:

1. Two desks make a shared secret from one's private and the other's public `agree` key: ECDH on the
   curve P-256, 32 bytes.
2. HKDF with SHA-256 turns it into a 32-byte key for one question of one edition. The salt is the
   edition's name (`epoch`). The info is `outcome-desk/1|hide|<catalogue hash>|<question>|<code>|<code>`,
   with the two codes in sorted order.
3. AES-256 in counter mode, started at 0, turns the key into random bytes, two for each cell.
4. The desk whose code sorts first adds these numbers to its counts. The other one subtracts them.
   Everything is modulo 65,536. Each desk does this with every other desk of the region.

The catalogue hash is taken over the catalogue as JSON without spaces, with its keys in the order of
the file. The signature is ECDSA on P-256 with SHA-256, over `desk.json` in the same compact form
without its `signature`. Public keys are raw points, private keys PKCS 8, all in base64url.

This section is enough to go by. `tests/second-look/second_look.py` in our repository was written
from it alone, with nothing but Python's standard library. It opens tables of our desks, and finds
in every cell what a direct count of the records gives.

## Use it in a page or a program

Everything in `lib/` runs in browsers and in Node, without a build step.

```js
import { answerFrom, ofHundred } from "./lib/answer.js";
import { fromTableFile } from "./lib/bytes.js";
import { addUp, toCounts } from "./lib/hide.js";
import { layoutOf } from "./lib/layout.js";

const site = "https://desks.example";
const [region, catalogue] = await Promise.all(["region.json", "catalogue.json"].map(async (file) => (await fetch(`${site}/${file}`)).json()));
const question = catalogue.questions.find(({ id }) => id === "read");
const layout = layoutOf(catalogue, question);

const bundle = new Uint8Array(await (await fetch(`${site}/bundles/${question.id}.bin`)).arrayBuffer());
const tables = region.desks.map((_, desk) => fromTableFile(bundle.subarray(desk * layout.size * 2, (desk + 1) * layout.size * 2)));
const { everyone } = answerFrom(layout, toCounts(addUp(tables)));
console.log(`${ofHundred(everyone.share)} of 100 people ${question.can}, counted from ${everyone.people}.`);
```

```text
76 of 100 people could read a newspaper easily or with a little difficulty, counted from 285.
```

`checkRegion` in `lib/check.js` does everything that `verify` does. A page that should trust a
region only as it was on a certain day can keep the hash of its `region.json`.

## Limits

- A region needs at least 3 desks. With two, each could work out the other's table.
- One cell of a region's total holds at most 49,151 people, and one cell of a desk 32,767. `publish`
  warns when that could become tight. Then make smaller regions. Any number of regions can be added
  up afterwards.
- A table has at most 20,000 cells.
- The CSV has to be in UTF-8, with commas between the values and column names in the first line.

## Licence

Apache License 2.0, see [LICENSE](LICENSE). The example data is made up and free to use.
