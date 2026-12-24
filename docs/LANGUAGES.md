# The page in other languages

Some people who think about a new hip or knee read little or no English. If the page has their language,
they get the visit in it, from the first message to a sheet for the appointment. A few things
[stay in English](#what-stays-in-english).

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
- When the guide wants to ask another website, the visitor reads the question in their own language,
  and below it the English words that would go out.
- The sheet has two pages: one in their language, and the same in English for the surgeon.

## The languages

| Language | Translated by | Read by | Checked by a person |
|---|---|---|---|
| Spanish | an AI | an AI of another company, line by line, but not the lines marked `// not read yet` | not yet |
| Chinese, in simplified characters | an AI | not yet | not yet |

The guide itself answers in ten languages, English included. The page follows one language at a time.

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
[`sites/main/js/languages/es.js`](../sites/main/js/languages/es.js), and nowhere else. Which AI answers, who
pays for it and what the visit has cost is said by the guide, the settings and the list of who was asked. Those
sentences are in [`shared/agents/which-ai.js`](../shared/agents/which-ai.js), in all ten languages.

The lines on the page for the fridge come from two other websites of ours, and they stand there in every language:
in [`sites/recovery/plan.json`](../sites/recovery/plan.json) and
[`sites/evidence/plan.json`](../sites/evidence/plan.json). Each has to fit on one line, and it may say no more than
the words of the card in `from`.

If you have only ten minutes for the Chinese page, read
[these thirty sentences](../research/languages/zh-to-check.md). They matter most.

## What keeps the numbers right

Every number is counted by the same code in every language. `npm test` tells each figure for each question,
each group and each answer in English and in the other language, and compares the numbers in them. It
also names every sentence that has no translation, and every translation whose English is gone.

No test can tell whether a sentence sounds right to somebody who grew up with the language. For that we
need people. If one of these languages is yours, please correct us.

## What stays in English

- The cards of our two websites about research and about the first weeks at home. Where one is shown, the
  page says so, and that the guide can explain it.
- What goes to other websites.
- The websites of the hospitals' desks.
- What the page says before it has loaded: that it is still on its way, or that it needs JavaScript.

## Add a language

1. Copy `sites/main/js/page/languages/es.js` and translate what stands behind each colon. Say in `madeBy` who
   made the translation and who has read it. `es-whose.js` next to it finds out for whom somebody asks
   ("mi madre"). A language can begin without one.
2. Offer it in `OFFERS` in `sites/main/js/early.js`.
3. Say in `tests/page/languages.test.mjs` how the language says "12 of 100" and "you", and in
   `tests/page/parts/languages.mjs` what its first screens say.
4. Add the language to every line in the two `plan.json` with the lines for the fridge. Until then they stand there
   in English.
5. Run `npm test`. It names what is missing.

This is enough for the languages that the guide already speaks. For a new one, the guide needs a file, too,
its lines in `shared/agents/which-ai.js`, and above all its own words for signs that can't wait:
`shared/agents/urgent/`.

## Which language comes next

Spanish was the first, to find out what a whole visit needs. After it we go by the
[census of 2021](../research/results/languages.json). In England 188,755 people aged 65 or over have another
main language and speak little or no English. Of 100 of them, so many speak

| Main language | Of 100 | What the page needs for it |
|---|---|---|
| Panjabi | 19 | a file for the page, one for the guide, the words for signs that can't wait, and Gurmukhi letters |
| Gujarati | 11 | the same, with Gujarati letters |
| Urdu | 9 | the same, with its own letters, and a page that reads from right to left |
| Bengali, with Sylheti | 8 | the same as Panjabi, with Bengali letters |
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
load than those of Panjabi and Gujarati.

Nobody here can tell whether the page recognises a sign that can't wait in Panjabi, Gujarati, Urdu,
Bengali or Arabic. Whoever writes in one of these languages stays on the English page, so that page, too,
names 999 on its first screen. Every translated page also says there which signs can't wait, and when to
call 111. And whoever adds one of these languages needs somebody who grew up with it.

## Our words are not the official ones

The twelve questions about a hip or a knee are the Oxford Hip Score and the Oxford Knee Score. They belong to
Oxford University Innovation, which has translations of them, among them certified ones into Spanish and
simplified Chinese ([list for the hip, February 2025](https://innovation.ox.ac.uk/wp-content/uploads/2014/09/OHS-Available-Language-List-Feb-2025.pdf)).
Ours are not those. In every language, English included, this page asks in its own words. In English some
of them are close to the official ones.
