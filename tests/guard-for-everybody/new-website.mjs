// Makes an agentic website in an empty folder, as somebody would who has never seen ours: with the organisers'
// toolkit, its templates and its commands, in the order of its SKILL.md. The shop sells three plants. Nothing of our
// own is in it, until a test puts the guard in.

import { spawnSync } from "node:child_process";
import { cp, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { inRoot } from "../../tools/files.mjs";
import { quiet } from "../programs.mjs";

const SKILL = inRoot("vendor", "skills", "agentify-website");
const NAME = "fern_and_fold";
export const PLANTS = [
  { id: "fern", name: "Boston fern", price: 14.5, left: 3 },
  { id: "ivy", name: "English ivy", price: 6.25, left: 12 },
  { id: "palm", name: "Parlour palm", price: 32, left: 0 },
];

const PAGE = `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Fern &amp; Fold</title><link rel="icon" href="data:,">
    <link rel="stylesheet" href="assistant.css"><script type="module" src="script.js"></script><script type="module" src="site.js"></script></head>
  <body><main><h1>Fern &amp; Fold</h1><ul id="plants"></ul><p id="cart">Your cart is empty.</p></main></body>
</html>
`;
const SCRIPT = `export class App {
  static page = new App();
  plants = ${JSON.stringify(PLANTS)};
  cart = {};
  version = 0;
  orders = 0;
  getState() { return structuredClone({ currency: "GBP", plants: this.plants, cart: this.cart, version: this.version, delivery: { days: "2-4 working days", price: 3.95 } }); }
  catalogIds() { return this.plants.map((plant) => plant.id); }
  addItem(id, quantity) {
    const plant = this.plants.find((one) => one.id === id);
    if (quantity > plant.left) return { ok: false, reason: \`Only \${plant.left} left.\`, field: "quantity" };
    this.cart[id] = quantity;
    this.version += 1;
    document.querySelector("#cart").textContent = Object.entries(this.cart).map(([name, count]) => \`\${count} \${name}\`).join(", ");
    return { ok: true, ...this.getState() };
  }
  checkOrder({ expectedVersion }) {
    if (expectedVersion !== this.version) return { ok: false, reason: "The cart has changed." };
    const total = Object.entries(this.cart).reduce((sum, [id, count]) => sum + count * this.plants.find((one) => one.id === id).price, 3.95);
    return { ok: true, total: \`£\${total.toFixed(2)}\` };
  }
  submitOrder(args) { const check = this.checkOrder(args); return check.ok ? { ...check, order: \`FF-\${1000 + (this.orders += 1)}\` } : check; }
}
for (const { name, price } of App.page.plants) document.querySelector("#plants").append(Object.assign(document.createElement("li"), { textContent: \`\${name}, £\${price.toFixed(2)}\` }));
`;

// What the templates leave open: "TODO" and names in angle brackets.
const NAMES = {
  "<Site name>": "Fern & Fold",
  "<network_name>": NAME,
  "<front_agent_name>": NAME,
  "<protocol_name>": "neuro-san-web",
  "<read_action>": "get_site_state",
  "<write_action>": "add_item",
  "<irreversible_action>": "submit_order",
};
const QUESTIONS = ["What does a fern cost?", "Put two ivies in my cart", "Please order them", "Can I return a plant?"];
const TEXTS = {
  "site.js": {
    "one or two plain sentences": "I can check prices and place an order for you.",
    "a question, such as": "Place this order?",
    "one plain sentence, such as: We": "We will place this order for the plants in your cart.",
    "what the button does": "Place the order",
    "such as: Don't order": "Don't order",
  },
  "site-actions.js": {
    "Read the actual":
      "Read the plants, their prices, how many are left, the cart and its version. Call it before answering about any of them.",
    "Call it only when": "Add plants to the visible cart, only when the visitor asks. Does not place an order.",
    "Item id": "Plant id from website_get_site_state.",
    "How many": "How many to add.",
    "Place the <order>":
      "Place the order for the cart. First ask for the visitor's name, and call website_get_site_state for the version.",
    "The name": "The name the visitor gave.",
    "the latest version": "The version from website_get_site_state.",
  },
  "network.hocon": {
    "one sentence on what visitors": "Checks plants and prices, and places an order.",
    "a question answered": QUESTIONS[0],
    "a request that changes": QUESTIONS[1],
    "a request that ends": QUESTIONS[2],
    "a request the site cannot": QUESTIONS[3],
    "what this assistant does": "Answers questions about the plants of Fern & Fold.",
  },
  "agent-manifest.json": { "one sentence a visitor reads": "Ask about our plants." },
};

/** Fills in a template, as the toolkit asks. A line that is only an instruction goes away. */
async function fill(file) {
  let text = await readFile(path.join(SKILL, "templates", file), "utf8");
  for (const [start, words] of Object.entries(TEXTS[file] ?? {}))
    text = text.replace(new RegExp(`"TODO:? ${start.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[^"\\n]*"`), () =>
      JSON.stringify(words),
    );
  for (const [name, value] of Object.entries(NAMES)) text = text.replaceAll(name, value);
  return text;
}

const run = (...args) => {
  const { status, stdout, stderr } = spawnSync(process.execPath, args, { encoding: "utf8", env: quiet() });
  if (status !== 0) throw new Error(`${args.join(" ")}\n${stdout}\n${stderr}`);
  return stdout;
};

/** Makes the website and builds it with the organisers' script. Returns its folder. */
export async function makeWebsite() {
  const out = await mkdtemp(path.join(tmpdir(), "fern-and-fold-")),
    write = (file, text) => writeFile(path.join(out, file), text);
  const [section, manifest, links, actions, site, network] = await Promise.all(
    ["assistant-section.html", "agent-manifest.json", "links.json", "site-actions.js", "site.js", "network.hocon"].map(
      fill,
    ),
  );
  await cp(path.join(SKILL, "runtime"), path.join(out, "runtime"), { recursive: true });
  await cp(path.join(SKILL, "templates", "assistant.css"), path.join(out, "assistant.css"));
  await write(
    "index.html",
    PAGE.replace(
      "</main>",
      `${section.replace("TODO: one sentence on what the assistant can do here.", "It knows our plants and their prices.")}</main>`,
    ),
  );
  await write("script.js", SCRIPT);
  await write("site-actions.js", actions);
  await write(
    "site.js",
    site.replace(
      /\/\/ TODO: return details[\s\S]*?\/\/ }\n/,
      'if (action === "submit_order") { const check = App.page.checkOrder(args); return check.ok ? { Total: check.total, Name: args.customerName } : { refusal: check.reason }; }\n',
    ),
  );
  await write(
    "agent-manifest.json",
    manifest.replace(
      /"TODO: copy metadata\.sample_queries[^"]*"/,
      QUESTIONS.map((question) => JSON.stringify(question)).join(", "),
    ),
  );
  await write("links.json", links);
  // No other website is asked, and one agent is enough. So the template's parts for those go away.
  await write(
    `${NAME}.hocon`,
    network
      .replace(/ *# Partner sites only\. The name[\s\S]*?"link_labels": \{[\s\S]*?\},\n/, "")
      .replace(/ *# Partner sites only\. Delete it[\s\S]*?"partner_rules": """[\s\S]*?""",\n/, "")
      .replace("{partner_rules}\n", "")
      .replace(/,\s*# Optional specialist\.[\s\S]*$/, "\n    ]\n}\n")
      .replace(/^TODO: list what[^\n]*\n/m, "This site cannot take a plant back.\n")
      .replace(/ TODO: one sentence on who[^\n]*/, " You help visitors choose a plant.")
      .replace(/^- TODO:[^\n]*\n/gm, ""),
  );
  run(
    path.join(SKILL, "scripts", "build_network.mjs"),
    path.join(out, `${NAME}.hocon`),
    "--manifest",
    path.join(out, "agent-manifest.json"),
  );
  return out;
}
