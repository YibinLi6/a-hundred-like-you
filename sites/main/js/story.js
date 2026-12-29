// What happened in this visit, in its order. steps.js makes the story of it that "Who was asked" begins with.
//
// The words of the visit stand in the transcript of the agents, and every call in their log. What neither of them has,
// such as a tap or a count, is noted here when it happens. Nothing of this leaves the page: it is kept with the visit
// (page/memory.js), and no agent gets to see it.

/**
 * What happened, in its order. A note is one of these:
 *   { line }       a line of the transcript, by its place there
 *   { sent }       an entry of the log, by its id
 *   { read }       what the page made of a proposal, or of the words without one: { goals, refused, by }, see Visit
 *   { chosen }     the goals that the visitor has tapped, so far: [{ id, question }]
 *   { tapped }     how many questions about themselves they have answered and skipped, so far: { answered, skipped }
 *   { counted }    a figure that was counted for them: { question, share, people, desks, region, isLikeThem }, where region
 *                  is the id of one that is in it
 *   { decided }    their yes or no to what the guide offered to ask: see VisitAgents
 *   { allowed }    their yes or no to a request that an AI has written, or that nobody had offered
 *   { back }       that they have answered what a desk asked back with its entry `id`: { id, question, isSent }
 *   { pressed }    the words on a button with which they had the page itself ask other websites
 */
export class Story {
  #visit;
  #agents;
  #asksLeave = false;

  /** `notes` are those from before a reload. Without them a visit that goes on begins with what the agents remember. */
  constructor({ visit, agents, notes = null }) {
    this.#visit = visit;
    this.#agents = agents;
    const { transcript, log } = agents,
      isThere = ({ line, sent }) => (sent ? log.some(({ id }) => id === sent) : !(line >= transcript.length));
    this.notes =
      notes?.filter(isThere) ??
      [...transcript.map(({ at }, line) => ({ at, line })), ...log.map(({ at, id }) => ({ at, sent: id }))]
        .sort((one, other) => one.at.localeCompare(other.at))
        .map(({ at, ...note }) => note);

    agents.on("said", () => this.#note({ line: agents.transcript.length - 1 }));
    agents.on("ask-partner", ({ remembered }) => {
      this.#asksLeave = !remembered;
    });
    agents.on("sent", ({ id, kind }) => {
      if (kind === "partner" && this.#asksLeave) this.#note({ allowed: true });
      if (kind === "partner") this.#asksLeave = false;
      this.#note({ sent: id });
    });
    agents.on("partner-reply", ({ declined, another }) => {
      if (declined && !another) this.#note({ allowed: false });
    });
    agents.on("decided", (decided) => this.#note({ decided }));
    agents.on(
      "asks-back",
      ({
        entry: {
          id,
          asks: { question, state },
        },
      }) => {
        if (["sent", "yes", "no"].includes(state) && !this.notes.some(({ back }) => back?.id === id))
          this.#note({ back: { id, question, isSent: state === "sent" } });
      },
    );
    agents.on("change", ({ transcript }) => {
      if (transcript) this.notes = [];
    }); // they start again
    visit.on("read", ({ goals, refused, by }) => {
      const known = new Set(this.notes.flatMap(({ read }) => read?.goals.map(({ id }) => id) ?? [])),
        isNew = ({ id }) => !known.has(id);
      if (goals.some(isNew) || refused.length) this.#note({ read: { goals: goals.filter(isNew), refused, by } });
    });
    visit.on("change", ({ what }) => {
      if (what === "goals")
        this.#sinceThen(
          "chosen",
          visit.goals
            .filter(({ by, state, question }) => by === "tap" && state === "kept" && question)
            .map(({ id, question }) => ({ id, question })),
          [],
        );
      if (what === "taps") this.#sinceThen("tapped", this.#taps(), { answered: 0, skipped: 0 });
      if (what === "answer") this.#count();
    });
  }

  #note(note) {
    this.notes.push(note);
  }

  /** They have pressed a button that says whom the page then asks, by code. `words` are those on it. */
  press(words) {
    this.#note({ pressed: String(words) });
  }

  /** Notes how it is now, if that has changed. Taps one after the other are one note. */
  #sinceThen(what, now, atFirst) {
    const before = this.notes.findLast((note) => note[what]) ?? { [what]: atFirst },
      last = this.notes.at(-1);
    if (JSON.stringify(before[what]) === JSON.stringify(now)) return;
    if (last?.[what]) last[what] = now;
    else this.#note({ [what]: now });
  }

  #taps() {
    const all = this.#visit.snapshot().taps,
      answered = all.filter(([, value]) => value !== null).length;
    return { answered, skipped: all.length - answered };
  }

  // A figure counts once for the same answers. Whoever looks at everybody's in between has asked for no other count.
  #count() {
    const since = this.notes.slice(this.notes.findLastIndex(({ tapped }) => tapped) + 1);
    for (const { id: question } of this.#visit.counted()) {
      if (since.some(({ counted }) => counted?.question === question)) continue;
      const { answer, step } = this.#visit.shown(question),
        { people, share } = answer.steps[step] ?? answer.everyone;
      const { id: region } =
        this.#visit.count.regions.find((one) => !answer.regions.leftOut.some(({ id }) => id === one.id)) ?? {};
      if (people > 0)
        this.#note({
          counted: { question, share, people, desks: answer.desks, region, isLikeThem: step !== "everyone" },
        });
    }
  }
}
