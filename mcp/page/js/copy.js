// The two buttons that copy something. Without a script they stay hidden, and the words can still be selected.

const said = document.querySelector("[data-copied]");

for (const button of document.querySelectorAll("[data-copy]")) {
  const label = button.textContent;
  button.hidden = !navigator.clipboard;
  button.addEventListener("click", async () => {
    const words = document.getElementById(button.dataset.copy);
    try {
      await navigator.clipboard.writeText(words.textContent);
      button.textContent = "Copied";
      setTimeout(() => (button.textContent = label), 2000);
    } catch {
      getSelection().selectAllChildren(words);
      said.textContent = "Your browser didn't let us copy. The words are selected, so you can copy them yourself.";
    }
  });
}
