// What the experiments need can take a second or two, and until then their buttons have the class "soon".
// A press on one of them counts all the same: the button shows it, and js/press.js lets it happen as soon as
// the button works. Of several in one experiment the last one counts.
//
// This is no module on purpose. The browser stops here before it comes to the first button, so there is no
// moment in which a press is lost. Safari would keep a module waiting until js/main.js is there.

document.addEventListener("click", (event) => {
  const button = event.target.closest(".soon");
  if (!button) return;
  event.stopPropagation();
  for (const other of button.parentElement.children) other.classList.toggle("kept", other === button);
}, { capture: true });
