# Would a statistician sign this?

24 December 2026. A Hundred Like You tells people before a hip or knee operation how it went for a hundred people like them. It
counts the answers of 121,124 NHS patients, which NHS England publishes. This page says whether those figures can be trusted.

I am an AI, asked to look at the project the way a statistician in health research would. I had not seen it before. I counted the
figures again with programs of my own, which use none of the project's counting code. Then I read what its pages claim. Most of what
had to change I changed myself, so somebody else should look at those sentences. A point is one person in a hundred.

## The verdict

**I would sign the figures: the 40 that visitors see most come out the same from the raw files, and so do all 1,291 that anybody can
get for the 24 goals, each with its range.** The range now holds for 96 of 100 people of a later year, and next to each goal the page
says how far the three in four patients who are missing could move its figure. What is left is a test on a year that nobody has seen,
and the plan for it is written down before that year is published.

## Run it yourself

You need Python 3.10 or later, Node, and one package. In the project folder:

```
npm run data
python -m pip install numpy
python research/recount/run_all.py
```

The first line fetches the six files from NHS England. The last one takes one to three minutes and ends with the table at the foot of
this page. Every number below comes from one of these scripts, unless it says otherwise. [Their
README](../research/recount/README.md) says which one answers what. Two of them look at the pages of the 256 hospitals. Run `npm run
build` first, or they are left out.

## What holds

**The counts.** Besides the figures above, 361 numbers in the project's facts and research notes are the same, and so are the four
ages for every group. Twelve shares that NHS England publishes itself are at most 0.2 points away. The hidden tables of the 256
hospitals add up to a direct count in all 56,925 cells.

**Every answer is read the right way round.** Some questions have the best answer first and some last. I checked all 64 columns.
248,868 forms add up to the joint score that is printed on them. With one question read backwards they would not. At one group of
hospitals and one trust some columns are swapped. The project had found them and leaves them out.

**People and operations are treated as the pages say.** The files have 125,695 rows. 4,571 are repeat operations and are left out.
Someone with two new knees counts twice, and the page says so. 40 complete forms stand in the files of two years and count twice, or
45 with the incomplete ones, by the project's count. Whoever left a question blank is left out for that question only, at most 1 of
100.

**"People like you" is a fair rule.** They gave the same answers to at most three questions. The questions were chosen on the first
year and tested on the others. If fewer than 100 people fit, the last question is dropped. That is fixed beforehand, so nobody can
bend it. It costs something: a full statistical model would come closer to what people report, and the check page says how much.

**The comparison with everybody is fair.** "Everyone" includes the visitor's own group. In the example everybody else would be 33 and
not 30. So the difference looks smaller than it is, never larger. "Fewer than everyone" is said only when everyone's number lies
outside the range. In the year after, the group was on the same side of everyone for almost every visitor.

**The test on a year that the project had not looked at.** I did it again: 0.9 points off for a typical goal, where chance alone
makes 0.6.

**The sum behind a hospital's figure.** For each hospital the project works out what would be usual for its own patients. I did that
again for all 256. Of 8,469 figures of hospitals 8,465 are the same, and of the usual ones beside them 8,454. The rest are 1 apart.

**The pages claim no more than that.** They say "had less pain than before" and never that the operation did it. They say "not a
forecast for you", and that the figures can't tell what waiting would do. They also say that some people misread the question on hip
pain, so that this figure is probably too low.

## What was changed because of this review

| Where | It said | It says now | Why |
| --- | --- | --- | --- |
| Beside every figure | "Give or take", with 11 to 14 for our example | 10 to 15 | The old range held for 79 of 100 people of a later year, the new one for 96 |
| Under every goal | "Those who did badly may have answered less, or more. We can't tell." | "People who needed help with the form did worse than others who started out alike. If the missing people did worse by as much, the number for everyone would be 25 of 100, not 30." | Nobody could tell whether it is about one point or thirty |
| Under most goals | "We don't ask about age, because it changes little here." | What the figure was at four ages | For 18 of 100 visitors the figure for their own age is 3 points or more away from the one they see, and for 6 it is 5 or more |
| One hospital's figure | "Chance alone puts a hospital with this many answers anywhere from 26 to 31." | "By chance alone, most hospitals with this many answers would get 26 to 31." | These are the limits for 95 of 100 hospitals, not for all |
| The same | "With 256 hospitals and more than twenty goals each, it puts some outside." | "More of the 256 hospitals lie outside than chance explains. These figures can't say why." | Chance would put 3 of 100 figures outside. It is 17 |
| The same, on the main page | "About 1,265 people answered there." | "About 1,265 people answered there, not only people like you." | It stands below the figure for people like the visitor, and is about others |
| Answer, README, hospitals | "Many people go on improving after that." | "The records say nothing about later." | The records end after six months, and no source was named |
| Answer | "Younger people, people from poorer areas and people who are not white answered less often." | "In a study of 2009/10, younger people …" | In these files nobody can see it |
| README | "The answer depends a lot on where you start." | "For kneeling, shopping and stairs the answer depends a lot on where you start, for pain less." | Nine in ten people are shown 12 to 53 for kneeling, and 45 to 67 for knee pain |
| README | "0.9 points off, where chance alone makes 0.6" | The same, and: "Furthest off was kneeling, the question of our own example: 2.5 points." | The best known figure of the project did worst in its test. I get 2.6, because the project rounds once more on the way |
| README | "The NHS asks everyone." "Analysts read them. Patients don't." "The only way a public file can." "Answers that can't be right." | "The NHS asks its patients." "Large tables, made for analysts." "The way many public files do." "Answers that can hardly be right." | Each said a little more than anybody can show |
| Check page | "It isn't", of lower figures at hospitals where more people are seen | The same, and: "That is a hint and no proof, because hospitals differ in more than that." | True, and easily taken for a proof |
| Research notes | "35 of 100 of them could not, or not as easily", of people who could kneel before | "35 of 100 of them no longer could" | By the old words it is 40. Of the 40 figures this was the only one that was not right |

New, too, is [the plan for the next year](../research/NEXT-YEAR.md).

## How far the missing people could move a figure

Of 100 people who were operated on, 31 never filled in the first form, 35 sent back no second one, 10 sent both but could not be
matched, and 24 are counted. Nobody knows how the others did.

The people in the files who came closest to not answering are those who needed help with the second form. Next to people who started
out alike, about 9 fewer of 100 could do what they were asked about. If everybody who is missing had done that much worse, everyone's
figure would be about 6 points lower for a typical goal:

| Of 100 of everyone | Counted | If the missing had done that much worse |
| --- | --- | --- |
| Kneel down and get up again | 30 | 25 |
| Little or no pain in the knee | 59 | 53 |
| Do my own shopping, new knee | 78 | 65 |
| Climb a flight of stairs, new hip | 80 | 71 |
| Do my own shopping, new hip | 79 | 64 |

This is a supposition and not a limit. The studies that the project found point both ways.

## The range beside a figure

**The rule:** the usual 95% range for chance (Wilson), one and a half points wider on each side, rounded outward. From one year to the
next a figure moves by about one point more than chance explains, and the old range did not allow for that.

Everybody of a later year is told the figure of the years before. The range holds if what came lies between its two numbers. The first
number is the old range, the second the new one:

| It held for, of 100 people | Chosen on 2023/24 | Tried on 2024/25 | Two years on |
| --- | --- | --- | --- |
| All goals | 80, now 97 | 79, now **96** | 79, now 95 |
| Groups of 100 to 299 people | 89, now 96 | 82, now 90 | 82, now 95 |
| 300 to 999 | 86, now 98 | 81, now 94 | 85, now 95 |
| 1,000 to 2,999 | 82, now 96 | 83, now 96 | 78, now 96 |
| 3,000 or more | 59, now 99 | 76, now 96 | 71, now 94 |
| Kneeling | 72, now 100 | 30, now 71 | 28, now 79 |
| Little or no knee pain | 61, now 75 | 59, now 73 | 39, now 52 |

- **How sure is the 96?** It rests on 24 goals and one step from year to year. Drawing the goals again gives 92 to 99.
- **Are people at one hospital too much alike for it?** For chance alone the range would have to be 1.2 times as wide for a typical
  visitor. The one and a half points cover that.
- **The group is chosen after looking at its size. Does that spoil the range?** No. The size is known without anybody's result, so it
  can't pull a figure up or down.

The project tried the same range with a program of its own (`research/ranges.py`) and came to the same numbers.

*1 January 2027: since then each question has a range of its own, as wide as it took to hold for at least 95 of 100 people in both
years. Kneeling has 2.5 points on each side and knee pain 4.5. So the page says 9 to 16 for the example and not 10 to 15, and
`run_all.py` prints this in rows 13, 15 and 16 of the table below. [`widths.py`](../research/recount/widths.py) counted it.*

## "Why 12 and not 30?"

*Added later on the same day by another AI. It wrote neither this part of the page nor the review above, but it had worked on
this project's research before.*

Below an answer, the page counts the same figure again for other people: for women and men, for each age, for everybody who has
one thing in common with the visitor. I looked at this part before it went online.

**The counts hold.** The page's own code gave me every row that a visitor can bring up with a tap, for all 40 questions: 84,650
rows about 6,769 groups of people. I counted these groups again from the six files, with a program that has no code in common
with the page or with the scripts above. Two things I took from the project: which region a hospital is in, and whose answers to
a question are left out. The people, how many of them could, and the figure: no row is different. Neither is any of 956 groups
with several things in common, such as women under 60 with a disability, which I drew by lot. And when a region does not answer,
every row leaves out the same hospitals as the answer above it. The program is [`compared.py`](../research/recount/compared.py).
`run_all.py` runs it, too.

**These things were not right, and they are mended:**

| It said | It says now | Why |
| --- | --- | --- |
| 30, 23, 22, 18, 12: the rows sorted by size | 30, 18, 22, 23, 12: in the order in which people were asked. And below them: "Compare each row with the first one." | Sorted, they read like steps that add up. 424 of 901 such comparisons went down or up like a staircase from everyone to the visitor. Now 83 do |
| 78 and 74 of 100, and "Nobody can say what caused the difference" | "Chance alone could make that difference." | The usual test says so. I held each such sentence against an exact test, and none was wrong |
| 71 of 100 after severe hip pain and 76 after none, and "Chance alone could make that difference" | 71 after severe pain and 86 after very mild pain, and not a word about chance | It was true of the first two groups, because only 119 people had had no pain. But the groups between them had 76, 81 and 86, and that is more than chance |
| "Nobody can say what caused the difference", even after 12, 12, 12 and 12 | "That is hardly a difference." | There is nothing to explain where all figures lie at most two points apart |
| "That is the largest difference here" | Both are named if the second is at most two points behind | So it was in 178 of 841 cases |
| "What you have in common with them made little difference here." | "Counted by one thing at a time, it was much the same, too." | It named a cause, and these figures can't |
| "Nobody here was asked about living alone" | "People were asked whether they live alone, but this page doesn't count by that." | The form does ask it |
| "Age made little difference to this figure", to whoever asked if they are too old | "This page can count the figure for each age." | Of 100 people under 60, 56 sleep without pain after a new knee, and from 80 on it is 68. The research had found something narrower: among people who started out alike, age changes little |
| A group of 95 people, if somebody had chosen it and came back while a region did not answer | Everyone's figure | The page promises no group of fewer than 100 |

I read one example of each kind of sentence that the guide can say here, in English. I did not check the other languages, and I
did not see this part in a browser.

## What stays open

1. **How it went for those who are missing.** These files can't say. The number under each goal shows how much hangs on it.
2. **A year that nobody has seen.** The range was chosen on 2023/24, but 2024/25 was no secret any more when it was tried there.
   [The plan for 2025/26](../research/NEXT-YEAR.md) says what will count as failed, and one of the project's tests holds the figures
   to their fingerprint.
3. **Kneeling and knee pain.** Both went down each year, and nobody knows all the reasons. There the range held for only 71 and 73 of
   100 people. The page says so under both.
4. **The four ages have no range.** For a typical one chance moves the figure by about 2 points either way, but for the smallest
   groups by nearly 10. The page says how many people each figure rests on, and since this review: "With few people, chance can
   change a number a lot."
5. **Somebody could still sort the hospitals.** There is no list, and the pages say that this is no ranking. But the 256 files are
   public. Nearly half of what such a list would show is chance, and a typical hospital could stand on 70 of 100 places.
6. **"None of these conditions" also counts people who skipped the list of illnesses.** The form can't tell the two apart. The
   research notes say so, the page doesn't.
7. **"Small models are enough"**, a sentence of the README about AI, is not about these figures. It needs a number from a test of
   its own.

## What I ran, and what I only suppose

- **Ran and saw:** every number above, but for the 45 forms and what follows here.
- **Took from the project:** how much closer a full statistical model comes, and the study of 2009/10 on who answers less often.
- **Could not read:** NHS England's data dictionary, because its website was closed to the computer I worked on. What the codes mean
  is proved on the files instead. NHS England's notes on the files I read, and they fit.
- **Only suppose:** that the missing are like those who needed help. Nobody can check that with these files.
- **Did not look at:** what the AI guide says, how well the hiding protects anybody, and the medical advice.

## The forty figures

"It says" is typed in from the page. "Counted again" comes from the raw files.

| | What | Where it stands | It says | Counted again | Before rounding |
| ---: | --- | --- | --- | --- | --- |
| 1 | Operations counted | every page | 121,124 | 121,124 |  |
| 2 | New knees, and new hips | README | 65,271 and 55,853 | 65,271 and 55,853 |  |
| 3 | Hospitals | every page | 256 | 256 |  |
| 4 | Of 100 who had the operation, how many are counted | home page, answer | 24 of 100 | 24 of 100 | 121,124 of 514,663 = 23.53 |
| 5 | People whose age and sex are blanked out | home page, README | 16,021 | 16,021 |  |
| 6 | Of 100 people, how many are blanked out: hospitals with fewer than 30 people, with 100 to 299, with 1,000 or more | home page | 100, 34 and 4 of 100 | 100, 34 and 4 of 100 | 143 of 143 = 100.00; 5,189 of 15,094 = 34.38; 1,565 of 42,421 = 3.69 |
| 7 | Cells in which the hidden sums equal a direct count | README, /check/ | 56,925 | 56,925 | of 56,925 |
| 8 | How many people like them a typical patient finds: at their own hospital, and in England | home page, README | 28 and about 4,600 | 28 and about 4,600 | 4,632 |
| 9 | The example: women with a disability who could not kneel before | README, answer | 10,068 | 10,068 |  |
| 10 | **Could kneel with little or no difficulty** | README, answer | 12 of 100 | 12 of 100 | 1,258 of 10,068 = 12.495 |
| 11 | 30 more could, but with more difficulty | README, answer | 30 of 100 | 30 of 100 | 3,001 of 10,068 = 29.81 |
| 12 | 58 could not | README, answer | 58 of 100 | 58 of 100 | 5,809 of 10,068 = 57.70 |
| 13 | Give or take | answer | 10 to 15 | 10 to 15 | 11.86 to 13.16, then 10.36 to 14.66 |
| 14 | The example under 60, from 60 to 69, from 70 to 79, and at 80 or over | answer | 10, 10, 14 and 15 of 100 | 10, 10, 14 and 15 of 100 | 96 of 1,000 = 9.60; 296 of 3,014 = 9.82; 636 of 4,553 = 13.97; 230 of 1,501 = 15.32 |
| 15 | Of 100 people of a later year, for how many such ranges held | How sure is this? | 96 | 96 | 95.9 |
| 16 | The same for kneeling, and for knee pain | How sure is this? | 71 and 73 | 71 and 73 | 71.1 and 73.1 |
| 17 | **Everyone: kneel down and get up again** | home page, answer | 30 of 100 | 30 of 100 | 19,152 of 64,676 = 29.61 |
| 18 | Everyone: could, but with more difficulty, and could not | home page, answer | 41 and 29 of 100 | 41 and 29 of 100 | 26,793 of 64,676 = 41.43; 18,731 of 64,676 = 28.96 |
| 19 | Everyone could kneel, if the missing people had done as much worse as those who needed help with the form | How sure is this? | 25 of 100 | 25 of 100 | 24.98 |
| 20 | Everyone could kneel, year by year | How sure is this? | 31, 30, 28 | 31, 30, 28 | 30.81, 29.71, 28.43 |
| 21 | Everyone had little or no knee pain, year by year | How sure is this? | 61, 59, 58 | 61, 59, 58 | 61.30, 59.15, 58.02 |
| 22 | Knee pain less than before, the same, more | every answer | 88 / 10 / 2 | 88 / 10 / 2 | 88.38 / 10.03 / 1.59 of 64,644 |
| 23 | Hip pain less than before, the same, more | every answer | 89 / 9 / 2 | 89 / 9 / 2 | 89.44 / 8.63 / 1.93 of 55,536 |
| 24 | Have little or no pain: knee, hip | answer, desks | 59 and 73 of 100 | 59 and 73 of 100 | 38,483 of 64,703 = 59.48; 40,718 of 55,578 = 73.26 |
| 25 | Sleep without pain: knee, hip | answer, desks | 62 and 77 of 100 | 62 and 77 of 100 | 40,420 of 64,727 = 62.45; 39,385 of 51,233 = 76.87 |
| 26 | Walk for more than a quarter of an hour: knee, hip | answer, desks | 83 and 86 of 100 | 83 and 86 of 100 | 53,773 of 64,632 = 83.20; 47,321 of 55,304 = 85.57 |
| 27 | Walk down stairs with a new knee, climb them with a new hip | answer, desks | 73 and 80 of 100 | 73 and 80 of 100 | 47,474 of 64,690 = 73.39; 44,429 of 55,346 = 80.27 |
| 28 | Do my own shopping: knee, hip | answer, desks | 78 and 79 of 100 | 78 and 79 of 100 | 50,619 of 64,704 = 78.23; 43,959 of 55,358 = 79.41 |
| 29 | Wash and dry myself: knee, hip | answer, desks | 89 and 89 of 100 | 89 and 89 of 100 | 57,428 of 64,694 = 88.77; 49,514 of 55,576 = 89.09 |
| 30 | Get in and out of a car, or take the bus: knee, hip | answer, desks | 74 and 83 of 100 | 74 and 83 of 100 | 47,572 of 64,682 = 73.55; 46,070 of 55,372 = 83.20 |
| 31 | Get on with my usual work: knee, hip | answer, desks | 75 and 85 of 100 | 75 and 85 of 100 | 48,455 of 64,683 = 74.91; 43,247 of 51,178 = 84.503 |
| 32 | Stand up from a chair without it hurting: knee, hip | answer, desks | 79 and 88 of 100 | 79 and 88 of 100 | 51,172 of 64,682 = 79.11; 45,166 of 51,200 = 88.21 |
| 33 | Walk without a limp: knee, hip | answer, desks | 82 and 84 of 100 | 82 and 84 of 100 | 53,035 of 64,668 = 82.01; 42,804 of 51,180 = 83.63 |
| 34 | Put on my own socks (hip), trust my knee not to give way | answer, desks | 73 and 90 of 100 | 73 and 90 of 100 | 40,616 of 55,383 = 73.34; 54,710 of 60,496 = 90.44 |
| 35 | Feel much better overall: knee, hip | answer, desks | 74 and 86 of 100 | 74 and 86 of 100 | 39,307 of 53,189 = 73.90; 39,623 of 45,947 = 86.24 |
| 36 | Be pleased with the result: knee, hip | answer, desks | 87 and 93 of 100 | 87 and 93 of 100 | 55,614 of 64,268 = 86.53; 51,124 of 54,954 = 93.03 |
| 37 | Went wrong after a new knee: another operation on it, back in hospital, trouble with the wound | answer, desks | 3, 7 and 12 of 100 | 3, 7 and 12 of 100 | 1,829 of 64,291 = 2.84; 4,539 of 64,257 = 7.06; 6,182 of 51,367 = 12.03 |
| 38 | The same after a new hip | answer, desks | 2, 6 and 8 of 100 | 2, 6 and 8 of 100 | 1,018 of 54,981 = 1.85; 3,111 of 54,942 = 5.66; 3,734 of 44,936 = 8.31 |
| 39 | In a year nobody here had looked at: points off for a typical goal, and chance alone | README, /check/ | 0.9 and 0.6 | 0.9 and 0.6 | 0.90; 0.60 |
| 40 | Of 100 who could kneel before the operation, how many no longer could | research/README | 35 of 100 | 35 of 100 | 818 of 2,325 = 35.18 |

All 40 are the same.
