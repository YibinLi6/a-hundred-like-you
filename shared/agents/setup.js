// Which AI answers: the visitor's own account with a provider, or a model on their own
// computer. The key stays in this browser tab, or on this computer when the visitor asks
// for that, and is only ever handed to the engine, which sends it to that provider.

import { COMPANIES, companyOf } from "./companies.js";
import { PlainFailure } from "./errors.js";

const ITEM = "hundred-ai";
const REMEMBER = "hundred-ai-remember";

/** What the runtime keeps in this tab while somebody is away to sign in: its PENDING_ITEMs. */
export const SIGNING_IN = ["nsweb-openrouter-pending", "nsweb-otari-pending"];

// Programs that run open models on the visitor's own computer and speak the same protocol.
const ON_THIS_COMPUTER = [
  {
    id: "ollama",
    name: "Ollama on this computer",
    router: "http://localhost:11434/v1",
    help: "https://docs.ollama.com/faq",
  },
  {
    id: "lm-studio",
    name: "LM Studio on this computer",
    router: "http://localhost:1234/v1",
    help: "https://lmstudio.ai/docs/developer/core/server",
  },
  { id: "local", name: "Another program on this computer", router: "", help: "" },
];
// Such programs need no key, but the runtime sends nothing without one.
const NO_KEY = "local";

const idOf = (name) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const isLoopback = (address) => {
  try {
    return ["localhost", "127.0.0.1", "[::1]"].includes(new URL(address).hostname);
  } catch {
    return false;
  }
};

export class Setup {
  #onChange;
  #saved = null;

  constructor(onChange = () => {}) {
    this.#onChange = onChange;
    this.#saved = this.#read();
  }

  // --- What is set up ----------------------------------------------------------------

  /** What answers now, without the key: { provider, name, model, local, remembered }, or null. */
  get current() {
    if (!this.#saved) return null;
    const { provider, name, model, local, remembered } = this.#saved;
    return { provider, name, model, local, remembered };
  }

  /** For the engine only: { key, router, model }, or null. */
  secret() {
    return this.#saved && { key: this.#saved.key, router: this.#saved.router, model: this.#saved.model };
  }

  /**
   * The providers a visitor can choose:
   * [{ id, name, model, keyUrl, note, signIn, local, address }].
   */
  async providers() {
    const [{ OtariConnect }, { OpenRouterConnect }] = await Promise.all([
      import("../runtime/otari-connect.js"),
      import("../runtime/openrouter-connect.js"),
    ]);
    const signIn = {
      [OtariConnect.NAME]: OtariConnect.isAvailable(),
      [OpenRouterConnect.NAME]: OpenRouterConnect.isAvailable(),
    };
    return [
      ...COMPANIES.filter((company) => company.button !== false).map(({ name, model, keyUrl, accessNote }) => ({
        id: idOf(name),
        name,
        model,
        keyUrl,
        note: accessNote || "",
        signIn: signIn[name] === true,
        local: false,
      })),
      ...ON_THIS_COMPUTER.map(({ id, name, router, help }) => ({
        id,
        name,
        model: "",
        keyUrl: help,
        note: "Free, and nothing leaves your computer",
        signIn: false,
        local: true,
        address: router,
      })),
    ];
  }

  /**
   * Sets up an AI. For a provider: { provider, key, model? }. For a model on this computer:
   * { provider, model, address? }. `remember` keeps it on this computer after the tab closes.
   * Returns { provider, name, model } with what was really set up: a key says itself whose it is.
   */
  async save({ provider = "", key = "", model = "", address = "", remember = false }) {
    const computer = ON_THIS_COMPUTER.find((one) => one.id === provider);
    const setup = computer ? this.#onComputer(computer, { model, address }) : this.#withKey({ provider, key, model });
    this.#keep({ ...setup, remembered: remember === true });
    await this.#onChange();
    return this.current;
  }

  #onComputer(computer, { model, address }) {
    const router = String(address || computer.router)
      .trim()
      .replace(/\/+$/, "");
    if (!isLoopback(router))
      throw new PlainFailure(
        "address",
        "Please give the address of a program on this computer, such as http://localhost:11434/v1.",
      );
    if (!String(model).trim())
      throw new PlainFailure("model-name", "Please choose the model, by the name that program uses for it.");
    return {
      provider: computer.id,
      name: computer.name,
      key: NO_KEY,
      router,
      model: String(model).trim(),
      local: true,
    };
  }

  #withKey({ provider, key, model }) {
    const pasted = String(key).trim();
    if (pasted.length < 8 || /\s/.test(pasted))
      throw new PlainFailure(
        "key-form",
        "That does not look like a whole key. Copy it again from the provider's page.",
      );
    const chosen = COMPANIES.find((one) => idOf(one.name) === provider);
    // A key that starts like another provider's goes there, never to the one chosen by mistake.
    const owner = companyOf(pasted) ?? chosen;
    if (!owner) throw new PlainFailure("provider-unknown", "Please choose the provider this key is from.");
    const wanted = owner === chosen ? String(model).trim() : "";
    return {
      provider: idOf(owner.name),
      name: owner.name,
      key: pasted,
      router: owner.router,
      model: wanted || owner.model,
      local: false,
    };
  }

  /** The models a program on this computer offers, by name. */
  async models({ provider = "ollama", address = "" } = {}) {
    const router = String(address || ON_THIS_COMPUTER.find((one) => one.id === provider)?.router || "").replace(
      /\/+$/,
      "",
    );
    if (!isLoopback(router))
      throw new PlainFailure(
        "address",
        "Please give the address of a program on this computer, such as http://localhost:11434/v1.",
      );
    try {
      const reply = await fetch(`${router}/models`, { credentials: "omit", cache: "no-store" });
      return (await reply.json()).data.map((entry) => entry.id);
    } catch (error) {
      throw new PlainFailure("local", undefined, error);
    }
  }

  /** Forgets the key and the choice, here and on this computer. */
  async forget() {
    this.#keep(null);
    try {
      await this.#onChange();
    } catch {
      /* The agents could not load again. The next message tries it once more, and the key is gone all the same. */
    }
  }

  // --- Signing in instead of pasting a key ---------------------------------------------

  /** Leaves for Otari's sign-in page. The visitor comes back to this page signed in. */
  async connectOtari({ region = "us", remember = false } = {}) {
    const { OtariConnect } = await import("../runtime/otari-connect.js");
    await this.#leaveFor(OtariConnect, region, remember);
  }

  /** Leaves for OpenRouter's sign-in page. */
  async connectOpenRouter({ remember = false } = {}) {
    const { OpenRouterConnect } = await import("../runtime/openrouter-connect.js");
    await this.#leaveFor(OpenRouterConnect, OpenRouterConnect.keyLabel("A Hundred Like You"), remember);
  }

  async #leaveFor(connect, detail, remember) {
    if (!connect.isAvailable())
      throw new PlainFailure("sign-in", "Signing in needs this page to be open in its own tab, at its https address.");
    if (remember) sessionStorage.setItem(REMEMBER, "yes");
    await connect.start(detail).catch((error) => {
      throw new PlainFailure(
        "sign-in",
        "The sign-in could not start, because this browser blocks storage for this page.",
        error,
      );
    });
  }

  /**
   * Finishes a sign-in when the visitor has just come back from one. Call it before the
   * engine starts. Returns { ok, message }, or null when there was none.
   */
  async finishSignIn() {
    if (!SIGNING_IN.some((item) => this.#waiting(item))) return null; // hardly any visit comes back from one, so it does not load them
    const { OtariConnect } = await import("../runtime/otari-connect.js");
    const { OpenRouterConnect } = await import("../runtime/openrouter-connect.js");
    const connect = [OpenRouterConnect, OtariConnect].find((one) => this.#waiting(one.PENDING_ITEM));
    if (!connect) return null;
    const result = await connect.finish();
    if (!result) return null;
    const remembered = sessionStorage.getItem(REMEMBER) === "yes";
    sessionStorage.removeItem(REMEMBER);
    if (result.status === "cancelled")
      return { ok: false, message: `The sign-in with ${connect.NAME} was not finished. Nothing was changed.` };
    if (result.status !== "connected")
      return { ok: false, message: `The sign-in with ${connect.NAME} did not work. Please try again, or use a key.` };
    await this.#takeOver(remembered);
    return { ok: true, message: `You are signed in with ${this.#saved.name}. The guide can answer now.` };
  }

  #waiting(item) {
    try {
      return sessionStorage.getItem(item) !== null;
    } catch {
      return false;
    }
  }

  // The runtime stores a new key for good, and on a developer's computer also in a cookie.
  // We keep it our way and clear both.
  async #takeOver(remembered) {
    const { deleteByokProfile, getSelectedByokProfile, saveTabByokSetup } = await import("../runtime/byok.js");
    const profile = getSelectedByokProfile();
    this.#keep({
      provider: idOf(profile.name),
      name: profile.name,
      key: profile.key,
      router: profile.router,
      model: profile.model,
      local: false,
      remembered,
    });
    const { profiles } = deleteByokProfile(profile.id);
    saveTabByokSetup(null);
    if (profiles.length) return;
    localStorage.removeItem("nsweb-byok-profiles-v1");
    document.cookie = "nsweb_byok_profiles_v1=; Path=/; Max-Age=0; SameSite=Lax";
  }

  // --- Keeping it ------------------------------------------------------------------------

  #read() {
    for (const store of ["sessionStorage", "localStorage"]) {
      try {
        const saved = JSON.parse(globalThis[store].getItem(ITEM));
        if (saved?.key && saved.router && saved.model) return saved;
      } catch {
        /* no storage here, or nothing in it */
      }
    }
    return null;
  }

  #keep(setup) {
    this.#saved = setup;
    for (const store of ["sessionStorage", "localStorage"]) {
      try {
        if (setup && (store === "sessionStorage" || setup.remembered))
          globalThis[store].setItem(ITEM, JSON.stringify(setup));
        else globalThis[store].removeItem(ITEM);
      } catch {
        /* without storage the setup lasts until the page is closed */
      }
    }
  }
}
