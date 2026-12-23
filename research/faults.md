# Six things to check in the PROMs record files

For the team at NHS England that publishes Patient Reported Outcome Measures (PROMs) for hip and knee replacement. A Hundred Like
You is a website for people waiting for a new hip or knee. It counts, from your record files, how others got on. While checking the
files we found six places where a column does not seem to hold what the data dictionary (version 3.4) says. We don't know why. This
is about how answers were recorded. **It says nothing about care at these providers.**

The files are the final releases: [knee 2022/23], [knee 2023/24], [hip 2022/23] and [hip 2023/24]. "NT3" means
every `Provider Code` that starts with NT3.

## What we see

1. **`Post-Op Q Sucess` holds the number of a complication.** NT3 in both years and NT4 in 2023/24, knee and hip. It is 1 if no
   complication is marked. Otherwise it is 2 for `Post-Op Q Allergy`, 3 for `Post-Op Q Urine`, 4 for `Post-Op Q Bleeding` and 5
   for `Post-Op Q Wound`. In the dictionary 1 is "Much better" and 5 is "Much worse".
2. **"No" is missing in these four columns.** The same codes, years and rows. They hold 1 (yes) or 9 (missing), never 2 (no), and
   no row has more than one yes. In 2023/24 the same providers have ordinary rows too.
3. **`Post-Op Q Allergy` is 1 (yes) in half of the rows with an answer.** RGR in both years, knee and hip.
4. **`Post-Op Q Sucess` is often 2 ("A little better") where the joint score is perfect.** RRJ in both years, knee and hip.
5. **`Knee Replacement Post-Op Q Confidence` runs the other way.** NVC in both years. It is 0 ("All of the time") where the other
   answers are good. The answers fit best if they are the wrong way round on 9 in 100 forms of 2022/23 and 94 in 100 forms of 2023/24. Those from before the operation look sound.
6. **Five columns run the other way, mostly before the operation.** NVC, hip: `Hip Replacement Pre-Op Q` `Sudden Pain`, `Night
   Pain`, `Standing`, `Limping` and `Work`, mostly in the same rows. In 2022/23 the answers from before the operation fit best if they are the wrong way round on 34 to 39 in 100 forms, and those from after it on about 4 in 100. It is strongest at NVC04, NVC15, NVC20 and NVC28, with 74 to 97 in 100. In 2023/24 there is no sign of it: the best fit is 0 in 100. The other seven questions about the hip look sound in both years.

## How to see it

Each line is one filter and one count over all rows of a file, first and repeat operations. In brackets is the share at all
providers that this page does not name. "…" stands for `Knee Replacement` or `Hip Replacement`.

| Point | Keep | Count those where | Knee 2022/23 | Knee 2023/24 | Hip 2022/23 | Hip 2023/24 |
| --- | --- | --- | --- | --- | --- | --- |
| 1, NT3 | `Post-Op Q Sucess` is 5 | `Post-Op Q Wound` is 1 | **50 of 50** (27%) | **73 of 84** (31%) | **28 of 28** (24%) | **59 of 60** (29%) |
| 1, NT4 | `Post-Op Q Sucess` is 5 | `Post-Op Q Wound` is 1 | **4 of 17** (27%) | **42 of 44** (31%) | **2 of 6** (24%) | **22 of 24** (29%) |
| 2, NT3 | all rows | no 2 in the four columns | **909 of 912** (10%) | **1,280 of 1,644** (10%) | **728 of 729** (8%) | **947 of 1,225** (8%) |
| 2, NT4 | all rows | no 2 in the four columns | **116 of 1,148** (10%) | **542 of 895** (10%) | **71 of 909** (8%) | **440 of 711** (8%) |
| 3, RGR | `Post-Op Q Allergy` is 1 or 2 | `Post-Op Q Allergy` is 1 | **109 of 200** (9%) | **97 of 197** (10%) | **112 of 214** (8%) | **106 of 202** (9%) |
| 4, RRJ | `… Post-Op Q Score` is 48 | `Post-Op Q Sucess` is 2 | **48 of 100** (0.1%) | **30 of 106** (0.6%) | **82 of 262** (0.2%) | **74 of 237** (0.2%) |
| 5, NVC | `… Post-Op Q Score` is 40 to 44 | `… Post-Op Q Confidence` is 0 | **41 of 587** (under 0.1%) | **87 of 102** (under 0.1%) |  |  |
| 6, NVC | `… Pre-Op Q Pain` is 0 | the five columns are all 3 or 4 |  |  | **172 of 1,047** (0.1%) | **0 of 220** (under 0.1%) |

## What we did

We leave these columns out for these codes in both years. We use everything else in these rows, and we changed no value. On our
site "much better" goes from 74.3 to 74.6 of 100 for knees and from 85.3 to 86.5 of 100 for hips. The evidence is in our repository, in
`research/results/quality.json` under `faults`.

The page of the 2023/24 release gives 73.5% for knees and 84.8% for hips as "much better". This column gives
73.0% and 83.8% in the record files, and 73.1% and 85.3% without NT3, NT4 and RRJ. If the published figures are
counted from it, points 1 and 4 affect them too.

## Two more things we could not explain

- At RRJ, 20 to 36 rows in each file have a 3 in all twelve columns of the joint score after the operation. At all other providers
  together it is 1 to 4.
- For 2023/24 the files hold more first operations (`Revision Flag` is 0) than the participation file counts second
  questionnaires returned: 17,899 against 16,396 for knees and 14,633 against 13,331 for hips.

[knee 2022/23]: https://files.digital.nhs.uk/B9/38D4D4/Knee%20Replacement%20Provider%202223.csv
[knee 2023/24]: https://files.digital.nhs.uk/9B/B9F725/Knee%20Replacement%20Provider%202324%20upload.csv
[hip 2022/23]: https://files.digital.nhs.uk/51/EE6475/Hip%20Replacement%20Provider%202223.csv
[hip 2023/24]: https://files.digital.nhs.uk/4F/BA90BF/Hip%20Replacement%20Provider%202324%20upload.csv
