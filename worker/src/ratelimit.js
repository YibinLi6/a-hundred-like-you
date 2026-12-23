// A per-visitor limit that never hands an address to the counter. The key is a hash
// of the address, the day and an optional secret.

async function visitorKey(request, salt) {
  const address = request.headers.get("cf-connecting-ip") || "unknown";
  const day = new Date().toISOString().slice(0, 10);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}|${day}|${address}`));
  return [...new Uint8Array(digest, 0, 16)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function tooFast(request, env) {
  if (!env.RATE_LIMITER) return false;
  try {
    const { success } = await env.RATE_LIMITER.limit({ key: await visitorKey(request, env.RATE_SALT || "") });
    return !success;
  } catch {
    return false; // a broken counter must not shut every visitor out
  }
}
