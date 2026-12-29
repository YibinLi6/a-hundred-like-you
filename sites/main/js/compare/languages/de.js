// What the guide says in German when it has counted a figure again for other people. See en.js.

// They all stand behind "von 100" or "unter 100".
const WHO = {
  disability: { yes: "Menschen mit einer Behinderung", no: "Menschen ohne Behinderung" },
  conditions: { 0: "Menschen ohne andere Krankheiten", 1: "Menschen mit einer anderen Krankheit", "2+": "Menschen mit zwei oder mehr anderen Krankheiten" },
  sex: { woman: "Frauen", man: "Männern" },
  long: { no: "Menschen, die das Problem vor der Operation seit höchstens fünf Jahren hatten", yes: "Menschen, die das Problem vor der Operation seit sechs Jahren oder länger hatten" },
  anxious: { no: "Menschen, die sich vor der Operation weder ängstlich noch niedergeschlagen fühlten", yes: "Menschen, die sich vor der Operation ängstlich oder niedergeschlagen fühlten" },
  age: { "under 60": "Menschen unter 60", "60 to 69": "Menschen zwischen 60 und 69", "70 to 79": "Menschen zwischen 70 und 79", "80 or over": "Menschen ab 80" },
};
// From the worst of the five answers to the best. Each question has words of its own for them.
const BEFORE = ["am schlimmsten", "schlimm", "mittelmäßig", "recht gut", "gut"];
/** "Menschen, die das Problem ... hatten, konnten ..." */
const closed = (who) => (who.includes(", ") ? `${who},` : who);
const ALIKE = "die Ihnen ähnlich sind";

export default {
  who: (question, fact, value, { isTheirs = false } = {}) => (fact === "now" ? `Menschen, bei denen es vor der Operation ${isTheirs ? "so war wie bei Ihnen" : `${BEFORE[value]} war`}` : WHO[fact][value]),

  of: (who, n, could) => `${n} von 100 ${closed(who)} ${could}.`,
  was: (who, n) => `Unter 100 ${closed(who)} waren es ${n}.`,
  both: (who, n, could, others, m) => `${n} von 100 ${closed(who)} ${could}, und unter 100 ${closed(others)} waren es ${m}.`,
  everyone: (all) => `Unter allen waren es ${all} von 100.`,
  ages: (could, a, b, c, d) => `${a} von 100 Menschen unter 60 ${could}. Zwischen 60 und 69 waren es ${b}, zwischen 70 und 79 waren es ${c}, und ab 80 waren es ${d}.`,
  hardly: "Das ist kaum ein Unterschied.",
  chance: "Dieser Unterschied könnte auch reiner Zufall sein.",

  bothLikeYou: (who, n, could, others, m) => `Unter denen, die Ihnen sonst ähnlich sind: ${n} von 100 ${closed(who)} ${could}, und unter 100 ${closed(others)} waren es ${m}.`,
  ofEveryone: (n, m) => `Unter allen waren es ${n} und ${m}.`,
  whoLikeYou: (age) => `${WHO.age[age]}, die Ihnen sonst ähnlich sind`,
  everyoneLikeYou: (all) => `Unter allen, ${ALIKE}, waren es ${all} von 100.`,
  agesLikeYou: (could, a, b, c, d) => `${a} von 100 Menschen unter 60, die Ihnen sonst ähnlich sind, ${could}. Zwischen 60 und 69 waren es ${b}, zwischen 70 und 79 waren es ${c}, und ab 80 waren es ${d}.`,

  noAges: "Altersgruppen kann ich gerade nicht vergleichen. In der Zahl auf der Seite fehlt eine Region, und Zahlen für jedes Alter gibt es nur für alle Regionen zusammen.",

  counted: (all) => `Ich habe noch einmal für alle gezählt, die nur eines mit Ihnen gemeinsam haben, und die Seite zeigt, was am stärksten von der Zahl für alle (${all} von 100) abweicht. Niemand kann sagen, woran das liegt.`,
  largest: "Das ist hier der größte Unterschied, und niemand kann sagen, woran er liegt.",
  equal: "Kein anderer Unterschied ist hier größer, und niemand kann sagen, woran diese Unterschiede liegen.",
  alone: "Niemand kann sagen, woran das liegt.",
  butOf: (who, n) => `Aber unter 100 ${closed(who)} waren es ${n}.`,
  butOfBoth: (who, n, others, m) => `Aber unter 100 ${closed(who)} waren es ${n}, und unter 100 ${closed(others)} waren es ${m}.`,
  asEveryone: `Bei denen, ${ALIKE}, war es fast wie bei allen.`,
  littleDifference: "Auch wenn man jeweils nur nach einer Angabe zählt, war es fast genauso.",
  untold: "Dazu haben Sie nichts über sich gesagt, deshalb steht auf der Seite die Zahl für alle zusammen.",
  onlyAges: (all) => `Bei dieser Frage zählt diese Seite nur nach dem Alter. Unter allen waren es ${all} von 100.`,
  oneForAll: (all) => `Bei dieser Frage gibt es nur eine einzige Zahl für alle: ${all} von 100.`,

  notBy: (topic, topics) => `Danach kann ich das nicht vergleichen: ${topic}. Vergleichen kann ich es nur danach: ${topics}.`,
  age: "das Alter",
};
