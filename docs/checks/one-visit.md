# One visit, word for word

What do the agents really send each other? This is one visit to our page on 1 January 2027, at 23:21 in New York,
with the pages of commit 2d8bb131e served from our built folder at their own addresses. A script typed and tapped as
a visitor would. The AIs were the ones that answer every visitor, and the other websites were the real ones.
The words below are copied from the page and from the list that each visitor can open on it, **Who did what**.
We left out the names of the 256 hospitals.

## 1. What the visitor wrote

> My knee won't let me get down to my roses any more. And if I do get down, there's nobody in the house to help me up.

She never wrote "kneel", and never that she lives alone.

## 2. Three agents of our page read it

**The guide** took 1.8 seconds and chose whom to ask:

```
goal_finder({"request":"get down to my roses and get back up without help"})
```

**The goal finder** took 0.8 seconds. It writes no answer. It calls a tool:

```
website_propose_goals({"also":[{"about":"lives alone","quote":"there's nobody in the house to help me up"}],"goals":[{"question":"knee-kneel","quote":"get down to my roses"}],"joint":"knee","unasked":[{"closest":["knee-work"],"quote":"get down to my roses"}]})
```

`knee-kneel` is one of the questions that patients were asked. Code looks whether the visitor really wrote what
stands under `quote`. That "lives alone" is the agent's reading of her words, not her words.

**The listener**, which the page calls its safety check, took 0.5 seconds. It looks only for a call for help, and
answers with one word: `NO`.

## 3. The page counted, without an AI

The visitor tapped three answers about herself: that she cannot kneel down and get up again now, that she has a
disability, and that she is a woman. They stayed on the page. The browser added up the hidden tables of 256 desks
and found 10,068 people like her:

> 12 of 100 people like you could kneel down and get up again with little or no difficulty

## 4. After one yes, two other websites answered

The guide wrote: "You wrote “there's nobody in the house to help me up”. Shall I ask our two other websites? We
send only these words." She tapped **Ask both**.

| | The recovery desk | The evidence desk |
| --- | --- | --- |
| Its address | recovery.like-you.workers.dev | evidence.like-you.workers.dev |
| What went out | What should somebody who lives alone get ready before a new knee? | What helps people kneel after a new knee? |
| What came back | If you live alone, plan the first days early [H04]. Get the house ready before you go in [H03]. Do you have stairs at home? | After a full new knee, kneeling lessons still need a proper test [E02]. One kneeling lesson helped after a partial new knee [E01]. More people could kneel than thought they could [E03]. |
| It took | 0.6 seconds | 0.4 seconds |
| It chose | 2 of its 29 cards | 3 of its 26 cards |

These two websites are ours. Each has its own address, its own agent and its own cards. The page fetched the file that
describes the agent from there, and then the cards that the agent had named.

**Neither got** her three answers or the rest of what she had written.

## 5. The recovery desk had asked back

The page showed its question with two buttons, and said what each would send. "Yes" sent only this:

> There are stairs at home.

This time no AI was needed. What came back:

> Stairs: good leg first going up, operated leg first going down [H08].

## 6. She asked about sunflowers, and another team's agent answered

She typed "When can I plant sunflowers?". The safety check answered `NO`. A card asked "May the guide send this?",
named Sow Clock as somebody else's website that we don't run and haven't checked, and showed the words. She tapped
**Send it**, and this went out:

> When does your catalog say sunflowers can be sown or planted out, counted from the last spring frost, and how many days until the first harvest? In plain sentences, please.

Sow Clock's agent took 2.3 seconds and answered in its own words:

> Sunflowers can be direct-sown between 0 and 2 weeks after the median last spring frost. They typically take 60 to 90 days to reach their first harvest.

It did not get her answers or anything else that she had written. Below its answer the page offers to put the two
together in one plan for the fridge.

## Try it

Open [our page](https://a-hundred.like-you.workers.dev), and tap the first sentence under **You could say**. When the guide
offers it, press **Ask both** (on a phone, tap *Tips for living alone* first). Then open **Who did what**. It won't be the
same to the letter, because an AI answers a little differently each time. On 1 January 2027 a script sent this sentence
three times to a copy of the page with the real AI, and each time the recovery desk asked back about stairs. The safety check
reads only what somebody types, so it is on the list when you write a sentence of your own.

[Other teams' websites](other-teams.md) have asked ours, too, and one of their agents answers on our page.
