// The block of words that belongs to one square or one person of a picture. It sits at the thing it
// is about and stays inside the picture.

import { el, fill } from "../../ui/dom.js";

export class Tag {
  #node = el("div", { class: "tag", "aria-hidden": "true", hidden: true });
  #around;

  constructor(around) {
    this.#around = around;
    around.append(this.#node);
  }

  /**
   * :param at: { x, y, w, h }, what it is about, in the pixels of the picture
   * :param big: the figure or name on top
   * :param lines: what follows, one line each
   */
  show(at, big, lines) {
    fill(
      this.#node,
      el("b", {}, big),
      lines.map((line) => el("span", {}, line)),
    );
    this.#node.hidden = false;
    const { clientWidth: width, clientHeight: height } = this.#around;
    const { offsetWidth: w, offsetHeight: h } = this.#node;
    const left = at.x + at.w / 2 < width / 2 ? at.x : at.x + at.w - w;
    const below = at.y + at.h + 6;
    const top = below + h <= height ? below : at.y - h - 6;
    this.#node.style.transform = `translate(${Math.round(Math.min(width - w, Math.max(0, left)))}px, ${Math.round(Math.max(0, top))}px)`;
  }

  hide() {
    this.#node.hidden = true;
  }
}
