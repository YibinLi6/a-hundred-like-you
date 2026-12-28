// Workers AI answers most calls in two or three seconds. But now and then one gets stuck for 14 to 25,
// while an equal call that begins meanwhile is through at once. So when a call has brought nothing after
// a while, the same is asked a second time. Whichever answers first is the answer, and the other is let go.

// An empty answer is none, as long as another may come. respond.js has the words for it.
const isAnswer = ({ value }) => Boolean(value && (!value.done || value.calls.length));

/**
 * The answer of one call, as run.js yields it, and never pieces of two.
 *
 * ask      begins a call: takes what ends it (an AbortSignal) and its onEnd, and returns its answer
 * onEnd    hears how the first call ended
 * after    ms without anything to pass on until the second call, or 0 for never
 * second   says whether there may be a second call: returns its onEnd, or null
 * visitor  an AbortSignal that says when the visitor has gone
 */
export async function* askTwice({ ask, onEnd, after, second, visitor }) {
  const calls = [];
  const begin = (hear) => {
    const stop = new AbortController();
    const answer = ask(AbortSignal.any([stop.signal, visitor]), hear);
    const call = { stop, answer };
    call.first = answer.next().then(
      ({ value }) => ({ call, value }),
      (error) => ({ call, error }),
    );
    calls.push(call);
    return call.first;
  };
  // The first alone ends what waits. The second ends what a call that is between two pieces still holds.
  const letGo = ({ stop, answer }) => {
    stop.abort();
    return answer.return();
  };

  try {
    const one = begin(onEnd);
    let best = after ? await soonEnough(one, after) : await one;
    const hear = best || visitor.aborted ? null : second();
    if (hear) {
      const two = begin(hear);
      best = await Promise.race([one, two]);
      if (!isAnswer(best)) best = [await one, await two].find(isAnswer);
    }
    best ??= await one; // there is no second call, or both have failed. Then the first one says why
    for (const call of calls) if (call !== best.call) letGo(call);
    if (best.error) throw best.error;
    yield best.value;
    if (!best.value.done) yield* best.call.answer;
  } finally {
    await Promise.all(calls.map(letGo));
  }
}

/** What a promise brings, or null if that takes longer than `ms`. */
function soonEnough(promise, ms) {
  let timer;
  const late = new Promise((resolve) => {
    timer = setTimeout(resolve, ms, null);
  });
  return Promise.race([promise, late]).finally(() => clearTimeout(timer));
}
