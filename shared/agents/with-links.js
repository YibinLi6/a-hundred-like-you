// A caption that names a site which gave no answer leads to that site's own page, so that the
// visitor can look there without us.

const asPattern = (name) => new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "iu");

/**
 * Gives the first mention of each site in a caption its address.
 *
 * :param parts: what shared/guard made of the caption
 * :param links: a Map from the name of a site to its address
 * :return: the parts. A piece of text that is a link has a url: { type: "text", text, url }
 */
export function withLinks(parts, links) {
  return [...links].reduce((all, [name, url]) => {
    const find = asPattern(name);
    const at = all.findIndex(({ type, text, url: isLink }) => type === "text" && !isLink && find.test(text));
    if (at < 0) return all;
    const { text } = all[at];
    const {
      index,
      0: { length },
    } = find.exec(text);
    const pieces = [
      { text: text.slice(0, index) },
      { text: text.slice(index, index + length), url },
      { text: text.slice(index + length) },
    ];
    return [
      ...all.slice(0, at),
      ...pieces.filter((piece) => piece.text).map((piece) => ({ type: "text", ...piece })),
      ...all.slice(at + 1),
    ];
  }, parts);
}
