// What Cloudflare runs: any number of copies of the relay, and one counter for all of them.

import { makeRelay } from "./relay.js";

export { DayCounter } from "./counter.js";
export default makeRelay();
