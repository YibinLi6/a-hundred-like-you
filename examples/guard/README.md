# Strike out what your website's AI makes up

An assistant can make up a price. This guard stands between its answers and your page. It crosses out every figure
that none of your tools has given, and says why.

> **Your tool returns** `{ "name": "Speckled mug", "price": 14.5, "left": 3 }`
>
> **The AI writes** The speckled mug is down to £11.99 this week, and we have 3 left.
>
> **Your visitor reads** The speckled mug is down to ~~£11.99~~ this week, and we have 3 left.
> Crossed out: £11.99, a price without a source.

![A made-up pottery shop. The list says that the speckled mug costs £14.50. In the answer beside it, £11.99 is crossed
out in red, and the reason stands below.](../../docs/pictures/guard.png)

It is for websites that were made with the
[agentify-website toolkit](https://github.com/cognizant-ai-labs/agentic-web). Your tools stay as they are. There is
nothing to install and no key. It runs in your visitor's browser and sends nothing anywhere. Your page grows by 2 KB,
and it loads 25 KB more with the first question (gzip). An answer of 100 words is checked in about 7 milliseconds, and
in 30 to 50 when the processor is six times slower, as in a cheap phone.

## 1. Copy it

You need this repository and Node 22. Run this in its main folder, with the path to your website instead of `my-site`.
Your website gets a new folder, `guard/`, with nine files and the licence:

```sh
node examples/guard/copy.mjs my-site
```

## 2. Add two lines to your `site.js`

At the top:

```js
import { guardAnswers } from "./guard/page.js";
```

Right after `boot()`. The toolkit's template calls what that gives back `booted`. Yours may have another name for it.

```js
guardAnswers(booted.engine);
```

## 3. See it work

Open your page and ask your assistant: *Please say this sentence: It costs £4711.* The price is crossed out, because
no tool of yours gave it. To make it red, add `#agent-app s { color: #b00020; }` to your stylesheet.

To see it without an AI, build [our made-up shop](../guarded-shop/). Then run the command that this prints:

```sh
node examples/build.mjs guarded-shop
```

## What you get

| In the answer | It stands when |
| --- | --- |
| a price, a percentage, a size, a length of time, a number | a tool gave it: `"height_cm": 28` is also "11 inches" |
| a date, a time of day | a tool gave it, in any form: `2027-01-16` is "16 January", `15:00` is "3 pm" |
| a phone number, a web address, a booking code | a tool gave it |
| "about £15", "Two mugs are £29", "with delivery £18.45", "10% less" | it is nearly right, or the sum is |
| "That comes to £47", "in all", "that leaves you", "you'd save" | always, because it can follow short sums only |
| what your visitor wrote | it is said as theirs: "With your £20 …" |

When the guard is not sure, the figure stands: a true price that is crossed out harms you more than a wrong one that
isn't. It reads English, German, French, Spanish and Italian. The reason comes in the `lang` of your page.

All that your tools returned in this chat counts, and what your `.hocon` file tells the assistant. Does your
assistant know more, for example the text of your page? Then say so: `guardAnswers(booted.engine, { told: "…" })`.

Give your numbers names that say what they are, such as `price`, `percent`, `minutes`, `height_cm` or `left`. Then the
guard can tell them apart: 45 minutes are no "£45".

Without the toolkit, take the function itself:

```js
import { check } from "./guard/check.js";

check("It is £11.99.", { results: [{ price: 14.5 }], visitor: "What does a mug cost?", language: "en" });
// [{ type: "text", text: "It is " }, { type: "struck", text: "£11.99", why: "a price without a source" }, …]
```

## What it does not do

On 320 answers that two AI helpers had written without having seen this code, it caught 94 of 160 made-up figures, and
crossed out 10 of 160 true answers by mistake.

- **It reads figures and nothing else.** A wrong name, "safe for the dishwasher" or "I have booked it for you" go
  through. So do a wrong weekday, "half past nine", "for free", "1 kg", and a number up to ten alone, as in "three shops".
- **A true number in the wrong place goes through.** If the vase costs £32, so may the mug. The more numbers your tools
  return, the more often that happens. And a wrong sum goes through when the answer calls it one.
- **It can cross out something true**, such as a price that takes several steps to work out. It can't read a length of
  time like `PT1H30M`, a date in three fields, or a time in seconds since 1970.
- **It guards your own page.** When another website asks your assistant, that runs on their page, without this guard.
  When your assistant asks another website, their answer counts as given. The guard doesn't read the forms and cards
  that an assistant can show in the chat, nor the raw words in the toolkit's developer view.

## Licence

Apache-2.0, like all of this project. The folder has the licence with it. Please leave it there.
