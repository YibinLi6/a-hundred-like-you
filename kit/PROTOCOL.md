# The protocol: every file of a desk, byte by byte

This page is for people who write a program of their own that joins a region, or who want to check ours. To
use the kit you don't need it. [README.md](README.md) is enough for that.

Two programs work by it: `desk.mjs` in JavaScript, and [`python/desk.py`](python/desk.py). One region can have
desks of both. The first version of the second one was written from our documents alone. Where they were not
enough or wrong, the answer is on this page now.

**In short.** Every two desks of a region make the same random numbers out of their keys. One adds them to its
counts, the other takes them away. Each desk signs what it publishes. Whoever adds up the tables of all desks
has the total of the region.

**The words.** A **desk** stands for one hospital. A **region** is three desks or more that publish one total. An
**edition** is one time that they do so, and each needs new keys. Patients answer a **question** after treatment, and
most questions before it, too. Its **levels** are the possible answers after treatment. A **trait** is something that
makes two people alike, such as their answer before. Its **bins** are the groups that people are sorted into.

- [How things are written](#how-things-are-written)
- [Names and numbers](#names-and-numbers)
- [The files](#the-files)
- [How people are counted](#how-people-are-counted)
- [How a table is hidden](#how-a-table-is-hidden)
- [Noise](#noise)
- [What is signed](#what-is-signed)
- [What to check](#what-to-check)
- [An example to recompute](#an-example-to-recompute)
- [What each program does in its own way](#what-each-program-does-in-its-own-way)

## How things are written

| What | How |
| --- | --- |
| Text | UTF-8. Two texts are the same only if every letter is, also capitals and spaces. |
| Hash | SHA-256, as 64 hex digits in small letters. The hash of a file is taken over its bytes, just as they are. So never write a file anew that somebody has a hash of, not even with other spaces in it. |
| Bytes in a JSON file | Base64url (RFC 4648, section 5), without `=` at the end. |
| Public key | A point on the curve P-256 in 65 bytes: a 4, then x and y with 32 bytes each, high byte first. In base64url that is 87 characters. This is the only form. The short one with 33 bytes is not allowed. |
| Private key | PKCS 8 in DER, 138 bytes. Nobody but the desk ever reads it. |
| Signature | ECDSA on P-256 with SHA-256. The two numbers r and s with 32 bytes each, high byte first, one after the other. In base64url that is 86 characters. Many programs give a signature in another form, DER. Then take r and s out of it. |
| Cell of a table | Two bytes, low byte first. |

### JSON without spaces

The hash of the list of desks, the hash of the catalogue and all signatures are taken over JSON in one exact
form. It is what `JSON.stringify` gives in JavaScript, in UTF-8. The file itself may have other spaces and line
ends.

1. There are no spaces and no line ends between the parts.
2. Fields stay in the order of the file. But names that are whole numbers come first, from small to large.
   Such a name goes from `"0"` to `"4294967294"` and has no 0 in front. So `"7"` is one. `"07"`, `"-7"` and
   `"1.5"` are not.
3. Whole numbers have no dot and no exponent: `1.0` becomes `1`, and `1e3` becomes `1000`. Other numbers have as
   few digits as they can: `2.50` becomes `2.5`. Apart from 0, don't use numbers below 0.0001 or above
   9007199254740991, because languages write them in different ways.
4. In a text, `"` becomes `\"` and `\` becomes `\\`. Characters with a number below 32 become `\b`, `\t`, `\n`, `\f`,
   `\r` or the like of `\u001f`, with small letters. Half of a surrogate pair becomes the like of `\ud83d`. All
   else stays as it is, also `ü`, `/` and `😀`.

For example, `{ "b": 1.0, "10": "ü", "9": null }` becomes `{"9":null,"10":"ü","b":1}`.

## Names and numbers

| What | What it can be |
| --- | --- |
| `code` of a desk | 1 to 40 letters from A to Z, large or small, digits and hyphens. The first one is not a hyphen. In small letters it is the name of the desk's folder, so it can't be `bundles` then. |
| `id` of a region or a question | 1 to 60 small letters from a to z, digits and hyphens. The first one is not a hyphen. The one of a region also stands for a period, as in `lakes-2027`. The next period gets another one. |
| `epoch`, the name of an edition | A label, a dot and 32 random hex digits in small letters. The label is written like an `id`. The random part makes sure that no two editions have the same name. |
| `name` of a desk or a region | 1 to 100 characters that people can see, with one space at a time and none at the ends. A character above U+FFFF, such as `😀`, counts as two. |
| `statement` of a desk | A text of any length, without characters that nobody can see. |
| `noise` | A number from 0 to 100, also one like 2.5. |
| A table | At most 20,000 cells. One cell of the region's total holds at most 49,151 people. One cell of a desk never holds more than 32,767, and it should stay within the desk's share of the total, see [What to check](#what-to-check). |

Characters that nobody can see are those in the groups Cc, Cf, Cs, Co, Zl and Zp of Unicode, and those with the
property Default_Ignorable_Code_Point. A line end is one of them. In a name, spaces other than the plain one are not
allowed either.

No two desks of a region have the same code, the same name or the same key. To compare two codes or names, bring
them to the form NFKC of Unicode first, then to small letters. A key must not be there twice, not even once as
`agree` and once as `sign`.

## The files

The README shows [the folder](README.md#the-files). All JSON files apart from `catalogue.json` and the ones in
`bundles/` have the field `format`, and it says `outcome-desk/1`. Our programs write one space for each level at
the start of a line, and a line end after the last. That is only a habit.

**`desk.private.json`** never leaves the desk.

| Field | What it holds |
| --- | --- |
| `format`, `code`, `name` | |
| `keep` | A warning for people. |
| `agree` | A pair of keys, `public` and `private`. With it the desk agrees on random numbers with every other desk. |
| `sign` | Another such pair. With it the desk signs. |
| `noise` | 32 random bytes. This desk's noise is made from them. |
| `published` | `{}` at first. Later `{"<epoch>": "<hash>"}`, with the edition that this desk has published, and a hash of what it published. |

**`desk.public.json`** goes to whoever makes the list. It has `format`, `code`, `name`, `agree` and `sign`. The last
two are only the public keys, as texts. Write these two texts with a dot between them, `agree` first. The first 20
digits of the hash are the **fingerprint** of the desk. Our programs show it, so that people can compare it.

**`roster.json`** is the list of desks. Its fields have to stand in this order, because it has a hash.

| Field | What it holds |
| --- | --- |
| `format` | |
| `id`, `name` | Of the region. |
| `epoch` | |
| `catalogue` | The hash of the catalogue as [JSON without spaces](#json-without-spaces). |
| `noise` | |
| `desks` | For each desk `code`, `name`, `agree` and `sign`, in this order. The kit sorts the desks by code. |

The **roster hash** is the hash of this list as JSON without spaces. Its first 40 digits are the **list number**
that the desks read to each other.

**`<code>/desk.json`** says who the desk is and what it published. The folder is the code in small letters.

| Field | What it holds |
| --- | --- |
| `format`, `code`, `name` | |
| `statement` | One or two sentences for people. If the desk gives none: "North Clinic counted its own answers and published this desk." |
| `region` | The `id` of the region. |
| `epoch`, `catalogue` | As in the list of desks. |
| `roster` | The roster hash. |
| `noise`, `agree`, `sign` | As in the list of desks. |
| `own` | The hash of the file `own.json`. |
| `tables` | The `id` of each question, and the hash of the desk's hidden table for it. |
| `signature` | See [What is signed](#what-is-signed). |

**`<code>/own.json`** has `format`, `code`, `epoch` and `figures`. If the desk gives no figures of its own,
`figures` is `null`. Otherwise the README says [what is in it](README.md#a-desks-own-figures), and in
`heldBack`, which may follow. If it gives figures and the list of desks has noise, a field `noise` with the
same number stands before them. Then each figure has `people`, `of100` and `giveOrTake`, as
[below](#noise-in-a-desks-own-figures), and nothing else. There is no `heldBack` then.

**`<code>/tables/<question>.bin`** is a hidden table, and nothing else. A desk has one for each question of the
catalogue, also for a question that leaves the desk out.

**`bundles/<question>.bin`** has the hidden tables of all desks for one question, one right after the other. They
stand in the order of `desks` in `region.json`.

**`bundles/<question>.json`** has the `code` of each desk as a field, in the same order, and in it the hash of the desk's
table: `{"NORTH": "156b…", "SOUTH": "eec6…"}`.

**`region.json`** is the list of desks with more in it. Each desk has a field `sha256` as well, the hash of its file
`desk.json`. A desk may also have a field `extra`, with the names of more files in its folder and their hashes, such as
`{"usual.json": "78c8…"}`. Nobody has signed these. At the end of `region.json` there is `bundles`: the `id` of each
question, and for it two hashes, `bin` and `json`, one for each of the two files in `bundles/`. Leave out all of that
before you work out the roster hash.

**`catalogue.json`** holds the questions. The README describes [its fields](README.md#your-own-questions). In a question,
`name`, `can`, `before`, `best`, `others` and `leaveOut` may be missing, or `null`, which means the same. The other fields
that may be missing must not be `null`: the `joint` of a question, `rows` and all fields in it, those of a trait apart
from `bins`, and `noAnswer`. That one changes no table. It only says which answers a program need not warn about.

A website with several regions has an **`epoch.json`** in its main folder. Its field `regions` is a list, and each
entry has at least two fields: `origin`, the web address of the folder that a region's `region.json` lies in, and
`sha256`, the hash of this file. Whoever opens such a website compares this hash first.

## How people are counted

This has to be the same at all desks. Otherwise the random numbers cancel, but the total is wrong, and nobody
notices.

1. **The file.** CSV in UTF-8, with or without a byte order mark. Between two values stands a comma, a
   semicolon or a tab, the same one in the whole file. Our programs take the one that cuts most of the first
   50 lines into as many values as the first. The other two are ordinary characters then. A value with a
   separator or a line end in it stands in quotation marks, and a quotation mark inside it is written twice
   (RFC 4180). The first line has the names of the columns. Spaces around a name don't count, but spaces
   around an answer do. Lines that are empty, or hold only spaces and separators, are no rows. Each row is one
   person. So if a file has a row for each survey, one row has to be made out of those of each patient first.
   A line with sums is nobody, so it must not be there, or the program has to leave it out. A program may also
   take other files, if the same rows come out of them. Stop if a line has more or fewer values than the first
   one. Stop as well if a column that is needed is not there, or is there twice.
2. **Which rows.** The catalogue may have `rows`. If there is a `column` in it, only those rows count where this
   column holds one of the texts in `keep`. If there is a `deskColumn` in it, and the file has a column of that
   name, look at the rows that count. If one of them has anything else there than the exact code of this desk,
   stop, also if it has nothing.
   A question with a `joint`, such as `knee`, reads only the files that were given for this joint. Then all
   questions need one. If none has a `joint`, each question reads all files.
3. **Who is in a table.** Everybody whose answer in the column `after` is one of the `levels`. Nobody else.
4. **The bin for each trait.**
   - With `countOf`: see how many of these columns hold exactly the text in `equals`. It is the bin with this number
     as its name, such as `1`. If there is none, it is the last bin, such as `2+`.
   - Otherwise take the answer in the trait's `column`. A trait without a `column` takes the one in the question's
     `before`, so the question needs one. With a `map`, it is the bin that has this answer in its list. Without a
     `map`, it is the bin that has the same name as the answer. If no bin fits, it is the bin `?`. Every trait of
     this kind has one.
5. **The cell.** Bins and levels have numbers from 0, in the order of the catalogue. Start with 0. For each trait of
   the question, one after the other, multiply by the number of its bins and add the number of the bin. Then
   multiply by the number of levels and add the number of the level.
6. **Desks that are left out.** If the code of the desk starts with one of the texts in `leaveOut`, nobody is counted,
   and the file need not have the columns of this question. All cells are 0. The desk hides and publishes this
   table like any other. Small and large letters are not the same here.

## How a table is hidden

A desk does this for each question and with each other desk of the region.

1. **A secret that both know.** ECDH on P-256, with the desk's own private `agree` key and the public one of the
   other desk. The secret is x of the point that comes out: 32 bytes, high byte first.
2. **A key for this one table.** HKDF with SHA-256 turns the secret into 32 bytes. The salt is `epoch` as text. The
   info is this text, with `|` between the parts:

   ```text
   outcome-desk/1|hide|<roster hash>|<id of the question>|<first code>|<second code>
   ```

   The codes are sorted by the numbers of their characters in ASCII: the hyphen, then digits, large letters,
   small letters.
3. **Random numbers.** AES-256 in counter mode, with this key, encrypts zeros: two bytes for each cell. The counter
   has 16 bytes. It starts at 0 and goes up by 1, high byte first. Every two bytes that come out are one
   number, low byte first.
4. **Add or subtract.** The desk with the first code adds the numbers to its cells, the first number to the first
   cell. The desk with the second code subtracts them. After 65,535 comes 0 again, and before 0 comes 65,535.

**To add up a region**, add the tables of all desks cell by cell, and start again at 0 after 65,535 here, too. A sum
above 49,151 stands for less than nobody. Take 65,536 away from it.

## Noise

If `noise` is more than 0, every desk adds some to each cell before it hides the table. A desk that the question
leaves out does so, too. The amount is one random draw minus another. Both come from a Poisson distribution
with this mean: `noise` times `noise`, divided by 2 and by the number of all desks in the list. A cell may then be less
than 0. In the table it starts again from 65,535 downwards.

The draws have to come from the 32 bytes `noise` in the private file. Then a desk that publishes the same answers
twice also publishes the same noise twice. With fresh noise each time, somebody could collect the files and
average it away. Both programs make random bytes as in steps 2 and 3 above, as many as they need. The secret is
these 32 bytes, and the info is `outcome-desk/1|noise|<roster hash>|<id of the question>`. How a program turns the
bytes into draws is up to it. Nobody else has to get the same ones.

### Noise in a desk's own figures

If a desk gives figures of its own, it blurs them. For each question that doesn't leave it out:

1. Count two groups in the desk's own table: everybody with one of the `counted` answers, and everybody else.
2. Add one random draw minus another to each group. Here the mean of the Poisson distribution is `noise` times
   `noise`, divided by 2. It is not divided by the number of desks, because no other desk adds any. The random bytes
   come from the same secret, but with the info `outcome-desk/1|own|<roster hash>|<id of the question>`. If they were
   those of the hidden table, the desk's part of the noise in there could be worked out from its figures.
3. If a group is below nobody now, take nobody. Go on with these two numbers only. From here on, never look at the exact
   ones again. Otherwise a figure that is missing would tell something, too.
4. If both together are fewer than 30 people, there is no figure.
5. `people` is both together, to the nearest 5. `of100` is the share of the first group in both, as a whole number:
   0 for less than 1 of 100, 100 for more than 99, and the nearest one in between, where a half goes up.
6. `giveOrTake` is 1.96 times `noise` times the square root of (100 − `of100`)² + `of100`², divided by `people`. Round it
   up. If it is more than 20, there is no figure.

Everybody can work `giveOrTake` out again from the other two and compare. The exact share is no further off 95 of 100
times, as far as the noise goes.

## What is signed

A desk signs its `desk.json` as [JSON without spaces](#json-without-spaces), without the field `signature`. The other
fields stay in the order of the file.

That covers the desk's tables and its `own.json`, because their hashes are in it. It also covers everything that
the desks agreed on, because the roster hash is in it. Nobody signs `region.json`, the bundles or `extra`.

## What to check

**A desk, before it publishes:**

1. The list of desks has all fields, they are as [Names and numbers](#names-and-numbers) says, and there are at
   least 3 desks.
2. The desk itself is in the list, with its own two public keys.
3. The hash of its catalogue, as JSON without spaces, is the one in the list.
4. After `leaveOut`, each question has at least 3 desks left, or none. Questions with the same `after` and the same
   `joint` leave out the same desks. Otherwise a total, or the difference of two, is one desk's own table.
5. All desks have the same list number. Only people can find that out.
6. The desk has published nothing else under this `epoch`. If there are two different tables behind the same
   random numbers, the difference shows what changed.
7. The key file was never used for another edition, and the desk's folder doesn't hold another edition with the
   same `id`. If the same people are counted in two editions, the difference of the two totals shows what changed.
8. No cell holds more than the desk's share of the total. Take 10 times the noise away from 49,151, and divide by
   the number of all desks in the list. A total that is too large starts again at 0, and nobody would notice. If
   all desks together have few enough people, this can't happen. Then people may decide to go on, up to 32,767.
9. The private file is not in the folder that gets published.

**Whoever opens a region:**

1. The list in `region.json`, as in 1 above.
2. The hash of `catalogue.json`, as JSON without spaces, is the one in the list.
3. For each desk: its file `desk.json` has the hash that `region.json` gives. The signature fits the key `sign` in the
   list. `code`, `name`, `region`, `epoch`, `catalogue`, `roster`, `noise`, `agree` and `sign` are those of the list. The
   hash of its file `own.json` is the one in `own`. If you use the desk's own figures, their `noise` is that of the
   list, too. Where the list has 0, there is no such field.
4. For each question: the bundle has one table for each desk, and no byte more. Each table has the hash that
   the desk signed.
5. The sums can be numbers of people. Without noise no cell is below 0. With noise, none is below
   minus 10 times the noise minus 10.

The last point finds tables that were hidden in another way, but only if there are enough cells. About a quarter of
all random numbers is above 49,151. In a table with 2 cells, more than half of such mistakes go by. With 30 cells,
hardly any do.

`node desk.mjs verify` checks more: both hashes of each bundle, the lists next to them, the separate tables, the
files under `extra`, whether each desk's tables look random, and whether the desks' own figures can be true.
`python/desk.py` doesn't. The README says [what nobody can
check](README.md#what-the-hiding-protects-and-what-it-does-not).

## An example to recompute

Three made-up clinics, one question, 6 cells. All values come from these lines and from the rules above. Both
programs give the same ones: `tests/kit/python.test.mjs` in our repository works them out a third time and
compares. **These keys are for this test only.** Everybody knows them.

### The question

```json
{
 "id": "protocol-example",
 "traits": {
  "now": { "bins": ["no", "yes", "?"] }
 },
 "questions": [
  {
   "id": "walk",
   "before": "Before",
   "after": "After",
   "levels": ["no", "yes"],
   "counted": ["yes"],
   "others": [{ "levels": ["no"], "text": "{n} could not." }],
   "traits": ["now"],
   "meaning": { "2": "yes", "1": "no" }
  }
 ]
}
```

As JSON without spaces it is one line. Note where `"1"` and `"2"` are now.

```text
{"id":"protocol-example","traits":{"now":{"bins":["no","yes","?"]}},"questions":[{"id":"walk","before":"Before","after":"After","levels":["no","yes"],"counted":["yes"],"others":[{"levels":["no"],"text":"{n} could not."}],"traits":["now"],"meaning":{"1":"no","2":"yes"}}]}
```

Its hash:

```text
7abbc0b5b9fd83c9ec31729e3b0464392378da253a34f57365f0ee1c9fae27b6
```

### The keys

The private number of each key is the hash of a sentence, read as one large number with the high byte first. The
sentence for the first one is `outcome-desk/1 test key NORTH agree`. The others have `SOUTH` or `WEST`, and `sign`.

```text
NORTH agree  147ded0ef7fab877bbe0aa8c3aee87ed3693e72c9e3aa6f9d20d67ff599d81bd
NORTH sign   2382a8cc4247288fe5e343104db025e01983b5499e7a6c7641b8f441c3983810
SOUTH agree  4905dacb363f8e3187aacff4884c49248a3b49c9c276df915d7b1f7cc5f569d4
SOUTH sign   49249eae0be6be0acb6dcef26da921c9053cdfb8dd409d7708570771a9d9778a
WEST agree   fb6ff7d6b44a551225bca3773166a22dbf2b62af0b7572c93981f495af758641
WEST sign    41fdfe26d73812cd7f2f27cd3aa5681ab81c68f3528bde6fec29e3cb2c2b3719
```

The public keys are in the list below. For a private key as PKCS 8, put these bytes together: first
`308187020100301306072a8648ce3d020106082a8648ce3d030107046d306b0201010420`, then the 32 bytes of
the private number, then `a144034200`, then the 65 bytes of the public key. For `NORTH agree`, the hash of
all 138 bytes is
`d4c647c21e2b8ab4165d86a927dd6cdc9a598853806f2bcee237b5c2fb074f1f`.

### The list of desks

```json
{
 "format": "outcome-desk/1",
 "id": "example",
 "name": "Three test clinics",
 "epoch": "2026-12-24.000102030405060708090a0b0c0d0e0f",
 "catalogue": "7abbc0b5b9fd83c9ec31729e3b0464392378da253a34f57365f0ee1c9fae27b6",
 "noise": 0,
 "desks": [
  {
   "code": "NORTH",
   "name": "North Clinic",
   "agree": "BNqcR6u2TgLsVkHi-JjKrilyws7DqP65fGlb4J_8DJxGxnjzGwBOqc552xDCwTk6wdL8LiLvBLNv28LU0eM5TTk",
   "sign": "BNi0LBesT908IfGrCWZqb0XYs9_mmT56EJlb-75x0tvzxUw-Y2kE-ms1IBpaXFreZSwyxdkDCryxj2FxVinKdi0"
  },
  {
   "code": "SOUTH",
   "name": "South Clinic",
   "agree": "BEr-MV7qx1wxwgZO6isqeIRRoN5lf7XltGTbyhnklo5Q7Ee5Z5Ez_mkrX01koObCeQxV6CvqqmjfHBrpGtg-Zk8",
   "sign": "BN57kgMGc_TmAps3MBS8pXJCopxDvHDZPvjtiymJqi6zjftTbfD7ElFI5xWfiMglmhM50WFspkl5Amj2NlNZpg4"
  },
  {
   "code": "WEST",
   "name": "Klinik West für Augen",
   "agree": "BPTU3KoXC_MEfbrOORp1TM4rYZQpH2D1DThBOTQlVYJpl7SFxVT9eaR3CGCiUoicJFWj92Pov9zL4iw0fIgsXiY",
   "sign": "BBwyuYdBPkCCRUz_vb_tq-d3RuV6KfuOFhmhXo72dBa9MUNp00W6TFsvFL51t1nkksQn9e_93rCNNFjDgehOisU"
  }
 ]
}
```

As JSON without spaces, it has this roster hash:

```text
dc23418e858e1cb281c35c4d7f5d378a016bdf50ce1f05b522fb3d0df3103d6e
```

So the list number is `dc23 418e 858e 1cb2 81c3 5c4d 7f5d 378a 016b df50`. The fingerprint of NORTH is
`7802 52ac 1ebb d62f c5b8`.

### The counts

NORTH has this file. The last person gave no answer after the operation and is not counted.

```csv
Before,After
no,no
no,yes
no,yes
yes,yes
yes,yes
,yes
no,
```

| Cell | 0 | 1 | 2 | 3 | 4 | 5 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| before | no | no | yes | yes | ? | ? |
| after | no | yes | no | yes | no | yes |
| NORTH | 1 | 2 | 0 | 2 | 0 | 1 |
| SOUTH | 2 | 1 | 0 | 3 | 0 | 0 |
| WEST | 0 | 3 | 1 | 1 | 1 | 0 |

### The random numbers

For each two desks: the secret from ECDH, the info for HKDF, the key that comes out, the first 12 bytes from
AES, and the same as 6 numbers.

```text
NORTH and SOUTH
  secret   6225c44d37abbd3552bd714a156988a2cfe93c7711ff6a9ac5d1ff678cd5840b
  info     outcome-desk/1|hide|dc23418e858e1cb281c35c4d7f5d378a016bdf50ce1f05b522fb3d0df3103d6e|walk|NORTH|SOUTH
  key      1c53b264f9d0c01188795e80d0f712eca6bfefe46f3e646e4d3da6e8441a9624
  bytes    c795e9242445091f1ff4ca0d
  numbers  38343 9449 17700 7945 62495 3530

NORTH and WEST
  secret   0c5c8ab365ee7215d2b1319f945c492bb4e3e955d709dc77696086abde75dacb
  info     outcome-desk/1|hide|dc23418e858e1cb281c35c4d7f5d378a016bdf50ce1f05b522fb3d0df3103d6e|walk|NORTH|WEST
  key      6e76367d0ea85c3288d1f09a4dad4e3f0050c99dea6a0db6ea46b22cef60ecb8
  bytes    4cd602d7a182557b7bf2fc12
  numbers  54860 55042 33441 31573 62075 4860

SOUTH and WEST
  secret   c4363fd49a1a3403c3eb8db5e859d4b9b718c8071f34f7fade28ee1ca0d97471
  info     outcome-desk/1|hide|dc23418e858e1cb281c35c4d7f5d378a016bdf50ce1f05b522fb3d0df3103d6e|walk|SOUTH|WEST
  key      7022d3099e7eb867ea512dac65283cd312d7af93ce31a86f1774bcba7fa6c0fc
  bytes    343790a9bc57538902ad202f
  numbers  14132 43408 22460 35155 44290 12064
```

### The hidden tables

NORTH comes first in both of its pairs, so it adds twice. Its cell 0 is `1 + 38343 + 54860 = 93204`, and that is
65,536 more than 27668. SOUTH subtracts the numbers that it shares with NORTH and adds the ones that it
shares with WEST. WEST subtracts twice.

| Cell | 0 | 1 | 2 | 3 | 4 | 5 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| NORTH | 27668 | 64493 | 51141 | 39520 | 59034 | 8391 |
| SOUTH | 41327 | 33960 | 4760 | 27213 | 47331 | 8534 |
| WEST | 62080 | 32625 | 9636 | 64345 | 24708 | 48612 |

These are the files `tables/walk.bin` in hex, and their hashes:

```text
NORTH
  bytes  146cedfbc5c7609a9ae6c720
  hash   156be773efc75cef3c6129fee8fee9f3d7404b701dd46db068f8bd3b7d204795

SOUTH
  bytes  6fa1a88498124d6ae3b85621
  hash   eec69fe806e83ba9eec93b381bda439e2710c2b9eed10fa1ff13604f02d15886

WEST
  bytes  80f2717fa42559fb8460e4bd
  hash   17377c634a652e1b66322cd21181b72e403c683ca91d6ebe1cd186c95dc53226
```

### What NORTH signs

Its file `own.json` has 125 bytes, with one space for each level and a line end after the last line:

```json
{
 "format": "outcome-desk/1",
 "code": "NORTH",
 "epoch": "2026-12-24.000102030405060708090a0b0c0d0e0f",
 "figures": null
}
```

Its hash is `6937c128c032d408760e7e30223c30a385e3a8e0408ecc67c7bc990c17ff17e9`. This is `desk.json`:

```json
{
 "format": "outcome-desk/1",
 "code": "NORTH",
 "name": "North Clinic",
 "statement": "North Clinic counted its own answers and published this desk.",
 "region": "example",
 "epoch": "2026-12-24.000102030405060708090a0b0c0d0e0f",
 "catalogue": "7abbc0b5b9fd83c9ec31729e3b0464392378da253a34f57365f0ee1c9fae27b6",
 "roster": "dc23418e858e1cb281c35c4d7f5d378a016bdf50ce1f05b522fb3d0df3103d6e",
 "noise": 0,
 "agree": "BNqcR6u2TgLsVkHi-JjKrilyws7DqP65fGlb4J_8DJxGxnjzGwBOqc552xDCwTk6wdL8LiLvBLNv28LU0eM5TTk",
 "sign": "BNi0LBesT908IfGrCWZqb0XYs9_mmT56EJlb-75x0tvzxUw-Y2kE-ms1IBpaXFreZSwyxdkDCryxj2FxVinKdi0",
 "own": "6937c128c032d408760e7e30223c30a385e3a8e0408ecc67c7bc990c17ff17e9",
 "tables": {
  "walk": "156be773efc75cef3c6129fee8fee9f3d7404b701dd46db068f8bd3b7d204795"
 },
 "signature": "RLZyvqfp6F3YWfGTOKmdF_X-B4Qa08uVoA9yQrW0Oaxek3A-H7Nia7YQYqfauTV4b8BQouB3oHIURkwnswK_qQ"
}
```

Most programs draw a random number for every signature, so yours will be another one. This one has none in it
(RFC 6979, with SHA-256). Without the field `signature` and without spaces, the text has 731 bytes and this hash:

```text
342ab9964f4fd997ab3b40df369ba0fa6cbe37524922f86f225562021a79ab61
```

### The total

Add up the three hidden tables, cell by cell, and start again at 0 after 65,535:

```text
3 6 1 6 1 1
```

These are 18 people. 13 of them said yes after the operation, and that is 72 of 100.

## What each program does in its own way

- **The note in `published`.** Each program notes a hash of its own making. So if a key file has published an
  edition with one program, the other one refuses it. That is good, because of the next point.
- **How the noise is drawn.** The random bytes are the same, but the two programs turn them into draws in
  different ways. The same answers from both would have different noise, and whoever has both tables could
  see through some of it. Use one program for one edition.
- **What it notices before it publishes.** `desk.mjs` also stops when best and worst seem to be swapped in a
  column, when nearly all answers are missing, and when all of them are the same.
- **What it can do.** `desk.py` makes no list of desks, packs no region and gives no figures of a desk's own. For the
  list and for packing, one person of the region uses `desk.mjs`. It opens regions in which other desks give figures,
  but it doesn't show these.

If you write a third one, try it like this. First recompute the example. Then make a region with two desks by
`desk.mjs` and one by yours, with a question of at least 30 cells. `node desk.mjs bundle` says whether they fit. Compare the
total with a count of all answers in one file.
