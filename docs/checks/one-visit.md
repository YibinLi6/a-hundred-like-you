# One visit, word for word

What do the agents really send each other? This is one visit to our page on 29 December 2026, at 14:20 in New York.
A script typed and tapped as a visitor would. The AIs were the ones that answer every visitor. Everything
below is copied from the list that each visitor can open on the page, **Who did what**. We left out the names of
the 256 hospitals.

## 1. What the visitor wrote

> I live alone. I want to kneel in my garden again. Is a new knee right for me?

## 2. Two agents of our page read it

**The goal finder** took 2.2 seconds. It writes no answer. It calls a tool:

```
website_propose_goals({"also":[{"about":"lives alone","quote":"I live alone."}],"goals":[{"question":"knee-kneel","quote":"I want to kneel in my garden again."}],"joint":"knee","unasked":[]})
```

`knee-kneel` is one of the questions that patients were asked. Code looks whether the visitor really wrote what
stands under `quote`.

**The listener**, which the page calls its safety check, took 0.4 seconds. It looks only for a call for help, and
answers with one word: `NO`.

## 3. The page counted, without an AI

The visitor tapped three answers about herself: how well she kneels now, that she has a disability, and that she is a woman.
They stayed on the page. For everybody who asks about kneeling, the browser fetches the same nine files, one for each region.
It added up the hidden tables of 256 desks in them and found 10,068 people like her:

> 12 of 100 people like you could kneel down and get up again with little or no difficulty

## 4. After one yes, three other websites answered

The visitor had written "I live alone". So the page showed her two letters and named a third website: "Then CiteGuard,
by another team, checks the studies by number." She tapped **Ask both**.

| | The recovery desk | The evidence desk |
| --- | --- | --- |
| Its address | recovery.like-you.workers.dev | evidence.like-you.workers.dev |
| What went out | What should somebody who lives alone get ready before a new knee? | What helps people kneel after a new knee? |
| What came back | If you live alone, plan the first days early [H04]. Get the house ready before you go in [H03]. Do you have stairs at home? | After a full new knee, kneeling lessons still need a proper test [E02]. One kneeling lesson helped after a partial new knee [E01]. More people could kneel than thought they could [E03]. |
| It took | 0.9 seconds | 1.2 seconds |
| It chose | 2 of its 29 cards | 3 of its 26 cards |

These two websites are ours. Each has its own address, its own agent and its own cards. The page fetched the file that
describes the agent from there, and then the cards that the agent had named.

[CiteGuard](https://citeguard-desk.netlify.app/) is another team's website. It says whether a study has been withdrawn. Our
page asked it without an AI, about the studies behind these cards, one after the other. Six numbers went out,
such as `10.1302/2058-5241.4.180085`, and nothing else. It took 5.7 seconds from her yes until the answer stood on
the page: none of the six has been withdrawn. Since 1 January 2027 the page asks CiteGuard only when somebody taps the link for it.

**None of the three got** her three answers or the rest of what she had written.

## 5. The recovery desk had asked back

The page showed its question with two buttons, and said what each would send. "Yes" sent only this:

> There are stairs at home.

This time no AI was needed. What came back:

> Stairs: good leg first going up, operated leg first going down [H08].

## Try it

Open [our page](https://a-hundred.like-you.workers.dev), and tap the first sentence under **You could say**. When the guide
offers it, press **Ask both** (on a phone, tap *Tips for living alone* first). Then open **Who did what**. It won't be the same to the letter, because an AI answers a little differently each
time. But on 1 January 2027 a script went this way nine times on the live page, eight times as on a computer and once as on a phone,
and each time the recovery desk asked back about stairs. The safety check reads only what somebody types, so it is on the list when you write a sentence of your own.

[Other teams' websites](other-teams.md) have asked ours, too, and one of their agents answers on our page.
