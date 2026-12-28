// A per-visitor limit that never hands an address to the counter. The key is a hash
// of the address, the day and an optional secret.

const PART = 8 * 1024; // bytes. A usual call of ours has 2 to 6 KB

// An address of the newer, longer kind is one of very many that a single connection has. All of
// them begin with the same four groups, so whoever changes the rest is still the same visitor.
function connectionOf(address) {
  if (!address.includes(":") || address.includes(".")) return address;
  const [start, end] = address.split("::").map((part) => part.split(":").filter(Boolean));
  const left = end ? Array(Math.max(0, 8 - start.length - end.length)).fill("0") : []; // "::" stands for them
  return [...start, ...left, ...(end ?? [])].slice(0, 4).join(":");
}

async function visitorKey(request, salt) {
  const address = connectionOf(request.headers.get("cf-connecting-ip") || "unknown");
  const day = new Date().toISOString().slice(0, 10);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}|${day}|${address}`));
  return [...new Uint8Array(digest, 0, 16)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

// A long request costs as much as many short ones, so it counts as one call for each part.
export async function tooFast(request, env, bytes) {
  if (!env.RATE_LIMITER) return false;
  try {
    const { success } = await env.RATE_LIMITER.limit({
      key: await visitorKey(request, env.RATE_SALT || ""),
      delta: Math.ceil(bytes / PART),
    });
    return !success;
  } catch {
    return false; // a broken counter must not shut every visitor out
  }
}
