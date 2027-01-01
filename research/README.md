# How good are the numbers?

A Hundred Like You tells people how many of a hundred people like them could do something again after a new hip or knee. This
folder tests those figures and shows where they are weak. Everything is counted from records that NHS England publishes. [A few
lines](#run-it-yourself) make it all again, this page included.

## In short

- **We tested the figures twice, the second time on a year that nobody here had looked at.** For a typical goal the page was 0.9
  points off. Chance alone would leave 0.6.
- **The counting is right.** NHS England publishes some of the same figures for 2023/24 and 2024/25. Ours are within 1 point of
  them. An AI that had not seen the project counted the figures again with [programs of its own](recount/), and they were the
  same. One that had worked on this folder did so for "Why 12 and not 30?", where the page counts other people, too: [every row
  was the same](recount/compared.py). [Their review](../review/statistician.md) says what stays open.
- **We put such questions to eight AIs, too.** On their own, they were 9 to 35 points off on average. The page was 1 off. When
  Gemma 4 26B and Granite 4.0 H Micro could ask us, they were 2 to 4 off. [Why not ask a chatbot?](#why-not-ask-a-chatbot)
- **They describe a group, not you.** For pain, knowing how somebody starts out hardly helps to tell how it will go for one
  person.
- **We see 24 of 100 people who had the operation.** At hospitals where we see more, the figures are no lower. But how the
  others did, nobody can tell from these records.
- **Some answers in the records look wrong.** We found six such places, always at particular hospitals. The page leaves all of
  them out.
- **The figures for hip pain, walking and kneeling are probably too low.** Some people seem to have misread a question, and some
  who could kneel never try. The page says so.

## Chosen, tested, tested again, then counted

1. **Chosen on 2022/23.** What the page asks for each goal was chosen on that year alone, by [a fixed rule](#for-statisticians).
2. **Tested on 2023/24.** Everyone operated on in that year got the figure the page would have shown them, counted from 2022/23.
   Then we compared it with what they reported.
3. **Tested again on 2024/25, which nobody here had looked at.** Before we opened the answers of that year, we wrote down the
   test and what would count as a failure. Then we ran it once. [The plan and what came out](unseen-year.md) are in one file.
4. **Counted from all three.** Only then did the new year go into the page. It now counts 121,124 first operations from April
   2022 to March 2025.
5. **To be tested on the next year.** [The plan for 2025/26](NEXT-YEAR.md) is written down already: which figures, which people,
   what will count as failed, and what we change then.

| A typical goal | Counted from | Tested on | Off by | Chance alone | Skill | Full model |
| --- | --- | --- | --- | --- | --- | --- |
| First test | 2022/23 | 2023/24 | 1.2 | 0.7 | 6.5 | 8.4 |
| Second test | 2022/23 and 2023/24 | 2024/25 | 0.9 | 0.6 | 6.0 | 8.3 |

The next section says what these mean. The figures on the page now have had no test of their own, because no year is left. They
should do no worse. Told from both years before it, the figures for 2024/25 were 0.9 points off. Told from one of them it was
1.1. Two things changed after the second test: the page leaves out the answers about the knee giving way at one more NHS trust
(RCB), and for hip pain it now asks how bad the pain is today. [Why](#for-statisticians).

## Goal by goal

Counted from all three years:

- **Everyone**: how many of 100 people could do it afterwards.
- **People like you**: the figure depends on your answers. Nine in ten people are shown one in this range.
- **Better than before**: how many of 100 gave a better answer than before the operation.

From the second test:

- **Off by**: we put people in ten groups by the figure they were shown. This is how far it usually was from what a group
  reported.
- **Skill**: 0 is no better than telling everyone the average. 100 would be perfect foresight. In brackets is the 95% range.
- **Full model**: the skill of the better of two statistical models that see the whole form, age, sex and region.

| A new knee | Everyone | People like you | Better than before | Off by | Skill | Full model |
| --- | --- | --- | --- | --- | --- | --- |
| Kneel down and get up again | 30 | 12 to 53 | 53 | 2.5 | 8.8 (7.3 to 10.0) | 10.2 |
| Have little or no pain in the knee | 59 | 45 to 67 | 88 | 2.4 | 1.6 (1.2 to 2.1) | 4.8 |
| Sleep without pain | 62 | 45 to 84 | 77 | 1.8 | 6.7 (6.1 to 7.3) | 8.5 |
| Wash and dry myself | 89 | 64 to 97 | 59 | 0.7 | 9.4 (8.5 to 10.3) | 11.9 |
| Get in and out of a car, or take the bus | 74 | 49 to 87 | 68 | 0.6 | 7.6 (6.8 to 8.4) | 9.8 |
| Walk for more than a quarter of an hour | 83 | 61 to 94 | 75 | 0.8 | 7.7 (6.7 to 8.6) | 12.3 |
| Stand up from a chair without it hurting | 79 | 63 to 91 | 81 | 1.2 | 5.2 (4.5 to 5.8) | 7.6 |
| Walk without a limp | 82 | 68 to 93 | 87 | 0.6 | 3.8 (3.3 to 4.3) | 6.9 |
| Get on with my usual work, housework included | 75 | 50 to 92 | 84 | 1.1 | 6.3 (5.5 to 7.1) | 9.8 |
| Trust my knee not to give way | 90 | 75 to 97 | 82 | 0.6 | 5.1 (4.5 to 5.7) | 7.4 |
| Do my own shopping | 78 | 36 to 98 | 74 | 0.6 | 19.2 (17.2 to 20.8) | 22.7 |
| Walk down a flight of stairs | 73 | 51 to 91 | 76 | 1.0 | 11.0 (9.9 to 12.1) | 13.8 |

| A new hip | Everyone | People like you | Better than before | Off by | Skill | Full model |
| --- | --- | --- | --- | --- | --- | --- |
| Have little or no pain in the hip | 73 | 64 to 81 | 89 | 1.0 | 1.7 (1.3 to 2.0) | 3.5 |
| Be free of sudden sharp pains | 85 | 75 to 95 | 84 | 1.4 | 2.6 (2.0 to 3.1) | 4.8 |
| Sleep without pain | 77 | 62 to 90 | 89 | 1.2 | 4.0 (3.4 to 4.6) | 5.7 |
| Wash and dry myself | 89 | 74 to 98 | 79 | 0.6 | 5.8 (4.9 to 6.6) | 7.9 |
| Get in and out of a car, or take the bus | 83 | 67 to 95 | 85 | 1.1 | 5.6 (4.8 to 6.4) | 8.1 |
| Walk for more than a quarter of an hour | 86 | 64 to 96 | 81 | 0.5 | 8.6 (7.6 to 9.5) | 11.4 |
| Stand up from a chair without it hurting | 88 | 79 to 96 | 90 | 1.0 | 3.6 (3.0 to 4.3) | 5.3 |
| Walk without a limp | 84 | 70 to 91 | 90 | 0.6 | 3.7 (3.1 to 4.3) | 5.6 |
| Get on with my usual work, housework included | 85 | 67 to 96 | 92 | 0.8 | 5.5 (4.8 to 6.2) | 7.9 |
| Put on my own socks or tights | 73 | 43 to 92 | 80 | 1.5 | 10.9 (9.7 to 12.1) | 12.9 |
| Do my own shopping | 79 | 39 to 98 | 76 | 0.8 | 20.0 (18.4 to 21.4) | 23.5 |
| Climb a flight of stairs | 80 | 42 to 96 | 82 | 0.7 | 15.1 (13.9 to 16.3) | 17.0 |

- Three figures were further off than the rest, all for a new knee: kneeling, pain and sleeping. People did a little worse in
  these in 2024/25 than people who had started out alike before, and not only at a few hospitals.
- For pain, matching hardly helps: skill 1.6 for knees and 1.7 for hips. People who start out alike can end up with very
  different pain.
- It helps even less for the two questions about the result as a whole and for the worries: skill 1.2 at most, in the first
  test. For 8 of the 12 worries nothing people said before the operation helped enough, so everyone gets the same figure.
- A full model does a little better: 8.3 against 6.0 for a typical goal. We keep the simple rule, because each of its answers is
  a count of real people that anyone can check.

## How a figure is made

1. The page starts with everyone who had that joint replaced for the first time and answered the question afterwards.
2. It asks what you can do now, and one or two things about you. Which ones depends on the goal.
3. It keeps the people who gave the same answers, one question at a time. It stops at the last group with at least 100 people,
   and never shows a group under 30. A question you skip is passed over.
4. It says how many of 100 of them could do it. There is no model and there are no weights.

## What people ask

**Did it hurt less than before?** For 88 of 100 people with a new knee it did. For 10 it was the same, and for 2 it was worse.
With a new hip it was 89, 9 and 2. The mistakes we can see make these figures too low, by about 1 point for knees and 3 for
hips. But not all of it is the operation: people have one when the pain is bad, and for some it would have eased anyway.

**Why doesn't it ask my age?** Asking for it would add 0.4 points of skill at most. But for some people it matters. In our
example, a woman with a disability who can't kneel, the page says 12 of 100. For those under 60 it was 10, and for those aged 80
or over 15. So below each answer the page shows what it was at four ages, and nobody has to tell us theirs. Some goals have an
age group that does less well than the figure says. See [what could mislead
you](#what-could-mislead-you-and-what-the-page-does).

**Why not just count my own hospital?** It has too few people like you. The typical patient would find 28 there, and about 4,600
in all of England.

**Do hospitals differ?** A little. For a typical goal, and with chance taken out, two in three hospitals are within about 4
points of what we would expect for their patients. Where you start matters more. It spreads the figures by about 9 points.

**Which hospital is best?** These figures can't say. In a list of hospitals, 49 in 100 of the differences would be chance, and a
typical one could stand on any of 69 places out of 100. The rest is not only care. It is also who answered, how they were asked,
and what we don't know about the patients. So a hospital's own page shows its figure next to the one we would expect for its
patients. It says so when chance alone hardly explains the difference, and it never says better or worse.

## Why not ask a chatbot?

You can, so we tested how good its answer is. We put 96 questions about people operated on in 2024/25 to three AIs that run on
one desktop computer and five in a data centre, and compared their numbers with what these people reported. Then we let Gemma 4
26B and Granite 4.0 H Micro ask us. Our own figures were counted from the two years before.

|  | Off by, on average | More than 10 points off |
| --- | --- | --- |
| The page: people like them | 1.3 | 0 of 100 |
| One figure for everyone | 8.7 | 33 of 100 |
| The eight AIs, on their own | 9.3 to 34.7 | 39 to 92 of 100 |
| Inkling 2 Small, thinking at length first | 9.5 | 45 of 100 |
| Gemma 4 26B, thinking at length first (24 of the 96 questions) | 10.2 | 27 of 100 |
| Qwen3.5 4B, thinking at length first | 13.2 | 54 of 100 |
| Gemma 4 26B, when it asks us | 1.6 | 0 of 100 |
| Granite 4.0 H Micro, when it asks us | 4.4 | 12 of 100 |

For all of them, one published figure for everyone would have been a better answer. Asking us took Gemma 4 26B and Granite 4.0 H
Micro from worse than one published figure for everyone to better than that. In 1 to 3 of 100 visits, depending on the AI, the
visitor got no figure, or another one than ours.

[What we found, in plain words](../docs/WITHOUT-US.md), says more. Both tests, and what we would say for each result, were
written down before: [on its own](ai-alone.md), and [when it asks us](ai-asks-us.md).

## Who is in the records, and who is not

The NHS asks people who get a new hip or knee to fill in the same form twice: before the operation, and at least six months
after it. NHS England publishes the answers without names. We use April 2022 to March 2025 and first replacements only: 65,271
knees and 55,853 hips. That is 24 of 100 first operations. With the repeat operations it looks like this. All but the last two
columns are NHS England's own numbers.

|  | Operated | Filled in the first form | Were sent the second | Sent it back | In the files | Of 100 operated |
| --- | --- | --- | --- | --- | --- | --- |
| 2022/23 | 158,210 | 114,772 | 103,804 | 67,913 | 44,658 | 28 |
| 2023/24 | 173,671 | 120,345 | 95,924 | 45,691 | 33,761 | 19 |
| 2024/25 | 206,074 | 134,378 | 105,462 | 65,254 | 47,276 | 23 |

**What could the other 76 do to a figure?** If none of them could kneel, the 12 of 100 in our example would be 3. If all of them
could, it would be 79. That is arithmetic. This is what the files say:

- **How it went can have kept at most 35 of 100 silent.** Of 100 people operated on, 31 never filled in the first form, before
  the operation. 35 filled it in, but no second one came back. 10 sent back both, but these could not be matched to a hospital
  record. 23 are in the files.
- **Where we see more people, the figures are no lower.** We put the people of our example in four groups, from the hospitals
  with the fewest patients in the files (18 of 100) to those with the most (48 of 100). The figure is 11, 11, 13 and 14.
- **When more or fewer people of the same hospital replied, its figures hardly moved.** For 10 more of 100 who sent the form
  back, the one for kneeling changed by -0.5 points (95% range -1.0 to 0.1).
- **People whose forms came in late did not do worse** than the others. See `late_forms.json`.
- **There is a hint that the others did a little worse.** People who sent the second form back but left out how they rate the
  result did 7.0 (knee) and 7.4 points (hip) worse than people who started out alike. Those who had help with the form did 9.0
  and 9.3 worse.
- **What it could mean:** if everybody we don't see had done as much worse as those who had help, everyone's figure for a
  typical goal would be about 6 points lower. For kneeling it would be 25 of 100, and not 30. That is a supposition and not a
  limit. `who_answers.json` has it for each goal.
- **What others found:** In 2009/10, people under 55, people who were not white, people from the poorest areas and people who
  needed help with the first form sent the second one back less often. ([Hutchings and others, Health and Quality of Life
  Outcomes, 2012](https://pmc.ncbi.nlm.nih.gov/articles/PMC3344679/)) In 19 Dutch hospitals, people who did not answer had had
  more complications. ([Journal of Arthroplasty, 2025](https://pubmed.ncbi.nlm.nih.gov/38969293/)) One British hospital reached
  many of the people who had not answered. They were as satisfied as the others. ([Bone and Joint Open,
  2022](https://pubmed.ncbi.nlm.nih.gov/35357243/))

NHS England publishes 2024/25 as [management
information](https://digital.nhs.uk/data-and-information/publications/statistical/patient-reported-outcome-measures-proms/final-2024-25-data)
and not as an official statistic, because the records were hard to process and few people answer. It says that the figures
should be treated with caution.

## Answers that look wrong

These answers don't fit what the same people say on the rest of the form. We don't know why. **It says nothing about care at
these hospitals.** The page leaves all of them out, in all years. [faults.md](faults.md) describes each one, with a way to see
it for yourself.

| Which answers | Where | What we see |
| --- | --- | --- |
| The knee giving way | One private hospital group (NVC) and one NHS trust (RCB) | Best and worst are swapped after the operation: at the group on some forms of 2022/23 and on nearly all since, at the trust on most forms. |
| Five answers about the hip | One private hospital group (NVC) | Best and worst are swapped on many forms of 2022/23, mostly before the operation. The later years look sound. |
| Feeling much better | Two private hospital groups (NT3, NT4) | On most forms of 2022/23 and 2023/24 the column does not hold this answer. It holds a number for a complication. 2024/25 looks sound. |
| Four things that can go wrong | Two private hospital groups (NT3, NT4) | On the same forms a no was left blank, so nearly everyone who counts as having answered said yes. 2024/25 looks sound. |
| A reaction to a drug | One NHS trust (RGR) | Half the people are down as having had one, about five times as many as elsewhere. |
| Feeling much better | One NHS trust (RRJ) | Many people with a nearly perfect score are down as only a little better, which hardly happens elsewhere. In 2024/25 there are fewer. |

- We searched every answer the page uses, at every hospital in each year, for swapped ends: 42,232 tests. Besides the ones
  above, six stood out. Leaving them out would move no figure by more than 0.9 points.
- At one NHS trust (RRJ) the forms are unusual in another way too. Many forms give the same answer to all twelve questions, and
  the same sets of answers come back again and again. We do not know why. We count them, but we don't compare this trust with
  others.

## What could mislead you, and what the page does

We went through every set of answers a visitor can give. This is what we found, worst first.

**The figures for hip pain and for walking are probably too low.** 40 of 100 people who report severe hip pain after the
operation say elsewhere on the form that they have no pain. They seem to have described the pain they used to have. So the
figure of 73 of 100 is probably 2.2 to 4.0 points too low. Those for walking are 0.8 to 1.3 points too low, because some people
seem to have read "not at all" as no pain at all. *What we do:* The page says so with these figures. The figures stay as
counted.

**More people may be able to kneel than say so.** For 12 of 100 people, kneeling was harder than before they had a new knee, and
72 of 100 of these now say that it is impossible. Some may never have tried, but the form has no box for that. In two studies
people were asked to show it. In one, 81 of 100 could, though only 37 had thought so. In the other it worked with 64 of 100 new
knees, though people had said so of only 32. Many had avoided it because they were unsure or had been told not to. *What we do:*
The page says so with this figure. The figure stays as counted.

**Two figures seem to depend a little on how people were asked.** Some hospitals seem to collect the second form in another way
than most. For "Kneel down and get up again" (knee) and "Have little or no pain in the knee" (knee), people report less there.
At 51 hospitals that changed to that way after 2022/23, these figures fell by 4.5 and 3.9 points more than at the ones that kept
the usual way. That is no proof, because nearly all of them belong to four private groups. Without those forms the figures for
everyone would be 30.2 and 60.7 of 100 instead of 29.6 and 59.5. 2024/25 was a little lower at the other hospitals, too, for
these and for "Sleep without pain" (knee). *What we do:* Nothing on the page, which shows figures only 0.9 to 1.5 points above
those of 2024/25 alone. It is explained here.

**Four figures are only about the knee or hip.** For washing, getting in and out of a car, limping and standing up, the form
asks only about trouble caused by the joint. After a new knee, 89 of 100 people had little or no such trouble washing. Only 79
also had no other problem washing or dressing. *What we do:* The page names the knee or hip, in the question and in the answer.

**People who can already do it may lose it.** Before their knee operation, 2,325 people could kneel down and get up again with
little or no difficulty. Six months later, 35 of 100 of them no longer could. A share on its own hides that. *What we do:* When
someone can already do it, the page says how many people like them still could, and how many could not.

**A better start can get a lower figure.** An answer about today is not used when fewer than 100 people like you gave it. In
"Have little or no pain in the knee" (knee), someone who feels anxious or low and has no other condition is shown 74 of 100 if
they answer "Very mild", and 53 if they answer "No pain". Only 86 people in the records started like that. *What we do:* When an
answer is not used, the page says so under the figure.

**For some goals one age group does less well than the figure says.** The page does not ask for age, because it adds little. But
for seven goals, people aged 80 or over or people under 60 are 4 or more points below the figure. The largest gap is in "Do my
own shopping" (hip): 8 fewer of 100 people aged 80 or over did it than the page would say. *What we do:* The page says so with
each of these figures.

**A close call between two answers can move the figure a lot.** One step on the question about today moves the figure by 6
points or more for half of the people, and by more than 15 for one in ten. *What we do:* Every answer stays one tap away from
the figure, so people can try another one and see the figure move.

**Two figures don't multiply.** After a new knee, 30 of 100 could kneel and 62 slept without pain. 26 could do both, where
multiplying would give 18. Over all pairs of goals the gap is 3 to 13 points. *What we do:* When the page shows two goals, it
says that people who can do one can often do the other.

**A better answer is not always a better start.** The answers about walking mix how far people get with how much it hurts, and
someone who hardly walks may have no pain. In "Walk for more than a quarter of an hour" (hip), someone who has a disability and
has two or more other conditions is shown 86 of 100 if they answer "16 to 30 minutes", and 79 if they answer "More than 30
minutes, or no pain". It also happens in "Have little or no pain in the hip" (hip) and "Stand up from a chair without it
hurting" (hip), where only 119 and 130 people gave the best answer before. *What we do:* Nothing. This is what people reported.

**"None of these conditions" includes people who skipped the list.** The form records a condition only when it is ticked, so a
skipped list looks the same as no condition. At a few hospitals far more people than usual have nothing ticked. *What we do:*
Nothing on the page. It is explained here.

## If one hospital lies

A hospital's table looks like random numbers, so nobody sees which hospital lies. And one is enough. In [an attack on our own
desks](../review/attack.md) one of them made the page say 97 of 100 instead of 36. But the page adds up nine regions that know
nothing of each other, and they differ by little. So it compares each region with all the others first. One whose numbers don't
fit is left out of that question, and the page says which.

**What fits.** Take a region away, and the figure may move by no more than chance explains and 5 points. That holds for every
group of at least 100 people, and for each number that the page shows of it. And no region may have more than twice as many
people in a group as all the others together.

- **No region goes out today.** The 5 points were chosen on 2022/23 and 2023/24: the smallest whole number with which all nine
  stayed in, in each year and in both together. With 2024/25, too, they all stay in, for every question. The closest one uses 83
  of 100 parts of its room, the next one 60. If two regions don't answer, an honest one can go out as well: that was so in 8 of
  1,440 cases.
- **The lie from the attack is noticed.** The page leaves that region out and says 38 of 100.
- **A smaller lie is not.** Somebody who knows the rule can still make the page say 51 of 100 there, or 20. We let a desk in
  each region lie about every group, up and down, as much as the rule lets through:

| By how many points a figure can be moved | One lying desk | Two in two regions |
| --- | --- | --- |
| Half of the visitors, at most | 6.7 | 12.5 |
| 95 of 100 visitors, at most | 8.4 | 15.6 |
| The worst group of 100 people or more | 18.2 | 28.1 |

- **Small groups are less safe.** With fewer than 100 people one desk can move a figure by up to 27 points. The page never
  starts with such a group. It doesn't offer one in which a region breaks the rule.
- **One hospital makes the rule as wide as it is.** The answers from the NHS trust RRJ are unlike all others. Many forms give
  the same answer to all twelve questions, and the same sets of answers come back again and again. We do not know why. With them
  it takes 5 points, and one lying desk can move the figure by up to 7 for half of the visitors. Without them it would be 2 and
  4. We count these patients all the same, because they did answer.
- **It takes several regions.** At least five have to stay. Whoever has fewer can't tell which one is wrong.

## What these figures can't tell you

- **Whether to have the operation.** Everyone in the records had it. How they would be without it is not in there. So "better
  than before" is not the same as "better because of it".
- **What causes what.** People who feel anxious do less well afterwards. That does not mean that feeling better would change the
  knee.
- **How it goes on.** The second form is filled in once, at least six months after the operation.
- **Which kind of operation.** The files don't say whether a knee was replaced in full or in part.
- **Anything about private patients.** Only operations paid for by the NHS are counted, wherever they were done.
- **How many people it was, exactly.** The files count operations. Someone with two new knees can be in them twice.

## For statisticians

**How do you know that nobody here had looked?** You have only our word. What you can check is the order in the history of this
repository. The plan, the script and the result came one after the other, each in a commit of its own. This shows the three:

```sh
git log --reverse --diff-filter=A --format="%ad  %s" -- research/unseen-year.md research/unseen_year.py research/results/unseen_year.json
```

The test keeps the catalogue it was made with, so `unseen_year.py` still gives that result. We tidied the history before the
code became public, and [say what that changed](unseen-year.md#what-happened).

**How hard was the second test?** It asked whether the figures hold for new people in a new year. They were treated at mostly
the same hospitals and filled in the same form. It can't show that they hold in another country, or for those who don't answer.

**Why count three years, and not only the last?** Older years do no harm. Told from both years before it, the figures for
2024/25 were 0.9 points off for a typical goal, and told from 2023/24 alone 1.1. The skill was the same. And a typical figure
then rests on 3,207 people and not on 1,393.

**Did the rule choose everything the page asks?** All but one thing. For hip pain it chose to ask whether somebody feels anxious
or low and whether somebody has a disability. The page also asks how bad the pain is today. On 2022/23 that removes 0.0% of the
error, and our rule wants 0.2%. But people expect to be asked, and the page can then say how many of them had less pain than
before. It does no harm: on 2024/25 the skill is 1.74 with it and 1.70 without. It comes first, because in third place seven of
20 kinds of visitor would get a figure that ignores what they said about today.

**Did the way of asking change?** It seems so. At 118 of 257 hospitals, NHS England's file for 2024/25 has exactly as many
second forms down as sent as came back, which can hardly be a count of what was sent. 39 of 100 forms came from such places, and
11 of 100 in 2022/23. The forms look different, too: 2 of 100 leave a question blank there, and 8 elsewhere. What that seems to
do to two figures is [in the list above](#what-could-mislead-you-and-what-the-page-does). Without these forms no figure for
everyone moves by more than 1.8 points, and our example is 12.7 of 100 instead of 12.5. Without the four private groups at which
nearly all of the change happened it is 12.5. Three figures for everyone would then fall by 2 points or more, because the
patients of these groups start out better.

How each thing was done:

- **Skill** is the Brier skill score against the average of the years that the figures were counted from. Its range comes from
  2,000 draws of whole hospitals.
- **Choosing the questions**: forward selection on 2022/23 with the page's own rule, each person compared with the others and
  never with themselves. A question must remove 0.2% of the error, and there are 3 at most. Age, living alone and earlier
  surgery were candidates too. A second, clean script finds 26 of the 40 orders again. The others differ by 0.5 points of skill
  at most, so we kept ours.
- **Full models**: a logistic regression with a penalty chosen by cross-validation, and gradient boosted trees.
- **Between hospitals**: the Paule-Mandel estimate of the true variance of each hospital's gap from what its matched patients
  would be expected to report, with a Q-profile interval. One hospital has two limits around that expectation, both binomial.
  Inside the one at 95% the page says that the figure is nothing unusual. Outside the one at 99.8% it says that chance alone
  hardly explains the difference.
- **Swapped answers**: for each question, hospital and year we fit the share of forms with the scale turned round. What to
  expect comes from the person's answers about their health in general, or, for the other questions, from the twelve about the
  joint. We count it from 30 on twice the log likelihood ratio.
- **Misread answers**: two signs, described in `misread.py`. The other questions with a general counterpart come out clean,
  within 0.1 points. Kneeling and putting on socks are different. Many people who are well otherwise say they can't do these,
  and nothing suggests that they misread the question.
- **The range on the page** is the 95% Wilson interval, made wider on each side and rounded outwards. It is meant to cover
  chance and the changes from one year to the next. It does not cover who answered. Does the range we state hold in the year
  after? We made it so wide that it did, in the two years that we could try. One for chance alone held for only 79 of 100 people
  in 2024/25, because figures also move from year to year. So for each question ours is as much wider as it took to hold for at
  least 95 of 100 people in 2023/24 and in 2024/25: 1.5 points on each side, and more for eight of the 40 questions. Widest are
  "Have little or no pain in the knee" (knee, 4.5 points), "Get in and out of a car, or take the bus" (knee, 3.5 points) and "Be
  free of sudden sharp pains" (hip, 3.5 points), and kneeling has 2.5. We had seen both years when we chose, so only the next
  one can be a real test.
- **The files**: the twelve answers add up to the published score on every form where all were given. 45 first operations are in
  the files of two years and count twice. Age and sex are hidden for 12 of 100 knees and 15 of 100 hips, where someone could be
  recognised.
- **Also checked, and in order**: Do groups change from one year to the next more than chance allows? Does any answer help in
  one year and harm in another? Are people at one hospital so alike that the range is too narrow? Why 100 people, and not 50 or
  200? Do people who skipped a question distort the wider groups? The answers are in `results/watch_out.json`.

## Run it yourself

You need Python 3.12 and Node. In the project folder:

```
npm run data
python -m pip install -r research/requirements.txt
python research/run_all.py
```

The first line downloads the six files of records from NHS England and checks them. The last takes about four minutes and writes
everything again, this page and [faults.md](faults.md) included. In parts it can run side by side: `run_all.py` says how. Only
two are not made again. `late_forms.json` needs two older files, and `late_forms.py` says where they are. For `languages.json`
run `python research/languages.py`, which asks the Office for National Statistics for Census 2021.

| In `results/` | What it says |
| --- | --- |
| `direct_counts.json` | every table, counted straight from the files, to test the hidden sums against |
| `rule.json` | how the questions were chosen, and the first test |
| `against_model.json` | our rule next to two full statistical models, in the first test |
| `unseen_year.json` | the second test, on the year that nobody here had looked at |
| `years_together.json` | what the page shows now, how the three years differ, and why it counts all of them |
| `ranges.json` | how wide the range beside each figure is, and how often it held in a later year |
| `than_before.json` | better, the same or worse than before the operation, for every goal |
| `age.json` | what age and sex would add |
| `alone.json` | how many people like you one hospital has |
| `like-you.json` | how often the number for people like you is another than everyone's, made by `like-you.mjs` |
| `hospitals.json` | how much hospitals differ once patients are matched |
| `hospital_limits.json` | for each hospital, what is expected for its patients and when a figure is unusual |
| `ai_alone.json` | what AIs say when they are asked such numbers without us, next to what people reported |
| `ai_asks_us.json` | what the same AIs say when they may ask us |
| `way_of_asking.json` | hospitals that seem to collect the second form in another way, and what that does |
| `quality.json` | what is in the records, what is missing, what looks wrong and what was misread |
| `who_answers.json` | what can be said about people who did not answer |
| `late_forms.json` | people whose forms came in late |
| `watch_out.json` | what could mislead a visitor |
| `one_liar.json` | how far one lying hospital could still move a figure, and the rule that keeps it small |
| `languages.json` | which languages people speak in England who speak little or no English |

Each is made by the script of the same name. `hospital_spread.py` makes the two about hospitals. The questions, their order and
what is left out come from `shared/catalogue/catalogue.json`. Change that file, run the last line again, and you see what
follows. The tests are not touched by that. They use the catalogue they were made with, which is kept in `data/`.

`data/ai-alone/` and `data/ai-asks-us/` hold what the AIs were asked, and every answer, word for word. `run_all.py` only counts
them again. To ask another AI, see [ai-alone.md](ai-alone.md#ask-another-ai). `ai_languages.json`, `ai_alarms.json`
and `ai_goodbyes.json` don't come from the records either. They say what our own AI agents heard: see [what the AI adds](../docs/WHAT-THE-AI-ADDS.md).

Also in `data/` are five small files from NHS England. Participation, unchanged, for
[2022/23](https://files.digital.nhs.uk/7C/32DD9D/PartLink%20Hip%20and%20Knee%20Replacements%202223.csv),
[2023/24](https://files.digital.nhs.uk/6F/E5C112/PartLink%20Hip%20and%20Knee%20Replacements%202324%20FOR%20UPLOAD.csv) and
[2024/25](https://files.digital.nhs.uk/9E/5F9FF1/PartLink%20Hip%20and%20Knee%20Replacements%202425.csv). And the key facts, cut
to the rows for England, for
[2023/24](https://files.digital.nhs.uk/AE/1190DB/Key%20Facts%20Hip%20and%20Knee%20Replacements%202324%20upload.csv) and
[2024/25](https://files.digital.nhs.uk/86/45A8BF/Key%20Facts%20Hip%20and%20Knee%20Replacements%202425.csv).

Contains information from NHS England, licensed under the [Open Government Licence
v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).
