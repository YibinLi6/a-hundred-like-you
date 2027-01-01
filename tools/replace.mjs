// Replaces websites that are online with new versions, all of them at the same moment or none. Our main
// site names the files of all the others by their hashes. So while some are new and some are old, its
// page has to leave out what doesn't fit, and visitors get no answer.

import { inParallel } from "../kit/lib/parallel.js";
import { byHand } from "./cloudflare.mjs";

const UPLOADS_AT_ONCE = 4;
/** Cloudflare takes 1,200 requests in five minutes from one account, and an upload is about ten. */
const BETWEEN = 2000,
  AFTER_A_FAILURE = 60_000;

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

/**
 * Puts the hospitals' websites online, a few at a time. There are too many to switch them all at one moment, and nobody
 * has to: as long as a table there is another one than the main site expects, its page takes the region's file.
 *
 * It goes on where it stopped. What has arrived is written down, and is not sent again as long as it is the same.
 *
 * :param sites: a list of { name, origin, region, content }, with a hash of its files as `content`
 * :param host: as for replaceTogether
 * :param sent: what has arrived so far, { name: content }
 * :param note: called with that after each website, to keep it
 * :param between, afterFailure: milliseconds to wait before the next one, and before all that failed are tried again
 */
export async function replaceOneByOne(
  sites,
  host,
  { sent, note, say = console.log, between = BETWEEN, afterFailure = AFTER_A_FAILURE },
) {
  const wait = (time) => new Promise((resolve) => setTimeout(resolve, time));
  const open = sites.filter(({ name, content }) => sent[name] !== content);
  if (open.length < sites.length) say(`${sites.length - open.length} hospitals are online as they were built.`);
  if (open.length === 0) return;
  await host.makeSureSomebodyIsSignedIn();
  say(`Uploading ${open.length} hospitals, up to ${UPLOADS_AT_ONCE} at a time.`);
  const start = Date.now();
  let done = 0;
  const upload = async (site) => {
    await host.create(site);
    sent[site.name] = site.content;
    await note(sent);
    done += 1;
    if (done % 16 === 0 || done === open.length) say(`  ${done} of ${open.length}, ${inSeconds(Date.now() - start)}`);
    await wait(between);
  };
  const failed = await failures(open, UPLOADS_AT_ONCE, upload);
  if (failed.length === 0) return;
  say(`${failed.length} of them did not arrive. They are tried once more in ${inSeconds(afterFailure)}.`);
  await wait(afterFailure);
  const again = failed.map(({ site }) => site),
    stuck = await failures(again, 1, upload);
  if (stuck.length > 0)
    throw new Error(
      `${explain(stuck.slice(0, 3), "could not be uploaded")}\n\n${stuck.length} hospitals are missing. Start this again, and it goes on with them. Until then the page takes the files of their regions.`,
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
