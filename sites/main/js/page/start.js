// Everything after the first look: the questions, the desks, the visit, its scenes and its guide.

import { Count } from "../../count/count.js";
import { t } from "../../ui/translate.js";
import { plug } from "../early.js";
import { opensFridge } from "../fridge-asks.js";
import { learnLife, practise } from "../life.js";
import { Partners } from "../partners.js";
import { since } from "../since.js";
import { Story } from "../story.js";
import { Visit } from "../visit.js";
import { comingBack } from "./again.js";
import { appointment } from "./appointment.js";
import { citeGuard } from "./citeguard.js";
import { isHere } from "./brought.js";
import { edge } from "./edge.js";
import { fridge } from "./fridge.js";
import { hospitalIn } from "./from-hospital.js";
import { listening } from "./listening.js";
import { memory } from "./memory.js";
import { nextScenes } from "./next-scenes.js";
import { pictures } from "./pictures.js";
import { Places } from "./places.js";
import { sowClock } from "./sow-clock.js";
import { openVoice } from "./voice.js";
import { whose } from "./whose.js";
import { fromMe, short } from "./wording.js";

/** Without its two lists the page is nothing. So a line that is gone for a moment gets more chances, after so many milliseconds. */
const PAUSES = [1000, 2000, 4000];
async function patiently(open) {
  for (const pause of PAUSES) {
    try {
      return await open();
    } catch {
      await new Promise((later) => setTimeout(later, pause));
    }
  }
  return open();
}

/** Loads the page as if for the first time. The browser must forget the place, or it brings it back. */
function openAfresh() {
  history.replaceState(null, "", plug ? `./?pulled=${plug}` : "./"); // whoever has pulled a plug puts it back in themselves
  scrollTo({ top: 0, behavior: "instant" }); // otherwise the page stands where the visitor was in the sheet, in the middle of the first screen
  location.reload();
}

/**
 * Opens the visit. Returns the page: what the scenes share. `hospital` is the code of the hospital whose
 * page sent the visitor here, if one did, and `kept` a visit to open instead of the one in this tab (../example.js).
 */
export async function start({ stage, arrive, base, hospital = null, kept = null }) {
  const saved = kept ?? memory.read();
  if (saved) import("./sheet.js").catch(() => {}); // they may have been there when they loaded the page again
  const isAhead = Boolean(saved || location.hash); // the first place may be one of the next scenes
  const [count, ahead] = await Promise.all([
    patiently(() => Count.open({ base })),
    isAhead ? import("./scenes.js").catch(() => null) : null, // the scene itself tries again
  ]);
  const visit = new Visit({ catalogue: count.catalogue, count });
  const regions = new Map(); // region id > what it last said, once it was asked
  const mark = saved?.mark ?? String(Math.random());
  let opening = null;
  let isRestored = !saved; // whether what the desks had sent before a reload is here again, or can't be had

  const page = {
    visit,
    stage,
    arrive,
    places: null,
    voice: null,
    /** What happened in this visit, for "Who did what". */
    story: null,
    /** Asks another team's website whether studies have been withdrawn: citeguard.js. */
    citeGuard: null,
    /** Asks whether new words on the first screen are about the same person and the same joint: again.js. */
    isStillTheSame: null,
    /** Asks another one for its list of what can be sown when: sow-clock.js. */
    sowClock: null,
    /** What the visitor just said, while an AI reads it. */
    hearing: "",
    /** The questions about the visitor, round by round. A new goal can bring another round. */
    rounds: saved?.rounds ?? [],
    /** How many messages there were when a hospital was last chosen, or found to be the wrong one. */
    hospitalAt: saved?.hospitalAt ?? 0,
    /** Whether the visitor has said that it is about themselves, whatever their words sound like, or for whom it is: "mum". */
    forMe: saved?.forMe ?? false,
    forThem: saved?.forThem ?? null,
    /** The page for the fridge: the month they chose, the request and what came back. See fridge-page.js. */
    fridge: saved?.fridge ?? {},
    keepFridge(news) {
      Object.assign(this.fridge, news);
      keep();
    },
    /** Whose joint it is: "mum", or null for the visitor's own. It stays on this page, like the taps. */
    get whose() {
      return whose(this);
    },
    /** A tap says so: null for the visitor, or "mum". */
    itIsFor(person) {
      this.forMe = !person;
      this.forThem = person;
      keep();
    },

    /** The partner sites. After a failure the next call tries again. */
    partners() {
      opening ??= Partners.open({ base, count }).then(
        (partners) => (visit.partners = partners),
        (error) => {
          opening = null;
          throw error;
        },
      );
      return opening;
    },

    /** The goals people were asked about and the visitor kept, in order. */
    get goals() {
      return visit.goals.filter((goal) => goal.state === "kept" && goal.question);
    },

    /** Takes what the visitor typed on the first page, or one of the examples there. */
    say(text, options) {
      return this.voice.guide.send(text, options);
    },

    /** An AI has begun to read what the visitor typed. */
    listen(text) {
      const { scene, view } = this.places.now;
      if (scene !== "arrive" || view) return;
      this.hearing = text;
      this.places.go({ scene, view: "listening" }, { byGuide: true });
    },

    /** Whether what the visitor typed is the poster now, or will be as soon as an AI begins. Its title says who reads it. */
    get isTheirPoster() {
      const { scene, view } = this.places.now;
      return scene === "arrive" && view !== "pictures";
    },

    /** The guide has finished. The visitor must not be left on a screen that waits. */
    afterTurn(turn) {
      const { scene, view } = this.places.now;
      this.hearing = "";
      if (opensFridge(turn.text)) return this.places.go({ scene: "sheet", view: "fridge" });
      if (view === "listening" || view === "pictures") {
        const heard = visit.goals.some((goal) => goal.state === "heard");
        this.places.go(heard ? { scene: "heard" } : { scene, view: "pictures" });
      } else if (turn.byWords && scene === "arrive") {
        this.places.go({ scene, view: "pictures" });
      }
    },

    /** Brings on stage what a partner site sent. With `replace` it takes the place of what stands there, with `byGuide` nobody has tapped for it. */
    show(refs, options) {
      const { scene, question } = this.places.now;
      this.places.go({ scene, question, view: "found", refs }, options);
    },

    /** On from the goals: to the questions about the visitor that are still open, or past them. */
    goOn() {
      visit.agree();
      if (this.goals.length) this.places.go({ scene: "about" });
      else this.places.go({ scene: "sheet" });
    },

    nextAsk() {
      const { round, ask, question } = this.places.now;
      if (ask + 1 < this.rounds[round].length) this.places.go({ scene: "about", round, ask: ask + 1, question });
      else this.places.go({ scene: "answer", question: question ?? this.goals[0].question });
    },

    /** What comes after the answer to a question: the next goal, or the sheet. */
    after(question) {
      const next = this.goals[this.goals.findIndex((goal) => goal.question === question) + 1];
      if (!next) return { place: { scene: "sheet" }, say: fromMe(t`Make a page for my appointment`, this.whose) };
      return {
        place: { scene: "answer", question: next.question },
        say: t`Next: ${short(visit.questions.get(next.question))}`,
      };
    },

    /** What each region of desks last said. One whose numbers don't fit for one goal stays marked as left out, whatever it says about the next. */
    heardFrom(region) {
      if (regions.get(region.id)?.reason !== "apart") regions.set(region.id, region);
      this.voice.asked.update();
    },
    asked({ withNames = false } = {}) {
      const asked = count.regions.map(({ id }) => regions.get(id)).filter(Boolean); // not in the order in which they answered
      if (!withNames) return asked;
      return count
        .desks()
        .catch(() => [])
        .then((desks) =>
          asked.map((region) => ({
            name: t(region.name),
            desks: region.desks,
            ok: region.ok,
            reason: region.reason,
            state: region.ok ? t`added up` : t`left out`,
            list: desks.filter((desk) => desk.region === region.id),
          })),
        );
    },

    /** Clears the visit. `words` are the first of a new one. */
    startAgain(words = "") {
      memory.forget(words);
      this.voice.agents.reset();
      openAfresh();
    },
  };

  /** The same question for the visitor's joint, or null when nobody was asked it about that one. */
  const forTheirs = (id) =>
    visit.joint ? visit.finder.forJoint(id, visit.joint) : visit.questions.has(id) ? id : null;

  /** Whether a question about the visitor still counts for something: for `question`, or without one for a goal they keep. */
  function isOfUse({ name }, question) {
    const [trait, id] = name.split(":");
    const about = question ? [question] : page.goals.map((goal) => goal.question);
    return about.some((one) => (id ? one === id : visit.questions.get(one).traits.includes(trait)));
  }

  /**
   * The place that can be shown when somebody wants this one. The browser's buttons lead to places from before
   * the visitor left a goal out, or said that it is the other joint.
   */
  function fit(wanted) {
    const { scene, view, part } = wanted,
      question = wanted.question ? forTheirs(wanted.question) : undefined;
    if (question === null) return fit({ scene: "heard" });
    const place = { ...wanted, question };
    if (view === "listening" && !page.voice.agents.busy && !page.hearing) return { scene: "arrive" };
    if (view === "found" && isRestored && !isHere(page, place.refs)) return fit({ scene, question });
    if (view) return place;
    if (scene === "heard" && visit.joint && !visit.goals.length) return { scene, view: "pictures" };
    if (scene === "answer" && !question) return fit({ scene: "heard" });
    if (scene === "answer") {
      if (!visit.toAsk(question).length) return part ? { scene, question, part } : { scene, question };
      // Before the visitor has tapped, nobody can be like them. The guide can still show everyone.
      const everyone = place.everyone || visit.shown(question)?.group === "everyone";
      return everyone ? { scene, question, everyone } : fit({ scene: "about", question });
    }
    if (scene !== "about") return part ? { scene, part } : { scene };
    if (place.ask !== undefined) {
      const ask = page.rounds[place.round]?.[place.ask];
      if (ask && isOfUse(ask, question)) return place;
      return fit(question || page.goals.length ? { scene, question } : { scene: "heard" });
    }
    const asks = visit.toAsk(question ?? null);
    if (asks.length) return { scene, round: page.rounds.push(asks) - 1, ask: 0, question };
    return page.goals.length ? { scene: "answer", question: question ?? page.goals[0].question } : { scene: "sheet" };
  }

  /**
   * Whoever comes from a hospital's page has chosen that hospital, unless they choose another one before the
   * list of hospitals is there. A code that we don't know changes nothing.
   */
  async function comesFrom(code) {
    const isStill = since(() => visit.snapshot().hospital);
    const desk = (await page.partners()).hospital(code.toUpperCase());
    if (desk && isStill()) visit.setHospital(desk.code);
  }

  /** Where an address leads. The id of a question works like a tap on its picture. */
  function named(name) {
    if (!name) return { scene: "arrive" };
    const code = hospitalIn(name);
    if (code !== null) {
      comesFrom(code).catch(() => {}); // without the list of hospitals they can still choose theirs later
      return null;
    }
    if (name === "how") return { scene: "arrive", part: name };
    if (name === "/fridge") return { scene: "sheet", view: "fridge" };
    const question = visit.questions.get(name);
    if (!question) return null;
    if (visit.joint !== question.joint) visit.setJoint(question.joint);
    visit.add(name);
    return { scene: "about", question: name };
  }

  function keep() {
    const { agents } = page.voice;
    memory.keep({
      mark,
      place: page.places?.now,
      visit: visit.snapshot(),
      agents: agents.snapshot(),
      rounds: page.rounds,
      hospitalAt: page.hospitalAt,
      forMe: page.forMe,
      forThem: page.forThem,
      fridge: page.fridge,
      story: page.story.notes,
    });
  }

  /** What a message is read with is a large part of the page. It comes while they write one, and whoever only taps never needs it. */
  const learn = () => {
    visit.finder.learn(visit.text);
    return learnLife(visit.finder, visit.text).then(() => {
      practise(visit.finder);
    }); // nobody waits for that
  };

  /** Somebody who doesn't write in English has the few sentences that matter in their own language, too: hers.js. */
  page.inHers = Promise.resolve(); // ends when the second language is there, or when there is none
  const asWell = () => {
    if (visit.finder.english) return;
    page.inHers = import("./her-language.js").then(({ learn }) => learn(page)).catch(() => {}); // without it the page is in English
    return page.inHers;
  };

  // The page was loaded again while an AI was reading. Nobody has answered, so the words go back into the box, and count as not said.
  const isUnread = saved && history.state?.place?.view === "listening";

  try {
    if (isUnread)
      saved.agents.transcript.splice(
        Math.max(
          0,
          saved.agents.transcript.findLastIndex(({ who }) => who === "visitor"),
        ),
      );
    if (saved) visit.restore(saved.visit); // cards and the hospital come when their desks answer
    if (visit.text) await Promise.all([learn(), asWell()]); // before anything is drawn, because what they wrote says whose knee it is
    page.voice = openVoice(page, { base, saved: saved?.agents });
    page.story = new Story({ visit, agents: page.voice.agents, notes: saved?.story });
    page.citeGuard = citeGuard(page);
    page.sowClock = sowClock(page);
  } catch (error) {
    // A visit that an older version of this page kept may be unreadable. Then the visitor starts again.
    if (!saved) throw error;
    memory.forget();
    openAfresh();
    return new Promise(() => {}); // this page is over
  }
  const box = document.getElementById("say");
  const begin = () => {
    const learned = learn();
    learned.then(() => page.voice.agents.getReady());
    // Only for eyes, so the page is whole without it.
    Promise.all([import("./play-along.js"), learned]).then(
      ([{ playAlong }]) => playAlong(box, page),
      () => {},
    );
  };
  // What was heard in these words is on the page, so they were said. The guide had only not finished its sentence when the page was loaded again.
  if (saved && !isUnread && box.value.trim() === visit.words.at(-1)) box.value = "";
  if (box.value)
    begin(); // they began before the page was whole
  else document.addEventListener("input", begin, { once: true });
  const [toGuide, toHow] = ["guide-link", "how-link"].map((id) => document.getElementById(id));
  const comeback = comingBack(page);
  page.isStillTheSame = comeback.isStillTheSame;
  const first = {
    section: arrive.section,
    title: "",
    show() {
      stage.arrive();
      stage.stand(arrive.stand);
      comeback.show(visit.goals.length > 0);
    },
  };
  const next = nextScenes(page, ahead);
  if (!isAhead)
    for (const sign of ["input", "pointerdown", "click"])
      addEventListener(sign, () => next.come().catch(() => {}), { once: true });
  page.places = new Places({
    visit,
    fit,
    named,
    scenes: {
      arrive: first,
      listening: listening(page),
      pictures: pictures(page),
      ...next.scenes,
      sheet: appointment(page),
      fridge: fridge(page),
    },
    onGo: (place, before, byGuide) => {
      page.voice.moved(place, before, byGuide);
      const isFirst = place.scene === "arrive" && !place.view; // it has a message box of its own
      toHow.hidden = !isFirst;
      toGuide.hidden = isFirst;
      keep();
    },
    opened: edge(document.getElementById("guide")),
    isSlow: () => stage.crowd.slow,
    mayGo: (question) => page.voice.figure.mayGo(question),
    mark,
  });
  if (isUnread) arrive.write(visit.words.at(-1) ?? "");
  const isSignedIn = /[?&](?:code|error)=/.test(location.search); // so ends the address that a sign-in leads back to
  page.places.start({ last: kept || (isSignedIn && saved?.place?.view !== "listening") ? saved?.place : null });
  page.voice.ready.then(() => page.places.markAgain());
  // The browser's Back button can bring this page back as it was, with a visit that was cleared since.
  addEventListener("pageshow", ({ persisted }) => {
    if (persisted && memory.isOld) location.reload();
  });
  // With the other joint come other questions. The old rounds keep their numbers, because steps in the history lead to them.
  visit.on("change", ({ what }) => {
    if (what === "joint") page.rounds = page.rounds.map(() => []);
  });
  visit.on("change", ({ what }) => {
    if (what === "words") asWell();
    if (what === "goals" && page.goals.length) count.ahead(page.goals[0].question);
  });
  visit.on("change", keep);
  page.voice.agents.on("said", keep);
  page.voice.agents.on("sent", keep); // "Who did what" knows of it after a reload, too, whether or not an answer came
  page.voice.agents.on("offers", keep); // a "No" to an offer counts after a reload, too
  page.voice.agents.on("asks-back", keep);
  page.voice.agents.on("go-between", keep);
  page.sowClock.onChange(keep); // its list is asked for once in a visit
  // Early, so that the desks are there when the guide wants to ask one.
  (hospital === null ? page.partners() : comesFrom(hospital))
    .catch(() => {})
    .then(() => visit.restored)
    .finally(() => {
      isRestored = true;
      const { now } = page.places;
      if (now.view === "found") page.places.go(now, { replace: true }); // or on to the scene behind it
    });
  return page;
}
