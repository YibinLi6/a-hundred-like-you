// "Your hospital": find it by name or town, and hear what its desk says on its own. One hospital at
// a time, next to what would be usual for its own people, and never next to another one.

import { calm, el, fill } from "../../ui/dom.js";
import { tell } from "../../ui/ears.js";
import { panel } from "../../ui/panel.js";
import { SPACE, t, together } from "../../ui/translate.js";
import { since } from "../since.js";
import { asListed, nearMisses } from "./spelling.js";
import { ownWords } from "./usual.js";

const MOST = 6;
/** So long nobody has typed before a screen reader says what was found, in milliseconds. */
const TYPED = 1000;

/** Says why a hospital is there that nobody has tapped. */
const wrote = (place) => [t`You wrote ${el("q", {}, place)}.`, SPACE];

/** A search box for the hospitals that forgives typing mistakes. `onPick` gets the one chosen. */
function hospitalSearch(page, { id, onPick }) {
  const box = el("input", { type: "search", id, autocomplete: "off", spellcheck: "false" });
  const found = el("div", { class: "choices names", role: "group", "aria-label": t`Hospitals` });
  const status = el("p", { class: "t-lead" });
  let said = ""; // what stands there
  const say = (text) => {
    said = text;
    fill(status, text);
  };

  /** Finds the hospitals for what stands in the box. Returns what somebody has to hear who does not see the names appear. */
  async function look() {
    const words = box.value.trim();
    if (words.length < 2) {
      fill(found);
      return say("");
    }
    let partners;
    try {
      partners = await page.partners();
    } catch {
      say(t`The list of hospitals can't be loaded right now. Check your connection and type again.`);
      return said;
    }
    if (words !== box.value.trim()) return;
    const exact = partners.hospitals(asListed(words));
    const near = exact.length ? exact : nearMisses(words, partners.hospitals());
    say(
      near.length === 0
        ? t`No hospital here has that name. Try the town, or part of the name.`
        : exact.length === 0
          ? t`Did you mean one of these?`
          : exact.length > MOST
            ? t`${exact.length} hospitals fit. Type a little more, or choose one of these.`
            : "",
    );
    fill(
      found,
      near
        .slice(0, MOST)
        .map((desk) =>
          el(
            "button",
            { type: "button", lang: "en", onClick: () => onPick(desk) },
            desk.name,
            " ",
            el("small", {}, desk.town),
          ),
        ),
    );
    return said || (exact.length === 1 ? t`1 hospital fits.` : t`${exact.length} hospitals fit.`);
  }

  const element = el(
    "div",
    { class: "search" },
    el("label", { class: "t-label", for: id }, t`Type its name or town`),
    box,
    status,
    found,
  );
  let typed = 0;
  box.addEventListener("input", async () => {
    clearTimeout(typed);
    const news = await look();
    if (news) typed = setTimeout(() => tell(news, () => element.getClientRects().length > 0), TYPED);
  });
  // What is found stands under the box. So the box goes up, or the guide's bar would hide the names.
  box.addEventListener("focus", () =>
    element.scrollIntoView({ block: "start", behavior: calm() ? "instant" : "smooth" }),
  );
  return {
    element,
    /** What stands above the names, as plain text. */
    get says() {
      return status.textContent;
    },
    /** Whether the visitor has begun to type, or is about to. */
    get isInUse() {
      return box.value !== "" || document.activeElement === box;
    },
    clear() {
      box.value = "";
      look();
      box.focus();
    },
    /**
     * Begins with a place the visitor has named in a message, so that one tap is enough. It is still
     * they who choose. Returns the buttons with the names, or null when they have typed something else by then.
     */
    async heard(place) {
      box.value = place;
      const isStill = since(() => box.value);
      await look();
      if (!isStill()) return null;
      const names = [...found.children];
      if (names.length > 0)
        fill(status, wrote(place), said || (names.length === 1 ? t`Is it this one?` : t`Is it one of these?`));
      return names;
    },
  };
}

/**
 * The hospitals the visitor's latest message about one can mean: { place, desks }. A message counts until
 * they choose a hospital, or say that it is not the one the page took from it.
 */
async function named(page) {
  const partners = await page.partners();
  const text = page.visit.words.slice(page.hospitalAt).findLast((text) => partners.placeIn(text));
  return { place: text && partners.placeIn(text), desks: text ? partners.named(text) : [] };
}

export function hospital(page) {
  const { visit } = page;
  const search = hospitalSearch(page, {
    id: "hospital-name",
    onPick(desk) {
      visit.setHospital(desk.code);
      name.focus();
    },
  });
  const name = el("h3", { class: "t-head", lang: "en", tabindex: "-1" });
  const why = el("p");
  const says = el("div");
  const own = el("div", { class: "own" }, name, why, says);
  const element = el(
    "section",
    { class: "part pair", id: "hospital" },
    el(
      "div",
      {},
      el("h2", { class: "t-title", tabindex: "-1" }, t`Your hospital`),
      el("p", { class: "t-lead" }, t`See how it went at your hospital. Most have a page here.`),
    ),
    el("div", {}, search.element, own),
  );
  let question = null;
  let guessed = null; // { place, code }: what the visitor wrote, and the hospital the page took from it
  let near = false,
    due = false; // whether the part is in sight or nearly, and whether it has something new to say

  const button = (words, onClick) => el("button", { class: "words", type: "button", onClick }, words);
  function another() {
    visit.setHospital(null);
    search.clear();
  }

  /** If only one hospital fits what they wrote, it is theirs until they say no. If several do, one tap is enough. */
  async function guess() {
    const { place, desks } = await named(page).catch(() => ({ desks: [] })); // they can still type it
    if (visit.hospital || search.isInUse || desks.length === 0) return;
    if (desks.length > 1) return search.heard(place);
    guessed = { place, code: desks[0].code };
    visit.setHospital(guessed.code);
  }

  async function ask(chosen) {
    const asked = question;
    fill(says, el("p", { class: "t-lead" }, t`Asking its desk.`));
    const told = (await visit.showHospital(`${chosen.code}:${question.id}`).catch(() => null)) ?? {
      name: chosen.name,
      question: question.id,
      ok: false,
      reason: "missing",
    };
    const { sentence, everyone, answered, here, usual, chance, facts } = await ownWords(page, told);
    if (asked !== question || visit.hospital?.code !== chosen.code) return;
    says.removeAttribute("aria-busy");
    // The large figures are in the sentences, too. A screen reader has them there.
    fill(
      says,
      here && el("div", { class: "beside", "aria-hidden": "true" }, here, usual),
      el("p", { class: here ? null : "t-sub" }, together(sentence, everyone)),
      chance && el("p", {}, chance),
      el("p", {}, together(answered, facts)),
      el(
        "p",
        { class: "ways" },
        el("a", { class: "words", href: chosen.url }, t`Open this desk`),
        !guessed && button(t`Choose another hospital`, another),
      ),
    );
    // They have just chosen it, and nothing else tells them that the answer is here now.
    if (document.activeElement === name)
      tell(together(sentence, everyone, chance), () => visit.hospital?.code === chosen.code);
  }

  /** Before the visitor comes to this part no desk is asked, and nobody looks for a hospital in their words. */
  function look() {
    if (!near || !due) return;
    due = false;
    if (visit.hospital) ask(visit.hospital);
    else guess();
  }

  function draw() {
    const chosen = visit.hospital;
    if (chosen?.code !== guessed?.code) guessed = null;
    search.element.hidden = Boolean(chosen);
    own.hidden = !chosen;
    fill(name, chosen?.name);
    fill(why, guessed && [...wrote(guessed.place), button(t`Not this one`, another)]);
    fill(says);
    says.setAttribute("aria-busy", "true");
    due = true;
    look();
  }

  // A phone that is busy tells of several changes at once. The last one counts.
  new IntersectionObserver(
    (changes) => {
      near = changes.at(-1).isIntersecting;
      look();
    },
    { rootMargin: "50%" },
  ).observe(element);
  visit.on("change", ({ what }) => {
    if (what === "hospital") page.hospitalAt = visit.words.length;
    if (question && (what === "hospital" || (what === "words" && !visit.hospital))) draw();
  });
  return {
    element,
    draw(now) {
      if (question === now.question) return;
      question = now.question;
      draw();
    },
  };
}

/**
 * The guide needs to know the hospital before it can ask that desk. `heard` is the place in the visitor's
 * words that may be it, or "". Resolves to "allow" or "decline".
 */
export function askForHospital(page, { heard, signal }) {
  if (signal?.aborted) return Promise.resolve("decline");
  return new Promise((resolve) => {
    let answer = "decline";
    const search = hospitalSearch(page, {
      id: "hospital-asked",
      onPick(desk) {
        page.visit.setHospital(desk.code);
        answer = "allow";
        sheet.close();
      },
    });
    const sheet = panel({
      name: "which",
      title: t`Which hospital is yours?`,
      half: true,
      close: t`Never mind`,
      onClose() {
        resolve(answer);
        sheet.element.remove();
      },
    });
    fill(sheet.body, search.element);
    signal?.addEventListener("abort", () => sheet.close(), { once: true });
    sheet.open();
    if (!heard) return search.clear();
    // The focus goes to the only one that fits. Among several it stays above them, where no phone puts
    // its keyboard over the names.
    search.heard(heard).then((names) => {
      if (!names || !sheet.element.isConnected) return;
      if (names.length < 2) (names[0] ?? sheet.body.querySelector("input")).focus();
      tell(search.says);
    });
  });
}
