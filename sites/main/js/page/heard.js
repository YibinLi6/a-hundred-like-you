// Scene 2: the visitor's own words, each next to the question people were really asked. Every goal
// is a band in the colours of its world, the same it will have on stage later. What nobody was ever
// asked has no number of its own. While that is all they said, the page goes on with the closest question
// by itself, and shows it as it shows every other goal (Visit.closestFor). All that has the same closest question
// is one band. Next to a goal with a question of its own the page takes nothing for them: then such a wish has no
// world, and its band has no colour.

import { fold } from "../../agents/quotes.js";
import { calm, el, fill, keepAbove, onResize } from "../../ui/dom.js";
import { tell } from "../../ui/ears.js";
import { langOf, SPACE, t, together } from "../../ui/translate.js";
import { isOtherWay } from "../../agents/up-or-down.js";
import { broughtBy } from "./cards.js";
import { colours, handUp, person } from "./figures.js";
import { askForWhom } from "./for-whom.js";
import { hers } from "./hers.js";
import { widestIn } from "./widest.js";
import { askedOthers, fromMe, lower, MY_JOINT } from "./wording.js";

const COUNT = [null, null, t`two`, t`three`, t`four`, t`five`, t`six`];
/** Why nobody is asked anything before the number for most worries: no answer helped (research/README.md). */
const noQuestions = (several) =>
  several
    ? t`No questions this time. Whatever people said before the operation, these numbers were much the same.`
    : t`No questions this time. Whatever people said before the operation, this number was much the same.`;

/** The title counts what they said, because on a phone the second band can lie below the edge of the screen. */
function titleFor(goals) {
  const said = goals.some((goal) => goal.quote);
  if (goals.length < 2) return said ? t`Here is what I heard` : t`Here is what you chose`;
  const several = COUNT[goals.length] ?? goals.length;
  return said ? t`I heard ${several} things` : t`You chose ${several} things`;
}

export function heard(page) {
  const { visit } = page;
  const section = document.getElementById("heard");
  const title = el("h1", { class: "t-title", id: "heard-title", tabindex: "-1" });
  const under = el("p", { class: "t-lead" });
  const forWhom = askForWhom(page, () => {
    if (!visit.joint) draw();
  }); // "My mum's knee" is "My knee" then
  const bands = el("ul", { class: "bands" });
  const madeBy = el("div", { class: "translated" }); // who has put the questions into the visitor's language
  const foot = el("div", { class: "foot" });
  const next = el("button", { class: "btn", type: "button", onClick: goOn });
  const below = el("button", { class: "words", type: "button", hidden: true, onClick: down }); // "1 more below"
  const stand = el("div", { class: "stand", dataset: { stand: "" } });
  fill(section, el("div", { class: "head" }, title, under), forWhom.element, bands, madeBy, foot, stand);

  /**
   * The goals that the foot covers, because the list is too long for the window. Of a goal whose words are in sight only
   * the picture is, or the choice of another closest question: "1 more below" would be one more goal. The button in a goal
   * can be tapped a little beyond the goal's own edge, and that covers nothing.
   */
  const covered = () => {
    const { top } = foot.getBoundingClientRect(),
      isUnder = (part) => part.getBoundingClientRect().bottom > top + 1;
    return [...bands.children].filter(
      (band) =>
        isUnder(band) && [...band.children].some((part) => !part.matches("img, .instead > .closest") && isUnder(part)),
    );
  };
  function look() {
    const { length } = covered();
    below.hidden = length === 0;
    if (length > 0) fill(below, t`${length} more below`);
  }
  function down() {
    const [next] = covered();
    scrollBy({
      top: next.getBoundingClientRect().bottom - foot.getBoundingClientRect().top,
      behavior: calm() ? "instant" : "smooth",
    });
    next.querySelector("button").focus({ preventScroll: true });
  }

  let hasNext = false; // whether there is anything to go on with
  /**
   * The way on is always in sight. On a large screen the foot is, however long the list. Where there is no
   * room for that only the guide's bar is, so there the bar has the button.
   */
  function putNext() {
    const { guide } = page.voice,
      isFocused = document.activeElement === next;
    if (hasNext && page.stage.free && getComputedStyle(foot).position !== "sticky") guide.step(next);
    else {
      guide.step(null);
      if (hasNext && foot.firstChild !== next) foot.prepend(next);
    }
    if (isFocused) next.focus({ preventScroll: true });
  }
  function settle() {
    if (section.hidden) return;
    putNext();
    look();
  }
  onResize(section, settle);
  keepAbove(document.getElementById("guide"), () => foot.querySelector(".switch")); // "My knee", "My hip"

  const isIn = (part, id) => part.dataset.goal.split(" ").includes(id); // one band can have several goals

  /** `alike` are the goals with the same closest question, when the page goes on with that one. */
  function band(goal, alike) {
    const question = visit.questions.get(goal.question);
    const isOut = goal.state === "dropped"; // then their words stand in a line of the page's own, else the heading has their direction
    const words = goal.quote ? theirWords(goal, isOut && "auto") : t(question.name);
    if (isOut) {
      const out = el("p", { class: "t-lead", id: `out-${goal.id}` }, t`Left out: ${words}`);
      return el(
        "li",
        { class: "band out", dataset: { goal: goal.id } },
        out,
        el(
          "button",
          {
            class: "words",
            type: "button",
            "aria-describedby": out.id,
            dataset: { careful: "" },
            onClick: () => visit.keep(goal.id),
          },
          t`Put it back`,
        ),
      );
    }
    if (alike) return instead(alike);
    const { name, drop } = heading(goal, words);
    if (!question) return unasked(goal, name, drop);
    const { when, what } = askedOthers(question);
    return el(
      "li",
      { class: "band", dataset: { goal: goal.id }, style: colours(question.scene) },
      person(question, { size: 190 }),
      el(
        "div",
        { class: "said" },
        name,
        el("p", {}, when && [when, SPACE], what, hers.line("", when, what), notTheirWay(goal, question)),
        broughtBy(page, (card) => card.goal === goal.id),
      ),
      drop,
    );
  }

  /** Under a question about the stairs, for whoever wrote only of the other way. */
  function notTheirWay({ quote }, { scene, joint }) {
    if (scene !== "stairs" || !quote || !isOtherWay(fold(quote).text, joint)) return null;
    return el(
      "span",
      { class: "not-theirs" },
      joint === "knee"
        ? t`People were asked about going down, not up.`
        : t`People were asked about going up, not down.`,
    );
  }

  const theirWords = ({ quote }, dir = null) =>
    el("q", { class: "whole-words", lang: langOf(quote, visit.finder.language), dir }, quote);

  /**
   * Everything that was heard is in, and one tap leads on. So a goal has nothing to press but the way out. Its button says
   * the same for each, so whoever hears it is told whose it is.
   */
  function heading(goal, words) {
    const name = el(
      "h2",
      { id: `goal-${goal.id}`, dir: goal.quote && "auto", style: { "--widest": widestIn(goal.quote || words) } },
      words,
    );
    const drop = el(
      "button",
      { class: "words", type: "button", "aria-describedby": name.id, onClick: () => visit.drop(goal.id) },
      t`Not this`,
    );
    return { name, drop };
  }

  /** What else comes close to these goals: at most two questions, first those that do for most of them. */
  function alsoClose(goals, question) {
    const all = goals.flatMap(({ closest }) => closest),
      times = (id) => all.filter((one) => one === id).length;
    return [...new Set(all)]
      .filter((id) => id !== question.id && visit.questions.has(id))
      .sort((a, b) => times(b) - times(a))
      .slice(0, 2)
      .map((id) => visit.questions.get(id));
  }

  /** Nobody was asked about these goals, and the page goes on with their closest question. One tap takes another one for all of them. */
  function instead(goals) {
    const question = visit.questions.get(visit.closestFor(goals[0].id)),
      { when, what } = askedOthers(question),
      others = alsoClose(goals, question);
    const counted = visit.goals.find((one) => one.question === question.id)?.id,
      isOne = goals.length === 1;
    const names = goals.map((goal) => heading(goal, theirWords(goal)));
    const nobody = isOne ? t`Nobody was asked about this.` : t`Nobody was asked about these.`,
      closest = when ? t`The closest question was asked only afterwards:` : t`The closest question:`;
    const take = ({ id }) => {
      visit.takeInstead(question.id, id);
      tell(together(t`The closest question:`, askedOthers(visit.questions.get(id)).what));
    };
    return el(
      "li",
      { class: "band instead", dataset: { goal: goals.map(({ id }) => id).join(" ") }, style: colours(question.scene) },
      person(question, { size: 190 }),
      el(
        "div",
        { class: "said" },
        isOne
          ? names[0].name
          : el(
              "ul",
              { class: "wishes" },
              names.map(({ name, drop }, i) => el("li", { dataset: { goal: goals[i].id } }, name, drop)),
            ),
        el("p", {}, el("b", {}, nobody), SPACE, closest, SPACE, what, hers.line("", nobody, closest, what)),
        broughtBy(page, (card) => Boolean(counted) && card.goal === counted),
      ),
      isOne && names[0].drop,
      others.length > 0 &&
        el(
          "div",
          { class: "closest" },
          el("p", {}, t`Or is this closer?`),
          others.map((other) =>
            el("button", { class: "btn small line", type: "button", onClick: () => take(other) }, lower(t(other.name))),
          ),
        ),
    );
  }

  function unasked(goal, name, drop) {
    const inUse = (id) => visit.goals.some((other) => other.question === id && other.state !== "dropped");
    const closest = goal.closest.map((id) => visit.questions.get(id)).filter(Boolean);
    return el(
      "li",
      { class: "band unasked", dataset: { goal: goal.id } },
      handUp({ size: 190 }),
      el(
        "div",
        { class: "said" },
        name,
        el(
          "p",
          {},
          el("b", {}, t`Nobody was asked about this, so there is no number for it.`),
          SPACE,
          t`It goes on the page for the appointment, as a question for the surgeon.`,
        ),
      ),
      drop,
      closest.length > 0 &&
        el(
          "div",
          { class: "closest" },
          el("p", {}, closest.length === 1 ? t`The closest question is` : t`The closest questions are`),
          closest.map((question) =>
            el(
              "button",
              {
                class: "btn small line",
                type: "button",
                "aria-pressed": String(inUse(question.id)),
                onClick: () => visit.add(question.id, { from: goal.id }),
              },
              lower(t(question.name)),
            ),
          ),
        ),
    );
  }

  function sayJoint(joint) {
    visit.setJoint(joint);
    const { agents, guide } = page.voice;
    if (agents.busy) return;
    const words = agents.closest || agents.unsaid;
    if (words) guide.say(words);
    else guide.hush(); // it asked the same, or said something before that
    agents.unsaid = null;
  }

  /** Whom it is for comes above the list. But where the title asks something itself, the answers to that come first. */
  const putForWhomBefore = (part) => {
    if (part.previousElementSibling !== forWhom.element) part.before(forWhom.element);
  };

  function askJoint() {
    hasNext = false;
    putForWhomBefore(stand);
    forWhom.draw(Boolean(page.whose) || page.forMe); // one question after the other, unless the page speaks of somebody already
    const which = t`Is it a knee or a hip?`;
    fill(title, which);
    fill(under, hers.line("", which));
    fill(bands);
    fill(madeBy, hers.madeBy());
    fill(
      foot,
      el(
        "div",
        { class: "switch across huge" },
        ["knee", "hip"].map((joint) =>
          el(
            "button",
            { class: "whole-words", type: "button", onClick: () => sayJoint(joint) },
            fromMe(MY_JOINT[joint], page.whose),
            hers.line("", fromMe(MY_JOINT[joint], page.whose)),
          ),
        ),
      ),
      el("p", { class: "t-lead" }, t`People were asked different things about each.`),
    );
  }

  /** The button is the yes to what stands above it. It says what comes next, so that nobody is surprised by questions. */
  function whatNext(questions) {
    const { size } = new Set(questions.flatMap(({ id }) => visit.toAsk(id).map(({ name }) => name)));
    if (questions.length === 0) return fromMe(t`Make a page for my appointment`, page.whose);
    if (size === 0) return t`Yes, show me how it went`;
    return size === 1 ? t`Yes, go on: 1 short question` : t`Yes, go on: ${size} short questions`;
  }

  let tapped = null; // the button that is being tapped. In Safari it does not get the focus
  section.addEventListener(
    "click",
    ({ target }) => {
      tapped = target.closest("button");
    },
    true,
  );
  section.addEventListener("click", () => {
    tapped = null;
  });

  /**
   * Whoever is at a button finds it again when everything is written anew, or the one that has taken its
   * place. Once they have said which joint it is, the title has something new to say.
   */
  function holdingFocus(write) {
    const at = tapped ?? document.activeElement,
      [goal] = at.closest("[data-goal]")?.dataset.goal.split(" ") ?? [],
      isChoice = at.closest(".instead .closest") !== null;
    write();
    if (at === document.activeElement) return;
    const places = [...bands.querySelectorAll("[data-goal]")].filter((part) => isIn(part, goal)); // the band, and in a band for several the line of this one
    const place = at.closest(".switch") ? null : goal ? places.at(isChoice ? 0 : -1) : foot,
      buttons = [...(place?.querySelectorAll("button") ?? [])];
    const same = buttons.find(({ textContent }) => textContent === at.textContent);
    const first = buttons.find(
      (one) =>
        one.matches(isChoice ? ".closest > button" : "[data-goal] > button, .foot > button") && one.offsetHeight > 0,
    );
    (same ?? first ?? title).focus({ preventScroll: true });
  }

  function draw() {
    if (visit.joint) list();
    else askJoint();
    settle();
  }

  function list() {
    const kept = visit.goals.filter((goal) => goal.state !== "dropped"),
      closest = new Set(kept.map(({ id }) => visit.closestFor(id)).filter(Boolean));
    const questions = [...new Set([...kept.flatMap(({ question }) => question ?? []), ...closest])].map((id) =>
      visit.questions.get(id),
    );
    const isShown = ({ question, state }) => state === "dropped" || !closest.has(question); // the others stand with the wish they are the closest question to
    fill(title, titleFor(visit.goals.filter(({ quote, from }) => quote || !from)));
    putForWhomBefore(bands);
    forWhom.draw();
    const asked =
      questions.length > 0 &&
      closest.size === 0 &&
      (visit.goals.length === 1 ? t`Below it is what others were asked.` : t`Below each is what others were asked.`);
    fill(under, kept.length > 0 && [t`Is that right?`, asked && [SPACE, el("span", {}, asked)]]);
    const loose = broughtBy(page, (card) => !card.goal && card.joints.includes(visit.joint));
    const alikeTo = ({ id }) =>
      closest.has(visit.closestFor(id)) && kept.filter((one) => visit.closestFor(one.id) === visit.closestFor(id));
    const shown = visit.goals
      .filter(isShown)
      .map((goal) => [goal, alikeTo(goal)])
      .filter(([{ id }, alike]) => !alike || alike[0].id === id); // one band for all that are alike
    fill(
      bands,
      shown.map(([goal, alike]) => band(goal, alike)),
      loose && el("li", { class: "band more" }, loose),
    );
    fill(madeBy, bands.querySelector(".hers") && hers.madeBy());
    hasNext = kept.length > 0;
    fill(next, whatNext(questions));
    fill(
      foot,
      el(
        "button",
        {
          class: hasNext ? "btn line" : "btn",
          type: "button",
          onClick: () => page.places.go({ scene: "heard", view: "pictures" }),
        },
        t`Something else`,
      ),
      below,
      questions.length > 0 &&
        questions.every(({ traits }) => traits.length === 0) &&
        el("p", {}, noQuestions(questions.length > 1)),
    );
  }

  let watching = null;
  /** The goals are kept with this, one after the other. Nobody needs to see that here any more. */
  function goOn() {
    watching();
    watching = null;
    page.goOn();
  }
  return {
    section,
    title: t`Here is what I heard`,
    show() {
      page.stage.arrive();
      watching ??= visit.on("change", ({ what }) => {
        if (["goals", "joint", "cards"].includes(what)) holdingFocus(draw);
      });
      addEventListener("scroll", look, { passive: true });
      addEventListener("resize", settle);
      draw();
      page.stage.stand(stand); // now that the bar has its height
    },
    leave() {
      watching?.();
      watching = null;
      removeEventListener("scroll", look);
      removeEventListener("resize", settle);
      page.voice.guide.step(null);
    },
  };
}
