# Why "people like you"?

**Take one patient and one goal that they answered. In 34 of 100 such cases the number for people like that patient is 10 or more away from everyone's** (knee 39, hip 28). In 17 it is that much higher and in 17 that much lower. In 70 it is 5 or more away, in 7 it is 20 or more. The median distance is 7 (knee 7, hip 7).

The largest differences in a group of at least 1,000: of 100 people with a disability and two or more other health conditions who could not climb a flight of stairs before the operation, 30 could climb a flight of stairs with little or no difficulty afterwards, and of everyone 80 (a group of 1,482). The other way round, of 100 men who could kneel down and get up again with a little difficulty before the operation, 67 could kneel down and get up again with little or no difficulty afterwards, and of everyone 30 (a group of 1,184). The closest: of 100 people who had some trouble getting in and out of a car or using public transport because of the knee before the operation, 74 could get in and out of a car or use public transport with little or no trouble from the knee afterwards, and of everyone 74 (a group of 33,444).

| Goal | Everyone, of 100 | 10 or more away | higher | lower | 20 or more | median | 10 or more, disability not said |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Knee: Kneel down and get up again | 30 | 58 | 22 | 36 | 13 | 11 | 54 |
| Knee: Have little or no pain in the knee | 59 | 20 | 4 | 15 | 0 | 5 | 20 |
| Knee: Sleep without pain | 62 | 45 | 27 | 18 | 9 | 8 | 70 |
| Knee: Wash and dry myself | 89 | 18 | 0 | 18 | 5 | 7 | 10 |
| Knee: Get in and out of a car, or take the bus | 74 | 46 | 20 | 26 | 10 | 8 | 43 |
| Knee: Walk for more than a quarter of an hour | 83 | 39 | 23 | 16 | 9 | 7 | 37 |
| Knee: Stand up from a chair without it hurting | 79 | 30 | 14 | 16 | 2 | 8 | 34 |
| Knee: Walk without a limp | 82 | 21 | 7 | 14 | 0 | 5 | 27 |
| Knee: Get on with my usual work, housework included | 75 | 49 | 27 | 22 | 7 | 9 | 36 |
| Knee: Trust my knee not to give way | 90 | 6 | 0 | 6 | 0 | 5 | 7 |
| Knee: Do my own shopping | 78 | 65 | 42 | 23 | 26 | 12 | 55 |
| Knee: Walk down a flight of stairs | 73 | 63 | 38 | 25 | 14 | 12 | 46 |
| Hip: Have little or no pain in the hip | 73 | 3 | 3 | 0 | 0 | 5 | 1 |
| Hip: Be free of sudden sharp pains | 85 | 15 | 8 | 7 | 0 | 5 | 0 |
| Hip: Sleep without pain | 77 | 32 | 15 | 17 | 0 | 7 | 42 |
| Hip: Wash and dry myself | 89 | 12 | 0 | 12 | 1 | 5 | 15 |
| Hip: Get in and out of a car, or take the bus | 83 | 28 | 11 | 17 | 1 | 9 | 32 |
| Hip: Walk for more than a quarter of an hour | 86 | 30 | 13 | 16 | 8 | 8 | 20 |
| Hip: Stand up from a chair without it hurting | 88 | 4 | 0 | 4 | 0 | 5 | 4 |
| Hip: Walk without a limp | 84 | 10 | 0 | 10 | 0 | 6 | 13 |
| Hip: Get on with my usual work, housework included | 85 | 20 | 8 | 12 | 0 | 7 | 23 |
| Hip: Put on my own socks or tights | 73 | 51 | 29 | 22 | 14 | 12 | 55 |
| Hip: Do my own shopping | 79 | 65 | 41 | 24 | 17 | 14 | 69 |
| Hip: Climb a flight of stairs | 80 | 60 | 39 | 21 | 14 | 12 | 36 |

All columns but the second and the median say for how many of 100 patients who answered that goal.

## How it was counted

- Every first operation in the three years of records that the page uses (2022-23 to 2024-25) with an answer to the goal after it. A patient answers many goals and counts once for each.
- Each patient is a visitor who says on the page what their records hold: how it was before, and whatever else that goal asks. A blank in the records is a skipped question. The group, the share, the range and the rounding are the page's own functions (`shared/count/`).
- The page does not ask the same of every goal. Sex is asked for 1 of 24 goals (`knee-kneel`). The others ask some of disability, anxious or low, other conditions and how long it has been a problem.
- A group needs 100 people to be the one that the page starts with. In 1,785 of 1,415,978 cases too few are alike in everything said, so the page counts a wider group. In 3 of those too few are alike in anything said: the page shows no number for people like them, only everyone's.
- Without the question about disability, 32 of 100 are 10 or more away (knee 37, hip 26).
- Is it chance? Of the 476,963 cases that are 10 or more away, everyone's number is outside the range that the page prints for the group in every one of them.

## What it does not say

- The difference comes more from how well people could do it before than from anything else that the page asks, but not from that alone. In the 23 goals that ask it, the average distance is 7.4 points with that answer alone and 6.9 with everything else and not that one. 20 or more away: 4 of 100 against 2. 10 or more: 26 against 24.
- Everyone's number is not wrong. It is only not about people who started where you did.
- It says nothing about whether the operation was right for anybody. Nobody here was left without one, and it is not a forecast for one person.
- The records hold only people who answered both times. [Trust and limits](TRUST-AND-LIMITS.md) says what else is missing.

## Repeat it

```
npm run data
node research/like-you.mjs
```

This writes this page and [research/results/like-you.json](../research/results/like-you.json), which has more, such as every goal's largest and smallest example. A test counts it all again and compares.
