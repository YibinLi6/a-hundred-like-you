// Which AI answers, and where the key for it may lie: in this tab, on this computer if the
// visitor wants that, and nowhere else.

import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { load } from "./helpers/source.mjs";

class Store {
  #items = new Map();
  getItem(name) {
    return this.#items.get(name) ?? null;
  }
  setItem(name, value) {
    this.#items.set(name, String(value));
  }
  removeItem(name) {
    this.#items.delete(name);
  }
  get text() {
    return JSON.stringify([...this.#items]);
  }
}
const store = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
beforeEach(() => {
  store("sessionStorage", new Store());
  store("localStorage", new Store());
});

const { Setup, SIGNING_IN } = await load("shared/agents/setup.js");
const { COMPANIES, companyOf } = await load("shared/agents/companies.js");
const runtime = (name) => load(`vendor/skills/agentify-website/runtime/${name}`);
const KEY = "sk-or-v1-0000000000000000000000000000"; // an OpenRouter key by its start

test("a key stays in this tab, or on this computer when the visitor wants that", async () => {
  const setup = new Setup();
  assert.equal(setup.current, null);
  const saved = await setup.save({ provider: "openrouter", key: KEY });
  assert.equal(saved.name, "OpenRouter");
  assert.ok(sessionStorage.text.includes(KEY) && !localStorage.text.includes(KEY));
  assert.equal(new Setup().current.name, "OpenRouter", "the same tab after a reload");

  await setup.save({ provider: "openrouter", key: KEY, remember: true });
  assert.ok(localStorage.text.includes(KEY));
  store("sessionStorage", new Store());
  assert.equal(new Setup().current.remembered, true, "another tab");

  await setup.save({ provider: "openrouter", key: KEY });
  assert.ok(!localStorage.text.includes(KEY), "no longer wanted there");
  await setup.forget();
  assert.ok(!`${sessionStorage.text}${localStorage.text}`.includes(KEY));
  assert.deepEqual([setup.current, setup.secret()], [null, null]);
});

test("a key goes also while the page can't load its agents again", async () => {
  const setup = new Setup(async () => {
    if (!setup.current) throw new Error("There is no line.");
  });
  await setup.save({ provider: "openrouter", key: KEY });
  await setup.forget();
  assert.equal(setup.current, null);
});

test("what the page may show never holds the key", async () => {
  const setup = new Setup();
  const shown = [await setup.save({ provider: "openrouter", key: KEY }), setup.current, await setup.providers()];
  assert.ok(!JSON.stringify(shown).includes(KEY));
  assert.equal(setup.secret().key, KEY, "only the engine gets it");
});

test("a key goes to the company it is from, whatever was chosen", async () => {
  const setup = new Setup();
  const { name } = await setup.save({ provider: "groq", key: KEY, model: "llama-3.3-70b" });
  assert.equal(name, "OpenRouter");
  assert.match(setup.secret().router, /^https:\/\/openrouter\.ai\//);
  assert.notEqual(setup.secret().model, "llama-3.3-70b", "that model belongs to the other one");
});

test("the companies are those of the official runtime, and a key belongs to the same one there and here", async () => {
  const { API_KEY_PROVIDERS, providerForApiKey } = await runtime("ui.js");
  assert.deepEqual(COMPANIES, API_KEY_PROVIDERS);
  for (const start of ["", "sk-", "hf_", ...COMPANIES.flatMap(({ keyPrefixes }) => keyPrefixes)])
    assert.equal(companyOf(`${start}0123456789`)?.name, providerForApiKey(`${start}0123456789`)?.name, start);
});

test("half a key, or one nobody knows, is refused with a sentence that says what to do", async () => {
  const setup = new Setup();
  for (const [input, code] of [
    [{ provider: "openrouter", key: "sk" }, "key-form"],
    [{ provider: "openrouter", key: "two words here" }, "key-form"],
    [{ key: "0123456789abcdef" }, "provider-unknown"],
    [{ provider: "ollama", model: "" }, "model-name"],
    [{ provider: "ollama", model: "llama3.2", address: "https://ollama.example/v1" }, "address"],
  ])
    await assert.rejects(
      setup.save(input),
      (error) => error.code === code && /^(?:Please|That) .+\.$/.test(error.message),
      code,
    );
  assert.equal(setup.current, null, "nothing was kept");
});

test("whoever comes back from a sign-in is noticed, and nobody else loads what it needs", async () => {
  const [{ OpenRouterConnect }, { OtariConnect }] = await Promise.all([
    runtime("openrouter-connect.js"),
    runtime("otari-connect.js"),
  ]);
  assert.deepEqual(
    SIGNING_IN,
    [OpenRouterConnect, OtariConnect].map((one) => one.PENDING_ITEM),
    "the runtime has other names now",
  );
  assert.equal(await new Setup().finishSignIn(), null);
});

test("a model on this computer needs an address there and no key", async () => {
  let changes = 0;
  const setup = new Setup(() => {
    changes += 1;
  });
  const { local, name } = await setup.save({ provider: "ollama", model: "llama3.2" });
  assert.deepEqual([local, name, changes], [true, "Ollama on this computer", 1]);
  assert.equal(setup.secret().router, "http://localhost:11434/v1");
  await assert.rejects(setup.models({ address: "https://elsewhere.example/v1" }), (error) => error.code === "address");
});

test("a browser without storage keeps the choice until the page is closed", async () => {
  const blocked = () => {
    throw new Error("storage is blocked");
  };
  for (const name of ["sessionStorage", "localStorage"])
    store(name, { getItem: blocked, setItem: blocked, removeItem: blocked });
  const setup = new Setup();
  await setup.save({ provider: "openrouter", key: KEY });
  assert.equal(setup.current.name, "OpenRouter");
});
