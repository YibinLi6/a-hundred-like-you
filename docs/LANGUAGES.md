# The page in other languages

Some people who think about a new hip or knee read little or no English. If the page has their language,
they get the visit in it, from the first message to a sheet for the appointment. A few things
[stay in English](#what-stays-in-english). In thirteen other languages the page stays English, and [the sentences that
matter](#the-same-sentence-below-the-english) stand below it in theirs, too.

**Whoever adds or changes an English sentence on the page writes it in the other languages, too, in the same
commit.** `npm test` names each one that is missing. You don't have to know the language: open its file, look
how the lines around yours say it, use their words and keep every `{1}`. Then write `// not read yet` behind your
line. Whoever reads that language next looks for this mark.

## What a visitor sees

- The first message in a language that we have turns the page. Our own code finds out which language it
  is. No AI decides that.
- Somebody whose browser asks for such a language is offered it at the top of the first screen. Without
  a tap or a message nothing turns.
- "English" is one tap away on every screen.
- The page says once who made the translation and who has read it. No person has read one of them yet.
- The first screen says in every language to call 999 in an emergency. It stands there before anything
  is written, so nobody depends on us finding the sign in their words. A page that has turned says more:
  which signs can't wait, and when to call 111.
- When it sounds as if somebody needs help now, the page says whom to call in twenty languages: the ten of the
  guide, and Punjabi, Urdu, Arabic, Bengali, Gujarati, Tamil, Hindi, Somali, Persian and Vietnamese. The English
  words always stand with them. In any other language they stand alone.
- When the page offers to ask our two other websites, the visitor reads the question in their own language, and
  below it the English words that would go out. When it is their own question that would go out, they read exactly that.
- The sheet has two pages: one in their language, and the same in English for the surgeon.
- Our websites about research and about the first weeks at home can be read in Spanish and Chinese, too. They offer
  it at the top to anybody whose browser asks for it, and the guide there answers in the words of these pages. From a letter
  or an answer on the main page, a link leads to them in the language that the main page is in at that moment.

## The languages

| Language | Translated by | Read by | Checked by a person |
|---|---|---|---|
| Spanish | an AI | an AI of another company, line by line | not yet |
| Chinese, in simplified characters | an AI | an AI of another company, line by line, and once more for how natural it sounds | not yet |

A line that is newer than its reading is marked `// not read yet`.

The guide itself answers in ten languages, English included. The page follows one language at a time.

## The same sentence below the English

Somebody who writes their first message in Punjabi, Urdu, Bengali, Gujarati, Tamil, Arabic, Polish, Romanian, Portuguese,
Italian, French, German or Turkish stays on the English page. Below these sentences, and no others, the same one stands in
their language:

- the question that patients were asked, where the page says what it has heard;
- each short question about the visitor, every answer on its buttons, and what stands below the question;
- the sentence with the number, what became of the others, and that it is no forecast;
- the notice that says to call 999 or 111.

Each screen says once, in both languages, that an AI translated this and that no person has checked it. Our own code
finds out which language it is. In doubt nothing is added: English with a name, a place or one word of another language stays
as it is. Every number in the second sentence is the one in the first.

Each language has a file in [`sites/main/js/page/hers/`](../sites/main/js/page/hers/), written like the ones below. Polish,
Romanian, Portuguese, Italian, French, German and Turkish take what people could do from the guide's file, so that no fact is
translated twice. Who has checked them is written in [`research/languages/second-language.md`](../research/languages/second-language.md).

Two things are not solved. Punjabi is there in Gurmukhi only: whoever writes it in Shahmukhi, with the letters of Urdu, gets
Urdu. And for somebody who asks for their mum, the second sentence speaks of "this person".

## Correct a sentence

You don't have to know how to program. Open the file of the language, for Spanish
[`es.js`](../sites/main/js/page/languages/es.js), for Chinese
[`zh.js`](../sites/main/js/page/languages/zh.js). Each line has a sentence in English, a colon, and the same
sentence in the other language:

```js
  "Go back": "Volver",
```

Change what stands behind the colon. `{1}` stands for a number or a name, and has to stay. When you have read
all of it, change `madeBy` at the top of the file as well. The page shows that line to every visitor.

What people could do after the operation is said by the guide, too. So it stands in the guide's file,
[`sites/main/js/languages/es.js`](../sites/main/js/languages/es.js), and nowhere else. What it says when it counts
a figure again for other people is in [`compare/languages/es.js`](../sites/main/js/compare/languages/es.js), and how
somebody asks for that in Spanish in [`compare/asks/es.js`](../sites/main/js/compare/asks/es.js). Which AI answers, who
pays for it and what the visit has cost is said by the guide, the settings and the list "Who did what". Those
sentences are in [`shared/agents/which-ai.js`](../shared/agents/which-ai.js), in all ten languages.

The lines on the page for the fridge come from two other websites of ours, and they stand there in every language:
in [`sites/recovery/plan.json`](../sites/recovery/plan.json) and
[`sites/evidence/plan.json`](../sites/evidence/plan.json). Each has to fit on one line, and it may say no more than
the words of the card in `from`.

The cards of these two websites are translated, too. Each file lies beside the English cards:
[`cards.es.json`](../sites/recovery/cards.es.json) and [`cards.zh.json`](../sites/recovery/cards.zh.json) about the
first weeks at home, [`cards.es.json`](../sites/evidence/cards.es.json) and
[`cards.zh.json`](../sites/evidence/cards.zh.json) about research. A line has the English text as it stands on the
card, a colon, and the same text in the other language, with as many sentences. An AI wrote them. In December 2026 a
second AI, from another company, and an agent of ours, an AI as well, read all 55 cards in both languages against
the English, and 134 places were changed. No person has checked them yet. The page says so on every card, and shows
the English with one tap. Three things to know:

- Never add or leave out a number, a "not" or whom to call. `npm test` holds each sentence against its English one.
- The question at the end of a card goes on the visitor's list, and it has to fit somebody who asks for their
  mother as well. So the Spanish questions are worded for both.
- The signs that need a call at once stand on our page before any website is asked. So they are in its own file as
  well, and have to say the same in both.

What else these two websites say is in one file for both, [`es.js`](../sites/evidence/js/page/build/words/es.js) and
[`zh.js`](../sites/evidence/js/page/build/words/zh.js). A sentence that our main page says as well is taken from there.

If you have only ten minutes for the Chinese page, read
[these thirty sentences](../research/languages/zh-to-check.md). They matter most.

## What keeps the numbers right

Every number is counted by the same code in every language. `npm test` tells each figure for each question,
each group and each answer in English and in the other language, and compares the numbers in them. It
also names every sentence that has no translation, and every translation whose English is gone.

No test can tell whether a sentence sounds right to somebody who grew up with the language. For that we
need people. If one of these languages is yours, please correct us.

## What stays in English

- On the cards of our two websites about research and about the first weeks at home: the names of studies and
  leaflets, so that you find them. A card that has changed since it was translated is in English, too, until somebody
  translates it again. The page says so before a visitor agrees to ask for it.
- The notes on where each of these cards comes from.
- What the page itself writes to other websites. A visitor's own question to our two other websites goes out as they wrote it.
- The question that one of our agents writes [from another website's answer](ARCHITECTURE.md#agents-and-tools). Our code
  checks every word of it, and the words that it knows are English. Whoever reads the page in Spanish or Chinese finds
  in that place, in their language, what the page can say by itself.
- The websites of the hospitals' desks.
- What the page says before it has loaded: that it is still on its way, or that it needs JavaScript.

## Add a language

1. Copy `sites/main/js/page/languages/es.js` and translate what stands behind each colon. Say in `madeBy` who
   made the translation and who has read it. `es-whose.js` next to it finds out for whom somebody asks
   ("mi madre"). A language can begin without one: then leave out the line that imports it, and `asked`.
2. Offer it in `OFFERS` in `sites/main/js/early.js`.
3. Say in `tests/page/languages.test.mjs` how the language says "12 of 100", "you" and the rest of what is
   asked there under `KNOWN`, and in
   `tests/page/parts/languages.mjs` what its first screens say.
4. Add the language to every line in the two `plan.json` with the lines for the fridge, and translate the cards into
   a `cards.<code>.json` at the same two websites. Tell `tests/cards/translations.test.mjs` how the language says
   "not", "only", a month, Scotland and the rest of what is asked there. Until then the lines and the cards stand there in English.
5. To give these two websites a page in the language, translate the file `sites/evidence/js/page/build/words/es.js`
   as well. Then name the language in `OFFERS` in `languages.mjs` one folder up, in `sites/evidence/css/both.css`
   and in `tests/partner-pages/languages.test.mjs`.
6. Run `npm test`. It names what is missing.

This is enough for the languages that the guide already speaks. For a new one, the guide needs a file, too,
its lines in `shared/agents/which-ai.js`, and above all its own words for signs that can't wait:
`shared/agents/urgent/`. What the page says when an agent hears such a sign is in `shared/agents/listener-words.js`,
for twenty languages.

## Which language comes next

Spanish was the first, to find out what a whole visit needs. After it we go by the
[census of 2021](../research/results/languages.json). In England 188,755 people aged 65 or over have another
main language and speak little or no English. Of 100 of them, so many speak

| Main language | Of 100 | What the page needs for it |
|---|---|---|
| Punjabi | 19 | a file for the page, one for the guide, the words for signs that can't wait, and Gurmukhi letters |
| Gujarati | 11 | the same, with Gujarati letters |
| Urdu | 9 | the same, with its own letters, and a page that reads from right to left |
| Bengali, with Sylheti | 8 | the same as Punjabi, with Bengali letters |
| Chinese languages | 7 | nothing, it is there in simplified characters |
| Polish | 5 | a file for the page |
| Portuguese | 3 | a file for the page |
| Turkish | 3 | a file for the page |
| Arabic | 2 | the same as Urdu |
| Spanish | 2 | nothing, it is there |

Many people who speak Cantonese grew up with traditional characters. When they write in them, the page turns
into Chinese, too, but in simplified ones.

Urdu, Bengali and Arabic wait. Urdu and Arabic are written from right to left, so every scene has to be
drawn and checked again: the people, the scales, the sheet. And the letters of all three are heavier to
load than those of Punjabi and Gujarati.

Our own code has no words for a sign that can't wait in Punjabi, Gujarati, Urdu, Bengali or Arabic. There an
agent hears it, the listener, or nobody does. It can miss one, and no person who speaks these languages has
tried it yet. What the page says then is in
[`shared/agents/listener-words.js`](../shared/agents/listener-words.js): an AI wrote it, another AI checked it, and
no person has read it. Whoever writes in one of these languages stays on the English page, so that page, too,
names 999 on its first screen. Every translated page also says there which signs can't wait, and when to
call 111. And whoever adds one of these languages needs somebody who grew up with it.

## Our words are not the official ones

The twelve questions about a hip or a knee are the Oxford Hip Score and the Oxford Knee Score. They belong to
Oxford University Innovation, which has translations of them, among them certified ones into Spanish and
simplified Chinese ([list for the hip, February 2025](https://innovation.ox.ac.uk/wp-content/uploads/2014/09/OHS-Available-Language-List-Feb-2025.pdf)).
Ours are not those. In every language, English included, this page asks in its own words. In English some
of them are close to the official ones.
