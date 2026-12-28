// The two files that a desk starts with: desk.private.json to keep and desk.public.json to share. The
// command `keys` writes them. A page can make them as well.

import { fromBase64Url, toBase64Url } from "./bytes.js";
import { checkFields, isCode, problemIn } from "./fields.js";
import { makeKeys } from "./keys.js";
import { PlainError } from "./plain-error.js";
import { FORMAT } from "./region.js";
import { nameFrom, shown } from "./text.js";

/** The secret that a desk's noise comes from, in bytes. */
const NOISE_SECRET = 32;

/**
 * Makes a new desk with keys of its own.
 *
 * :param code: a short code, unlike any other in the region
 * :param name: the name people know the desk by
 * :return: { secret, shared }, what desk.private.json and desk.public.json hold
 */
export async function makeDesk({ code, name }) {
  if (!isCode(code)) {
    throw new PlainError(
      `${shown(code)} can't be a desk's code. It becomes a folder, next to one called "bundles", and part of a web address. Use at most 40 letters from A to Z, digits and hyphens, such as UEBERLINGEN for Überlingen. The name can have any letters.`,
    );
  }
  const seen = nameFrom(name, "a desk");
  const { agree, sign } = await makeKeys();
  return {
    secret: {
      format: FORMAT,
      keep: "Private. Never send, publish or commit this file. Whoever has it can uncover this desk's tables.",
      code,
      name: seen,
      agree,
      sign,
      noise: toBase64Url(crypto.getRandomValues(new Uint8Array(NOISE_SECRET))),
      published: {},
    },
    shared: { format: FORMAT, code, name: seen, agree: agree.public, sign: sign.public },
  };
}

/** Makes sure that a file is what a desk hands on, and not what it has to keep. */
export async function checkShared(shared, what) {
  if (typeof shared.agree === "object")
    throw new PlainError(`${what} is a private key file. Never pass it on: ask the desk for its desk.public.json.`);
  await checkFields(shared, ["code", "name", "agree", "sign"], what);
}

/** Makes sure that a desk's private file is whole. */
export async function checkSecret(secret, what) {
  const { code, name, agree, sign, noise, published } = secret;
  if (typeof agree === "string")
    throw new PlainError(`${what} is the shared key file. Give --private the desk.private.json that was made with it.`);
  const isWhole =
    !(await problemIn({ code, name, agree: agree?.public, sign: sign?.public }, ["code", "name", "agree", "sign"])) &&
    typeof agree.private === "string" &&
    typeof sign.private === "string" &&
    isNoiseSecret(noise) &&
    published !== null &&
    typeof published === "object";
  if (!isWhole)
    throw new PlainError(
      `${what} is damaged. It has to be just as "keys" and "publish" left it. If you have no whole one any more, make new keys. The region then needs a new roster.`,
    );
}

function isNoiseSecret(text) {
  try {
    return fromBase64Url(text).length === NOISE_SECRET;
  } catch {
    return false;
  }
}
