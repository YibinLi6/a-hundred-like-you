# Six things that look wrong in the PROMs record files

NHS England publishes Patient Reported Outcome Measures (PROMs) for hip and knee replacement, one row for each operation. A
Hundred Like You counts from these files how people got on. In six places a column does not seem to hold what the data
dictionary (version 3.4) says. We don't know why. This is about how answers were recorded. **It says nothing about care at these
providers.** We have not sent this to NHS England yet.

The files are the final releases: [knee 2022/23], [knee 2023/24], [knee 2024/25], [hip 2022/23], [hip 2023/24] and [hip
2024/25]. "NT3" means every `Provider Code` that starts with NT3. "…" stands for `Knee Replacement` or `Hip Replacement`.

## What we see

Points 3 and 5 are still there in 2024/25, and point 4 in part. The others are not.

1. **`Post-Op Q Sucess` holds the number of a complication.** NT3 in 2022/23 and 2023/24 and NT4 in 2023/24, knee and hip. It is
   1 if no complication is marked. Otherwise it is 2 for `Post-Op Q Allergy`, 3 for `Post-Op Q Urine`, 4 for
   `Post-Op Q Bleeding` and 5 for `Post-Op Q Wound`. In the dictionary 1 is "Much better" and 5 is "Much worse". *Check:* of the
   rows where `Post-Op Q Sucess` is 5, count those where `Post-Op Q Wound` is 1.
2. **"No" is missing in these four columns.** The same codes, years and rows. They hold 1 (yes) or 9 (missing), never 2 (no),
   and no row has more than one yes. In 2023/24 the same providers have ordinary rows too. *Check:* of all rows, count those
   where there is no 2 in the four columns.
3. **`Post-Op Q Allergy` is 1 (yes) in half of the rows with an answer.** RGR in all three years, knee and hip. *Check:* of the
   rows where `Post-Op Q Allergy` is 1 or 2, count those where `Post-Op Q Allergy` is 1.
4. **`Post-Op Q Sucess` is often 2 ("A little better") where the joint score is perfect.** RRJ, knee and hip, less often in
   2024/25. *Check:* of the rows where `… Post-Op Q Score` is 48, count those where `Post-Op Q Sucess` is 2.
5. **`Knee Replacement Post-Op Q Confidence` runs the other way.** NVC and RCB in all three years. It is 0 ("All of the time")
   where the other answers are good. The answers from NVC fit best if they are the wrong way round on 9 in 100 forms of 2022/23,
   94 in 100 forms of 2023/24 and 92 in 100 forms of 2024/25, and those from RCB on 93 in 100 of 2024/25. *Check:* of the rows
   where `… Post-Op Q Score` is 40 to 44, count those where `… Post-Op Q Confidence` is 0. In 2024/25 it is the same at NVC
   before the operation, on 79 in 100 forms. In the years before, those answers look sound. *Check:* of the rows where
   `… Pre-Op Q Score` is 4 to 10, count those where `… Pre-Op Q Confidence` is 4.
6. **Five columns run the other way, mostly before the operation.** NVC, hip, 2022/23: `… Pre-Op Q` `Sudden Pain`, `Night Pain`,
   `Standing`, `Limping` and `Work`, mostly in the same rows. In 2022/23 the answers from before the operation fit best if they
   are the wrong way round on 34 to 39 in 100 forms, and those from after it on about 4 in 100. It is strongest at NVC04, NVC15,
   NVC20 and NVC28, with 74 to 96 in 100. In 2023/24 and 2024/25 there is no sign of it: the best fit is 1 in 100 at most. The
   other seven questions about the hip look sound in all years. *Check:* of the rows where `… Pre-Op Q Pain` is 0, count those
   where the five columns are all 3 or 4.

These are the counts, over all rows, first and repeat operations. "All others" is the share at all providers that the table does
not name, in all three years.

| Point | Code | File | 2022/23 | 2023/24 | 2024/25 | All others |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | NT3 | knee | 50 of 50 | 73 of 84 | 8 of 57 | 28% |
| 1 | NT3 | hip | 28 of 28 | 59 of 60 | 3 of 13 | 27% |
| 1 | NT4 | knee | 4 of 17 | 42 of 44 | 8 of 28 | 28% |
| 1 | NT4 | hip | 2 of 6 | 22 of 24 | 3 of 14 | 27% |
| 2 | NT3 | knee | 909 of 912 | 1,280 of 1,644 | 4 of 2,475 | 9% |
| 2 | NT3 | hip | 728 of 729 | 947 of 1,225 | 3 of 1,999 | 8% |
| 2 | NT4 | knee | 116 of 1,148 | 542 of 895 | 48 of 1,920 | 9% |
| 2 | NT4 | hip | 71 of 909 | 440 of 711 | 25 of 1,254 | 8% |
| 3 | RGR | knee | 109 of 200 | 97 of 197 | 140 of 299 | 9% |
| 3 | RGR | hip | 112 of 214 | 106 of 202 | 115 of 219 | 9% |
| 4 | RRJ | knee | 48 of 100 | 30 of 106 | 8 of 164 | 0.2% |
| 4 | RRJ | hip | 82 of 262 | 74 of 237 | 11 of 264 | 0.2% |
| 5, after | NVC | knee | 41 of 587 | 87 of 102 | 398 of 468 | under 0.1% |
| 5, after | RCB | knee | 1 of 4 | 1 of 2 | 11 of 14 | under 0.1% |
| 5, before | NVC | knee | 1 of 202 | 0 of 37 | 18 of 118 | 0.4% |
| 6 | NVC | hip | 172 of 1,047 | 0 of 220 | 0 of 926 | under 0.1% |

## What it may change in the published figures

- **The list of outliers.** Points 5 and 6 change the joint score, because it is the sum of the twelve columns. NHS England's
  [data quality tables](https://files.digital.nhs.uk/DE/11C1E1/DQ%20Tables%202425.xlsx) (table 6b) list NVC04, NVC15, NVC20 and
  NVC28 as lower than expected on the Oxford Hip Score in 2022/23. Point 6 is strongest at these four. Their mean gain in the
  file is 11.5 points that year, and 25.3 and 22.8 in the two years after. Elsewhere it is 22.2.
- **The share who feel "much better".** If it is counted from `Post-Op Q Sucess`, points 1 and 4 affect it, most of all for hips
  in 2023/24. The release page says 84.8%. In this column it is 83.8%, and without NT3, NT4 and RRJ 85.3%.

## What else we noticed

- The providers in points 1 to 6 have something in common. In the participation files, exactly as many second questionnaires are
  down as sent as were returned: NT3, RGR and RRJ in all three years, NT4 in 2024/25 and NVC in 2023/24 and 2024/25. In 2022/23
  this is so at five providers of NVC, among them the four of point 6. For RCB none is down as returned in any year, but the
  record files hold 110 rows.
- In 2023/24 the participation file has no operations for NTP and 3,967 second questionnaires returned. The record files have
  none of them.
- 57 rows (33 knees and 24 hips) are in the files of both 2022/23 and 2023/24. Every column is the same, apart from the scores
  that NHS England predicts and an age or sex hidden in one of them. This shows only when numbers are compared as numbers,
  because 2022/23 writes 48.000 where 2023/24 writes 48.
- At RRJ, 20 to 43 rows in each file have a 3 in all twelve columns of the joint score after the operation. At all other
  providers together it is 1 to 6.

## What we did

We leave the columns of points 1 to 6 out for these codes, in all three years. We use everything else in these rows, and we
changed no value. On our site "much better" goes from 73.7 to 73.9 of 100 for knees and from 85.5 to 86.2 of 100 for hips. The
evidence is in [results/quality.json](results/quality.json), under `faults`.

[knee 2022/23]: https://files.digital.nhs.uk/B9/38D4D4/Knee%20Replacement%20Provider%202223.csv
[knee 2023/24]: https://files.digital.nhs.uk/9B/B9F725/Knee%20Replacement%20Provider%202324%20upload.csv
[knee 2024/25]: https://files.digital.nhs.uk/B6/2A97EF/Knee%20Replacement%20Provider%202425.csv
[hip 2022/23]: https://files.digital.nhs.uk/51/EE6475/Hip%20Replacement%20Provider%202223.csv
[hip 2023/24]: https://files.digital.nhs.uk/4F/BA90BF/Hip%20Replacement%20Provider%202324%20upload.csv
[hip 2024/25]: https://files.digital.nhs.uk/C8/A0517C/Hip%20Replacement%20Provider%202425.csv
