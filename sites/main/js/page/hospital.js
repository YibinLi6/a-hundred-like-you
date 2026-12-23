// "Your hospital": find it by name or town, and hear what its desk says on its own. One hospital at
// a time, no ranking and no comparing.

import { sayOwn } from "../../count/say.js";
import { calm, el, fill } from "../../ui/dom.js";
import { panel } from "../../ui/panel.js";
import { asListed, nearMisses } from "./spelling.js";

const MOST = 6;

/** A search box for the 249 hospitals that forgives typing mistakes. `onPick` gets the one chosen. */
function hospitalSearch(page, { id, onPick }) {
  const box = el("input", { type: "search", id, autocomplete: "off", spellcheck: "false" });
  const found = el("div", { class: "choices names", role: "group", "aria-label": "Hospitals" });
  const status = el("p", { class: "t-lead", role: "status" });

  async function look() {
    const words = box.value.trim();
    if (words.length < 2) {
      fill(found);
      status.textContent = "";
      return;
    }
    let partners;
    try {
      partners = await page.partners();
    } catch {
      status.textContent = "The list of hospitals can't be loaded right now. Check your connection and type again.";
      return;
    }
    if (words !== box.value.trim()) return;
    const exact = partners.hospitals(asListed(words));
    const near = exact.length ? exact : nearMisses(words, partners.hospitals());
    status.textContent = near.length === 0 ? "No hospital here has that name. Try the town, or part of the name."
      : exact.length === 0 ? "Did you mean one of these?"
      : exact.length > MOST ? `${exact.length} hospitals fit. Type a little more, or choose one of these.` : "";
    fill(found, near.slice(0, MOST).map((desk) => el("button", { type: "button", onClick: () => onPick(desk) }, desk.name, el("small", {}, desk.town))));
  }

  const element = el("div", { class: "search" }, el("label", { class: "t-label", for: id }, "Type its name or town"), box, status, found);
  box.addEventListener("input", look);
  // What is found stands under the box. So the box goes up, or the guide's bar would hide the names.
  box.addEventListener("focus", () => element.scrollIntoView({ block: "start", behavior: calm() ? "instant" : "smooth" }));
  return {
    element,
    clear() {
      box.value = "";
      look();
      box.focus();
    },
    /**
     * Begins with a place the visitor has named in a message, so that one tap is enough. It is still
     * they who choose. The focus goes to the only hospital that fits, or stays above the names, where
     * no phone puts its keyboard over them.
     */
    async heard(place) {
      box.value = place;
      await look();
      const { length } = found.children;
      if (box.value !== place) return;
      if (length === 0) return box.focus();
      status.prepend("You wrote ", el("q", {}, place), ". ", status.textContent ? "" : `Is it ${length === 1 ? "this one" : "one of these"}?`);
      if (length === 1) found.firstElementChild.focus();
    },
  };
}

export function hospital(page) {
  const { visit } = page;
  const search = hospitalSearch(page, { id: "hospital-name", onPick(desk) {
    visit.setHospital(desk.code);
    name.focus();
  } });
  const name = el("h3", { class: "t-head", tabindex: "-1" });
  const says = el("div");
  const said = el("div", { class: "own", hidden: true }, name, says);
  const element = el("section", { class: "part pair", id: "hospital" },
    el("div", {}, el("h2", { class: "t-title", tabindex: "-1" }, "Your hospital"), el("p", { class: "t-lead" }, "Every hospital has its own desk. Ask yours what it can say alone.")),
    el("div", {}, search.element, said));
  let question = null;

  async function show() {
    const chosen = visit.hospital;
    search.element.hidden = Boolean(chosen);
    said.hidden = !chosen;
    if (!chosen) return;
    const asked = question;
    const other = el("button", { class: "words", type: "button", onClick: () => { visit.setHospital(null); search.clear(); } }, "Choose another hospital");
    name.textContent = chosen.name;
    fill(says, el("p", { class: "t-lead" }, "Asking its desk."), other);
    const own = await visit.showHospital(`${chosen.code}:${question.id}`).catch(() => ({ name: chosen.name, ok: false, reason: "missing" }));
    if (asked !== question || visit.hospital?.code !== chosen.code) return;
    const { sentence, before, from } = sayOwn(question, own);
    fill(says, el("p", { class: "t-sub" }, sentence), (before || from) && el("p", { class: "t-lead" }, [before, from].filter(Boolean).join(" ")),
      el("p", {}, "The hospital does not run this desk and has not checked it. It is built from records NHS England publishes."),
      el("p", { class: "ways" }, own.url && el("a", { class: "words", href: own.url }, "Open this desk"), other));
  }

  visit.on("change", ({ what }) => { if (what === "hospital" && question) show(); });
  return {
    element,
    draw(now) {
      if (question === now.question) return;
      question = now.question;
      show();
    },
  };
}

/**
 * The guide needs to know the hospital before it can ask that desk. `heard` is the place in the visitor's
 * words that may be it, or "". Resolves to "allow" or "decline".
 */
export function askForHospital(page, { heard, signal }) {
  return new Promise((resolve) => {
    let answer = "decline";
    const search = hospitalSearch(page, { id: "hospital-asked", onPick(desk) {
      page.visit.setHospital(desk.code);
      answer = "allow";
      sheet.close();
    } });
    const sheet = panel({ name: "which", title: "Which hospital is yours?", half: true, close: "Never mind", onClose() {
      resolve(answer);
      sheet.element.remove();
    } });
    fill(sheet.body, search.element);
    signal?.addEventListener("abort", () => sheet.close(), { once: true });
    sheet.open();
    if (heard) search.heard(heard);
    else search.clear();
  });
}
