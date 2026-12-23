// Reads one of the site's own JSON files.

import { SITE } from "./published.js";

/** :param path: where the file is, from the top of the site */
export async function load(path) {
  const reply = await fetch(new URL(path, SITE));
  if (!reply.ok) throw new Error(`${path} answered ${reply.status}`);
  return reply.json();
}
