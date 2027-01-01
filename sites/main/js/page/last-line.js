// A row of links that grows while somebody reads below it pushes their lines away. So a link that comes or goes asks first.

/**
 * Whether this link stands, or would stand, in the line that its row ends with. Then the row stays as high as it is
 * without it and with it. A hidden one is measured outside the row (.measured), because the page would scroll otherwise.
 */
export function isInLastLine(link, row) {
  const last = [...row.children].findLast((other) => other !== link && !other.hidden).getBoundingClientRect();
  if (!link.hidden) return link.getBoundingClientRect().top === last.top;
  link.classList.add("measured");
  link.hidden = false;
  const { width } = link.getBoundingClientRect();
  link.hidden = true;
  link.classList.remove("measured");
  return last.right + parseFloat(getComputedStyle(row).columnGap) + width <= row.getBoundingClientRect().right;
}
