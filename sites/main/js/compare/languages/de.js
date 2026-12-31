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
const ALIKE = "denen es vor der Operation ähnlich ging wie Ihnen"; // not read yet
const ALIKE_OTHERWISE = "denen es vor der Operation sonst ähnlich ging wie Ihnen"; // not read yet

export default {
  who: (question, fact, value, { isTheirs = false } = {}) => (fact === "now" ? `Menschen, bei denen es vor der Operation ${isTheirs ? "so war wie bei Ihnen" : `${BEFORE[value]} war`}` : WHO[fact][value]),

  of: (who, n, could) => `${n} von 100 ${closed(who)} ${could}.`,
  was: (who, n) => `Unter 100 ${closed(who)} waren es ${n}.`,
  both: (who, n, could, others, m) => `${n} von 100 ${closed(who)} ${could}, und unter 100 ${closed(others)} waren es ${m}.`,
  bothOfAll: (who, n, could, others, m) => `Bei allen zusammen: ${n} von 100 ${closed(who)} ${could}, und unter 100 ${closed(others)} waren es ${m}.`, // not read yet
  everyone: (all) => `Bei allen zusammen waren es ${all} von 100.`, // not read yet
  ages: (could, a, b, c, d) => `Hier sind alle vier Altersgruppen, für alle zusammen: ${a} von 100 Menschen unter 60 ${could}. Zwischen 60 und 69 waren es ${b}, zwischen 70 und 79 waren es ${c}, und ab 80 waren es ${d}.`, // not read yet
  hardly: "Das ist kaum ein Unterschied.",
  chance: "Dieser Unterschied könnte auch reiner Zufall sein.",

  bothLikeYou: (who, n, could, others, m) => `Unter Menschen, ${ALIKE_OTHERWISE}: ${n} von 100 ${closed(who)} ${could}, und unter 100 ${closed(others)} waren es ${m}.`, // not read yet
  ofEveryone: (n, m) => `Bei allen zusammen waren es ${n} und ${m}.`, // not read yet
  whoLikeYou: (age) => `${WHO.age[age]}, ${ALIKE_OTHERWISE}`, // not read yet
  everyoneLikeYou: (all) => `Bei allen, ${ALIKE}, waren es ${all} von 100.`, // not read yet
  agesLikeYou: (could, a, b, c, d) => `Hier sind alle vier Altersgruppen: ${a} von 100 Menschen unter 60, ${ALIKE_OTHERWISE}, ${could}. Zwischen 60 und 69 waren es ${b}, zwischen 70 und 79 waren es ${c}, und ab 80 waren es ${d}.`, // not read yet

  noAges: "Altersgruppen kann ich gerade nicht vergleichen. In der Zahl auf der Seite fehlt eine Region, und Zahlen für jedes Alter gibt es nur für alle Regionen zusammen.",

  counted: (all) => `Ich habe noch einmal für alle gezählt, die nur eine Angabe mit Ihnen gemeinsam haben, und die Seite zeigt, was am stärksten von der Zahl für alle (${all} von 100) abweicht. Niemand kann sagen, woran das liegt.`, // not read yet
  largest: "Das ist hier der größte Unterschied, und niemand kann sagen, woran er liegt.",
  equal: "Kein anderer Unterschied ist hier größer, und niemand kann sagen, woran diese Unterschiede liegen.",
  alone: "Niemand kann sagen, woran das liegt.",
  butOf: (who, n) => `Aber unter 100 ${closed(who)} waren es ${n}.`,
  butOfBoth: (who, n, others, m) => `Aber unter 100 ${closed(who)} waren es ${n}, und unter 100 ${closed(others)} waren es ${m}.`,
  asEveryone: `Bei Menschen, ${ALIKE}, war es fast wie bei allen.`, // not read yet
  littleDifference: "Auch wenn man jeweils nur nach einer Angabe zählt, war es fast genauso.",
  untold: "Dazu haben Sie nichts über sich gesagt, deshalb steht auf der Seite die Zahl für alle zusammen.",
  onlyAges: (all) => `Bei dieser Frage zählt diese Seite nur nach dem Alter. Bei allen zusammen waren es ${all} von 100.`, // not read yet
  oneForAll: (all) => `Bei dieser Frage gibt es nur eine einzige Zahl für alle: ${all} von 100.`,

  notBy: (topic, topics) => `Nach dieser Angabe kann ich das nicht vergleichen: ${topic}. Vergleichen kann ich es nur nach Folgendem: ${topics}.`, // not read yet
  age: "das Alter",
};
