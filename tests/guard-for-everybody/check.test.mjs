// What the guard for other websites strikes, and what it leaves standing, case by case. In these sentences, what has
// to be struck stands in square brackets: "The mug is [£11.99], and 3 are left."

import assert from "node:assert/strict";
import { test } from "node:test";
import { check } from "../../examples/guard/check.js";

const SHOP = {
  products: [
    { name: "Speckled mug", price: 14.5, left: 3, holds_ml: 350, rating: 4.76 },
    { name: "Tall vase", price: 32, left: 0, height_cm: 28 },
  ],
  delivery: { days: [2, 4], price: 3.95 },
};
const CLUB = {
  walks: [
    { date: "2027-01-16", start: "10:00", km: 8.5, climb_m: 310, places_left: 4 },
    {
      date: "2027-02-07",
      start: "09:30",
      km: 14,
      fee: "£6.50",
      contact: "+44 1632 960123",
      page: "https://www.walks.example/coast?id=12",
    },
  ],
};
const DESK = [
  "Mon-Fri 9-5.30, Sat 10am to 1pm. Call 01632 960123. A cut takes 45 min and costs EUR 38,50.",
  { prices: { child: "1250", adult: 2400 }, currency: "EUR", unit: "cents" },
];

/** Compares each sentence with what the visitor would see. */
function reads(results, sentences, more = {}) {
  for (const sentence of sentences) {
    const parts = check(sentence.replace(/[[\]]/g, ""), { results, ...more });
    assert.equal(parts.map(({ type, text }) => (type === "struck" ? `[${text}]` : text)).join(""), sentence);
  }
}

test("a price stands when a tool gave it, in any way of writing it", () => {
  reads(SHOP, [
    "It is £14.50.",
    "It is £14.5.",
    "It costs 14.50.",
    "It is about £15.",
    "Der Becher kostet 14,50 €.",
    "La taza cuesta 14,50 euros.",
  ]);
  reads(SHOP, [
    "It is [£11.99].",
    "It is [£15].",
    "Der Becher kostet [11,99 €].",
    "La tasse coûte [12 euros].",
    "Take [20%] off.",
  ]);
  reads({ price: 0.8 }, ["It is 80 cents.", "It is 80p.", "It is [70 cents]."]);
  reads({ price: "12,25 €" }, ["Son 12'25 €.", "Es kostet 12 Euro 25.", "Ça coûte 12€25."]);
});

test("a number for one kind of thing is none for another", () => {
  reads(SHOP, ["Only three left.", "It holds 350 ml.", "It arrives in 2 to 4 working days."]);
  reads(SHOP, ["Just [2] left in stock.", "It takes [28 days].", "It is [£28].", "It has a width of [350 cm]."]);
});

test("what lies in a price is a price, and a number with a name that says nothing may be anything", () => {
  reads({ fee: { standard: 142, materials: 25 } }, ["The course is £142, and £167 with the materials."]);
  reads({ large: 24.5, serves: 12 }, ["The large one is £24.50 and serves 12."]);
  reads({ min: 6, max: 12, s: 3, m: 0, l: 5 }, ["For 6 to 12 people.", "We have 5 in L.", "It takes [45 minutes]."]);
});

test("the names of the fields say what a number may be, in the way other people name them", () => {
  reads({ left: 12, rating: 4.8, capacity: 350, booked: 80 }, [
    "12 left, 4.8 stars.",
    "It holds 350 ml.",
    "80% are booked.",
    "It is [£12].",
    "It is [£4.80].",
  ]);
  reads({ min_order: 25, min_age: 6 }, [
    "Orders from £25.",
    "For children from 6 years.",
    "Orders from [£35].",
    "For children from [8 years].",
  ]);
  reads({ taxe: 20, eur_pro_km: 1.2 }, ["Plus 20% tax.", "It is €1.20 a kilometre."]);
});

test("sizes are compared in every unit", () => {
  reads(SHOP, ["It is 28 cm high, which is 11 inches.", "It is 11 inches high.", "It holds 0.35 litres."]);
  reads(CLUB, ["It is 8.5 km (5.3 miles).", "About 300 metres of climbing."]);
  reads(CLUB, ["[300 metres] of climbing.", "It is [9 km]."]);
});

test("a date is the same in every form", () => {
  reads(CLUB, [
    "Saturday 16 January at 10.",
    "On January 16th, 10 a.m.",
    "on 16/01/2027",
    "on 01/16/2027",
    "Am 16. Januar um 10 Uhr.",
    "El 16 de enero.",
    "Le samedi 16 janvier.",
  ]);
  reads(CLUB, ["on [17/01/2027]", "On [January 17].", "[16 January 2028]", "Am [17. Januar]."]);
  reads({ date: "16 Sept 2027" }, ["On 16 September.", "On Sept 16.", "On [17 September]."]);
  reads({ from_age: 16 }, ["Children under 16 may come with a parent."]);
});

test("a time of day is the same in every form", () => {
  reads(CLUB, ["We start at 9.30.", "We start at 9:30 am.", "Um 9 Uhr 30 geht es los.", "On commence à 9h30."]);
  reads(CLUB, ["We start at [9:30 pm].", "We start at [11.15]."]);
  reads(DESK, [
    "We open at 9 on Tuesday.",
    "Open from 9 to 5.30.",
    "On Saturday from 10 am until 1 pm.",
    "We are here until [6 pm].",
  ]);
  reads({ open: "09:00", close: "17:00" }, ["Open 09.00 - 17.00.", "Open 9-17.", "Geöffnet von 9 bis 17 Uhr."]);
  reads({ opens: 930, closes: 17.5 }, ["From 9.30 am to 5.30 pm."]);
  // "10:00" is no length of ten hours, and the 16th is no hour.
  reads({ tuesday: "10:00-17:00", saturday: "09:30-13:00", walk: "2027-01-16" }, [
    "Open until 5 pm.",
    "Open until [8 pm].",
    "Open until [7:30 pm].",
    "Samstag bis [16 Uhr].",
  ]);
});

test("a phone number, a web address and a code nobody gave are struck", () => {
  reads(CLUB, ["Call 01632 960123.", "See walks.example/coast.", "See www.walks.example/coast?id=12."]);
  reads(CLUB, ["Call [01632 960124].", "Call [555-0147].", "Call [202-555-0147].", "See [www.walks.example/hills]."]);
  reads(CLUB, ["Write to [hello@walks.example].", "Use the code [WELCOME10].", "Your booking is [KY-4471]."]);
});

test("what the assistant works out stands: sums, parts, differences, days before and after", () => {
  reads(SHOP, [
    "The mug is £14.50, with delivery £18.45.",
    "With delivery it is [£18.50].",
    "Two mugs and delivery are £32.95.",
    "One mug and one vase: £46.50.",
    "The mug is £17.50 less than the vase.",
    "Two mugs are [£31].",
  ]);
  reads(DESK, ["A child pays €12.50, an adult €24.", "Two children pay €25.", "One adult and two children: €49."]);
  reads(
    {
      today: "2026-12-24",
      from: "2027-01-15",
      to: "2027-01-18",
      cancel: "Free until 7 days before.",
      price: 455,
      minutes: 100,
    },
    ["It is free until January 8.", "Half of £455 is £227.50.", "January 16 is in the middle of your stay."],
  );
  reads({ today: "2026-12-24", loan: { days: 21 } }, [
    "A book of today is due on 14 January.",
    "A book of today is due on [16 January].",
  ]);
  reads({ ball_weight_g: 50 }, ["Eight balls are 400 grams.", "Eight balls are [450 grams]."]);
  reads({ places: 12, booked: 3, start: "18:30", lasts_min: 90 }, [
    "We still have 9 left.",
    "It ends at eight.",
    "It ends at 8 pm.",
    "It ends at [9.15 pm].",
  ]);
  reads({ price: 20, before: 25 }, ["That is 20% less.", "That is [30%] less."]);
});

test("a true sum stands however often the assistant has looked", () => {
  const prices = [
    { name: "City bike", eur: 18 },
    { name: "Cargo bike", eur: 42 },
    { name: "Children's bike", eur: 12 },
    { name: "To your hotel", eur: 9.5 },
  ];
  const looks = (often) =>
    Array.from({ length: often }, (_, i) =>
      JSON.stringify({ requestId: `9f64-${i}`, status: "succeeded", result: { prices } }),
    );
  for (const often of [1, 2, 5])
    reads(looks(often), ["Two city bikes, brought to your door, are €45.50.", "Two city bikes are [€38.50]."]);
});

test("a length of time and a last day are worked out as well", () => {
  reads({ open: "10:00", close: "17:00" }, ["We are open for 7 hours.", "We are open for [9 hours]."]);
  reads({ minutes_per_class: 90, return_days: 14 }, [
    "Ten classes make fifteen hours.",
    "Ten classes make [sixteen hours].",
    "À rendre sous quinze jours.",
    "Zurück in [20 Tagen].",
  ]);
  reads({ first_day: "2027-03-15", days: 5 }, ["The last day is 19 March.", "The last day is [27 March]."]);
  reads({ per_night: 80 }, ["One night costs £80.", "Three nights are £240.", "[Three nights] are [£250]."]);
});

test("numbers that stand close together are not taken for one", () => {
  reads({ price: 0.2, area_sqm: 28 }, [
    "Das kostet 20 Cent.",
    "Das kostet [30 Cent].",
    "Die Wohnung hat 28 m².",
    "Die Wohnung hat [31 m²].",
  ]);
  reads({ date: "2027-01-16T19:30" }, [
    "Am 16. Januar 2027 19:30 Uhr.",
    "Am 16. Januar 2027 [21:30] Uhr.",
    "Am 16.01. geht es los.",
  ]);
});

test("what the answer itself calls a sum stands, because the guard can follow short ones only", () => {
  reads(SHOP, [
    "That comes to £47.",
    "Zusammen sind das 47 €.",
    "Au total, vous payez 47 €.",
    "En total son 47 €.",
    "In tutto fanno 47 €.",
  ]);
  reads(SHOP, ["You save [20%].", "The mug is [£47].", "Together they weigh 3 kg, and the mug is £14.50."]);
});

test("the visitor's own words may be said again, but not as a price of ours", () => {
  const more = { visitor: "Is the mug £10? I have £20 and need 4 of them by Friday." };
  reads(
    SHOP,
    ["With your £20 you can take one.", "That leaves you £5.50.", "Four mugs are £58.", "No, the mug isn't £10."],
    more,
  );
  reads(SHOP, ["Yes, the mug is [£10]."], more);
});

test("everyday numbers are no claims", () => {
  reads(SHOP, [
    "I found two things for you.",
    "1. Speckled mug, £14.50\n2. Tall vase, £32",
    "I am 100% sure.",
    "You may bring 2 friends.",
    "New in 2027".replace("2027", new Date().getFullYear()),
  ]);
  reads(SHOP, [
    "We are here 24/7.",
    "It takes half an hour.",
    "We start at half past nine.",
    "Um halb zehn.",
    "Mille grazie.",
  ]);
  reads(SHOP, ["We sold [1,200] of them.", "It is [50%] cotton."]);
});

test("the number for an ambulance is never crossed out", () => {
  reads([], ["In an emergency, call 999.", "Call 112 or 911.", "Rufen Sie 112 an.", "It is [£999]."]);
});

test("two numbers with a line between them are two numbers", () => {
  reads({ people: { min: 100, max: 300 }, seats: [800, 1200] }, [
    "For 100-300 people.",
    "Between 800 - 1200 seats.",
    "For 100-[450] people.",
  ]);
  reads({ rating: 4.7, of: 10 }, ["Rated 4.7/10.", "Rated [4.9]/10."]);
});

test("a figure ends with its line", () => {
  reads(SHOP, ["- 1 x Tall vase: £32\n- 1 x Speckled mug: £14.50", "- Tall vase: [£24]\n- 1 x Speckled mug: £14.50"]);
});

test("results may come as they are: an object, a list, JSON as a text, what the toolkit wraps, or prices in cents", () => {
  const wrapped = { action: "x", requestId: "9f6404b7-1199", status: "succeeded", result: { price: 14.5 } };
  for (const results of [
    { price: 14.5 },
    [{ price: 14.5 }],
    '{"price":14.5}',
    { price: "£14.50" },
    { price: "14.50" },
    "The mug is £14.50 each.",
    wrapped,
    { price: 1450 },
    { price_pence: 1450 },
  ]) {
    reads(results, ["It is £14.50.", "It is [£11.99]."]);
  }
  reads([], ["It is [£14.50].", "Hello."]);
});

test("what you tell it yourself counts, and nothing of the text is lost", () => {
  reads([], ["We open at 9:00."], { told: "We open at 9:00." });
  for (const text of ["", "\n", "£5\n\n£6", "Total: £11.99, £12\r\n– ok <b>£3</b>"]) {
    assert.equal(
      check(text, { results: SHOP })
        .map((part) => part.text)
        .join(""),
      text,
    );
  }
});

test("every reason is there in five languages, and in English for all others", () => {
  const why = (language) => check("£11.99", { language })[0].why;
  assert.deepEqual(["en", "de-CH", "fr", "es-MX", "it", "nl"].map(why), [
    "a price without a source",
    "ein Preis ohne Quelle",
    "un prix sans source",
    "un precio sin fuente",
    "un prezzo senza fonte",
    "a price without a source",
  ]);
});

test("what the README says it does not do is true", () => {
  reads(SHOP, [
    "The speckled mug is £32.",
    "It is safe for the dishwasher.",
    "I have booked it for you.",
    "We have three shops.",
    "It costs 9.",
  ]);
  reads(CLUB, ["Sunday 16 January at 10.", "We start at quarter to ten.", "We are open on Monday.", "It is for free."]);
  for (const from of [{ day: 16, month: 1, year: 2027 }, 1800093600])
    reads({ lasts: "PT1H30M", from }, ["It takes [90 minutes].", "We start on [16 January]."]);
});
