// The one thing here that needs a script: a button that prints the page.

const button = document.querySelector("[data-print]");
button.addEventListener("click", () => print());
button.hidden = false;
