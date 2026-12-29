// The crowd behind the words. A scene marks the free place it keeps for people with `data-stand`.
// The stage is as large as the screen and always ends at the foot of that place, wherever the words
// put it, so people keep their footing from scene to scene. When the guide's bar grows over that place,
// people move up, because what they do is the answer and nothing may cover it. The page takes its four
// colours from the crowd's world.

import { Crowd } from "../../crowd/crowd.js";
import { calm } from "../../ui/dom.js";

/** People do not move up any further than to a stage of this height, in pixels. */
const LOWEST = 56;
/** So high a head is about, in pixels. Of people who stand behind the bar at least so much shows above it, or nothing. */
const HEAD = 44;
/** So far a person or a tool may stick out of that place at its sides, in pixels. */
const ELBOWS = 20;
/** A strip beside the window's edge that is narrower than this stays empty, in pixels. */
const A_FEW = 120;
/** What somebody can press. Whoever does means that, and not the people behind it. */
const CONTROL = "a, button, input, label, select, summary, textarea, [role=button]";
/** A mouse tells its place more often than heads need to know it, and somebody who types does so with every letter. In milliseconds. */
const OFTEN = 90,
  SELDOM = 700;
/** People take notice of the page that is pushed on once in so many milliseconds. */
const RARELY = 6000;
/** From so far away, in pixels, those who stand below a box turn to it when somebody writes there. */
const HEARING = 420;
/** How long the last picture takes to fade when other people stand in the same places, and when the same people stand elsewhere in the next scene, in milliseconds. */
const FADE = 450,
  FADE_AWAY = 260;
/** The crowd lets one begin after the other. When a number changes, no more than this many wait for each other. */
const IN_A_ROW = 6;

export class Stage {
  #element;
  #bar; // the guide's bar at the foot of the screen
  #stand = null;
  #watch;
  #world = null; // the id of the question whose world it is, null for the first scene
  #stays = false; // whether the scene before this one was in the first world, too
  #apart = false; // whether they leave a gap for words
  #together = false; // whether they hurry to close it
  #cast = null; // "woman" or "man" while all hundred are that, null for everyone
  #forward = null; // { like, sex } while some people stand in front of the others
  #room = null; // where they may stand on their canvas: { top, height, width } in pixels
  #shown = null; // { counted, partly }: how many show that they do it, and with more trouble. Null as long as nobody shows anything
  #least = 0; // so high the bar counts at least, in pixels, however low it is
  #news = null; // stands for new words that nobody has seen yet, and is null as soon as they are on the screen
  /** Is called each time people may have got another place, because the words or the bar have changed. */
  onFit = () => {};

  /** `element` is hidden at first, so that people do not come in before they know where to stand. */
  constructor(element, { bar }) {
    this.#element = element;
    this.#bar = bar;
    this.crowd = new Crowd(element);
    this.#listen();
    this.#watch = new ResizeObserver(() => this.fit());
    for (const part of [document.body, bar]) this.#watch.observe(part);
    let picture = null;
    addEventListener("beforeprint", () => {
      picture?.remove(); // some browsers say it twice
      picture = this.#picture();
    });
    addEventListener("afterprint", () => picture?.remove());
  }

  /**
   * Movement beside a text is hard on some readers. So everybody stands still once they have come in or have shown
   * what they had to show. After that they only answer: they look at the mouse, at the box in which somebody writes,
   * and up to a finger.
   */
  #listen() {
    /** Calls `answer` for such events, but not again within `pause` milliseconds. */
    const on = (kinds, pause, answer) => {
      let last = -Infinity;
      for (const kind of kinds) {
        addEventListener(
          kind,
          (event) => {
            if (this.#element.hidden || event.timeStamp - last < pause) return;
            last = event.timeStamp;
            answer(event);
          },
          { capture: true, passive: true },
        );
      }
    };
    on(["pointermove"], OFTEN, ({ pointerType, clientX, clientY }) => {
      if (pointerType !== "touch") this.crowd.attend(...this.#at(clientX, clientY));
    });
    on(["click"], 0, ({ target, detail, clientX, clientY }) => {
      if (detail && !target.closest?.(CONTROL)) this.crowd.greet(...this.#at(clientX, clientY));
    });
    on(["input", "focusin"], SELDOM, ({ target }) => {
      if (target.matches?.("input, textarea")) this.crowd.attend(...this.#below(target), { most: 5, reach: HEARING });
    });
    on(["wheel", "touchmove"], RARELY, () => this.crowd.stir());
  }

  /** Where a point of the window is on the crowd's canvas. */
  #at(x, y) {
    const { left, top } = this.#element.getBoundingClientRect();
    return [x - left, y - top];
  }
  /** The middle of the lower edge of a `box`, on the crowd's canvas. */
  #below(box) {
    const { left, width, bottom } = box.getBoundingClientRect();
    return this.#at(left + width / 2, bottom);
  }

  /** In the first scene a few people near the `box` do what these `scenes` are about. With none they stop. */
  play(scenes, box) {
    if (!this.#element.hidden) this.crowd.play(scenes, ...this.#below(box));
  }

  /** On paper people stand between the words as a picture, and nobody is still on the way. */
  #picture() {
    if (this.#element.hidden || !this.#room) return null;
    this.crowd.finish();
    const people = this.#element.querySelector("canvas"),
      dots = people.width / this.#room.width;
    const picture = document.createElement("canvas"),
      size = { width: people.width, height: Math.round(this.#room.height * dots) };
    // Chrome prints a canvas a little too small, unless it holds a finished picture. Safari before 16.4 can make none.
    const copy = typeof OffscreenCanvas === "function" ? new OffscreenCanvas(1, 1) : picture;
    Object.assign(picture, size);
    Object.assign(copy, size);
    copy.getContext("2d").drawImage(people, 0, -Math.round(this.#room.top * dots));
    if (copy !== picture) picture.getContext("bitmaprenderer").transferFromImageBitmap(copy.transferToImageBitmap());
    this.#stand.append(picture);
    return picture;
  }

  /** Everybody stands about in the first scene. */
  arrive() {
    this.#enter("arrive");
    this.#cast = null;
  }

  /** The world of a question of the catalogue: its place and its colours, with the hundred still unknown. */
  worldOf({ id, scene, joint }) {
    this.#enter(scene, { joint, question: id });
  }

  /** Changes the crowd's world, and the colours of the page with it. */
  #enter(name, options) {
    this.#stays = !options && !this.#world;
    this.crowd.scene(name, options);
    this.#world = options?.question ?? null;
    this.#forward = this.#shown = null;
    const root = document.documentElement.style;
    for (const [key, colour] of Object.entries(this.crowd.palette)) root.setProperty(`--${key}`, colour);
    root.setProperty("--coming", this.crowd.palette.ground); // what the ground is about to be, see motion.css
    document.querySelector('meta[name="theme-color"]').content = this.crowd.palette.ground;
  }

  /** Those who said the same as the visitor step forward: `like` of a hundred, and with `sex` only women or men. */
  among({ like, sex = null }) {
    this.#forward = { like, sex };
    this.#cast = null;
    this.crowd.among({ like, sex });
  }

  /**
   * To the world of the question that is answered next. When people have just stepped forward in it,
   * they stay, and others like them come in: only women, or men, with `sex`. Then it returns a promise
   * that resolves when all hundred are there, otherwise null.
   */
  gather(question, { sex = null } = {}) {
    const front = this.#forward;
    if (!front || this.#world !== question.id) {
      this.worldOf(question);
      return null;
    }
    if (front.sex !== sex) this.crowd.among({ like: front.like, sex });
    this.#forward = null;
    this.#cast = sex;
    return this.crowd.gather();
  }

  /**
   * `counted` of the hundred do it, and the next `partly` do it with more trouble. With `sex` all of them
   * are women or men, as those who were counted.
   *
   * Nobody walks in for that. When it takes other people, or when the words leave another place for the
   * second number than for the first, they are there at once, just as those before them stood, and the last
   * picture fades. Then only those move who make the difference, so that somebody can switch to and fro.
   */
  show({ counted, partly = 0, sex = null }) {
    const last = this.#shown,
      room = this.#room,
      others = sex !== this.#cast;
    this.#begin();
    const elsewhere = last !== null && Object.keys(room).some((side) => Math.abs(room[side] - this.#room[side]) >= 1);
    const change = (others || elsewhere) && !calm();
    if (change) this.#fade();
    if (others) this.crowd.among({ like: 100, sex });
    if (change) {
      if (last === null) this.crowd.known(1);
      else this.crowd.show(last);
      this.crowd.finish();
    }
    this.#cast = sex;
    this.#shown = { counted, partly };
    // Those with more trouble begin at once. Whoever is still to be counted is one of them meanwhile, so
    // that nobody gets up only to kneel down again.
    if (last !== null)
      for (let n = last.counted; n < counted; n += IN_A_ROW)
        this.crowd.show({ counted: n, partly: counted + partly - n });
    this.crowd.show({ counted, partly });
  }

  /** What there is to see now stays in front of whatever comes, and fades. With `away` it stays where it is on the page while the stage takes another place, and those there come into sight meanwhile. */
  #fade({ away = false } = {}) {
    const people = this.#element.querySelector("canvas"),
      last = document.createElement("canvas");
    Object.assign(last, { width: people.width, height: people.height });
    last.style.cssText = people.style.cssText;
    last.setAttribute("aria-hidden", "true");
    last.getContext("2d").drawImage(people, 0, 0);
    if (away) {
      const {
        offsetTop,
        offsetWidth,
        offsetHeight,
        style: { clipPath },
      } = this.#element;
      Object.assign(last.style, {
        inset: `${offsetTop}px auto auto 0`,
        width: `${offsetWidth}px`,
        height: `${offsetHeight}px`,
        clipPath,
        zIndex: 0,
        pointerEvents: "none",
      });
      this.#element.after(last);
    } else this.#element.append(last);
    const gone = () => last.remove(),
      how = { duration: away ? FADE_AWAY : FADE, easing: "ease-in-out", fill: "forwards" };
    last.animate({ opacity: [1, 0] }, how).finished.then(gone, gone);
    if (away) this.#element.animate({ opacity: [0, 1] }, { ...how, fill: "none" });
  }

  /** The place where people may stand from now on. Without one the crowd is away for a while. */
  stand(place) {
    // Only the scene that waits for an AI has the time and the room for a gap to close before one's eyes.
    this.#together = this.#apart && place?.parentElement.parentElement.id === "listening";
    if (place !== this.#stand && this.#stays && !this.#together) {
      if (place && this.#stand && !calm() && !this.crowd.slow) this.#fade({ away: true });
      this.crowd.finish(); // nobody walks on into the words of the next scene
    }
    if (this.#stand) this.#watch.unobserve(this.#stand);
    this.#stand = place;
    this.#element.hidden = !place;
    if (!place) return;
    this.#watch.observe(place);
    this.#begin();
  }

  /** New words, or a new number: people are where these leave them room before anybody sees it, also if the page is still putting the words together. */
  #begin() {
    const news = (this.#news = {});
    this.fit();
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (this.#news === news) this.#news = null;
      }),
    );
  }

  /** Whether the guide's bar stays in sight, wherever somebody scrolls. In a very low window hardly more than its first line does. */
  get #isOver() {
    return getComputedStyle(this.#bar).position === "fixed";
  }

  /**
   * What the guide's bar leaves in sight, as high as it is now, before somebody scrolls: `page` and `people` in pixels,
   * and how many `controls` that belong to the people, such as the switch below them. Null where it covers nothing.
   */
  get free() {
    if (!this.#isOver) return null;
    const { top, bottom } = this.#stand?.getBoundingClientRect() ?? { top: 0, bottom: 0 },
      page = innerHeight - this.#bar.offsetHeight;
    const controls = [...(this.#stand?.parentElement.querySelectorAll(":scope > .sides, .next .btn") ?? [])].filter(
      (one) => one.offsetHeight && one.getBoundingClientRect().bottom + scrollY <= page + 1,
    );
    return { page, people: Math.max(0, Math.min(page, bottom + scrollY) - top - scrollY), controls: controls.length };
  }

  /**
   * Words with `data-gap` in the middle of the people's place: from where to where these leave it free.
   * Words right below that place are not in it, although Firefox may put them there by a tiny part of a pixel.
   */
  #gap(place) {
    const words = this.#stand.parentElement.querySelector(":scope > [data-gap]")?.getBoundingClientRect();
    let [from, to] =
      words && place.bottom - words.top >= 1 && words.bottom - place.top >= 1
        ? [Math.max(place.left, words.left - ELBOWS), Math.min(place.right, words.right + ELBOWS)].map(Math.round)
        : [0, 0];
    // In a strip beside the window's edge somebody would stand alone and cut in half.
    if (from < to && from - place.left < A_FEW) from = Math.round(place.left);
    this.#apart = from < to;
    return { from, to };
  }

  /** People keep their footing while the bar gets lower than it is now. With `false` they stand where it leaves them room again. */
  keep(isKept) {
    this.#least = isKept ? this.#bar.offsetHeight : 0;
    this.fit();
  }

  /**
   * People stand where there is room for them now. When it is only the room that has changed, because the
   * bar has grown or the window has become lower, they glide there and go on with what they do.
   */
  fit() {
    if (!this.#stand?.isConnected) return;
    const place = this.#stand.getBoundingClientRect(),
      { left, right, top, bottom: end } = place;
    if (end - top < 1 || !this.#element.offsetHeight) return; // on its way to paper the page has no crowd, only the picture
    // Where the bar begins when nobody has scrolled. A place further down is the whole height for people,
    // and so it is where the bar does not stay in sight.
    const bar = this.#isOver ? innerHeight - Math.max(this.#least, this.#bar.offsetHeight) - scrollY : end;
    // Where they show nothing, a scene may let them stand behind the bar in full size, once it leaves no more than a share of
    // their place free. And it may let the crowd go on below the edge by such a share, to cut the front row off.
    const style = getComputedStyle(this.#stand),
      [behind, cut] = ["--behind", "--cut"].map((name) => Number(style.getPropertyValue(name)) || 0);
    const isBehind = bar - top <= (end - top) * behind,
      bottom = isBehind ? end : Math.min(end, Math.max(bar, top + LOWEST));
    const start = isBehind && bar - top < HEAD ? Math.max(top, bar) : top;
    // What is cut off there stands behind the bar, as far as the place goes on. So nobody ends in mid-air for whoever scrolls.
    // Its margin below grows with the box in the middle (arrive.css), and they are seen to there.
    const below = Math.round(cut * (bottom - start)),
      foot = Math.min(below, Math.max(0, Math.floor(end + parseFloat(style.marginBottom) - bottom)));
    const { offsetWidth: width, offsetHeight: height } = this.#element;
    this.#element.style.top = `${Math.round(bottom + foot + scrollY - height)}px`;
    this.#room = { top: height - foot - (bottom - start), height: bottom - start, width };
    // Whoever walks to that place does not cross the words beside it or above it. Nobody in it stands
    // higher. When a gap closes, people come from above, and the crowd itself sees to it that they are quick.
    const words = [this.#together ? 0 : this.#room.top, width - right - ELBOWS, left - ELBOWS].map(
      (side) => `${Math.max(0, Math.round(side))}px`,
    );
    this.#element.style.clipPath = `inset(${words[0]} ${words[1]} 0 ${words[2]})`;
    this.crowd.area(
      {
        top: Math.round(this.#room.top),
        left: Math.round(left),
        right: Math.round(width - right),
        bottom: foot - below,
        ...this.#gap(place),
      },
      { walk: this.#together, now: this.#news !== null },
    );
    this.onFit();
  }
}
