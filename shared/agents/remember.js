// One message is read many times before it is answered: whose words it is in, what it asks, which desk knows about it.
// On a slow phone that adds up. So what depends on nothing but a text is worked out once.

const KEPT = 200; // texts

/**
 * A function of a text that keeps its last results. Whoever gets one may not change it.
 *
 * :param work: works out the result for a text
 * :param state: what it depends on besides, such as how many languages are here. After a change nothing is kept
 */
export function remembering(work, state = () => null) {
  const kept = new Map();
  let last = state();
  return (text) => {
    const now = state();
    if (now !== last || (kept.size === KEPT && !kept.has(text))) kept.clear();
    last = now;
    if (!kept.has(text)) kept.set(text, work(text));
    return kept.get(text);
  };
}
