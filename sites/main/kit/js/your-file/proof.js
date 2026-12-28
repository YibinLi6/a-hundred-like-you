// Shows what the lock has seen: which requests went out since a file was opened, and which ones the
// browser refused.

import { el, fill, number } from "../../../ui/dom.js";

const times = (count) => (count === 1 ? "once" : count === 2 ? "twice" : `${number(count)} times`);

/** Returns a function that shows the lock as it is now. Call it whenever something changed. */
export function startProof(place, lock) {
  const went = el("p", { class: "t-head" }),
    list = el("ul"),
    tried = el("p", { role: "status" });
  const again = el("button", { class: "words", type: "button", onclick: () => lock.tryToSend() }, "Let it try again");

  function show() {
    const { wentOut, refused, isClosed } = lock;
    if (!isClosed) {
      return void fill(
        place,
        el(
          "p",
          {},
          "Once a file is open, your browser refuses every request this page makes, and you see the list of them here. To be surer still, go offline first. All of this works without a connection.",
        ),
      );
    }
    went.textContent = `${wentOut.length === 0 ? "No request" : wentOut.length === 1 ? "1 request" : `${number(wentOut.length)} requests`} went out since you opened the file.`;
    fill(
      list,
      wentOut.map((address) => el("li", {}, address)),
    );
    tried.textContent =
      refused.length > 0
        ? `This page tried ${times(refused.length)}. Your browser refused (${refused.at(-1).rule}).`
        : "Your browser may not know the rule that refuses them. So go offline before you open a file.";
    if (!went.isConnected) fill(place, went, list, el("div", { class: "row" }, tried, again));
  }
  show();
  return show;
}
