// Each desk has two key pairs (elliptic curve P-256): one to agree on random numbers with every
// other desk, one to sign what it publishes. Keys are kept as base64url text.

import { compactJson, fromBase64Url, sha256, toBase64Url, toBytes } from "./bytes.js";

const AGREE = { name: "ECDH", namedCurve: "P-256" };
const SIGN = { name: "ECDSA", namedCurve: "P-256" };
const SIGNATURE = { name: "ECDSA", hash: "SHA-256" };

export async function makeKeys() {
  return { agree: await makePair(AGREE, ["deriveBits"]), sign: await makePair(SIGN, ["sign", "verify"]) };
}

async function makePair(algorithm, uses) {
  const pair = await crypto.subtle.generateKey(algorithm, true, uses);
  const text = async (format, key) => toBase64Url(new Uint8Array(await crypto.subtle.exportKey(format, key)));
  return { public: await text("raw", pair.publicKey), private: await text("pkcs8", pair.privateKey) };
}

/**
 * Whether this is a public key in the one form that the kit writes: a point on the curve as 65 bytes,
 * the first of them a 4. If one key could be written in two ways, it could pass for two desks.
 */
export async function isPublicKey(text) {
  try {
    const point = fromBase64Url(text);
    if (point.length !== 65 || point[0] !== 4 || toBase64Url(point) !== text) return false;
    await crypto.subtle.importKey("raw", point, AGREE, false, []); // fails if it is not on the curve
    return true;
  } catch {
    return false;
  }
}

/**
 * The secret two desks share. Each makes it from its own private key and the other's public key and
 * gets the same result, although nothing secret ever travels between them (Diffie-Hellman).
 */
export async function sharedSecret(myPrivate, theirPublic) {
  const mine = await crypto.subtle.importKey("pkcs8", fromBase64Url(myPrivate), AGREE, false, ["deriveBits"]);
  const theirs = await crypto.subtle.importKey("raw", fromBase64Url(theirPublic), AGREE, false, []);
  const bits = await crypto.subtle.deriveBits({ name: "ECDH", public: theirs }, mine, 256);
  return new Uint8Array(bits);
}

/** Signs an object. The signature is added to it and covers everything else in it. */
export async function signed(statement, myPrivate) {
  const key = await crypto.subtle.importKey("pkcs8", fromBase64Url(myPrivate), SIGN, false, ["sign"]);
  const signature = await crypto.subtle.sign(SIGNATURE, key, compactJson(statement));
  return { ...statement, signature: toBase64Url(new Uint8Array(signature)) };
}

export async function signatureFits({ signature, ...statement }, theirPublic) {
  try {
    const key = await crypto.subtle.importKey("raw", fromBase64Url(theirPublic), SIGN, false, ["verify"]);
    return await crypto.subtle.verify(SIGNATURE, key, fromBase64Url(signature), compactJson(statement));
  } catch {
    return false; // a key or signature that cannot even be read does not fit either
  }
}

/** A short form of a desk's two public keys, to read out over the phone: twenty hex digits. */
export async function fingerprint({ agree, sign }) {
  const hash = await sha256(toBytes(`${agree}.${sign}`));
  return hash.slice(0, 20).match(/.{4}/g).join(" ");
}
