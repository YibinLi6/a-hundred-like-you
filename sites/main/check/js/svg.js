// One element of a drawing: shape("circle", { cx: 5, cy: 5, r: 2 }).

export function shape(tag, props = {}, ...children) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [name, value] of Object.entries(props)) node.setAttribute(name, value);
  node.append(...children.filter(Boolean));
  return node;
}
