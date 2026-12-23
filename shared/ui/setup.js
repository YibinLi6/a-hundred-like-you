// The panel that sets up the AI behind the guide: the site's free allowance, a sign-in, a key, a model
// on the visitor's own computer, or none.
//
//   mountSetup(button, { agents, words, tell, rest });
//
// The button shows whether an AI is on and opens the panel. `tell(text)` hears one sentence after a
// change, for the page to show once the panel is closed. `rest(true)` switches the site's allowance off
// for a visitor who wants no AI at all, and `rest(false)` on again. A site without it leaves it out.
//
// A key may only reach the company whose name is on the button that saved it. So the forms are built
// once in the life of the page, and nothing that arrives later touches them. No company is chosen
// beforehand. What is saved is read from the form at that moment. And a key that begins like the keys
// of another company is not saved.

import { findsKey } from "../guard/keys.js";
import { el, fill } from "./dom.js";
import { panel } from "./panel.js";

export const SETUP_WORDS = {
  off: "Set up the AI\u00A0guide",
  on: "AI\u00A0guide: on",
  title: "Which AI should answer you?",
  lead: "Everything on this page also works by tapping, without an AI.",
  now: {
    own: ({ name, model }) => `On now: ${name}, ${model}.`,
    none: "No AI is on. The page matches your words one by one.",
  },
  free: {
    title: "Our free allowance", about: "We pay for a small number of answers a day, for everyone together.",
    on: "This one is on now.", empty: "It is used up for today.", use: "Use it", back: "The AI guide is on, with our free allowance.",
  },
  signIn: { title: "Sign in", about: "With an account of your own. Nothing to copy, and you can end it there at any time.", use: (name) => `Sign in with ${name}` },
  key: {
    title: "Paste a key", about: "It stays in this browser and goes only to the company you choose.", company: "Company", key: "Key", model: "Model (may stay empty)",
    choose: "Choose the company", none: "No key yet? Choose a company, and a link shows where to get one.", get: (name) => `Get a key from ${name}`,
    remember: "Keep it on this computer after I close the page", save: (name) => (name ? `Save and use it with ${name}` : "Save and use it"),
    first: "Please choose the company first. The key goes only there.",
    broken: "That does not look like a whole key. Copy it again from the company's page.",
    other: (owner, chosen) => `This looks like a key from ${owner}, not from ${chosen}. It was not saved.`,
    foreign: (owner) => `This looks like a key from ${owner}. The guide can't use that company, so the key was not saved.`,
    inModel: "There is a key in the field for the model. Please take it out. Nothing was saved.",
  },
  local: {
    title: "A model on this computer", about: "Nothing leaves your computer. The program has to run already, and allow this page to use it.",
    program: "Program", address: "Address", find: "Show its models", which: "Tap the one to use:", none: "That program has no model yet. Get one there first.",
  },
  stop: "Stop using it",
  without: "Go on without an AI",
  tapping: "Go on by tapping", // where the site's allowance can't be switched off
  resting: "The AI is off. The page matches your words one by one.",
  done: ({ name, model }) => `The AI guide is on: ${name}, ${model}.`,
  ended: ({ local }) => (local ? "The page no longer uses the AI on this computer." : "The key is deleted from this browser."),
  wait: "One moment.",
};

const NOT_LOADED = "This part could not be loaded. Check your connection, then load the page again.";

// Whose keys begin like this. The last ones are not on offer here, but their keys get pasted too.
const BEGINNINGS = [
  ["Otari", "otk_"], ["OpenRouter", "sk-or-"], ["Anthropic", "sk-ant-"], ["OpenAI", "sk-(?:proj|svcacct)-"], ["Groq", "gsk_"], ["Google AI Studio", "AIza|AQ\\."],
  ["Hugging Face", "hf_"], ["xAI", "xai-"], ["GitHub", "gh[po]_|github_pat_"],
].map(([name, start]) => ({ name, start: new RegExp(`(?<![A-Za-z0-9])(?:${start})`) }));

/** The name of the company whose keys look like this one, or undefined. */
const ownerOf = (key) => BEGINNINGS.find(({ start }) => start.test(key))?.name;

export function mountSetup(button, { agents, words = {}, tell = () => {}, rest = null }) {
  const say = { ...SETUP_WORDS, ...words };
  const sheet = panel({ name: "setup", title: say.title });
  const now = el("p", { class: "t-lead now" });
  const parts = el("div", { class: "setup-parts" });
  const allowance = el("div"), without = el("button", { class: "btn line", type: "button", onClick: () => (rest ? leave({ off: true }) : sheet.close()) });
  let usedUp = false; // the site's allowance, as far as we heard today
  let coming = Boolean(rest) && !agents.manifest; // it comes with the site's agents, which may still be loading
  fill(sheet.body, el("p", { class: "t-lead" }, say.lead), now, parts);

  /** One way to an AI: its name on the left, what to do on the right. */
  const part = (title, about, ...ways) => el("section", { class: "pair rule" }, el("h3", { class: "t-head" }, title), el("div", { class: "stack" }, about && el("p", {}, about), ways));
  const field = (label, control) => el("label", { class: "field" }, el("span", {}, label), control);

  /** Says next to a button what stands in the way. The line may have opened below the edge. */
  function object(status, text) {
    status.textContent = text;
    status.scrollIntoView({ block: "nearest" });
  }

  /** Runs something that may fail, and says so next to its button. */
  async function attempt(status, act) {
    status.textContent = say.wait;
    try {
      await act();
      status.textContent = "";
    } catch (error) {
      object(status, error.message);
    }
  }

  async function use(setup) {
    const done = await agents.keys.save(setup);
    sheet.close();
    tell(say.done(done));
  }

  /** From now on the site's allowance, or no AI at all. */
  async function leave({ off }) {
    if (agents.keys.current) await agents.keys.forget();
    rest?.(off);
    sheet.close();
    tell(off ? say.resting : say.free.back);
  }

  function byKey(providers) {
    const status = el("p", { class: "t-label", role: "status" });
    const instead = el("div", { class: "row" }); // the way on for a key of another company
    const company = el("select", { name: "provider" }, el("option", { value: "" }, say.key.choose), providers.map(({ id, name }) => el("option", { value: id }, name)));
    const key = el("input", { type: "password", name: "key", autocomplete: "off", spellcheck: "false", dataset: { agentCheck: "key" } });
    const model = el("input", { type: "text", name: "model", autocomplete: "off", spellcheck: "false" });
    const remember = el("input", { type: "checkbox", name: "remember" });
    const from = el("p");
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
      save.textContent = say.key.save(provider?.name);
      model.placeholder = provider?.model ?? "";
      fill(from, provider
        ? [el("a", { href: provider.keyUrl, target: "_blank", rel: "noopener noreferrer" }, say.key.get(provider.name)), provider.note && ` (${provider.note.toLowerCase()})`]
        : say.key.none);
    }
    company.addEventListener("change", () => {
      byHand = company.value !== "";
      show();
    });
    key.addEventListener("input", () => { if (!byHand) choose(ownerOf(key.value)); });

    const form = el("form", { class: "stack", method: "dialog", onSubmit(event) {
      event.preventDefault();
      const provider = chosen(), owner = ownerOf(key.value);
      fill(instead);
      if (/[^\x21-\x7e]/.test(key.value.trim())) { // a space, or a dash that a word processor has changed
        object(status, say.key.broken);
      } else if (owner && owner !== provider?.name) {
        const offered = providers.some(({ name }) => name === owner);
        object(status, offered && provider ? say.key.other(owner, provider.name) : offered ? say.key.first : say.key.foreign(owner));
        if (offered) fill(instead, el("button", { class: "btn line", type: "button", onClick: () => useWith(owner) }, say.key.save(owner))).scrollIntoView({ block: "nearest" });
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
    } },
      el("div", { class: "fields" }, field(say.key.company, company), field(say.key.key, key), field(say.key.model, model)),
      from, el("label", { class: "tick" }, remember, say.key.remember), save, status, instead);
    form.addEventListener("input", () => {
      status.textContent = ""; // it was about what stood there before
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
    const program = el("select", { name: "program" }, providers.map(({ id, name }) => el("option", { value: id }, name)));
    const address = el("input", { type: "url", name: "address", autocomplete: "off", spellcheck: "false", placeholder: "http://localhost:8080/v1" });
    const models = el("div", { class: "choices" });
    const preset = () => { address.value = providers.find(({ id }) => id === program.value).address; };
    preset();
    program.addEventListener("change", preset);
    // A list belongs to the program that gave it.
    for (const control of [program, address]) for (const event of ["input", "change"]) control.addEventListener(event, () => fill(models));
    const find = () => attempt(status, async () => {
      const setup = { provider: program.value, address: address.value };
      const found = await agents.keys.models(setup);
      if (setup.provider !== program.value || setup.address !== address.value) return;
      fill(models, el("p", { class: "t-lead" }, found.length ? say.local.which : say.local.none),
        found.map((model) => el("button", { type: "button", onClick: () => attempt(status, () => use({ ...setup, model })) }, model)));
    });
    return part(say.local.title, say.local.about,
      el("div", { class: "fields wide" }, field(say.local.program, program), field(say.local.address, address)),
      el("button", { class: "btn line", type: "button", onClick: find }, say.local.find), status, models);
  }

  function bySigningIn(providers) {
    const status = el("p", { class: "t-label", role: "status" });
    const start = { otari: () => agents.keys.connectOtari(), openrouter: () => agents.keys.connectOpenRouter() };
    return part(say.signIn.title, say.signIn.about, el("div", { class: "row" },
      providers.map(({ id, name }) => el("button", { class: "btn line", type: "button", onClick: () => attempt(status, start[id]) }, say.signIn.use(name)))), status);
  }

  /** Says which AI is on. Only this changes while the panel is open, and it never touches a form. */
  function state() {
    const { mode } = agents, own = agents.keys.current;
    now.hidden = !own && (mode === "free" || coming); // its own part says so
    fill(now, own ? say.now.own(own) : say.now[mode],
      own && el("button", { class: "words", type: "button", onClick: async () => {
        await agents.keys.forget();
        tell(say.ended(own));
        state();
        sheet.title.focus(); // this button is gone
      } }, say.stop));
    free.hidden = !rest && !agents.manifest?.llm_router?.publisher_funded;
    const about = usedUp ? say.free.empty : mode === "free" ? say.free.on : coming ? say.wait : "";
    fill(allowance, about ? el("p", { class: "t-label" }, about) : el("button", { class: "btn", type: "button", onClick: () => leave({ off: false }) }, say.free.use));
    without.textContent = rest || mode === "none" ? say.without : say.tapping;
  }
  const free = part(say.free.title, say.free.about, allowance);

  let building = null;
  /** Builds the forms, once. Before the companies are there, nobody can choose or type anything. */
  function build() {
    if (building) return;
    fill(parts, el("p", { class: "t-label", role: "status" }, say.wait));
    building = agents.keys.providers().then((providers) => {
      const canSignIn = providers.filter(({ signIn }) => signIn);
      fill(parts, free, canSignIn.length > 0 && bySigningIn(canSignIn), byKey(providers.filter(({ local }) => !local)), onComputer(providers.filter(({ local }) => local)),
        el("section", { class: "rule" }, without));
    }, () => {
      building = null; // the next opening tries again
      fill(parts, el("p", { class: "t-label", role: "status" }, NOT_LOADED));
    });
  }

  const name = () => {
    const on = agents.mode !== "none";
    button.textContent = on ? say.on : say.off;
    button.toggleAttribute("data-on", on);
  };
  const open = () => {
    state();
    build();
    sheet.open();
  };
  button.addEventListener("click", open);
  agents.on("change", ({ mode }) => {
    name();
    if (!mode) return;
    coming = false;
    state();
  });
  agents.on("error", () => {
    coming = false;
    state();
  });
  agents.on("relay", ({ state: relay }) => {
    usedUp ||= relay === "used-up";
    name();
  });
  name();
  return { open };
}
