// How long we wait for whom, in milliseconds. An AI on the visitor's own computer needs longer, and the agent of
// another website thinks with that AI, too: then the time is not the website's fault.

// So long a whole message may take.
const MESSAGE = 90_000,
  MESSAGE_ON_THIS_COMPUTER = 300_000;
// So long an AI may give no sign of life at all. Then the page answers without it.
const SILENCE = 20_000,
  SILENCE_ON_THIS_COMPUTER = 90_000;
// How long somebody else's website may take before it counts as one that didn't answer, and one of ours before the
// page asks it without an AI. For one answer an agent mostly asks the AI twice, and code can't answer in its place
// when the website is somebody else's.
const SITES = { theirs: { toLoad: 8_000, toAnswer: 20_000 }, ours: { toLoad: 12_000, toAnswer: 12_000 } };
const SITES_ON_THIS_COMPUTER = {
  theirs: { toLoad: 8_000, toAnswer: 90_000 },
  ours: { toLoad: 12_000, toAnswer: 90_000 },
};

/** With the AI that is set up: { message, silence, theirs, ours }. `setup` is null for our free one. */
export const patienceWith = (setup) =>
  setup?.local
    ? { message: MESSAGE_ON_THIS_COMPUTER, silence: SILENCE_ON_THIS_COMPUTER, ...SITES_ON_THIS_COMPUTER }
    : { message: MESSAGE, silence: SILENCE, ...SITES };
