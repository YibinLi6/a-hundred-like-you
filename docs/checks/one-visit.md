# One visit, word for word

What do the agents really send each other? This is one visit to our page on 2 January 2027 by the clock in London,
which is also the date on the visitor's pages, with the pages of commit d0c8d90fb served from our built folder at their
own addresses. A script typed and tapped as a visitor would. The AIs were the ones that answer every visitor, and the
other websites were the real ones. The words below are copied from the page and from the list that each visitor can
open on it, **Who did what**. We left out the names of the 256 hospitals.

## 1. What the visitor wrote

> My knee won't let me get down to plant my sunflowers any more. And if I do get down, there's nobody in the house to help me up.

She never wrote "kneel", and never that she lives alone.

## 2. Three agents of our page read it

**The guide** took 0.6 seconds and chose whom to ask:

```
goal_finder({"request":"get down to plant sunflowers and help getting up"})
```

**The goal finder** took 1.1 seconds. It writes no answer. It calls a tool:

```
website_propose_goals({"also":[{"about":"lives alone","quote":"there's nobody in the house to help me up"}],"goals":[{"question":"knee-kneel","quote":"get down to plant my sunflowers"}],"joint":"knee","unasked":[{"closest":["knee-work"],"quote":"plant my sunflowers"}]})
```

`knee-kneel` is one of the questions that patients were asked. Code looks whether the visitor really wrote what
stands under `quote`. That "lives alone" is the agent's reading of her words, not her words.

**The listener**, which the page calls its safety check, took 0.4 seconds. It looks only for a call for help, and
answers with one word: `NO`.

## 3. The page counted, without an AI

The visitor tapped three answers about herself: that she cannot kneel down and get up again now, that she has a
disability, and that she is a woman. They stayed on the page. The browser added up the hidden tables of 256 desks
and found 10,068 people like her:

> 12 of 100 people like you could kneel down and get up again with little or no difficulty

## 4. After one yes, three other websites answered

The guide wrote: "You wrote “get down to plant my sunflowers” and “there's nobody in the house to help me up”.
Shall I ask three other websites? We send only these questions." It showed the three questions, each with the website
it was for. She tapped **Ask all three**.

| | The recovery desk | The evidence desk | Sow Clock |
| --- | --- | --- | --- |
| Whose | ours | ours | another team's |
| Its address | recovery.like-you.workers.dev | evidence.like-you.workers.dev | wbavon.github.io/sow-clock |
| What went out | What should somebody who lives alone get ready before a new knee? | What helps people kneel after a new knee? | When can I sow sunflowers, counted from the last spring frost? |
| What came back | If you live alone, plan the first days early [H04]. Get the house ready before you go in [H03]. Do you have stairs at home? | One kneeling lesson helped after a partial new knee [E01]. After a full new knee, kneeling lessons still need a proper test [E02]. More people could kneel than thought they could [E03]. | Sunflowers can be direct-sown 0 to 2 weeks after the median last spring frost. |
| It took | 0.9 seconds | 0.4 seconds | 0.4 seconds |
| It chose | 2 of its 29 cards | 3 of its 26 cards | it answered in its own words |

Each website has its own address and its own agent. The page fetched the file that describes the agent from there
and ran it in the browser. We don't run Sow Clock and haven't checked it.

**None of them got** her three answers or the rest of what she had written.

## 5. The recovery desk had asked back

The page showed its question with two buttons, and said what "Yes" would send. It sent only this:

> There are stairs at home.

This time no AI was needed. What came back:

> Stairs: good leg first going up, operated leg first going down [H08].

## 6. The two put together

Below Sow Clock's answer the page offers **Make my plan for the fridge**. With the operation in February 2027, the row
for January, before it, says "Ask your surgeon about a kneeling lesson. It was tested after a partial new knee, not a
full one." The row for May has both lines: "Doctor says yes? Try to kneel on something soft." and "Within 2 weeks after the
last frost, sow sunflowers." With the operation in March, May says "Within 2 weeks after the last frost, sow sunflowers. It's too
early for you to kneel, so let somebody else do it.", and kneeling stands in June.

## Try it

Open [our page](https://a-hundred.like-you.workers.dev), and tap the first sentence under **You could say**. When the guide
offers it, press **Ask all three** (on a phone, the button reads *Tips for living alone, Ask three other websites*).
Then open **Who did what**. It won't be the same to the letter, because an AI answers a little differently each time.
Before it became the first example, a script sent this sentence ten times to the real AI, and the goal
finder found the kneeling question each time.

[Other teams' websites](other-teams.md) have asked ours, too, and one of their agents answers on our page.
