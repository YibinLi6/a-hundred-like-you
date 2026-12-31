// Scene 1: what do you want to do again? The scene itself is in index.html, so it can be read before
// any script is there. Until the page is whole, js/early.js keeps what is tapped.

import { fill, fitToText, keepAbove, label, onResize } from "../../ui/dom.js";
import { t } from "../../ui/translate.js";
import { nothingToSend } from "../early.js";

/** Returns { section, stand, write(words), send(words), putBack(words), focus(), readBy(ai), open(page) }. */
export function arrive() {
  const section = document.getElementById("arrive");
  const form = section.querySelector("form");
  const box = form.elements.say;
  // Both lines are there from the beginning, and js/early.js knows which of them is true. So nothing moves later.
  const help = document.getElementById("say-help");
  for (const line of help.children) fill(line, t(line.textContent));
  label(box, "placeholder", t`For example: kneel in my garden`);

  // Each line of the title fits, once its letters are there. From then on it may break, for whoever needs more space between them.
  const title = section.querySelector("h1");
  document.fonts
    .load(getComputedStyle(title).font, title.textContent)
    .catch(() => {})
    .then(() => {
      title.style.whiteSpace = "normal";
    });

  // The box grows with the words. Only what comes below it moves down, by --more (arrive.css), and the button
  // that sends the words stays in the window. Where somebody has scrolled away from it, the page stays.
  const send = form.querySelector("[type=submit]");
  let more = 0;
  function makeRoom() {
    const before = more;
    more = Math.max(0, box.getBoundingClientRect().height - parseFloat(getComputedStyle(box).minHeight));
    section.style.setProperty("--more", `${more}px`);
    const { offsetTop, height } = visualViewport,
      { bottom } = send.getBoundingClientRect();
    if (more > before && bottom - more + before <= offsetTop + height)
      send.scrollIntoView({ block: "nearest", behavior: "instant" });
  }
  if (!CSS.supports("field-sizing", "content")) box.addEventListener("input", () => fitToText(box));
  box.addEventListener("input", makeRoom);
  // The browser cuts off what is too much and says nothing. It cuts no emoji in two, so it can stop a few letters earlier.
  const long = document.getElementById("say-long");
  box.addEventListener("input", () => {
    const wasHidden = long.hidden;
    long.hidden = box.value.length < box.maxLength - 10;
    if (wasHidden && !long.hidden) send.scrollIntoView({ block: "nearest", behavior: "instant" });
  });
  onResize(box, makeRoom); // its letters may come late
  addEventListener("resize", makeRoom); // in another window the empty box has another height
  /** Other words stand in the box, and nobody has typed them. */
  const write = (words) => {
    box.value = words;
    box.dispatchEvent(new Event("input", { bubbles: true }));
  };

  return {
    section,
    stand: section.querySelector("[data-stand]"),
    write,
    /** The same as if they had written these words here, and pressed the button. */
    send(words) {
      write(words);
      form.requestSubmit();
    },
    /** Words that were sent, and are theirs again. */
    putBack: (words) => {
      if (!box.value) write(words);
    },
    focus: () => box.focus(),
    /** Who reads what is typed: an AI, or only this page. */
    readBy(ai) {
      document.documentElement.classList.toggle("no-ai", !ai);
    },
    /** The page is whole, so from now on the scene does what is tapped. */
    open(page) {
      let example = "";
      keepAbove(document.getElementById("guide"), () => send); // whom to call stands there once the notice is closed
      const isEmpty = () => !box.value.trim();
      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (!isEmpty() && page.visit.isUnderWay) {
          if (!(await page.isStillTheSame(box))) return;
          send.focus({ preventScroll: true }); // the button that said yes is gone, and this is the one that sends
        }
        if (isEmpty()) return nothingToSend();
        const words = box.value;
        page.say(words, { byButton: words === example }).then(({ stopped, urgent }) => {
          if (!stopped && !urgent?.alone && box.value === words) write("");
        }); // what was typed since then stays
      });
      for (const button of section.querySelectorAll("[data-example]")) {
        button.addEventListener("click", () => {
          write(button.textContent);
          example = box.value;
          form.requestSubmit();
        });
      }
      for (const button of section.querySelectorAll("[data-joint]")) {
        button.addEventListener("click", () => {
          write(box.value); // whoever sent an empty box has now done what it said below
          page.visit.setJoint(button.dataset.joint);
          page.places.go({ scene: "arrive", view: "pictures" });
        });
      }
    },
  };
}
