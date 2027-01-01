// The only script at the address of a hospital's website. Cloudflare hands out the website's own files without it:
// its page, its agent and its tables. For the code that all these websites share, it asks the address of the region,
// where there is one copy for all of them. The answer comes back as it is, with its headers.

/** The shared files. Whatever else isn't there is not found: another hospital's folder doesn't belong at this address. */
export const SHARED =
  /^\/(?:(?:agents|bridge|catalogue|count|crowd|css|guard|js|kit|runtime|ui)\/|(?:card\.png|favicon\.ico|hospitals\.json)$)/;

export default {
  /** :param REGION: the binding to the Worker of the region: see settingsFor in cloudflare.mjs */
  fetch(request, { REGION }) {
    const address = new URL(request.url);
    if (SHARED.test(address.pathname)) return REGION.fetch(request);
    return REGION.fetch(new Request(new URL("/no-such-page", address), request)); // with the region's own page for that
  },
};
