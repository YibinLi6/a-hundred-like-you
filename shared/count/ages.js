// How ages.json names the ages and the groups. The build writes that file and a page reads it, both with this.

/** The four ages, each { id, from }, with the years with which it begins. The records give ages in steps of ten years. */
export const AGES = [
  { id: "under 60", from: 0 },
  { id: "60 to 69", from: 60 },
  { id: "70 to 79", from: 70 },
  { id: "80 or over", from: 80 },
];

/** The name of a group: what its people said about each of the question's traits, such as "0 any woman". */
export const nameOf = ({ traits }, match) => traits.map((trait) => match[trait] ?? "any").join(" ") || "any";
