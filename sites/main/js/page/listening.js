// While an AI reads: the visitor's own words are the poster now, and the crowd listens.

import { el, fill, label } from "../../ui/dom.js";
import { langOf, t } from "../../ui/translate.js";
import { widestIn } from "./widest.js";

/** The largest letters for a text of up to so many characters. */
const LOOKS = [
  [70, "t-poster"],
  [150, "t-title"],
  [260, "t-say"],
  [500, "t-head"],
  [Infinity, "t-sub"],
];
/** The crowd keeps at least this share of the height below the page's name, or nobody seems to listen. */
const LISTENERS = 0.4;
/** Not the end of a sentence, whatever comes next. */
const TITLES = /(?:^|\s)(?:Dr|Dra|Mr|Mrs|Ms|Mx|Prof|St|Sr|Sra|Hr|Fr|Mme)\.\s*$/;
/** The signs of these languages are higher than Latin letters, so their lines stand further apart. */
const HIGH = /[^\P{L}\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}]/u;

function sentencesOf(words) {
  if (!Intl.Segmenter) return [words]; // Firefox before 125
  const sentences = [];
  for (const { segment } of new Intl.Segmenter(undefined, { granularity: "sentence" }).segment(words)) {
    if (TITLES.test(sentences.at(-1) ?? "")) sentences.push(sentences.pop() + segment);
    else if (segment.trim()) sentences.push(segment);
  }
  return sentences;
}

export function listening(page) {
  const section = document.getElementById("listening");
  const title = el("h1", { id: "listening-title", tabindex: "-1", dir: "auto" });
  const stand = el("div", { class: "stand", dataset: { stand: "" } });
  fill(section, el("div", { class: "first" }, title, stand));

  /** The share of the first look, below the page's name, that people have. */
  function listeners() {
    const from = title.getBoundingClientRect().top,
      { top, bottom } = stand.getBoundingClientRect();
    const end = Math.min(innerHeight, document.getElementById("guide").getBoundingClientRect().top);
    return (Math.min(bottom, end) - top) / (end - from);
  }

  let wide = 0; // the width of the window that the words were set for
  /** As large as people leave room for, and each sentence on a line of its own if that fits, too. */
  function write(words) {
    const sentences = sentencesOf(words);
    wide = innerWidth;
    for (const [, look] of LOOKS.slice(LOOKS.findIndex(([most]) => words.length <= most))) {
      for (const lines of [sentences, [words]]) {
        title.className = look;
        title.classList.toggle("high", HIGH.test(words));
        fill(
          title,
          el(
            "q",
            { lang: langOf(words), style: { "--widest": widestIn(words) } },
            lines.map((line) => el("span", {}, line)),
          ),
        );
        if (listeners() >= LISTENERS) return;
      }
    }
  }

  // Somebody can turn their phone while the AI reads.
  addEventListener("resize", () => {
    if (!section.hidden && innerWidth !== wide) write(page.hearing);
  });

  return {
    section,
    title: t`Listening`,
    show() {
      const words = page.hearing;
      write(words);
      label(title, "aria-label", t`The guide is reading what you wrote: “${words}”`); // a screen reader says it with the words
      page.stage.arrive();
      page.stage.stand(stand);
      // The guide's bar says at the same time who is reading, and that can take another line from the people.
      requestAnimationFrame(() => {
        if (!section.hidden) write(words);
      });
    },
  };
}
