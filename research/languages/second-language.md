# The same sentence in thirteen languages: who checked what

Somebody who writes in Punjabi, Urdu, Bengali, Gujarati, Tamil, Arabic, Polish, Romanian, Portuguese, Italian, French, German or
Turkish sees the sentences that matter in their language, below the English ([how it works](../../docs/LANGUAGES.md)).

**An AI (Claude) wrote these sentences on 31 December 2026. On the same day another AI, a second Claude that had not seen the
work, read them. No person who speaks one of these languages has read them.** The page says so each time it shows them.

## What was read, and what was found

The reader had a table for each language: every sentence, in every form. In twelve languages it read the translation first and
said what it means, and only then looked at the English. In Punjabi the English lay open beside it, so that language had no
blind reading.

| Language | Sentences read | Sentences with a finding | Findings | of these, wrong meaning |
|---|---|---|---|---|
| Punjabi | 202 | 31 | 16 | 2 |
| Urdu | 202 | 44 | 12 | 4 |
| Bengali | 202 | 32 | 8 | 2 |
| Gujarati | 202 | 28 | 13 | 6 |
| Tamil | 202 | 19 | 9 | 4 |
| Arabic | 202 | 50 | 13 | 3 |
| Polish | 231 | 87 | 12 | 5 |
| Romanian | 232 | 91 | 15 | 6 |
| Portuguese | 232 | 97 | 18 | 7 |
| Italian | 232 | 85 | 13 | 7 |
| French | 232 | 69 | 13 | 7 |
| German | 232 | 75 | 9 | 2 |
| Turkish | 232 | 54 | 16 | 5 |

Of the Polish, Romanian, Portuguese, Italian, French and German ones, 35 to 44 each were wrong only after the number 1, in
Polish also after 2, 3 and 4.

## What was wrong in most of them

- "Can you kneel down now?" sounded like a request to do it on the spot. It now asks about these days.
- "Without pain, after a meal" could be heard as a meal without pain. The meal now comes first.
- "With little or no trouble" had become "with a little trouble". The answer that is counted is "with very little trouble", and
  the sentence now uses its words.
- "On most nights" had become "almost every night".
- "{1} did not" said that something had not happened. People had only not reported it.
- "Had already had another operation" sounded as if that operation came six months after the first.
- In Bengali the word for the hip could be heard as "buttocks". It now has the word that people use in hospitals in England.
- In Arabic many questions spoke to a man. Now they fit everybody.

All findings on meaning and grammar were worked in.

## The second reading

Two more readers (Claude again, neither of them had written anything) read the 874 rows that had changed, and whole sentences
that the page's own code had put together. 836 were right. What they found is mended:

- In Turkish the question about the bus asked whether somebody can drive one.
- "Most nights" in Polish could be heard as most of one night.
- In German and Polish "about six months after" belonged to the second operation instead of to the question.
- In Bengali there was no space between the number of people and what they could do.
- In Polish what people could do had the form for 5 after every number: "72 … mogło" instead of "mogły". The page now hands
  the number on, and eight more languages have a form for one person.
- "Fewer than 1 of 100 more" broke in six languages. There the word for "more" is left out.

A test puts every whole sentence together in all thirteen languages with eleven numbers, and with "fewer than 1" and "more than
99". It knows from a table written by hand which form has to follow 1, 2, 5, 22 and "fewer than 1". No third
reader has read what changed after the second reading.

## What is still weak

- Nobody who speaks these languages has heard them said aloud to a person of seventy.
- Punjabi is there in Gurmukhi letters only.
- For "your mum" the second sentence says "this person", or "they".
- In French our guide still says "in the same situation as you" where the second sentence says "in a situation like yours".

If you speak one of them, the files are in [`sites/main/js/page/hers/`](../../sites/main/js/page/hers/), one for each language. What
people could do is in [`sites/main/js/languages/`](../../sites/main/js/languages/) for the last seven.
