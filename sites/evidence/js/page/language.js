// The page in other languages. Each has a page of its own, which the build writes beside the English one, and the words
// that a script says there in a file beside this one. Somebody who reads English loads nothing of that.
//
// The evidence desk and the recovery desk have the same copy of this file.

const { lang } = document.documentElement;
const line = document.querySelector(".language");
const linkTo = (code) => line.querySelector(`[hreflang="${code}"]`);

// Whoever changes the language stays at the card that the address names.
line.addEventListener(
  "click",
  ({ target }) => {
    if (target.href) target.hash = location.hash;
  },
  { capture: true },
);

/** Lets the guide speak the language of the page. Without its words it speaks English, which is better than no guide. */
export async function speakLikeThePage() {
  if (lang === "en") return;
  try {
    const [{ speak }, { default: words }] = await Promise.all([
      import("../../ui/translate.js"),
      import(`./${lang}.js`),
    ]);
    speak({ code: lang, ...words });
  } catch (error) {
    console.error(error);
  }
}

/** What the desk and its cards say in another language, by the English sentence. Null if the page isn't there in it. */
export async function wordsIn(code) {
  if (code !== lang && !linkTo(code)) return null;
  const cards = async () => {
    const reply = await fetch(new URL(`../../cards.${code}.json`, import.meta.url), { credentials: "omit" });
    if (!reply.ok) throw new Error(`The cards in this language could not be loaded: ${reply.status}`);
    return reply.json();
  };
  const [
    { bySentence },
    {
      default: { sentences },
    },
    onCards,
  ] = await Promise.all([import("../../agents/by-sentence.js"), import(`./${code}.js`), cards()]);
  return { ...sentences, ...bySentence(onCards) };
}

/** A link to a card on the page in another language, for somebody who has just written in it. Null if there is no such page. */
export function pageIn(code, ref) {
  const link = linkTo(code)?.cloneNode(true) ?? null;
  if (link) Object.assign(link, { className: "btn small", hash: ref });
  return link;
}
