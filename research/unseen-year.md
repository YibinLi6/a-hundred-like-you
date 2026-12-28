# A year nobody here had looked at

Written on 23 December 2026 at 03:01 Eastern Time, before anybody opened the answers it is about.

**What has happened so far.** At 02:59 today we downloaded NHS England's final files for 2024/25. We counted the rows
(21,912 hips and 25,364 knees, first and repeat operations) and compared the names of the columns with the year before.
They are the same. Nobody has looked at an answer in these files.

| File | SHA-256 |
| --- | --- |
| [Hip Replacement Provider 2425.csv](https://files.digital.nhs.uk/C8/A0517C/Hip%20Replacement%20Provider%202425.csv) | `caad2a3e6c8dfe0f7a39b5b0e98bd794b53adc8f7bcbb2f06fa227d546d3ad7a` |
| [Knee Replacement Provider 2425.csv](https://files.digital.nhs.uk/B6/2A97EF/Knee%20Replacement%20Provider%202425.csv) | `47bf3ff27bf872c2a83f948b00f023228e77be4d28dbdbca24c0d19f1849a635` |

**What is fixed.** The rule behind every figure is `shared/catalogue/catalogue.json`, SHA-256 `59bf5ca8ed3d…`, committed at
00:37 today (`122c2d1`). It was chosen on 2022/23 and tested on 2023/24. Nothing in it changes because of this test.

## The test

Everybody in 2024/25 who had that joint replaced for the first time and answered the question gets the figure that the page
shows today, counted from 2022/23 and 2023/24 together. Then we compare it with what they reported, for each of the 24 goals:

1. **Off by**, worked out as in [README.md](README.md): ten groups by the figure shown, and how far it usually was from what a
   group reported. Next to it, what chance alone would leave.
2. **Skill**, as in the README, with its 95% range: 0 is telling everybody the average of the two earlier years, 100 would be
   perfect foresight.
3. **Everyone**: the figure for all patients in the new year next to the one from the two earlier years.
4. **The full models**, trained on the two earlier years, on the same people.

The answers we leave out today, at the same hospital codes, are left out here too. After that, and only then, we search the
new year for answers that look wrong, with the same program and the same rule as before. If it finds any, we report the test
with and without them.

**It has failed** if the figures for a typical goal are off by more than 3 points, or if the skill of any goal is below 0.
Whatever comes out is published here.

**Afterwards** the page counts all three years together. If the new year turns out to be unusable, it doesn't, and we say why.

---

# What happened

Everything below was written after the plan above. Not a word of the plan has been changed.

*Added before the code became public:* we took links to our own work, our working notes and a few lines out of the history of
this repository, and mended some messages. So every commit has a new name. The one that the plan names, `122c2d1`, is
"Test the figures, and write down how good they are". The plan, the script and the result are the same to the letter, and so
are their dates and their order.

**03:15, the script.** [unseen_year.py](unseen_year.py) was committed before it was ever run on the new year. In a
rehearsal it learned from 2022/23, was tested on 2023/24, and gave the same 266 figures as `rule.json` and `against_model.json`.

**03:15, a check before the test.** The script first looks for values that the earlier years never had, and stops if it finds
one. It stopped. In 2024/25 the sex of 127 people with a new knee and 117 with a new hip is written as X. The earlier years
never had an X. In 2023/24, 38 and 20 people had a 0 there, which the data dictionary for these files (PROMs, version 3.4)
explains as "not known". That dictionary does not mention X. We read it the same way, as not known. That is the only change we
made before the test. It is in `common.py`, where the files are read. The test itself did not change.

*Added later that day:* the general [NHS Data Model and
Dictionary](https://www.datadictionary.nhs.uk/data_elements/person_stated_gender_code.html) does list X, and it means "Not
Known" there too.

**03:16, the test.** We ran it once, and committed the result as it came out, at 03:17.

## The result

**The figures held.** For a typical goal they were 0.9 points off. Chance alone would leave 0.6. More than 3 would have been a
failure. The lowest skill of any goal is 1.6, for pain in the knee. Below 0 would have been a failure.

| A typical goal | Off by | Chance alone | Skill | Full model |
| --- | --- | --- | --- | --- |
| The test on 2023/24 | 1.2 | 0.7 | 6.5 | 8.4 |
| This test, on 2024/25 | 0.9 | 0.6 | 6.0 | 8.3 |

Goal by goal. "Everyone, before" is counted from the two earlier years. [README.md](README.md) says what the other columns mean.

| A new knee | Everyone, before | Everyone, 2024/25 | Off by | Chance alone | Skill | Full model |
| --- | --- | --- | --- | --- | --- | --- |
| Kneel down and get up again | 30.3 | 28.4 | 2.5 | 0.7 | 8.8 (7.3 to 10.0) | 10.2 |
| Have little or no pain in the knee | 60.4 | 58.0 | 2.4 | 0.8 | 1.6 (1.2 to 2.1) | 4.8 |
| Sleep without pain | 63.0 | 61.5 | 1.8 | 0.7 | 6.7 (6.1 to 7.3) | 8.5 |
| Wash and dry myself | 88.7 | 88.8 | 0.7 | 0.5 | 9.4 (8.5 to 10.3) | 11.9 |
| Get in and out of a car, or take the bus | 73.5 | 73.6 | 0.6 | 0.6 | 7.6 (6.8 to 8.4) | 9.8 |
| Walk for more than a quarter of an hour | 83.1 | 83.4 | 0.8 | 0.5 | 7.7 (6.7 to 8.6) | 12.3 |
| Stand up from a chair without it hurting | 79.4 | 78.7 | 1.2 | 0.6 | 5.2 (4.5 to 5.8) | 7.6 |
| Walk without a limp | 82.0 | 82.0 | 0.6 | 0.6 | 3.8 (3.3 to 4.3) | 6.9 |
| Get on with my usual work, housework included | 75.1 | 74.7 | 1.1 | 0.7 | 6.3 (5.5 to 7.1) | 9.8 |
| Trust my knee not to give way | 90.4 | 90.4 | 0.6 | 0.5 | 5.1 (4.5 to 5.7) | 7.4 |
| Do my own shopping | 77.9 | 78.8 | 0.6 | 0.6 | 19.2 (17.2 to 20.8) | 22.7 |
| Walk down a flight of stairs | 73.4 | 73.4 | 1.0 | 0.6 | 11.0 (9.9 to 12.1) | 13.8 |

| A new hip | Everyone, before | Everyone, 2024/25 | Off by | Chance alone | Skill | Full model |
| --- | --- | --- | --- | --- | --- | --- |
| Have little or no pain in the hip | 72.9 | 73.9 | 1.0 | 0.5 | 1.7 (1.3 to 2.0) | 3.5 |
| Be free of sudden sharp pains | 85.5 | 85.2 | 1.4 | 0.6 | 2.6 (2.0 to 3.1) | 4.8 |
| Sleep without pain | 77.1 | 76.5 | 1.2 | 0.7 | 4.0 (3.4 to 4.6) | 5.7 |
| Wash and dry myself | 89.1 | 89.1 | 0.6 | 0.5 | 5.8 (4.9 to 6.6) | 7.9 |
| Get in and out of a car, or take the bus | 83.0 | 83.6 | 1.1 | 0.6 | 5.6 (4.8 to 6.4) | 8.1 |
| Walk for more than a quarter of an hour | 85.4 | 85.8 | 0.5 | 0.6 | 8.6 (7.6 to 9.5) | 11.4 |
| Stand up from a chair without it hurting | 88.2 | 88.2 | 1.0 | 0.5 | 3.6 (3.0 to 4.3) | 5.3 |
| Walk without a limp | 83.5 | 83.8 | 0.6 | 0.6 | 3.7 (3.1 to 4.3) | 5.6 |
| Get on with my usual work, housework included | 84.5 | 84.6 | 0.8 | 0.6 | 5.5 (4.8 to 6.2) | 7.9 |
| Put on my own socks or tights | 73.4 | 73.2 | 1.5 | 0.7 | 10.9 (9.7 to 12.1) | 12.9 |
| Do my own shopping | 79.0 | 80.1 | 0.8 | 0.6 | 20.0 (18.4 to 21.4) | 23.5 |
| Climb a flight of stairs | 80.1 | 80.6 | 0.7 | 0.6 | 15.1 (13.9 to 16.3) | 17.0 |

Three figures were further off than the rest: kneeling (2.5 points), pain in the knee (2.4) and sleeping with a new knee (1.8).
For all three, people did a little worse in 2024/25 than people who had started out alike before. `way_of_asking.py` looks for
the reason.

## After the test

**The search for answers that look wrong.** As the plan says, we searched the new year only after the test, with the same
program and the same rule. It found one fault that we had not known. At one NHS trust (RCB), best and worst are swapped on most
forms in the answer about the knee giving way. This trust has 38 forms in the new year and 25 in the years before. Without them
this goal is still 0.6 points off, and its skill is still 5.1. For the typical goal nothing changes.

Some answers that we leave out because of the earlier years look sound in the new one. The test left them out all the same, as
the plan says.

**The new year can be used**, so the page can count all three years together.

**What changed in the title.** On 28 December 2026 we put in the word "here". The files had been public, so somebody else may
have looked at them before us.

**What changed in the scripts afterwards.** Nothing in the test. `unseen_year.py` now also gives the test without the forms from
RCB. Seven hospitals came into our register later, and `against_model.py` goes on without their regions. With them, four figures
for the full models would come out 0.1 higher.
