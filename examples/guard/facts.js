// What the tools returned, as a list of facts. Texts in it are read like the AI's own words, with figures.js. A bare
// number gets its meaning from its name: { "height_cm": 28 } is a size, and { "price": 14.5 } is money.

import { daysInList, daysOfName, WEEKDAYS } from "./dates.js";
import { figuresIn, UNITS } from "./figures.js";

/**
 * The words of a text or a name, in small letters: "heightCm" has two. They only serve to be compared, so accents and
 * double letters are left out. Then "Plätze" is "plaetze", and "dîner" is "dinner".
 */
export const wordsOf = (text) => String(text).normalize("NFD").replace(/\p{M}/gu, "").replace(/([\p{Ll}\p{N}])(\p{Lu})/gu, "$1 $2").toLowerCase()
  .replace(/(?<!\p{L})m[2²](?!\p{N})/gu, "sqm").replace(/([aou])e/g, "$1").replace(/(\p{L})\1/gu, "$1").match(/\p{L}+|\p{N}+/gu) ?? [];
const setOf = (words) => new Set(wordsOf(words));
const setsOf = (lists) => Object.fromEntries(Object.entries(lists).map(([kind, words]) => [kind, setOf(words)]));

// What a number is, by a word in its name: in English, German, French, Spanish and Italian.
const NAMES = setsOf({
  percent: "percent percentage pct prozent pourcent porcentaje percentuale",
  money: `price pricing cost fee charge deposit fare rent rate tax gbp eur usd pounds euros dollars pence cents admission preis preise kosten gebühr gebühren tarife miete steuer eintritt beitrag mitgliedschaft
    prix coût frais tarif loyer taxe arrhes cotisation precio coste tarifa importe tasa cuota fianza prezzo prezzi costo costi tariffa tariffe tassa tasse quota quote ingresso preco cena`,
  rating: "rating stars score review average bewertung sterne étoiles avis moyenne valoración estrellas valutazione recensioni stelle",
  size: "size height width depth diameter weight distance area größe höhe breite tiefe länge gewicht durchmesser fläche hauteur largeur profondeur longueur poids diamètre altura ancho peso superficie altezza larghezza profondità lunghezza",
  time: "duration runtime dauer durée duración durata",
  count: `left stock available availability quantity qty remaining inventory vacancies vacant bestand lagerbestand vorrat verfügbar übrig dispo disponible disponibles disponibilité restant restants restantes
    libres disponibilidad existencias disponibili disponibile disponibilità giacenza rimasti rimaste liberi`,
  label: "id sku code ref reference ean isbn index zip postcode version plz",
  any: `value amount total subtotal sum number figure result length discount vat hourly nightly daily weekly monthly sizes wert betrag summe gesamt anzahl mwst größen montant valeur nombre somme tva tailles
    cantidad valor suma iva tallas valore importo somma taglie`,
});
// { "places": 4 }, but not { "rooms": [{ "sleeps": 4 }] }
export const PLACES = setOf(`places seats spaces spots slots tickets rooms tables beds units pieces pcs place seat ticket room table piece plätze zimmer tische karten stück platz chambres billets
  plazas habitaciones mesas entradas unidades plaza mesa posti camere tavoli biglietti pezzi posto tavolo`);
const IN_COINS = setOf("pence cents cent minor centimes céntimos centesimi"), MAY_BE_IN_COINS = setOf("amount total subtotal"); // 1450 may be 14.50
const HOURS = setOf(`open opens opening close closes closing start starts end ends from to until till hours time times öffnet schließt beginn ende von bis uhrzeit einlass
  ouverture fermeture début fin horaire horaires apertura cierre inicio hora horario hasta desde chiusura inizio fine orario orari ora`);
const UNIT = new Map(Object.entries({
  minute: "minute minutes mins min minuten minutos minuti", hour: "hour hours hrs hr stunden heures horas ore", day: "day days tage jours días giorni", night: "night nights nächte nuits noches notti",
  week: "week weeks wochen semaines semanas settimane", month: "month months monate mois meses mesi", year: "year years age ages jahre ans años anni",
  mm: "mm", cm: "cm", m: "m metre metres meter meters", km: "km kilometres kilometers", inch: "inch inches", foot: "ft feet", mile: "mile miles mi", sqm: "sqm qm mq", sqft: "sqft", g: "g grams", kg: "kg", lb: "lb lbs", oz: "oz", ml: "ml", cl: "cl", l: "l litre litres liter liters",
}).flatMap(([unit, names]) => [...setOf(names)].map((name) => [name, unit])));
const IS_A_UNIT = setOf("unit units uom einheit unité unidad unità");
const AROUND = setOf("before after per each vorher nachher vor nach avant après antes después prima dopo"); // "kitchen_closes_min_before", but not "min_order"
const NO_UNIT = setOf("min m l g"); // alone, { "min": 6, "max": 12 } are two limits, and { "s": 3, "m": 0, "l": 5 } are sizes
const PER = setOf("per pro par por je al each"), ONE_OF_THEM = setOf("minute hour day night week month");
const has = (words, list) => words.some((word) => list.has(word) || list.has(word.replace(/s$/, ""))); // "prices" is "price"

const kindOf = (unit) => (UNITS[unit][0] === "min" || unit === "night" ? "time" : "size");
/** { "per_hour": 35 }, { "3_hours": 6 } and { "rates": { "day": 9.5 } } are no lengths of time. */
const isPaidFor = (name, words, at, path) => kindOf(UNIT.get(words[at])) === "time" && (PER.has(words[at - 1]) || /\p{N}/u.test(name) || (ONE_OF_THEM.has(words[at]) && path.some((one) => one !== name && has(wordsOf(one), NAMES.money))));

const IS_FREE_LAST = /^(?:fre|frei|libre|libres|liberi)$/; // "free", as wordsOf() writes it
/** What a bare number under these names is: { kind, unit }. The last name counts most. */
function meaning(path) {
  for (const name of [...path].reverse()) {
    const words = wordsOf(name);
    const known = ["percent", "money"].find((one) => has(words, NAMES[one]));
    if (known) return { kind: known };
    const at = words.findLastIndex((word, i) => UNIT.has(word) && (word.length > 3 || i === words.length - 1 || AROUND.has(words[i + 1]))), unit = UNIT.get(words[at]); // "walk_min"
    if (unit && !(words.length === 1 && NO_UNIT.has(words[0]))) return isPaidFor(name, words, at, path) ? { kind: "any" } : { kind: kindOf(unit), unit };
    if (name === path.at(-1) && has(words, NAMES.any)) return { kind: "any" };
    const kind = IS_FREE_LAST.test(words.at(-1)) || (name === path.at(-1) && has(words, PLACES)) ? "count" : ["rating", "size", "time", "count", "label"].find((one) => has(words, NAMES[one])); // "seats_free", but not "free_from"
    if (kind) return { kind };
  }
  return { kind: !path.length || has(wordsOf(path.at(-1)), NAMES.any) ? "any" : "number" };
}

const parsed = (text) => { try { return /^\s*[[{]/.test(text) ? JSON.parse(text) : null; } catch { return null; } };
/** The toolkit wraps what a tool returned: { action, requestId, status, result }. */
const isWrapped = (value) => Boolean(value?.requestId) && value.result !== undefined;
export const weekdayOf = ({ day, month, year }) => new Date(Date.UTC(year, month, day)).getUTCDay();
const LONGEST_NAME = 60; // a longer text is no name
const IS_A_NAME = setOf("name title label type kind size colour color variant model product item category titel bezeichnung produkt nom titre intitulé produit nombre título producto servicio nome titolo prodotto");
const SAYS_NOTHING = setOf("price cost amount total value gbp eur usd pence cents per the and for with preis kosten prix précio coste prezzo costo der die das und für mit les des une pour avec los las una para con del gli per");
const IS_CLOSED = /^\s*(?:closed|geschlossen|ferm[ée]e?|cerrado|chiuso|ruhetag|none|no|[-–—])?\s*$/iu;
/** { "sun": [] } and { "sunday": "closed" } don't say that it is open on Sunday. */
const saysNothing = (value) => value === null || value === false || (Array.isArray(value) && !value.length) || (typeof value === "string" && IS_CLOSED.test(value));

const namesIn = (words) => [...new Set(words)].filter((word) => word.length > 2 && !/\p{N}/u.test(word) && !SAYS_NOTHING.has(word));
/** Every weekday has the same name here, whatever it is called: "Sat", "samedi" and "sab" are "saturday". */
export const nameOfDay = (day) => wordsOf(["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][day])[0];
const isHours = (path) => path.some((name) => has(wordsOf(name), HOURS) || daysOfName(name).length > 0);
/** The words beside a figure in a text: "Adults $38, children $22" has two prices, each with a name of its own. In "Mo-Fr 8-18, Sa 9-13" the days before it are its name. */
const clauseAt = (text, { start, end }, days) => {
  const from = Math.max(...[...text.slice(0, start).matchAll(/[,;.:()\n]\s|\s[-–—|]\s/g)].map(({ index }) => index + 1), 0), to = text.slice(end).search(/[,;.:()\n](?:\s|$)|\s[-–—|]\s/), day = days.findLast(({ index }) => index < start);
  const words = wordsOf(`${text.slice(from, start)} ${text.slice(end, to < 0 ? undefined : end + to)}`).slice(0, 8);
  return { clause: [...words, ...(day?.days ?? []).map(nameOfDay)], row: { list: text, place: day?.index ?? from } };
};
/** { "mon": { … }, "sat": { … } } and { "Mill Hall": { "seats": 40 }, "Old Barn": { "seats": 60 } } are lists, too, whose things have a name. */
const isListOfThings = (value) => {
  const names = Object.keys(value), things = Object.values(value).filter((one) => one && typeof one === "object" && !Array.isArray(one));
  return names.filter((name) => daysOfName(name).length).length > 1 || (names.length > 1 && things.length === names.length && Object.keys(things[0]).some((name) => things.every((one) => name in one)));
};

/**
 * All facts in what the tools returned.
 *
 * :param value: an object, a list, a number or a text, as deep as it is. A text that holds JSON is opened
 * :return: figures as in figures.js, and more kinds: "any" may be anything, "label" is a number that names something,
 *   "length" is how long a list is, "coins" is a price if this tool counts in pence, "text" is a text. Each fact has
 *   own     the words of its own name: { "places_left": 4 } has "places" and "left"
 *   names   the words that say what it belongs to, such as "speckled" and "mug"
 *   beside  the object in which it stands
 *   rows    in which list it stands and at which place there, for all lists around it
 */
export function factsIn(value, path = [], names = [], beside = null, rows = []) {
  const inside = typeof value === "string" ? parsed(value) : null;
  if (inside) return factsIn(inside, path, names, beside, rows);
  if (typeof value === "number" || typeof value === "string") {
    const own = wordsOf(path.at(-1) ?? ""), all = namesIn([...names, ...path.flatMap((name) => [...wordsOf(name), ...daysOfName(name).map(nameOfDay)])]);
    return (typeof value === "number" ? numberFacts(value, path) : textFacts(value, path)).map(({ clause = [], row, ...fact }) => ({ ...fact, own, names: clause.length ? namesIn([...all, ...clause]) : all, beside, rows: row ? [...rows, row] : rows }));
  }
  if (isWrapped(value)) return factsIn(value.result);
  if (Array.isArray(value)) return [{ kind: "length", values: [value.length], own: [], names: [], rows }, ...value.flatMap((one, place) => factsIn(one, path, names, value, [...rows, { list: value, place }]))];
  if (!value || typeof value !== "object") return [];
  const texts = Object.entries(value).filter(([, one]) => typeof one === "string" && one.length < LONGEST_NAME), best = texts.filter(([name]) => has(wordsOf(name), IS_A_NAME));
  const days = Object.values(value).flat().filter((one) => typeof one === "string").flatMap(daysOfName).map(nameOfDay); // { "days": ["Mon", "Tue"], "opens": "9:00" }
  const here = [...names, ...(best.length ? best : texts).flatMap(([, one]) => wordsOf(one)), ...days], isList = isListOfThings(value);
  const facts = Object.entries(value).flatMap(([name, one]) => {
    const places = isList ? [...rows, { list: value, place: name }] : rows;
    // A name can be a fact as well: { "Mon-Fri": "9-5" }.
    return [...(saysNothing(one) ? [] : factsIn(name.replaceAll("_", " "), daysOfName(name).length ? ["open"] : [], here, value, places)), ...factsIn(one, [...path, name], here, value, places)];
  });
  const { day, month, year } = value; // { "day": 4, "month": 3, "year": 2027 }
  const written = [day, month, year].every(Number.isInteger) ? dateFacts({ dates: [{ day, month: month - 1, year }] }).map((fact) => ({ ...fact, own: [], names: namesIn(here), beside: value, rows })) : [];
  return [...facts, ...written, ...inItsUnit(value, path, here, rows), ...daysBetween(facts.filter((fact) => fact.kind === "date" && fact.beside === value))];
}

/** { "w": 80, "h": 120, "unit": "cm" } has two sizes. */
function inItsUnit(value, path, names, rows) {
  const [, name] = Object.entries(value).find(([key, one]) => typeof one === "string" && has(wordsOf(key), IS_A_UNIT)) ?? [], unit = UNIT.get(wordsOf(name ?? "")[0]);
  if (!unit) return [];
  return Object.entries(value).filter(([, one]) => /^\s*[\d.]+\s*$/.test(one)).map(([key, one]) => ({ kind: kindOf(unit), unit, values: [Number(one)], own: wordsOf(key), names: namesIn([...names, ...[...path, key].flatMap(wordsOf)]), beside: value, rows }));
}

function numberFacts(value, path) {
  const last = wordsOf(path.at(-1) ?? ""), said = meaning(path);
  return [
    ...(has(last, IN_COINS) ? [{ kind: "money", values: [value / 100] }] : [{ ...said, values: [value] }]),
    ...(said.kind === "money" || has(last, MAY_BE_IN_COINS) ? [{ kind: "coins", values: [value / 100] }] : []),
    ...(said.kind === "time" && !said.unit ? [{ ...said, unit: "minute", values: [value] }] : []), // { "duration": 90 }
    ...(value >= 0 && value <= 24 && isHours(path) ? [clockAt(value * 60, value > 12)] : []),
    ...(value > 24 && value <= 2400 && value % 100 < 60 && has(last, HOURS) ? [clockAt(Math.floor(value / 100) * 60 + (value % 100), true)] : []), // { "open": 900 }
  ];
}

const daysInText = (text) => [...text.matchAll(DAYS)].map(({ 0: all, 1: from, 2: to, index }) => {
  const [first, last] = [from, to ?? from].map((name) => WEEKDAYS.get(name.toLowerCase()));
  return { index, end: index + all.length, days: Array.from({ length: ((last - first + 7) % 7) + 1 }, (_, i) => (first + i) % 7) };
});
const IS_CLOSED_THEN = /^[\s:,(]*(?:closed|geschlossen|ruhetag|ferm|cerrado|chius|zu(?!\p{L}))/iu; // "Mo Ruhetag"
const clockAt = (minutes, isSure = false) => ({ kind: "clock", times: [{ at: Math.round(minutes) % 1440, isSure }] });
const NAMES_OF_DAYS = [...WEEKDAYS.keys()].join("|");
const DAYS = new RegExp(`(?<!\\p{L})(${NAMES_OF_DAYS})s?(?:\\s*(?:[-–]|to|bis|until)\\s*(${NAMES_OF_DAYS}))?(?!\\p{L})`, "giu");
const LIST_OF_HOURS = /(?<!\p{L})\p{L}{2,3}\.?\s?[-–]\s?\p{L}{2,3}\.?:?\s+\d|^\s*\p{L}{2,3}\.?:?\s+\d{1,2}(?:[:.h]\d\d)?\s?h?\s?[-–]/u; // "Mo-Fr 09:00-17:00", under whatever name
// "Mon-Fri 9-5.30" in the middle of a text.
const HOURS_OF_DAYS = new RegExp(`(?<=(?<!\\p{L})(?:${NAMES_OF_DAYS})s?[:,]?\\s+)(\\d{1,2})(?:[.:]([0-5]\\d))?\\s*(?:[-–]|to|bis|until)\\s*(\\d{1,2})(?:[.:]([0-5]\\d))?(?![\\d%]|\\s*\\p{L})`, "giu");
const LASTS = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?$|^(?:(\d+):)?()(\d{1,2}):(\d{2})$/; // "PT2H10M", and "02:10" under a name such as duration
const IS_FREE = /(?<!\p{L})(?:free|gratis|(?:kostenlos|kostenfrei|gratuit|includ|inclus|incluid|inbegriffen|offert)\p{L}*|umsonst|compris\p{L}*|no (?:extra )?(?:fee|cost|charge))(?!\p{L})/iu;

function textFacts(text, path) {
  const last = wordsOf(path.at(-1) ?? ""), said = meaning(path), figures = figuresIn(text);
  const isList = isHours(path) || LIST_OF_HOURS.test(text), listed = isList || daysOfName(text).length ? daysInList(text) : daysInText(text);
  const days = listed.flatMap(({ days: all, end }) => (IS_CLOSED_THEN.test(text.slice(end)) ? [] : all)).map((weekday) => ({ kind: "weekday", weekday }));
  const isAboutHours = isList || (text.length < LONGEST_NAME && days.length > 0); // "Mon-Fri 9-5.30"
  const [, d = 0, h = 0, m = 0] = (/^P/.test(text) || said.kind === "time") && LASTS.exec(text) || [];
  const hours = [...text.matchAll(HOURS_OF_DAYS)].flatMap(([, h1, m1 = 0, h2, m2 = 0]) => [clockAt(h1 * 60 + Number(m1), h1 > 12), clockAt(h2 * 60 + Number(m2), h2 > 12)]);
  return [
    ...days,
    ...hours,
    ...(d || h || m ? [{ kind: "time", unit: "minute", values: [d * 1440 + h * 60 + Number(m)] }] : []),
    ...(IS_FREE.test(text) && (path.length || !/free$/i.test(text)) ? [{ kind: "money", values: [0] }] : []), // { "free_delivery_from": 40 }, but not { "free": 3 }
    { kind: "text", text: text.toLowerCase() },
    ...figures.flatMap((figure) => {
      const place = figure.end - figure.start < text.length ? clauseAt(text, figure, listed) : {};
      return [figure, ...(figure.or ? [figure.or] : [])].map((one) => ({ ...one, ...place }));
    }).flatMap((figure) => {
      if (figure.kind === "date") return dateFacts(figure);
      if (figure.kind !== "number" || !figure.values.length) return [figure];
      const [, hour, minute] = isAboutHours && /^(\d{1,2})(?:\.([0-5]\d))?$/.exec(figure.text ?? "") || [];
      // A number in the middle of a text has no name of its own.
      const isInText = figure.text !== text.trim(), isOther = isInText && figures.some(({ kind }) => kind === "money"); // "2 tickets at $38" has one price
      const { clause, row } = figure, facts = numberFacts(figure.values[0], path).map((fact) => ((isInText && fact.kind === "number") || (isOther && fact.kind === "money") ? { ...fact, kind: "any" } : fact));
      return [...facts, ...(hour <= 24 ? [clockAt(hour * 60 + Number(minute ?? 0), hour > 12)] : [])].map((fact) => ({ ...fact, clause, row }));
    }),
  ];
}

/** A date has a weekday and a year, and sometimes a time. "Z" is the time in London in winter, so it may be another one here. */
function dateFacts({ dates, times = [], zone }) {
  const all = dates.flatMap((date) => (date.orElse ? [date, date.orElse] : [date])), here = zone?.endsWith("Z") ? new Date(zone) : null;
  return [
    ...all.map((date) => ({ kind: "date", dates: [date] })),
    ...all.filter(({ month, year }) => year && month !== null).map((date) => ({ kind: "weekday", weekday: weekdayOf(date) })),
    ...all.filter(({ year }) => year).map(({ year }) => ({ kind: "number", values: [year] })),
    ...[...times, ...(here ? [{ at: here.getHours() * 60 + here.getMinutes() }] : [])].filter(Boolean).map(({ at }) => clockAt(at, true)),
  ];
}

const LONGEST_STAY = 14;
/** { start: "2027-02-15", end: "2027-02-19" } has the days between as well, if they are few. A whole season is no list of days. */
function daysBetween(facts) {
  const full = facts.filter(({ dates: [{ year, month }] }) => year && month !== null).map((fact) => ({ fact, at: Date.UTC(fact.dates[0].year, fact.dates[0].month, fact.dates[0].day) / 864e5 }));
  const all = full.filter(({ at }, i) => full.findIndex((one) => one.at === at) === i);
  if (all.length !== 2) return [];
  const [{ fact, at: first }, { at: last }] = all.sort((one, other) => one.at - other.at);
  return Array.from({ length: last - first > LONGEST_STAY ? 0 : Math.max(0, last - first - 1) }, (_, i) => {
    const day = new Date((first + 1 + i) * 864e5), date = { day: day.getUTCDate(), month: day.getUTCMonth(), year: day.getUTCFullYear() };
    return [{ ...fact, dates: [date] }, { ...fact, kind: "weekday", weekday: day.getUTCDay() }];
  }).flat();
}
