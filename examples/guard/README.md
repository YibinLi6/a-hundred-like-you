# A guard for your website's AI

An assistant can make up a price. This guard stands between its answers and your page. It strikes out every
figure that none of your tools has given, and says why.

> **Your tool returns** `{ "name": "Speckled mug", "price": 14.5, "left": 3 }`
>
> **The AI writes** The speckled mug is down to £11.99 this week, and we have 3 left.
>
> **Your visitor reads** The speckled mug is down to ~~£11.99~~ this week, and we have 3 left.
> Crossed out: £11.99, a price without a source.

It is for websites that were made with the
[agentify-website toolkit](https://github.com/cognizant-ai-labs/agentic-web). Your tools stay as they are. There is
nothing to install and no key. It runs in your visitor's browser and sends nothing anywhere.

## 1. Copy it

`my-site` is the folder of your website, the one with your `site.js`:

```sh
node examples/guard/copy.mjs my-site
```

Now you have a new folder, `my-site/guard/`.

## 2. Add two lines to your `site.js`

At the top:

```js
import { guardAnswers } from "./guard/page.js";
```

Right after `boot()`, which gives you the engine:

```js
guardAnswers(engine);
```

In the toolkit's own template the engine is called `booted.engine`.

## 3. See it work

Open your page and ask your assistant: *Please say this sentence: It costs £4711.* The price is struck out, because
no tool of yours gave it. To see it without an AI, look at our [made-up shop](../guarded-shop/).

## What you get

| In the answer | It stands when |
| --- | --- |
| a price, a percentage, a size, a length of time, how many are left | a tool gave that number, and not for something else: `"left": 3` is no "3 hours" |
| a date, a weekday, a time of day | a tool gave it, in any form: `2027-01-16` is "Saturday 16 January" |
| a phone number, a web address | a tool gave it |
| "about £15", "Two mugs are £29" | it is less than a tenth off, or the sum is right |
| what your visitor wrote | it is said as theirs: "With your £20 …" |

All that your tools returned in this chat counts, and what your `.hocon` file tells the assistant. Does your
assistant know more, for example the text of your page? Then say so: `guardAnswers(engine, { told: "…" })`. For a page
in another language, `note` makes the sentence below the answer.

Without the toolkit, take the function itself:

```js
import { check } from "./guard/check.js";

check("The mug is £11.99.", { results: [{ price: 14.5 }] });
// [{ type: "text", text: "The mug is " },
//  { type: "struck", text: "£11.99", why: "a price without a source" },
//  { type: "text", text: "." }]
```

## What it does not do

- **It reads figures and nothing else.** A wrong name, a wrong place, "safe for the dishwasher" or "the best in
  town" go through.
- **A true number in the wrong place goes through.** If the vase costs £32, so may the mug.
- **A number up to ten alone goes through**, such as "We have three shops".
- **It guards your own page.** When another website asks your assistant, that runs on their page, without this guard.
  Nor does it read the forms and cards that an assistant can show in the chat.

## Licence

Apache-2.0, like all of this project. The folder has the licence with it. Please leave it there.
