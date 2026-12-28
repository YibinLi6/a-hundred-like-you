// Numbers that are known before anybody asks a desk: catalogue/facts.json, where `npm run facts` has
// written them down from the records.

let asked = null;

/** All of them: { [name]: { value, text } }. After a failure the next call tries again. */
export function facts() {
  asked ??= fetch(new URL("../../catalogue/facts.json", import.meta.url)).then((file) => {
    if (!file.ok) throw new Error(`facts.json can't be loaded: ${file.status}`);
    return file.json();
  });
  asked.catch(() => {
    asked = null;
  });
  return asked;
}

const WRONG = ["wound", "urine", "allergy", "bleeding", "readmitted", "again"];

/**
 * How it went for everyone who had this new joint, out of a hundred:
 *   better, little, not   said it was much better than before, a little better, the same or worse
 *   less, more            had less pain than before, had more
 *   wrong                 [{ id, count }]: what went wrong for some, the most frequent first
 */
export function forEveryone(known, joint) {
  const count = (name) => known[`${joint}-${name}`].value;
  return {
    better: count("better-everyone"),
    little: count("better-next"),
    not: count("better-last"),
    less: count("pain-less"),
    more: count("pain-more"),
    wrong: WRONG.map((name) => ({ id: `${joint}-${name}`, count: count(`${name}-everyone`) })).sort(
      (one, other) => other.count - one.count,
    ),
  };
}
