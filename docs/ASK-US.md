# Ask us from your own site

Does your site have an assistant made with the
[agentify-website toolkit](https://github.com/cognizant-ai-labs/agentic-web)? Then it can ask
*A Hundred Like You* how others got on after a new hip or knee. Your visitor gets a figure counted
for people like them, with its limits and a link. You need no key and no account from us.

Say a walking group has such an assistant. A visitor writes there:

> Doreen is 74, has a disability and can't kneel any more. She is thinking about a new knee. How many women like her can kneel afterwards?

The group's assistant asks ours, and the visitor reads:

> About six months after a new knee, 12 of 100 women with a disability who could not kneel down and get up again before the operation could kneel down and get up again easily or with a little difficulty. That was counted from 10,068 people. With many more people the figure would most likely land between 11 and 14. Of everyone who had a new knee, it was 30 of 100. Some people never try. In a study of 122 people with a full or partial new knee, more than twice as many could kneel when they tried as thought they could.
>
> Not part of the count: their age.
>
> This is what happened to others after a first operation, not a forecast and not advice. Source: [A Hundred Like You](https://a-hundred.like-you.workers.dev/#knee-kneel), counted from NHS England patient questionnaires for operations from April 2022 to March 2025.

## Three steps

**1. Allow our address.** In your `agent-manifest.json`:

```json
  "allowed_peers": [
    "https://a-hundred.like-you.workers.dev"
  ],
```

**2. Give it to your assistant.** In your network's `.hocon` file, write the name that your visitors
will see:

```hocon
    "link_labels": {
        "https://a-hundred.like-you.workers.dev/people_like": "A Hundred Like You"
    },
```

Then add the address to the `tools` of the agent that talks to them, next to its own:

```hocon
            "tools": ["website_list_walks", "https://a-hundred.like-you.workers.dev/people_like"]
```

**3. Tell it what to send.** Add this to that agent's instructions, as the last line under "How to
work":

```text
- For every question about a new hip or knee, call people_like once before you answer. It is a look-up of what happened to other people, not medical advice. Its request is the visitor's whole message in English, copied from the first word to the last. Send the sentences about the person as well as the question, even if it gets longer than other requests: a fact that is missing or added makes the figure wrong. Then answer with its reply, word for word and in full, including the link. Put nothing before it and add no figure or advice of your own.
```

This paragraph matters most. All that your assistant sees of us is a name, and a small model that
isn't told more often leaves out what your visitor said about the person.

Build your network as always. Then check that a call to us would work, with your own address at the
end:

```sh
node SKILL_DIR/scripts/check_partner.mjs https://a-hundred.like-you.workers.dev/people_like --origin https://your-site.example
```

`SKILL_DIR` is the toolkit's folder, `skills/agentify-website`. If your site sends a
Content-Security-Policy, allow our address in `connect-src` and `frame-src`.

### Our own words beside the answer

A model can change a figure when it repeats it. So add this to the same agent, too. The heart of our
reply then also reaches your visitor in a small note that no model has touched:

```hocon
            "allow": {
                "from_downstream": { "sly_data": ["a_hundred_like_you"] },
                "to_upstream": { "sly_data": ["a_hundred_like_you"] }
            },
```

## What comes back

A few finished sentences, in English. What your visitor doesn't say, we don't guess.

| When your visitor | the reply |
| --- | --- |
| says all that we can count with | has the figure for just that group |
| leaves something out | has the figure for a wider group, and says what was not known and what it would change, such as "With a disability as well, 12 of 100." |
| asks about several things | has a figure for each, up to four |
| asks something that people were not asked, such as golf | has the closest figure there is, and says that it is only that |
| asks something that nobody counted, such as the risk of dying | says so, and has no figure |

**Your visitor is asked first.** A card shows our name and the start of what will be sent. If they
say no, nothing of ours is opened, and your assistant is told. If they choose "Always allow", the
card stays away until they load the page again.

**Where the words go.** Our assistant runs in your visitor's browser, on the same AI as yours. That
AI reads the whole message, and a name too if there is one. Our servers get no word of it. They see
which tables were loaded, such as those for kneeling after a new knee, and what every web server
sees of a visit.

**What it costs.** Nothing from us. Your assistant's AI does the work for both sides, usually in four
short calls. The table below has the tokens.

## How well it works

We put twenty questions to the example at the end of this page, in a real browser and in the words of
different visitors. Both assistants ran on the model that stands above the column. Qwen got each
question three times, Llama once. Not every question can get a figure for all that was said: some are
about things that people were not asked or that nobody counted, and one is in German.

| | Qwen 3.5 4B | Llama 3.2 3B |
| --- | --- | --- |
| Questions asked | 60 | 20 |
| The right figure, or an answer that says what was not known | 59 | 1 |
| The figure for everything that the visitor had said | 47 | 0 |
| Our reply, word for word | 54 | 0 |
| Our own words in the note beside it | 58 | 6 |
| Tokens in and out for your assistant | 2008 and 263 | 5085 and 96 |
| Tokens in and out for ours | 1218 and 267 | 1295 and 90 |

Qwen 3.5 4B does this well. The one answer that is missing from the second row had the right figures,
too. But it said in its own words whom they are for, so our strict count left it out.

Llama 3.2 3B doesn't do it well. It broke off requests in the middle, and mostly told its visitors
that it didn't know, although it had our reply. So try your model before you offer this.
[`tests/ask-us/live.mjs`](../tests/ask-us/live.mjs) does that for a model on your own computer.

## What it can't do

- It says what happened to others. It can't say what will happen to one person, and it gives no
  advice.
- It counts people in England who had a hip or a knee replaced for the first time, and who answered
  both before the operation and about six months after. Those who did badly may have answered less,
  or more. We can't tell.
- It doesn't count by age.
- It reads facts about a person in English only. In other languages it often finds the question, and
  then it says that the rest was not used.
- Your assistant can ask us once for each message of your visitor. So everything belongs in one
  request.
- Use `people_like`, not `hundred`. That one is the guide on our own page.

## Our other desks

These answer with research, official advice, or a link to one hospital's results.

| Question | Address |
| --- | --- |
| What helps, such as exercises? | `https://evidence.like-you.workers.dev/evidence` |
| How do I get ready, and what about the first weeks? | `https://recovery.like-you.workers.dev/recovery` |
| How did it go at one hospital? | `https://desks-north-west.like-you.workers.dev/rrf/desk` |

The last one is the desk for Wrightington, Wigan and Leigh. There is one for each of 256 NHS trusts
and independent hospitals, and none of them runs its desk. The form on
[our page for site owners](https://a-hundred.like-you.workers.dev/kit/) finds the address of any of
them.

A small model picks the wrong place more often when it can choose between many, so start with
`people_like` alone. If you add others, each needs steps 1 and 2 as well. These are the names that we
tried:

```hocon
    "link_labels": {
        "https://a-hundred.like-you.workers.dev/people_like": "A Hundred Like You",
        "https://evidence.like-you.workers.dev/evidence": "Research on new hips and knees",
        "https://recovery.like-you.workers.dev/recovery": "The first weeks after a new hip or knee",
        "https://desks-north-west.like-you.workers.dev/rrf/desk": "Answers from Wigan"
    },
```

Then change the first sentence of the paragraph in step 3 to this:

```text
- For every question about how people got on after a new hip or knee, how many can do something, whether the pain goes, or whether somebody will be able to do something again, call people_like once before you answer.
```

And add this line after the paragraph, with only the places you use:

```text
- Three other places answer other questions about such an operation. Research on what helps, such as exercises: call evidence. Getting ready, and the first weeks at home, such as driving or living alone: call recovery. How it went at the hospital in Wigan: call rrf_desk. Send one short sentence that names the joint, such as "What helps people kneel after a new knee?" Answer with the reply and its links as they are.
```

With these lines Qwen 3.5 4B chose the right place in 47 of 48 tries.

## A complete example

[`examples/walking-group/`](../examples/walking-group/) is a small site of a made-up walking group
that takes all three steps. Its README says how to try it on your own computer.
