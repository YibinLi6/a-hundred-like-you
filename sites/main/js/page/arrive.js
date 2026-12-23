// Scene 1: what do you want to be able to do again? The scene itself is in index.html, so it can be
// read before any script is there.

const WITHOUT_AI = "No AI is on. The page looks for words it knows, and what you type stays here.";

/**
 * `act(fn)` calls fn with the page as soon as the rest of it has loaded.
 * Returns { section, stand, readBy(ai), again(visited), trouble(text, { again }) }.
 */
export function arrive(act) {
  const section = document.getElementById("arrive");
  const form = section.querySelector("form");
  const box = form.elements.say;

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const words = box.value;
    if (words.trim()) act((page) => page.say(words).then(() => { box.value = ""; }));
    else box.focus();
  });
  // Enter sends, as in every search box. Shift and Enter make a new line.
  box.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    form.requestSubmit();
  });
  for (const button of section.querySelectorAll("[data-example]")) {
    button.addEventListener("click", () => {
      box.value = button.dataset.example;
      form.requestSubmit();
    });
  }
  for (const button of section.querySelectorAll("[data-joint]")) {
    button.addEventListener("click", () => act((page) => {
      page.visit.setJoint(button.dataset.joint);
      page.places.go({ scene: "arrive", view: "pictures" });
    }));
  }
  const help = document.getElementById("say-help"), withAi = help.textContent;
  const examples = document.getElementById("examples-strip"), again = document.getElementById("again");
  document.getElementById("go-on").addEventListener("click", () => act((page) => page.places.go({ scene: "heard" })));
  document.getElementById("start-again").addEventListener("click", () => act((page) => page.startAgain()));

  return {
    section,
    stand: section.querySelector("[data-stand]"),
    /** Who reads what is typed: an AI, or only this page. */
    readBy(ai) {
      help.textContent = ai ? withAi : WITHOUT_AI;
    },
    /** Someone who comes back in the same tab can go on where they were. */
    again(visited) {
      again.hidden = !visited;
      examples.hidden = visited;
    },
    /** What went wrong while loading, in one sentence, or "" when it is over. */
    trouble(text, { again = false } = {}) {
      const strip = document.getElementById("trouble");
      strip.hidden = !text;
      strip.querySelector("span").textContent = text;
      strip.querySelector("a").hidden = !again;
    },
  };
}
