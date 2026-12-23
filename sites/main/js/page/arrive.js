// Scene 1: what do you want to do again? The scene itself is in index.html, so it can be read before
// any script is there. Until the page is whole, js/early.js keeps what is tapped.

import { fill } from "../../ui/dom.js";
import { t } from "../../ui/translate.js";

const WITHOUT_AI = t`No AI: the page looks for words it knows. What you type stays here.`;

/** Returns { section, stand, readBy(ai), open(page) }. */
export function arrive() {
  const section = document.getElementById("arrive");
  const form = section.querySelector("form");
  const box = form.elements.say;
  const help = document.getElementById("say-help"), withAi = t(help.textContent);

  return {
    section,
    stand: section.querySelector("[data-stand]"),
    /** Who reads what is typed: an AI, or only this page. */
    readBy(ai) {
      fill(help, ai ? withAi : WITHOUT_AI);
    },
    /** The page is whole, so from now on the scene does what is tapped. */
    open(page) {
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const words = box.value;
        if (words.trim()) page.say(words).then(() => { box.value = ""; });
        else box.focus();
      });
      for (const button of section.querySelectorAll("[data-example]")) {
        button.addEventListener("click", () => {
          box.value = button.textContent;
          form.requestSubmit();
        });
      }
      for (const button of section.querySelectorAll("[data-joint]")) {
        button.addEventListener("click", () => {
          page.visit.setJoint(button.dataset.joint);
          page.places.go({ scene: "arrive", view: "pictures" });
        });
      }
    },
  };
}
