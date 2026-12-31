// What the guide says in Polish when it has counted a figure again for other people. See en.js.

// They all stand behind "na 100" or "wśród 100".
const WHO = {
  disability: { yes: "osób z niepełnosprawnością", no: "osób bez niepełnosprawności" },
  conditions: { 0: "osób bez innych chorób", 1: "osób z jedną inną chorobą", "2+": "osób z co najmniej dwiema innymi chorobami" },
  sex: { woman: "kobiet", man: "mężczyzn" },
  long: { no: "osób, które przed operacją miały ten problem najwyżej pięć lat", yes: "osób, które przed operacją miały ten problem sześć lat lub dłużej" },
  anxious: { no: "osób, które przed operacją nie odczuwały niepokoju ani przygnębienia", yes: "osób, które przed operacją odczuwały niepokój lub przygnębienie" },
  age: { "under 60": "osób poniżej 60 lat", "60 to 69": "osób w wieku od 60 do 69 lat", "70 to 79": "osób w wieku od 70 do 79 lat", "80 or over": "osób w wieku 80 lat lub więcej" },
};
// From the worst of the five answers to the best. Each question has words of its own for them.
const BEFORE = ["najgorzej", "źle", "średnio", "dość dobrze", "dobrze"];
/** "osób, które ... miały ten problem, mogło ..." */
const closed = (who) => (who.includes(", ") ? `${who},` : who);
const ALIKE = "które przed operacją były w podobnej sytuacji jak Pani lub Pan"; // not read yet

export default {
  who: (question, fact, value, { isTheirs = false } = {}) => (fact === "now" ? `osób, u których przed operacją było ${isTheirs ? "tak samo" : BEFORE[value]}` : WHO[fact][value]),

  of: (who, n, could) => `${n} na 100 ${closed(who)} ${could}.`,
  was: (who, n) => `Wśród 100 ${closed(who)} było to ${n}.`,
  both: (who, n, could, others, m) => `${n} na 100 ${closed(who)} ${could}, a wśród 100 ${closed(others)} było to ${m}.`,
  bothOfAll: (who, n, could, others, m) => `Wśród wszystkich osób ${n} na 100 ${closed(who)} ${could}, a wśród 100 ${closed(others)} było to ${m}.`, // not read yet
  everyone: (all) => `Wśród wszystkich było to ${all} na 100.`,
  ages: (could, a, b, c, d) => `Oto cztery grupy wiekowe wśród wszystkich osób: ${a} na 100 osób poniżej 60 lat ${could}. W wieku od 60 do 69 lat było to ${b}, od 70 do 79 lat ${c}, a od 80 lat ${d}.`, // not read yet
  hardly: "To prawie żadna różnica.",
  chance: "Taka różnica może być zwykłym przypadkiem.",

  bothLikeYou: (who, n, could, others, m) => `Wśród osób, które poza tym były przed operacją w podobnej sytuacji jak Pani lub Pan, ${n} na 100 ${closed(who)} ${could}, a wśród 100 ${closed(others)} było to ${m}.`, // not read yet
  ofEveryone: (n, m) => `Wśród wszystkich było to ${n} i ${m}.`,
  whoLikeYou: (age) => `${WHO.age[age]}, ${ALIKE}`,
  everyoneLikeYou: (all) => `Wśród wszystkich osób, ${ALIKE}, było to ${all} na 100.`,
  agesLikeYou: (could, a, b, c, d) => `Oto wszystkie cztery grupy wiekowe: ${a} na 100 osób poniżej 60 lat, ${ALIKE}, ${could}. W wieku od 60 do 69 lat było to ${b}, od 70 do 79 lat ${c}, a od 80 lat ${d}.`, // not read yet

  noAges: "Nie mogę teraz porównać grup wiekowych. Liczba na stronie nie obejmuje jednego regionu, a dane dla grup wiekowych są dostępne tylko dla wszystkich regionów łącznie.",

  counted: (all) => `Ta liczba została przeliczona na nowo dla każdego, kogo łączy z Panią lub Panem tylko jedna cecha, a strona pokazuje wynik, który najbardziej odbiega od ${all} na 100 wśród wszystkich. Nikt nie potrafi powiedzieć, skąd to się bierze.`,
  largest: "To tutaj największa różnica i nikt nie potrafi powiedzieć, skąd się bierze.",
  equal: "Żadna inna różnica nie jest tu większa i nikt nie potrafi powiedzieć, skąd się biorą.",
  alone: "Nikt nie potrafi powiedzieć, skąd to się bierze.",
  butOf: (who, n) => `Ale wśród 100 ${closed(who)} było to ${n}.`,
  butOfBoth: (who, n, others, m) => `Ale wśród 100 ${closed(who)} było to ${n}, a wśród 100 ${closed(others)} było to ${m}.`,
  asEveryone: `U osób, ${ALIKE}, było prawie tak samo jak u wszystkich.`,
  littleDifference: "Przy liczeniu według każdej cechy z osobna też było prawie tak samo.",
  untold: "Tutaj nie ma jeszcze żadnych odpowiedzi od Pani lub Pana, dlatego liczba na stronie dotyczy wszystkich.",
  onlyAges: (all) => `W tym pytaniu ta strona liczy tylko według wieku. Wśród wszystkich było to ${all} na 100.`,
  oneForAll: (all) => `W tym pytaniu jest tylko jedna liczba, dla wszystkich: ${all} na 100.`,

  notBy: (topic, topics) => `Nie mogę tego porównać według tego: ${topic}. Mogę według tego: ${topics}.`,
  age: "wiek",
};
