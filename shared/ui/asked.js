// "Who was asked": every desk, every other website and every AI call of this visit, with every word
// that went out and came back.
//
//   const asked = mountAsked(button, { agents, words, desks, card });
//   asked.update();      when more desks have been asked
//
// `card(ref)` says what a reference in a reply stands for, as for the guide (guide.js).
// `desks` is for a site that counts with hospital desks: { count(), regions(), about(regions) }. There
// regions() resolves to [{ name, desks, state, list: [{ name, town, url }] }], and about() returns what
// is to be said about them. Other sites leave it out.

import { splitReferences } from "../guard/references.js";
import { el, fill, number } from "./dom.js";
import { panel } from "./panel.js";
import { nodesOf } from "./parts.js";

export const ASKED_WORDS = {
  title: "Who was asked",
  desks: { title: () => "hospital desks", size: (region) => `${number(region.desks)} desks, ${region.state}` },
  sites: {
    title: (n) => (n === 1 ? "other website" : "other websites"), none: "The guide asks you before it sends anything to one.",
    /** Whose website it is, for one entry of the log. */
    whose: () => "somebody else's website", back: "It answered:", exact: "Its exact words",
  },
  ai: {
    title: (n) => (n === 1 ? "call to an AI" : "calls to an AI"),
    /** All it gets to read, of what is the visitor's. */
    reads: "The AI reads what you type.",
    said: ({ sent, received }) => `${number(sent)} characters went out and ${number(received)} came back.`,
    tokens: ({ tokensIn, tokensOut, measured }) => `That is ${measured ? "" : "about "}${number(tokensIn + tokensOut)} tokens, the units AI companies charge by.`,
    money: (dollars) => `The company charged $${dollars < 0.01 ? dollars.toFixed(4) : dollars.toFixed(2)}.`,
    unanswered: (n, all) => (n === all ? "No answer came back." : n === 1 ? "One of them got no answer." : `${number(n)} of them got no answer.`),
    out: "What went out", back: "What came back",
  },
};

/** "2 websites", which never breaks in the middle. */
const count = (n, one) => n > 0 && `${number(n)} ${n === 1 ? one : `${one}s`}`.replaceAll(" ", "\u00A0");
const time = (at) => el("time", { datetime: at }, new Date(at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }));
const name = (agent) => (agent || "agent").replaceAll("_", " ").replace(/^./, (letter) => letter.toUpperCase());

export function mountAsked(button, { agents, words = {}, desks = null, card = () => null }) {
  const say = { ...ASKED_WORDS, ...words, sites: { ...ASKED_WORDS.sites, ...words.sites }, ai: { ...ASKED_WORDS.ai, ...words.ai } };
  const sheet = panel({ name: "asked", title: say.title });
  const entriesOf = (kind) => agents.log.filter((entry) => entry.kind === kind);

  function update() {
    // They count when the words went out, also if no answer came back.
    const tally = [count(desks?.count() ?? 0, "desk"), count(new Set(entriesOf("partner").map(({ to }) => to)).size, "website")].filter(Boolean);
    fill(button, tally.length ? tally.map((part, i) => el("span", {}, part, i < tally.length - 1 && ", ")) : say.title);
    button.setAttribute("aria-label", tally.length ? `${say.title}: ${tally.join(", ")}` : say.title);
    button.hidden = tally.length === 0 && entriesOf("model").length === 0; // what an AI was sent stands in the list
    if (sheet.element.open) draw();
  }

  /** The number is the headline. */
  const part = (count, title, ...content) => el("section", { class: "pair rule" },
    el("h3", { class: "t-sub" }, el("span", { class: "t-poster" }, number(count)), " ", title(count)), el("div", { class: "stack" }, content));

  function drawDesks(regions) {
    return part(desks.count(), say.desks.title, desks.about(regions),
      el("div", { class: "regions-list" }, regions.map((region) => el("details", {},
        el("summary", {}, el("b", { class: "t-label" }, region.name), el("span", {}, say.desks.size(region))),
        el("ul", {}, region.list.map((desk) => el("li", {}, el("a", { href: desk.url }, desk.name), `, ${desk.town}`)))))));
  }

  /** What a reference stands for. It is on the page below this panel. */
  function below(ref) {
    const known = card(ref);
    return known && { ...known, onClick(event) {
      sheet.close();
      known.onClick?.(event);
    } };
  }

  /**
   * A reply the way people read it. Agents write a short name for each card, "[E07]", which is a riddle to
   * anybody else. So the card's title stands there and leads to it, or nothing if the card isn't here.
   */
  function drawReply({ text }) {
    const pieces = splitReferences(text);
    const clear = pieces.map(({ text: words, refs = [] }) => words ?? refs.filter(({ ref }) => card(ref)).map(({ ref }) => `[${ref}]`).join(", "))
      .join("").replace(/\s+(?=[.,;:?!])/g, "").replace(/ {2,}/g, " ").trim();
    const parts = splitReferences(clear).flatMap(({ text: words, refs = [] }) => (words ? { type: "text", text: words } : refs.map(({ ref }) => ({ type: "card", ref }))));
    return [el("p", {}, say.sites.back, " ", nodesOf(parts, { card: below })),
      pieces.length > 1 && el("details", {}, el("summary", {}, el("span", {}, say.sites.exact)), el("p", {}, text))];
  }

  const drawSites = (entries) => part(new Set(entries.map(({ to }) => to)).size, say.sites.title, entries.length === 0 ? el("p", {}, say.sites.none)
    : entries.map((entry) => el("div", { class: "stack" },
      el("p", {}, time(entry.at), " ", el("b", {}, entry.site), `, ${say.sites.whose(entry)}`, el("br"), entry.to),
      el("blockquote", { class: "t-sub" }, el("q", {}, entry.what)),
      entry.failed ? el("p", {}, entry.failed) : entry.reply && drawReply(entry.reply))));

  const written = ({ role, content, tool_calls: calls }) => `${role}:\n${content ?? ""}${calls ? `\n${JSON.stringify(calls.map((call) => call.function), null, 1)}` : ""}`;

  function drawAi(entries) {
    const { cost } = agents;
    const unanswered = entries.filter(({ failed }) => failed).length;
    return part(entries.length, say.ai.title, el("p", { class: "t-label" }, say.ai.reads),
      cost.calls > 0 && el("p", {}, say.ai.said(cost), " ", say.ai.tokens(cost), " ", cost.money !== null && say.ai.money(cost.money)),
      unanswered > 0 && el("p", { class: "t-label" }, say.ai.unanswered(unanswered, entries.length)),
      entries.map(({ at, agent, to, model, what, tools, size, ms, reply, failed }) => el("details", { class: "asked-call" },
        el("summary", {}, el("b", { class: "t-label" }, name(agent)), el("span", {}, time(at), `, ${number(size)} characters${ms ? `, ${(ms / 1000).toFixed(1)} seconds` : ""}`)),
        el("p", {}, `${model}, ${to}`),
        el("h4", {}, say.ai.out), el("pre", { tabindex: "0" }, what.map(written).join("\n\n"), tools.length > 0 && `\n\ntools: ${tools.join(", ")}`),
        el("h4", {}, say.ai.back), el("pre", { tabindex: "0" }, failed || [reply?.text, ...(reply?.calls ?? []).map((call) => `${call.name}(${call.arguments})`)].filter(Boolean).join("\n")))));
  }

  async function draw() {
    const kept = [...sheet.body.querySelectorAll("details")].map((one) => one.open);
    const regions = desks?.count() ? await desks.regions() : null;
    fill(sheet.body, regions && drawDesks(regions), drawSites(entriesOf("partner")), drawAi(entriesOf("model")));
    sheet.body.querySelectorAll("details").forEach((one, i) => { one.open = kept[i] ?? false; });
  }

  button.addEventListener("click", () => {
    draw();
    sheet.open();
  });
  for (const event of ["cost", "partner-reply", "change"]) agents.on(event, update);
  update();
  return { update };
}
