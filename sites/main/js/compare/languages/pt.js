// What the guide says in Portuguese when it has counted a figure again for other people. See en.js.

const WHO = {
  disability: { yes: "pessoas com deficiência", no: "pessoas sem deficiência" },
  conditions: { 0: "pessoas sem outras doenças", 1: "pessoas com mais uma doença", "2+": "pessoas com pelo menos duas outras doenças" }, // not read yet
  sex: { woman: "mulheres", man: "homens" },
  long: { no: "pessoas que antes da operação tinham o problema havia cinco anos ou menos", yes: "pessoas que antes da operação tinham o problema havia seis anos ou mais" },
  anxious: { no: "pessoas que antes da operação não sentiam ansiedade nem desânimo", yes: "pessoas que antes da operação sentiam ansiedade ou desânimo" },
  age: { "under 60": "pessoas com menos de 60 anos", "60 to 69": "pessoas entre os 60 e os 69 anos", "70 to 79": "pessoas entre os 70 e os 79 anos", "80 or over": "pessoas com 80 anos ou mais" },
};
// From the worst of the five answers to the best. Each question has words of its own for them.
const BEFORE = ["na pior situação", "numa situação difícil", "numa situação intermédia", "numa situação razoável", "na melhor situação"];
const ALIKE = "que antes da operação estavam numa situação como a sua"; // not read yet

export default {
  who: (question, fact, value, { isTheirs = false } = {}) => (fact === "now" ? `pessoas que antes da operação estavam ${isTheirs ? "na sua situação atual" : BEFORE[value]} neste aspeto` : WHO[fact][value]), // not read yet
  bySex: (could, sex) => (sex === "man" ? could.replace("sozinhas", "sozinhos") : could),

  of: (who, n, could) => (who.includes(ALIKE) ? `${n} em cada 100 ${who} ${could}.` : `Em 100 ${who}, ${n} ${could}.`), // not read yet
  was: (who, n) => `Em 100 ${who}, o número foi ${n}.`,
  both: (who, n, could, others, m) => `Em 100 ${who}, ${n} ${could}, e em 100 ${others}, ${m}.`,
  bothOfAll: (who, n, could, others, m) => `Entre todas as pessoas, em 100 ${who}, ${n} ${could}, e em 100 ${others}, ${m}.`, // not read yet
  everyone: (all) => `Entre todas as pessoas, o número foi ${all} em 100.`,
  ages: (could, a, b, c, d) => `Aqui estão os quatro grupos etários, entre todas as pessoas: em 100 pessoas com menos de 60 anos, ${a} ${could}. Entre os 60 e os 69 anos, o número foi ${b}; entre os 70 e os 79, ${c}; e a partir dos 80, ${d}.`, // not read yet
  hardly: "Quase não há diferença.",
  chance: "Essa diferença pode dever-se apenas ao acaso.",

  bothLikeYou: (who, n, could, others, m) => `Entre quem, antes da operação, estava em tudo o resto numa situação como a sua, em 100 ${who}, ${n} ${could}, e em 100 ${others}, ${m}.`, // not read yet
  ofEveryone: (n, m) => `Entre todas as pessoas, os números foram ${n} e ${m}.`,
  whoLikeYou: (age) => `${WHO.age[age]} ${ALIKE}`,
  everyoneLikeYou: (all) => `O número foi ${all} em 100 entre todas as pessoas ${ALIKE}.`, // not read yet
  agesLikeYou: (could, a, b, c, d) => `Aqui estão os quatro grupos etários: ${a} em cada 100 pessoas com menos de 60 anos ${ALIKE} ${could}. Entre os 60 e os 69 anos, o número foi ${b}; entre os 70 e os 79, ${c}; e a partir dos 80, ${d}.`, // not read yet

  noAges: "Agora não posso comparar idades. Falta uma região no número que aparece na página, e os números por idade só existem para todas as regiões em conjunto.",

  counted: (all) => `Voltei a fazer as contas para quem tem uma só coisa em comum consigo, e a página mostra o que mais se afasta do número de todas as pessoas (${all} em 100). Ninguém pode dizer a que se deve.`,
  largest: "É a maior diferença aqui, e ninguém pode dizer a que se deve.",
  equal: "Nenhuma outra diferença é maior aqui, e ninguém pode dizer a que se devem.",
  alone: "Ninguém pode dizer a que se deve.",
  butOf: (who, n) => `Mas em 100 ${who}, o número foi ${n}.`,
  butOfBoth: (who, n, others, m) => `Mas em 100 ${who}, o número foi ${n}, e em 100 ${others}, ${m}.`,
  asEveryone: `Para as pessoas ${ALIKE}, foi quase o mesmo que para todas.`,
  littleDifference: "Separando por uma só coisa de cada vez, também foi quase igual.",
  untold: "Não disse nada sobre si a este respeito, por isso o número que aparece na página é o de todas as pessoas.",
  onlyAges: (all) => `Nesta pergunta, esta página só separa os números por idade. Entre todas as pessoas, o número foi ${all} em 100.`,
  oneForAll: (all) => `Nesta pergunta há um só número, o de todas as pessoas: ${all} em 100.`,

  notBy: (topic, topics) => `Não posso comparar isto tendo em conta ${topic}, só tendo em conta ${topics}.`,
  age: "a idade",
};
