// "Read this aloud", with the browser's own voice for the language of the page. Without one there is no button.

import { el, fill } from "../../ui/dom.js";
import { spokenNow, t } from "../../ui/translate.js";

const speech = globalThis.speechSynthesis;
/** Voices on the internet are left out: a server would get the words, and with them what the visitor has tapped about themselves. */
const voice = () => {
  const here = (speech?.getVoices() ?? []).filter(({ localService }) => localService),
    { region, code } = spokenNow();
  return here.find(({ lang }) => lang === region) ?? here.find(({ lang }) => lang.startsWith(code));
};

export function aloud() {
  let button = null;
  const rest = () => {
    if (button) fill(button, t`Read this aloud`);
  };

  const stop = () => {
    speech?.cancel();
    rest();
  };
  // Browsers find their voices only after a while.
  speech?.addEventListener?.("voiceschanged", () => {
    if (button) button.hidden = !voice();
  });

  return {
    stop,
    button(text) {
      stop();
      button = el(
        "button",
        {
          class: "words",
          type: "button",
          hidden: !voice(),
          onClick() {
            if (speech.speaking) return stop();
            const words = new SpeechSynthesisUtterance(text);
            words.voice = voice();
            words.lang = words.voice.lang;
            words.rate = 0.92;
            words.onend = words.onerror = rest;
            speech.speak(words);
            fill(button, t`Stop reading`);
          },
        },
        t`Read this aloud`,
      );
      return button;
    },
  };
}
