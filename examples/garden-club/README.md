# Hollow Lane Garden Club

**[Try it online](https://garden-club.like-you.workers.dev):** tap the question at the top of the page. You need no key.

The smallest website that asks [A Hundred Like You](https://a-hundred.like-you.workers.dev/): seven short
files, and the [agentify-website toolkit](https://github.com/cognizant-ai-labs/agentic-web) as it is. The
club is made up, and its page says so.

Two of its four garden beds are on the ground. So its visitors want to know whether people can kneel after
a new knee. The club can't tell them. A Hundred Like You can, but it doesn't know which bed is free. The
club's assistant puts both into one answer:

> *A visitor:* My mother can't kneel any more and has a disability. How many women like her can kneel after a new knee?
>
> *The club:* About six months after a new knee, 12 of 100 women with a disability who could not kneel down and get up again before the operation could kneel down and get up again with little or no difficulty. [...] Source: A Hundred Like You [...]
>
> Bed 4 is free, and nobody has to kneel there.

## Make it yours

You need Node 22.15 or later. Run every command in the project's main folder, on Windows in Git Bash.
`SKILL_DIR` is the toolkit's folder, `skills/agentify-website`. In this project it is
`vendor/skills/agentify-website`.

```sh
SKILL_DIR=vendor/skills/agentify-website
cp -R examples/garden-club/site my-site
cp -R "$SKILL_DIR/runtime" my-site/runtime
node "$SKILL_DIR/scripts/build_network.mjs" my-site/garden_club.hocon --manifest my-site/agent-manifest.json
node "$SKILL_DIR/scripts/serve_site.mjs" my-site --port 8200 --open-as 127.0.0.1
```

The build warns that there is no "cruse" block. That is meant so: this assistant only writes, and needs no
forms in the chat. Open http://127.0.0.1:8200/, put the key of your AI provider into "AI model settings",
and ask.

To try it with a copy of A Hundred Like You on your own computer, run `npm run data`, `npm run build` and
`npm run serve`. Then the club is at http://localhost:8103/ and asks that copy.

## The files

| File | What it is |
| --- | --- |
| `index.html`, `style.css` | The page. The assistant goes into `#agent-app` |
| `site.js` | Draws the beds, starts the assistant, and asks a ready question when somebody taps it |
| `site-actions.js` | The beds, and the one action that lets the assistant read them |
| `garden_club.hocon` | What the assistant is told, with the lines from [docs/ASK-US.md](../../docs/ASK-US.md) |
| `agent-manifest.json`, `links.json` | The name, the model's address, and the one website it may ask |

The two ready questions stand in `index.html` for visitors, and in `agent-manifest.json` for other agents.

**What comes from us and what is the club's own.** Under "How to work" the first line is the club's, and so
is the last one, which brings in the free beds. The three between them are ours, word for word. We tried the
first two of ours with real models, in the [walking group](../walking-group/). The last of ours and the club's
own have only been tried with a script in place of the model, so see what yours makes of them.

**What only our copy online has.** There the free AI of A Hundred Like You answers, so that nobody needs a key.
What that takes is in [`online/`](online/), and [`build.mjs`](../build.mjs) adds it: the words for a day when the
free AI is used up, and a page for an address where there is nothing. You need none of it.
