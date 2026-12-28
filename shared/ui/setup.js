// The panel that sets up the AI behind the guide: the site's free allowance, a sign-in, a key, a model
// on the visitor's own computer, or none.
//
//   mountSetup(button, { agents, words, tell, rest });
//
// The button shows whether an AI is on and opens the panel. `tell(text)` hears one sentence after a
// change, for the page to show once the panel is closed. `rest(true, { wasAtWork })` switches the site's allowance off
// for a visitor who wants no AI at all, and `rest(false)` on again. A site without it leaves it out.
//
// A key may only reach the company whose name is on the button that saved it. So the forms are built
// once in the life of the page, and nothing that arrives later touches them. No company is chosen
// beforehand. What is saved is read from the form at that moment. And a key that begins like the keys
// of another company is not saved.

import { findsKey } from "../guard/keys.js";
import { AI_BUTTON, ROOM } from "./ai-button.js";
import { el, fill, label } from "./dom.js";
import { tell as read } from "./ears.js";
import { panel } from "./panel.js";
import { ours, spokenNow, t, together } from "./translate.js";

export const SETUP_WORDS = {
  ...AI_BUTTON,
  title: t`Which AI should answer you?`,
  lead: t`You can use this page without an AI, too, by tapping.`,
  now: { none: t`No AI is on. The page matches your words one by one.` },
  free: {
    title: t`Our free AI`,
    about: t`It runs on our account and costs you nothing.`,
    on: t`This one is on now.`,
    silent: t`It gives no answer just now.`,
    empty: t`It is used up for today.`,
    use: t`Use it`,
    back: t`The AI guide is on, with our free allowance.`,
  },
  signIn: {
    title: t`Sign in`,
    about: t`With an account of your own. Nothing to copy, and you can end it there at any time.`,
    use: (name) => t`Sign in with ${name}`,
  },
  key: {
    title: t`Paste a key`,
    about: t`It stays in this browser and goes only to the company you choose.`,
    company: t`Company`,
    key: t`Key`,
    model: t`Model (may stay empty)`,
    choose: t`Choose the company`,
    none: t`No key yet? Choose a company, and a link shows where to get one.`,
    get: (name) => t`Get a key from ${name}`,
    remember: t`Keep it on this computer after I close the page`,
    save: (name) => (name ? t`Save and use it with ${name}` : t`Save and use it`),
    first: t`Please choose the company first. The key goes only there.`,
    broken: t`That does not look like a whole key. Copy it again from the company's page.`,
    other: (owner, chosen) => t`This looks like a key from ${owner}, not from ${chosen}. It was not saved.`,
    foreign: (owner) =>
      t`This looks like a key from ${owner}. The guide can't use that company, so the key was not saved.`,
    which: ({ name, maker, isOpen }) =>
      isOpen
        ? t`Unless you write another model, the guide uses ${name}, an open one by ${maker}.`
        : t`Unless you write another model, the guide uses ${name} by ${maker}.`,
    // Twelve whole visits of tests/live with three small models, December 2026: 144 calls, 153,231 tokens in and 8,815 out.
    visit: t`In our tests a visit took about ${12} calls: the AI read ${13000} tokens and wrote ${700}.`,
    inModel: t`There is a key in the field for the model. Please take it out. Nothing was saved.`,
  },
  local: {
    title: t`A model on this computer`,
    about: t`The AI runs on your computer, so what you type goes to no company. The program has to run already, and allow this page to use it.`,
    program: t`Program`,
    address: t`Address`,
    find: t`Show its models`,
    which: t`Tap the one to use:`,
    none: t`That program has no model yet. Get one there first.`,
    elsewhere: t`All its models run on Ollama's servers and not on your computer, so none is offered here.`,
  },
  stop: t`Stop using it`,
  without: t`Go on without an AI`,
  tapping: t`Go on by tapping`, // where the site's allowance can't be switched off
  resting: t`The AI is off. The page matches your words one by one.`,
  done: ({ name, model }) => t`The AI guide is on: ${ours(name)}, ${model}.`,
  ended: ({ local }) =>
    local ? t`The page no longer uses the AI on this computer.` : t`The key is deleted from this browser.`,
  wait: t`One moment.`,
};

/** What went wrong with the AI and may be put right here, by the codes in shared/agents/errors.js. */
export const FOR_SETTINGS = [
  "key",
  "credit",
  "model",
  "limit",
  "refused",
  "time",
  "local",
  "relay-used-up",
  "relay-busy",
  "relay-unavailable",
  "relay-unreachable",
];

const NOT_LOADED = t`This part could not be loaded. Check your connection, then load the page again.`;

// Ollama lists these with the others, and passes the words on to its own servers: "gemma4:cloud", "gpt-oss:120b-cloud"
// (docs.ollama.com/cloud/models). LM Studio has none: what it lists runs here, or on another computer of the visitor's.
const RUNS_ELSEWHERE = /[:-]cloud$/i;

// Whose keys begin like this. The last ones are not on offer here, but their keys get pasted too.
const BEGINNINGS = [
  ["Otari", "otk_"],
  ["OpenRouter", "sk-or-"],
  ["Anthropic", "sk-ant-"],
  ["OpenAI", "sk-(?:proj|svcacct)-"],
  ["Groq", "gsk_"],
  ["Google AI Studio", "AIza|AQ\\."],
  ["Hugging Face", "hf_"],
  ["xAI", "xai-"],
  ["GitHub", "gh[po]_|github_pat_"],
].map(([name, start]) => ({ name, start: new RegExp(`(?<![A-Za-z0-9])(?:${start})`) }));

/** The name of the company whose keys look like this one, or undefined. */
const ownerOf = (key) => BEGINNINGS.find(({ start }) => start.test(key))?.name;

export function mountSetup(button, { agents, words = {}, tell = () => {}, rest = null }) {
  const say = { ...SETUP_WORDS, ...words };
  const sheet = panel({ name: "setup", title: say.title });
  const now = el("p", { class: "t-lead now" });
  const parts = el("div", { class: "setup-parts" });
  const which = el("span"); // which AI is on, who pays for it, and what this visit has taken from it
  const allowance = el("div"),
    without = el("button", {
      class: "btn line",
      type: "button",
      onClick: () => (rest ? leave({ off: true }) : sheet.close()),
    });
  let coming = Boolean(rest) && !agents.manifest; // it comes with the site's agents, which may still be loading
  fill(sheet.body, el("p", { class: "t-lead" }, say.lead), now, parts);

  /** One way to an AI: its name on the left, what to do on the right. */
  const part = (title, about, ...ways) =>
    el(
      "section",
      { class: "pair rule" },
      el("h3", { class: "t-head" }, title),
      el("div", { class: "stack" }, about && el("p", {}, about), ways),
    );
  const field = (label, control) => el("label", { class: "field" }, el("span", {}, label), control);

  /** Says next to a button what stands in the way. The line may have opened below the edge. */
  function object(status, text) {
    fill(status, text);
    status.scrollIntoView({ block: "nearest" });
  }

  /** Runs something that may fail, and says so next to its button. */
  async function attempt(status, act) {
    fill(status, say.wait);
    try {
      await act();
      fill(status);
    } catch (error) {
      object(status, ours(error.message));
    }
  }

  async function use(setup) {
    const done = await agents.keys.save(setup);
    agents.stop(); // what is under way would go on with the AI before this one
    sheet.close();
    tell(say.done(done));
  }

  /** Ends what is under way, or the AI would be asked once more, and forgets a key. The agents load again, and nobody waits for that. */
  function leaveTheAi() {
    agents.stop();
    if (agents.keys.current) agents.keys.forget();
  }

  /** From now on the site's allowance, or no AI at all. */
  function leave({ off }) {
    const wasAtWork = agents.busy; // before it is stopped
    leaveTheAi();
    rest?.(off, { wasAtWork });
    sheet.close();
    tell(off ? say.resting : say.free.back);
  }

  function byKey(providers, models) {
    const status = el("p", { class: "t-label", role: "status" });
    const instead = el("div", { class: "row" }); // the way on for a key of another company
    const company = el(
      "select",
      { name: "provider" },
      el("option", { value: "" }, say.key.choose),
      providers.map(({ id, name }) => el("option", { value: id }, name)),
    );
    const key = el("input", {
      type: "password",
      name: "key",
      autocomplete: "off",
      spellcheck: "false",
      dataset: { agentCheck: "key" },
    });
    const model = el("input", { type: "text", name: "model", autocomplete: "off", spellcheck: "false" });
    const remember = el("input", { type: "checkbox", name: "remember" });
    const from = el("p"),
      before = el("p"); // what to know before one saves a key
    const save = el("button", { class: "btn", type: "submit", dataset: { agentCheck: "key-save" } });
    let byHand = false; // whether the visitor chose the company. Until then the key may say whose it is

    const chosen = () => providers.find(({ id }) => id === company.value);
    const choose = (name) => {
      company.value = providers.find((provider) => provider.name === name)?.id ?? "";
      show();
    };
    /** Everything that names the company comes from the field, so it can't name another one. */
    function show() {
      const provider = chosen();
      fill(save, say.key.save(provider?.name));
      model.placeholder = provider?.model ?? "";
      fill(
        from,
        provider
          ? [
              el(
                "a",
                { href: provider.keyUrl, target: "_blank", rel: "noopener noreferrer" },
                say.key.get(provider.name),
              ),
              provider.note && [" (", t(provider.note.toLowerCase()), ")"],
            ]
          : say.key.none,
      );
      const usual = models[provider?.model];
      before.hidden = !usual;
      fill(before, usual && together(say.key.which(usual), say.key.visit));
    }
    company.addEventListener("change", () => {
      byHand = company.value !== "";
      show();
    });
    key.addEventListener("input", () => {
      if (!byHand) choose(ownerOf(key.value));
    });

    const form = el(
      "form",
      {
        class: "stack",
        method: "dialog",
        onSubmit(event) {
          event.preventDefault();
          const provider = chosen(),
            owner = ownerOf(key.value);
          fill(instead);
          if (/[^\x21-\x7e]/.test(key.value.trim())) {
            // a space, or a dash that a word processor has changed
            object(status, say.key.broken);
          } else if (owner && owner !== provider?.name) {
            const offered = providers.some(({ name }) => name === owner);
            object(
              status,
              offered && provider
                ? say.key.other(owner, provider.name)
                : offered
                  ? say.key.first
                  : say.key.foreign(owner),
            );
            if (offered)
              fill(
                instead,
                el("button", { class: "btn line", type: "button", onClick: () => useWith(owner) }, say.key.save(owner)),
              ).scrollIntoView({ block: "nearest" });
          } else if (!provider) {
            object(status, say.key.first);
          } else if (findsKey(model.value)) {
            object(status, say.key.inModel);
          } else {
            const setup = { provider: provider.id, key: key.value, model: model.value, remember: remember.checked };
            attempt(status, async () => {
              await use(setup);
              key.value = "";
            });
          }
        },
      },
      el(
        "div",
        { class: "fields" },
        field(say.key.company, company),
        field(say.key.key, key),
        field(say.key.model, model),
      ),
      from,
      before,
      el("label", { class: "tick" }, remember, say.key.remember),
      save,
      status,
      instead,
    );
    form.addEventListener("input", () => {
      fill(status); // it was about what stood there before
      fill(instead);
    });
    /** The visitor has said whose key it is. A model belongs to its company, so that one goes. */
    function useWith(name) {
      model.value = "";
      choose(name);
      save.focus(); // the button that was pressed is going
      form.requestSubmit();
    }
    show();
    return part(say.key.title, say.key.about, form);
  }

  function onComputer(providers) {
    const status = el("p", { class: "t-label", role: "status" });
    const program = el(
      "select",
      { name: "program" },
      providers.map(({ id, name }) => el("option", { value: id }, ours(name))),
    );
    const address = el("input", {
      type: "url",
      name: "address",
      autocomplete: "off",
      spellcheck: "false",
      placeholder: "http://localhost:8080/v1",
    });
    const models = el("div", { class: "choices" });
    const preset = () => {
      address.value = providers.find(({ id }) => id === program.value).address;
    };
    preset();
    program.addEventListener("change", preset);
    // A list belongs to the program that gave it.
    for (const control of [program, address])
      for (const event of ["input", "change"]) control.addEventListener(event, () => fill(models));
    const find = () =>
      attempt(status, async () => {
        const setup = { provider: program.value, address: address.value };
        const listed = await agents.keys.models(setup),
          found = listed.filter((model) => !RUNS_ELSEWHERE.test(model));
        if (setup.provider !== program.value || setup.address !== address.value) return;
        fill(
          models,
          el(
            "p",
            { class: "t-lead" },
            found.length ? say.local.which : listed.length ? say.local.elsewhere : say.local.none,
          ),
          found.map((model) =>
            el("button", { type: "button", onClick: () => attempt(status, () => use({ ...setup, model })) }, model),
          ),
        );
      });
    return part(
      say.local.title,
      say.local.about,
      el("div", { class: "fields wide" }, field(say.local.program, program), field(say.local.address, address)),
      el("button", { class: "btn line", type: "button", onClick: find }, say.local.find),
      status,
      models,
    );
  }

  function bySigningIn(providers) {
    const status = el("p", { class: "t-label", role: "status" });
    const start = { otari: () => agents.keys.connectOtari(), openrouter: () => agents.keys.connectOpenRouter() };
    return part(
      say.signIn.title,
      say.signIn.about,
      el(
        "div",
        { class: "row" },
        providers.map(({ id, name }) =>
          el(
            "button",
            { class: "btn line", type: "button", onClick: () => attempt(status, start[id]) },
            say.signIn.use(name),
          ),
        ),
      ),
      status,
    );
  }

  /** Says which AI is on. Only this changes while the panel is open, and it never touches a form. */
  function state() {
    const { mode, isUsedUp } = agents,
      own = agents.keys.current,
      isFree = !own && (mode === "free" || isUsedUp);
    now.hidden = !own && (mode === "free" || coming); // its own part says so
    fill(
      now,
      own
        ? [
            which,
            el(
              "button",
              {
                class: "words",
                type: "button",
                onClick: () => {
                  leaveTheAi();
                  tell(say.ended(own));
                  state();
                  sheet.title.focus(); // this button is gone
                },
              },
              say.stop,
            ),
          ]
        : say.now.none,
    );
    free.hidden = !coming && !agents.manifest?.llm_router?.publisher_funded;
    fill(about, isFree ? which : say.free.about);
    const isOn = agents.isOut ? say.free.silent : say.free.on;
    const allowed = isUsedUp ? own && say.free.empty : mode === "free" ? isOn : coming && say.wait;
    fill(
      allowance,
      allowed
        ? el("p", { class: "t-label" }, allowed)
        : !isUsedUp &&
            el("button", { class: "btn", type: "button", onClick: () => leave({ off: false }) }, say.free.use),
    );
    fill(without, rest || mode === "none" ? say.without : say.tapping);
    fill(which, own ? say.done(own) : say.free.about);
    if (own || isFree) tellWhich();
  }
  const about = el("p"),
    free = part(say.free.title, null, about, allowance);

  let latest = 0;
  /** Which AI it is, who pays for it and what this visit has taken. How much is left for today comes later, from our relay. */
  async function tellWhich() {
    const mine = (latest += 1);
    for (const left of [false, true]) {
      const said = await agents.aboutTheAi(spokenNow().code, { left, now: true }).catch(() => null);
      if (!said || mine !== latest) return; // what stands there is true, too
      // The words can take more lines than before. What has the focus below them stays in sight.
      const at = document.activeElement,
        { top, bottom } = at.getBoundingClientRect(),
        wasInSight = parts.contains(at) && top >= 0 && bottom <= innerHeight;
      fill(which, said);
      if (wasInSight) at.scrollIntoView({ block: "nearest", behavior: "instant" });
    }
  }

  let building = null;
  /** Builds the forms, once. Before the companies are there, nobody can choose or type anything. */
  function build() {
    if (building) return;
    const wait = el("p", { class: "t-label" }, say.wait);
    fill(parts, wait);
    read(say.wait, () => wait.isConnected);
    building = Promise.all([agents.keys.providers(), import("../agents/which-ai.js")]).then(
      ([providers, { MODELS }]) => {
        const canSignIn = providers.filter(({ signIn }) => signIn);
        fill(
          parts,
          free,
          canSignIn.length > 0 && bySigningIn(canSignIn),
          byKey(
            providers.filter(({ local }) => !local),
            MODELS,
          ),
          onComputer(providers.filter(({ local }) => local)),
          el("section", { class: "rule" }, without),
        );
      },
      () => {
        building = null; // the next opening tries again
        fill(parts, el("p", { class: "t-label" }, NOT_LOADED));
        read(NOT_LOADED);
      },
    );
  }

  const name = () => {
    const { isOut } = agents,
      isThere = isOut || agents.mode !== "none";
    if (coming && !isThere && !agents.off) return; // nobody can tell yet
    fill(button, isOut ? say.out : isThere ? say.on : say.off);
    button.toggleAttribute("data-on", isThere);
  };
  function known() {
    coming = false;
    name();
    state();
  }
  label(button, "data-room", ROOM);
  const open = () => {
    state();
    build();
    sheet.open();
  };
  button.addEventListener("click", open);
  agents.on("change", ({ mode }) => {
    if (mode) known();
    else name();
  });
  agents.on("error", known);
  agents.on("relay", () => {
    name();
    if (sheet.element.open) state();
  });
  agents.on("out", () => {
    name();
    if (sheet.element.open) state();
  });
  agents.on("answered", () => {
    if (sheet.element.open) tellWhich();
  });
  name();
  return { open };
}
