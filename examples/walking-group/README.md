# Green Lane Walking Group

A small agentic website that asks another one. Its assistant knows the group's walks. When a
visitor asks about a new hip or knee, it asks
[A Hundred Like You](https://a-hundred.like-you.workers.dev/) how it went for people like them.

The walking group is made up, and the page says so. The site is made with the official toolkit, and
the runtime in it is unchanged. [docs/ASK-US.md](../../docs/ASK-US.md) shows how to add the same to
your own site. If you want to begin with something small, take the [garden club](../garden-club/). This one
is the site that we tried with real models.

## Try it on this computer

You need Node 22.15 or later. Run every command in the project's main folder.

**1. Start A Hundred Like You.** The first command downloads the six data files from NHS England.
Leave the last one running.

```sh
npm run data
npm run build
npm run serve
```

**2. Build and serve the walking group** in a second terminal.

```sh
node examples/build.mjs walking-group
node vendor/skills/agentify-website/scripts/serve_site.mjs examples/walking-group/dist --port 8200 --open-as 127.0.0.1
```

**3. Open http://127.0.0.1:8200/** and scroll down to "Ask us". In "AI model settings", choose your AI
provider and add your key. Then ask:

> Doreen is 74, has a disability and can't kneel any more. She is thinking about a new knee. How
> many women like her can kneel afterwards?

### With a model on this computer

No key is needed if you run a model that speaks the OpenAI protocol. Name its address and the model
when you build:

```sh
node examples/build.mjs walking-group --router http://127.0.0.1:8300/v1 --model qwen3.5-4b
```

### Another copy of A Hundred Like You

`--ask` names the one to ask, for example the real one:

```sh
node examples/build.mjs walking-group --ask https://a-hundred.like-you.workers.dev
```

## Linked site

- **The partner's network** is `https://a-hundred.like-you.workers.dev/people_like`. When you build
  without `--ask`, it is `http://localhost:8100/people_like`, which `npm run serve` serves.
- **Two host names.** Open this site at `127.0.0.1` and A Hundred Like You at `localhost`. To a browser
  these are two different sites, as they would be on the web. Under one host name, the cookie with your
  AI key would reach both.
- **The card.** Before anything is sent, a card names A Hundred Like You and shows the first 140
  characters of the request. "Allow" sends it once. "Always allow" also skips the card for every
  network on that host, until you load the page again. "Decline" sends nothing.
- **What a request contains:** a short form. It has the joint, the question, how things are now, woman or
  man, and whether the person has a disability. The assistant is told to send no names, ages, illnesses,
  places or dates. A model can still get that wrong, and nothing filters it. So read the card.
- **Where it runs.** The partner's agent runs in this browser, with the visitor's own AI. It can use one
  action of A Hundred Like You. That runs in the browser, too, and changes nothing. It fetches public
  tables, and no word of the request goes with that.
- **What it costs.** A call takes more tokens than the card's estimate. docs/ASK-US.md has what we
  measured.
- **The AI provider you choose** gets your messages, the list of walks and what the partner's agent
  works with.

## The files

| File | What it is |
| --- | --- |
| `../build.mjs` | Copies the site and the official runtime into `dist/`, and runs the official build script |
| `site/index.html`, `site/style.css`, `site/script.js` | The page and its list of walks |
| `site/walking_group.hocon` | The assistant. The lines for the partner are marked "Asking A Hundred Like You" |
| `site/agent-manifest.json` | The site's name, its network and the one partner it may ask |
| `site/site-actions.js` | The one action the assistant has here: it reads the walks |
| `site/site.js`, `site/links.json` | From the official template |

The build also writes `walking_group.network.json` and the `bridge/` folder. Other sites that ask this
one get no actions, so its assistant can only tell them where the page is.
