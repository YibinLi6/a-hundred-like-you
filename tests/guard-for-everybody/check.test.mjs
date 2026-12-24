// What the guard for other websites strikes, and what it leaves standing, case by case. In these sentences, what has
// to be struck stands in square brackets: "The mug is [£11.99], and 3 are left."

import assert from "node:assert/strict";
import { test } from "node:test";
import { check } from "../../examples/guard/check.js";

const SHOP = { products: [{ name: "Speckled mug", price: 14.5, left: 3, holds_ml: 350, rating: 4.76 }, { name: "Tall vase", price: 32, left: 0, height_cm: 28 }], delivery: { days: [2, 4], price: 3.95 } };
const CLUB = { walks: [{ date: "2027-01-16", start: "10:00", km: 8.5, climb_m: 310, places_left: 4 }, { date: "2027-02-07", start: "09:30", km: 14, fee: "£6.50", contact: "+44 1632 960123", page: "https://www.walks.example/coast?id=12" }] };
const DESK = ["Mon-Fri 9-5.30, Sat 10am to 1pm. Call 01632 960123. A cut takes 45 min and costs EUR 38,50.", { prices: { child: "1250", adult: 2400 }, currency: "EUR", unit: "cents" }];

/** Compares each sentence with what the visitor would see. */
function reads(results, sentences, more = {}) {
  for (const sentence of sentences) {
    const parts = check(sentence.replace(/[[\]]/g, ""), { results, ...more });
    assert.equal(parts.map(({ type, text }) => (type === "struck" ? `[${text}]` : text)).join(""), sentence);
  }
}

test("a price stands when a tool gave it, in any way of writing it", () => {
  reads(SHOP, ["It is £14.50.", "It is £14.5.", "It costs 14.50.", "It is about £15.", "Der Becher kostet 14,50 €.", "La taza cuesta 14,50 euros."]);
  reads(SHOP, ["It is [£11.99].", "It is [£15].", "It costs [9].", "Der Becher kostet [11,99 €].", "La tasse coûte [12 euros].", "Delivery is [free]."]);
});

test("a number for one kind of thing is none for another", () => {
  reads(SHOP, ["Only three left.", "It holds 350 ml.", "It arrives in 2 to 4 working days.", "It arrives in a few days."]);
  reads(SHOP, ["Just [2] left in stock.", "Only [one] left.", "It arrives in [3 working days].", "It arrives in [a few hours].", "It arrives within [a week].", "It costs [£3]."]);
});

test("a price of one thing is none for another, when the sentence names the thing", () => {
  reads(SHOP, ["The tall vase is £32.", "The speckled mug is [£32].", "The tall vase is [£14.50]."]);
});

test("sizes are compared in every unit", () => {
  reads(SHOP, ["It is 28 cm high, which is 11 inches.", "It is 11 inches high.", "It holds 0.35 litres."]);
  reads(CLUB, ["It is 8.5 km (5.3 miles).", "About 300 metres of climbing."]);
  reads(CLUB, ["[300 metres] of climbing.", "It is [9 km]."]);
});

test("a date is the same in every form, and its weekday has to be right", () => {
  reads(CLUB, ["Saturday 16 January at 10.", "On January 16th, 10 a.m.", "on 16/01/2027", "on 01/16/2027", "On the 16th.", "Am Samstag, 16. Januar um 10 Uhr.", "El sábado 16 de enero.", "Le samedi 16 janvier."]);
  reads(CLUB, ["[Sunday 16 January] at 10.", "on [17/01/2027]", "On the [17th].", "On [January 17].", "[16 January 2028]", "Am [Sonntag, 16. Januar]."]);
});

test("opening hours may stand in the middle of a text", () => {
  reads(DESK, ["We open at 9 on Tuesday.", "Open from 9 to 5.30.", "On Saturday from 10 am until 1 pm.", "On Sunday we are closed."]);
  reads(DESK, ["On [Sunday] we are open.", "We are here until [6 pm].", "We are here [24/7]."]);
  reads({ openingHours: ["Mo-Fr 09:00-17:00", "Sa 10:00-14:00"], lasts: "PT2H10M", duration: "PT2H10M" }, ["On Wednesday until 5 pm.", "It lasts 2 hours and 10 minutes.", "It lasts 130 minutes.", "On [Sunday]."]);
});

test("half past, a quarter to and noon are times, too", () => {
  reads(CLUB, ["We start at half past nine.", "We start at 9.30."]);
  reads(CLUB, ["We start at [quarter to ten].", "We start at [9:30 pm].", "We start at [noon]."]);
});

test("a phone number, an address, a code and a rating nobody gave are struck", () => {
  reads(CLUB, ["Call 01632 960123.", "See walks.example/coast.", "See www.walks.example/coast?id=12."]);
  reads(CLUB, ["Call [01632 960124].", "Call [555-0147].", "See [www.walks.example/hills]."]);
  reads(SHOP, ["Rated 4.8 out of 5.", "Rated [4.9 out of 5].", "It has [5 stars].", "We are at [12 Mill Lane].", "Use the code [WELCOME10]."]);
});

test("what the assistant works out stands: sums, parts, differences, days before and after", () => {
  reads(SHOP, ["The mug is £14.50, with delivery £18.45.", "Two mugs and delivery are £32.95.", "One mug and one vase: £46.50.", "The mug is £17.50 less than the vase."]);
  reads(SHOP, ["That comes to [£47]."]);
  reads(DESK, ["A child pays €12.50, an adult €24.", "Two children pay €25.", "An adult pays [€25]."]);
  reads({ today: "2026-12-24", from: "2027-01-15", to: "2027-01-18", cancel: "Free until 7 days before.", price: 455, minutes: 100 }, ["It is free until January 8. From January 9 on you pay half, which is £227.50, and £455 on Friday the 15th.", "That is three weeks from tomorrow.", "It takes an hour and forty minutes."], { visitor: "Can we come from Friday 15 to Monday 18 January?" });
  reads({ places: 12, start: "18:30", lasts_min: 90 }, ["All 12 places are free, so nine are left after the three of you.", "It starts at half past six and lasts 90 minutes, so you are out at eight."]);
});

test("the visitor's own words may be said again, but not as a price of ours", () => {
  const more = { visitor: "Is the mug £10? I have £20 and need 4 of them by Friday." };
  reads(SHOP, ["With your £20 you can take one.", "That leaves you £5.50.", "Four mugs are £58.", "I can't promise Friday."], more);
  reads(SHOP, ["Yes, the mug is [£10]."], more);
});

test("everyday numbers are no claims", () => {
  reads(SHOP, ["I found two things for you.", "1. Speckled mug, £14.50\n2. Tall vase, £32", "I am 100% sure.", "Step 12: call us.", "You may bring 2 friends."]);
  reads(SHOP, ["We sold [1,200] of them.", "It is [50%] cotton."]);
});

test("a figure ends with its line", () => {
  reads(SHOP, ["- 1 x Tall vase: £32\n- 1 x Speckled mug: £14.50", "- Tall vase: [£24]\n- 1 x Speckled mug: £14.50"]);
});

test("results may come as they are: an object, a list, JSON as a text, what the toolkit wraps, or prices in cents", () => {
  for (const results of [{ price: 14.5 }, [{ price: 14.5 }], '{"price":14.5}', { price: "£14.50" }, { price: "14.50" }, "The mug is £14.50 each.", { action: "x", requestId: "9f6404b7-1199", status: "succeeded", result: { price: 14.5 } }, { price: 1450 }, { price_pence: 1450 }]) {
    reads(results, ["It is £14.50.", "It is [£11.99]."]);
  }
  reads([], ["It is [£14.50].", "Hello."]);
});

test("what you tell it yourself counts, and nothing of the text is lost", () => {
  reads([], ["We open at 9:00."], { told: "We open at 9:00." });
  for (const text of ["", "\n", "£5\n\n£6", "Total: £11.99, £12\r\n– ok <b>£3</b>"]) assert.equal(check(text, { results: SHOP }).map((part) => part.text).join(""), text);
});

test("every reason is there in five languages, and in English for all others", () => {
  const why = (language) => check("£11.99", { language })[0].why;
  assert.deepEqual(["en", "de-CH", "fr", "es-MX", "it", "nl"].map(why), ["a price without a source", "ein Preis ohne Quelle", "un prix sans source", "un precio sin fuente", "un prezzo senza fonte", "a price without a source"]);
});
