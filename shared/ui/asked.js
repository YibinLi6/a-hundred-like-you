// "Who was asked": every desk, every other site and every AI call of this visit, with every word that
// went out and came back.
//
//   const asked = mountAsked(button, { agents, words, desks });
//   asked.update();      when more desks have been asked
//
// `desks` is for a site that counts with hospital desks: { count(), regions() } where regions()
// resolves to [{ name, desks, state, list: [{ name, town, url }] }]. Other sites leave it out.

import { el, fill, number } from "./dom.js";
import { panel } from "./panel.js";

export const ASKED_WORDS = {
  title: "Who was asked",
  desks: {
    title: () => "hospital desks",
    alone: "None of the desks showed its table.",
    why: "Each one sent it hidden under random numbers. Only the sum of a whole region can be read.",
    size: (region) => `${number(region.desks)} desks, ${region.state}`,
  },
  sites: { title: (n) => (n === 1 ? "other website" : "other websites"), none: "The guide asks you before it sends anything to one.", back: "It answered:" },
  ai: {
    title: (n) => (n === 1 ? "call to an AI" : "calls to an AI"), none: "What you tap is never sent to one.",
    said: ({ sent, received }) => `${number(sent)} characters went out and ${number(received)} came back.`,
    tokens: ({ tokensIn, tokensOut, measured }) => `That is ${measured ? "" : "about "}${number(tokensIn + tokensOut)} tokens, the units AI companies charge by.`,
    money: (dollars) => `The company charged $${dollars < 0.01 ? dollars.toFixed(4) : dollars.toFixed(2)}.`,
    unanswered: (n, all) => (n === all ? "No answer came back." : n === 1 ? "One of them got no answer." : `${number(n)} of them got no answer.`),
    out: "What went out", back: "What came back",
  },
  taps: "What you tapped is in none of it.",
};

/** "5 AI calls", which never breaks in the middle. */
const count = (n, one) => n > 0 && `${number(n)} ${n === 1 ? one : `${one}s`}`.replaceAll(" ", "\u00A0");
const time = (at) => el("time", { datetime: at }, new Date(at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }));
const name = (agent) => (agent || "agent").replaceAll("_", " ").replace(/^./, (letter) => letter.toUpperCase());

export function mountAsked(button, { agents, words = {}, desks = null }) {
  const say = { ...ASKED_WORDS, ...words };
  const sheet = panel({ name: "asked", title: say.title });
  const entriesOf = (kind) => agents.log.filter((entry) => entry.kind === kind);

  function update() {
    const sites = new Set(entriesOf("partner").map(({ to }) => to)).size;
    // A call counts when the words went out, also if no answer came back.
    const tally = [count(desks?.count() ?? 0, "desk"), count(sites, "site"), count(entriesOf("model").length, "AI call")].filter(Boolean);
    // On a phone only the first two are shown.
    fill(button, tally.length ? tally.map((part, i) => el("span", {}, i > 0 && ", ", part)) : say.title);
    button.setAttribute("aria-label", tally.length ? `${say.title}: ${tally.join(", ")}` : say.title);
    button.hidden = tally.length === 0;
    if (sheet.element.open) draw();
  }

  /** The number is the headline. */
  const part = (count, title, ...content) => el("section", { class: "pair rule" },
    el("h3", { class: "t-sub" }, el("span", { class: "t-poster" }, number(count)), " ", title(count)), el("div", { class: "stack" }, content));

  function drawDesks(regions) {
    return part(desks.count(), say.desks.title,
      el("p", { class: "t-label" }, say.desks.alone), el("p", {}, say.desks.why),
      el("div", { class: "regions-list" }, regions.map((region) => el("details", {},
        el("summary", {}, el("b", { class: "t-label" }, region.name), el("span", {}, say.desks.size(region))),
        el("ul", {}, region.list.map((desk) => el("li", {}, el("a", { href: desk.url }, desk.name), `, ${desk.town}`)))))));
  }

  const drawSites = (entries) => part(new Set(entries.map(({ to }) => to)).size, say.sites.title, entries.length === 0 ? el("p", {}, say.sites.none)
    : entries.map(({ at, site, to, what, reply, failed }) => el("div", { class: "stack" },
      el("p", {}, time(at), ` ${site}, ${to}`),
      el("blockquote", { class: "t-sub" }, el("q", {}, what)),
      failed ? el("p", {}, failed) : reply && el("p", {}, `${say.sites.back} ${reply.text}`))));

  const written = ({ role, content, tool_calls: calls }) => `${role}:\n${content ?? ""}${calls ? `\n${JSON.stringify(calls.map((call) => call.function), null, 1)}` : ""}`;

  function drawAi(entries) {
    const { cost } = agents;
    if (entries.length === 0) return part(0, say.ai.title, el("p", {}, say.ai.none));
    const unanswered = entries.filter(({ failed }) => failed).length;
    return part(entries.length, say.ai.title,
      cost.calls > 0 && [el("p", { class: "t-label" }, say.ai.said(cost)), el("p", {}, say.ai.tokens(cost), " ", cost.money !== null && say.ai.money(cost.money))],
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
    fill(sheet.body, regions && drawDesks(regions), drawSites(entriesOf("partner")), drawAi(entriesOf("model")), desks && el("div", { class: "rule" }, el("p", { class: "t-lead" }, say.taps)));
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
