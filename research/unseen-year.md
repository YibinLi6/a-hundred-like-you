# A year nobody had looked at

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

**03:15, the script.** [unseen_year.py](unseen_year.py) was committed (`8193d81`) before it was ever run on the new year. In a
rehearsal it learned from 2022/23, was tested on 2023/24, and gave the same 266 figures as `rule.json` and `against_model.json`.

**03:15, a check before the test.** The script first looks for values that the earlier years never had, and stops if it finds
one. It stopped. In 2024/25 the sex of 127 people with a new knee and 117 with a new hip is written as X. The earlier years
never had an X. In 2023/24, 38 and 20 people had a 0 there, which NHS England's data dictionary explains as "not known". The
dictionary does not mention X. We read it the same way, as not known. That is the only change we made before the test. It is in
`common.py`, where the files are read. The test itself did not change.
