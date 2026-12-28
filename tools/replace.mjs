// Replaces websites that are online with new versions, all of them at the same moment or none. Our main
// site names the files of all the others by their hashes. So while some are new and some are old, its
// page has to leave out what doesn't fit, and visitors get no answer.

import { inParallel } from "../kit/lib/parallel.js";
import { byHand } from "./cloudflare.mjs";

const UPLOADS_AT_ONCE = 4;

/**
 * First every website is uploaded as a version that nobody sees yet, and that is the part that takes
 * minutes. When all have arrived, they are switched over together, which takes seconds. If a website
 * can't be uploaded, nothing is switched. If one can't be switched, all go back to the version before.
 *
 * :param sites: a list of { name, origin }
 * :param host: where they are, see Cloudflare in cloudflare.mjs
 * :param say: takes a line for the person who waits
 */
export async function replaceTogether(sites, host, say = console.log) {
  await host.makeSureSomebodyIsSignedIn();
  const ready = [];
  const upload = async (site) => {
    const start = Date.now(),
      before = await host.online(site);
    // No visitor knows a new web address yet, so it can go online at once.
    if (before) ready.push({ ...site, before, now: await host.upload(site) });
    else await host.create(site);
    say(`  ${site.name.padEnd(22)} ${inSeconds(Date.now() - start)}`);
  };
  say(`Uploading, up to ${UPLOADS_AT_ONCE} at a time. What is online stays as it is.`);
  for (const { site } of await failures(sites, UPLOADS_AT_ONCE, upload)) {
    // Once more, one at a time: several at once may have been too many.
    await upload(site).catch((error) => {
      throw new Error(
        `${explain([{ site, error }], "could not be uploaded")}\n\nSo nothing was switched over, and visitors see what they saw before. When you start this again, files that have arrived are not sent again.`,
      );
    });
  }
  if (ready.length === 0) return;

  await host.makeSureSomebodyIsSignedIn();
  const moments = [];
  const stuck = await failures(ready, ready.length, async (site) => {
    await host.switchTo(site, site.now);
    moments.push(Date.now());
  });
  if (stuck.length === 0)
    return say(
      `Switched over: ${ready.map(({ name }) => name).join(", ")}. The last one was ready ${inSeconds(moments.at(-1) - moments[0])} after the first.`,
    );

  // Also those that seem stuck: nobody knows how far they came.
  const lost = await failures(ready, ready.length, (site) => host.switchTo(site, site.before));
  throw new Error(
    `${explain(stuck, "could not be switched over")}\n\n${
      lost.length === 0
        ? "So all of them are back at the version from before."
        : `${explain(lost, "could not be switched back")}\n\nThe others are back at the version from before. Do the same for these by hand, or the page will leave out what doesn't fit:\n${lost.map(({ site }) => `  ${byHand(site, site.before)}`).join("\n")}`
    }`,
  );
}

/** Does `work` for each website. Returns those where it failed: a list of { site, error }. */
async function failures(sites, atOnce, work) {
  const found = await inParallel(sites, atOnce, (site) =>
    work(site).then(
      () => null,
      (error) => ({ site, error }),
    ),
  );
  return found.filter(Boolean);
}

const explain = (failed, what) =>
  failed.map(({ site, error }) => `${site.name} ${what}. ${error.message}`).join("\n\n");
const inSeconds = (time) => `${Math.round(time / 1000)} s`;
