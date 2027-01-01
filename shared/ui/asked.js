// "Who did what": every desk, every other website and every AI call of this visit, with every word
// that went out and came back.
//
//   const asked = mountAsked(button, { agents, words, desks, card });
//   asked.update();      when more desks have been asked
//
// `card(ref)` says what a reference in a reply stands for, as for the guide (guide.js).
// `desks` is for a site that counts with hospital desks: { count(), areAdded(), regions(), about(regions) }. There
// areAdded() says whether all of them are in, and in each sum on the page. regions() resolves to
// [{ name, desks, state, list: [{ name, town, url }] }], and about() returns what is to be said about them. Other sites
// leave it out.
// `story` is for a site that tells who did what in the visit: { draw(), length, load() }. draw() resolves to what
// stands above the lists, or null, and `length` grows with whatever happens. load() fetches what draw() needs.

import { spentIn } from "../agents/spent.js";
import { splitReferences } from "../guard/references.js";
import { el, fill, label } from "./dom.js";
import { panel } from "./panel.js";
import { nodesOf } from "./parts.js";
import { COMMA, decimal, langOf, moment, ours, SPACE, spokenNow, t, together } from "./translate.js";

export const ASKED_WORDS = {
  title: t`Who did what`,
  /** The titles get their number twice: as it is, and as it stands in them. */
  desks: {
    title: (n, number) => t`${number} websites that we run`,
    /** Stands before the title at the head of the page, where there is room for it: the figures are not from a file of ours. */
    added: t`Your browser has just added up NHS answers from`,
    size: (region) => t`${region.desks} hospitals, ${region.state}`,
  },
  sites: {
    title: (n, number) => (n === 1 ? t`${number} other website` : t`${number} other websites`),
    none: t`The guide asks you before it sends anything to one.`,
    /** What it is called and whose it is, for one entry of the log. */
    name: ({ site }) => site,
    whose: () => t`somebody else's website`,
    back: t`It answered:`,
    /** For an entry that no AI had a part in: because there was none, or because it failed. */
    byCode: {
      alone: t`No AI took part. This page sent the words, and the website found the answer by itself.`,
      instead: t`The AI gave no answer we could use. So this page sent the words without it, and the website found the answer by itself.`,
    },
    exact: t`Its exact words`,
    left: t`Where you see dots, we left something out.`,
    /** What else there is to tell about an entry, as a sentence, or null. */
    more: () => null,
  },
  ai: {
    title: (n, number) => (n === 1 ? t`${number} call to an AI` : t`${number} calls to an AI`),
    /** All it gets to read, of what is the visitor's. */
    reads: t`The AI reads what you type.`,
    tokens: ({ tokensIn, tokensOut, measured }) =>
      measured
        ? t`All that went out and came back is ${tokensIn + tokensOut} tokens, the units AI companies charge by.`
        : t`All that went out and came back is about ${tokensIn + tokensOut} tokens, the units AI companies charge by.`,
    unanswered: (n, all) =>
      n === all ? t`No answer came back.` : n === 1 ? t`One of them got no answer.` : t`${n} of them got no answer.`,
    out: t`What went out`,
    back: t`What came back`,
  },
};

const time = (at) => el("time", { datetime: at }, moment(new Date(at), { hour: "2-digit", minute: "2-digit" }));
const name = (agent) => (agent || "agent").replaceAll("_", " ").replace(/^./, (letter) => letter.toUpperCase());

/** Words as they went out or came back, to the letter. */
export const exactly = (text) => el("pre", { tabindex: "0", lang: langOf(text) }, text);
/** All that an AI has written in one reply: its words, and the tools that it wanted to use. */
export const writtenIn = ({ text, calls = [] } = {}) =>
  [text, ...calls.map((call) => `${call.name}(${call.arguments})`)].filter(Boolean).join("\n");

export function mountAsked(button, { agents, words = {}, desks = null, card = () => null, story = null }) {
  const say = {
    ...ASKED_WORDS,
    ...words,
    sites: { ...ASKED_WORDS.sites, ...words.sites },
    ai: { ...ASKED_WORDS.ai, ...words.ai },
  };
  const sheet = panel({ name: "asked", title: say.title });
  const entriesOf = (kind) => agents.log.filter((entry) => entry.kind === kind);
  const inLog = () =>
    JSON.stringify([
      story?.length,
      ...agents.log.map((entry) => [entry.id, Boolean(entry.reply), entry.failed, String(say.sites.more(entry))]),
    ]);
  const top = el("div", { hidden: true }); // for the story
  let drawn = ""; // what the list has of the log

  /** A hospital's desk is one of the websites that `desks` counts, and is counted once, also when it gets a question in words. */
  const isCounted = ({ whose }) => whose === "hospital" && desks?.count() > 0;
  const others = () => entriesOf("partner").filter((entry) => !isCounted(entry));
  const addressesOf = (entries) => new Set(entries.map(({ to }) => to)).size;
  function saySites(all, silent) {
    if (all === 1) return silent ? t`1 silent website` : t`1 website`;
    return silent ? t`${all - silent} of ${all} sites` : t`${all} websites`;
  }

  /** While nothing `isNew`, the list stays as it is: somebody may be reading it, or have a finger on a link. */
  function update({ isNew = true } = {}) {
    // A website counts when the words went out. Of the others that sent nothing back it says so: "257 of 258 sites". As soon as
    // `desks` counts any hospital, no hospital's desk is among those others, whatever became of its question in words.
    const hospitals = desks?.count() ?? 0,
      sites = addressesOf(others()),
      silent = sites - addressesOf(others().filter(({ failed }) => !failed));
    const all = hospitals + sites,
      tally = all > 0 && saySites(all, silent);
    // Where there is no room to say what so many websites are, the number is a riddle (ui.css). Where there is, it says what they
    // are. With somebody else's among them that would be wrong.
    const whole = hospitals > 1 && sites === 0 && say.desks.title(hospitals, hospitals),
      added = whole && desks.areAdded() && say.desks.added;
    fill(
      button,
      tally
        ? [
            el("span", { class: "called" }, say.title),
            added && el("span", { class: "added" }, added, SPACE),
            el("span", { class: "long" }, whole || tally),
          ]
        : say.title,
    );
    label(button, "aria-label", tally ? t`${say.title}: ${together(added, whole || tally)}` : say.title);
    button.hidden = !tally && entriesOf("model").length === 0; // what an AI was sent stands in the list
    if (!button.hidden) story?.load();
    if (sheet.element.open && isNew) draw();
  }

  /** The number is the headline. */
  const part = (count, title, ...content) =>
    el(
      "section",
      { class: "pair rule" },
      el(
        "h3",
        { class: "t-sub" },
        title(count, { text: count }).with(({ text }) => el("span", { class: "t-poster" }, text)),
      ),
      el("div", { class: "stack" }, content),
    );

  function drawDesks(regions) {
    return part(
      desks.count(),
      say.desks.title,
      desks.about(regions, sheet.close),
      entriesOf("partner").filter(isCounted).map(drawSite),
      el(
        "div",
        { class: "regions-list" },
        regions.map((region) =>
          el(
            "details",
            {},
            el("summary", {}, el("b", { class: "t-label" }, region.name), el("span", {}, say.desks.size(region))),
            el(
              "ul",
              { lang: "en" },
              region.list.map((desk) => el("li", {}, el("a", { href: desk.url }, desk.name), `, ${desk.town}`)),
            ),
          ),
        ),
      ),
    );
  }

  /** What a reference stands for. It is on the page below this panel. */
  function below(ref) {
    const known = card(ref);
    return (
      known && {
        ...known,
        onClick(event) {
          sheet.close();
          known.onClick?.(event);
        },
      }
    );
  }

  /**
   * A reply the way people read it. Agents write a short name for each card, "[E07]", which is a riddle to
   * anybody else. So the card's title stands there and leads to it, or nothing if the card isn't here.
   * Of somebody else's reply the log only has what a visitor of ours may read.
   */
  function drawReply({ whose, reply: { text } }) {
    const pieces = splitReferences(text);
    const clear = pieces
      .map(
        ({ text: words, refs = [] }) =>
          words ??
          refs
            .filter(({ ref }) => card(ref))
            .map(({ ref }) => `[${ref}]`)
            .join(", "),
      )
      .join("")
      .replace(/\s+(?=[.,;:?!])/g, "")
      .replace(/ {2,}/g, " ")
      .trim();
    const lang = langOf(clear) ?? undefined;
    const parts = splitReferences(clear).flatMap(({ text: words, refs = [] }) =>
      words ? { type: "text", text: words, lang } : refs.map(({ ref }) => ({ type: "card", ref })),
    );
    const said = el("p", {}, say.sites.back, SPACE, nodesOf(parts, { card: below, isQuoted: true }));
    if (whose === "partner") return [said, text.includes("[…]") && el("p", {}, say.sites.left)];
    return [
      said,
      pieces.length > 1 &&
        el("details", {}, el("summary", {}, el("span", {}, say.sites.exact)), el("p", { lang: langOf(text) }, text)),
    ];
  }

  /** One request to a website: when, to whom, the words that went out, and what came back. */
  const drawSite = (entry) =>
    el(
      "div",
      { class: "stack" },
      el(
        "p",
        {},
        time(entry.at),
        " ",
        el(
          "b",
          {},
          entry.url
            ? el("a", { href: entry.url, target: "_blank", rel: "noopener noreferrer" }, say.sites.name(entry))
            : say.sites.name(entry),
        ),
        COMMA,
        say.sites.whose(entry),
        el("br"),
        entry.to,
      ),
      el("blockquote", { class: "t-sub" }, el("q", { lang: langOf(entry.what) }, entry.what)),
      entry.byCode && el("p", {}, say.sites.byCode[entry.byCode]),
      entry.failed ? el("p", {}, ours(entry.failed)) : entry.reply && drawReply(entry),
      say.sites.more(entry) && el("p", {}, say.sites.more(entry)),
    );

  const drawSites = (entries) =>
    part(
      addressesOf(entries),
      say.sites.title,
      entries.length === 0 ? el("p", {}, say.sites.none) : entries.map(drawSite),
    );

  const written = ({ role, content, tool_calls: calls }) =>
    `${role}:\n${content ?? ""}${
      calls
        ? `\n${JSON.stringify(
            calls.map((call) => call.function),
            null,
            1,
          )}`
        : ""
    }`;

  /** Of each AI that has answered: who pays for it, which one it is, and what this visit has taken from it. */
  function drawUsed(entries) {
    const place = el("p");
    import("../agents/which-ai.js").then(
      ({ sayWhichAi, usedIn }) =>
        place.replaceWith(
          ...usedIn(entries).map((ai) => el("p", {}, sayWhichAi(spokenNow().code, { ai, log: entries }))),
        ),
      () => place.remove(), // the rest is true without it
    );
    return place;
  }

  function drawAi(entries) {
    const spent = spentIn(entries);
    const unanswered = entries.filter(({ failed }) => failed).length;
    return part(
      entries.length,
      say.ai.title,
      el("p", { class: "t-label" }, say.ai.reads),
      spent.answers > 0 && el("p", {}, say.ai.tokens(spent)),
      unanswered > 0 && el("p", { class: "t-label" }, say.ai.unanswered(unanswered, entries.length)),
      entries.map(({ at, agent, to, model, what, tools, ms, reply, failed }) =>
        el(
          "details",
          { class: "asked-call" },
          el(
            "summary",
            {},
            el("b", { class: "t-label" }, t(name(agent))),
            el("span", {}, time(at), ms > 0 && [COMMA, t`answered in ${decimal(ms / 1000, 1)} seconds`]),
          ),
          el("p", {}, `${model}, ${to}`),
          el("h4", {}, say.ai.out),
          exactly(
            [...what.map(written), tools.length > 0 && `tools: ${tools.join(", ")}`].filter(Boolean).join("\n\n"),
          ),
          el("h4", {}, say.ai.back),
          failed ? el("pre", { tabindex: "0" }, ours(failed)) : exactly(writtenIn(reply ?? {})),
        ),
      ),
      drawUsed(entries),
    );
  }

  async function drawStory() {
    const told = await story?.draw();
    fill(top, told);
    top.hidden = !told;
  }

  async function draw() {
    drawn = inLog();
    drawStory(); // the lists don't wait for it
    const inLists = () => [...sheet.body.querySelectorAll(".pair details")],
      kept = inLists().map((one) => one.open);
    const regions = desks?.count() ? await desks.regions() : null;
    fill(sheet.body, top, regions && drawDesks(regions), drawSites(others()), drawAi(entriesOf("model")));
    inLists().forEach((one, i) => {
      one.open = kept[i] ?? false;
    });
  }

  button.addEventListener("click", () => {
    draw();
    sheet.open();
  });
  for (const event of ["sent", "answered", "partner-reply", "change"])
    agents.on(event, () => update({ isNew: inLog() !== drawn }));
  update();
  return { update };
}
