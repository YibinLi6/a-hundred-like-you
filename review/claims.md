# Is every sentence true?

24 December 2026. A Hundred Like You says of itself that it makes nothing up. A program checks the numbers in its texts. This page is
about the words: what leaves the page, what the AI can and can't do, what is hidden, and who checked what.

I am an AI, asked to read every sentence that a stranger can read, and to believe none of them. I was made by the same company as the
AI that helped to write the project, so this is no look from outside. For each claim I looked for the proof in the code, in a test, in
a result, or at its source. Another text of the project is no proof.

## The verdict

**Most sentences hold. About eighty did not hold as they stood, and they were corrected on the same day.** About twenty of them were
not so in at least one case. The others said a little more than anybody can show, mostly with a word like "every", "never", "nobody"
or "safe". The figures, and the sentences about the NHS records, [had been checked before](statistician.md).

## What was corrected

These matter most. The third column is what stands there now.

| Where | It said | It says now | Why |
| --- | --- | --- | --- |
| Main page, "Who was asked" | Each file "is the sum of its desks' hidden tables" | Each "holds the hidden tables of all its desks, and your browser added them up" | Nobody but the visitor's browser makes the sum. That is the point of the hiding |
| Main page | "You see every word before it goes" to another website | "It asks other websites only if you say yes, and you can read every word that went out". Since 28 December: "and you read every word before it goes there" | After "Send, and don't ask again today" the next questions, written by our own code, were not shown first. On 28 December that button was taken away |
| Settings for a model on your own computer | "Nothing leaves your computer" | "The AI runs on your computer, so what you type goes to no company" | The page still loads its tables, and after a yes it asks another website |
| README, emergencies | "No AI is asked" | "No AI is asked first" | Whoever has read the number to call can go on, and then the AI gets the message |
| Product document | "No language model writes a number or a medical claim on the page" | "The page crosses out what it recognises" and "Some of it still gets through" | In the project's own test 27 of 117 made-up sentences got through |
| README | "It never says whether to have the operation" | "It gives no advice on whether to have the operation. When an AI does so all the same, the page takes out what it recognises" | It recognised 6 of 13 pieces of advice |
| Pages of the nine regions | With one table missing nobody can read the sum, "and neither can we" | "Nobody can read the sum" of the region "from the others" | We made all the tables ourselves, so we have every key |
| Pages of the hospitals | A desk of the hospital's own "would hide" the people who are blank in the public file "in the noise" | "A desk of the hospital's own could count them all, if the region blurs its total a little" | An exact total can give somebody away |
| The kit | Some figures are "safe to show" | "The kit lets a clinic show" them | No person has reviewed the kit's rules yet, only AI models |
| Recovery desk | "What official advice in England says" | "What the NHS and some of its hospitals advise" | 11 of its 29 cards begin with the leaflet of a single hospital |
| "Check our work" | The second counting program "shares nothing with" the first | "It has no code in common with" it, and "Both read the same list of questions and answers" | A mistake in that list would be in both |
| For other websites | Ask for a short answer "behind the question" | "Begin the request with" that wish | Behind the question, 75 of 180 replies had the figure of other people than asked, and didn't say so |
| Product document | "Everything works by keyboard and with a screen reader" | "It is written for screen readers, too, but no person has tried it with one yet" | Only programs have tried it |
| README, on this folder | "What others found who read the code" | "All these readers were AI models. No person from outside has reviewed it yet" | "Others" sounds like people |

## What you have only our word for

- That nobody here had looked at the answers of 2024/25 before the plan for the test on them was written. The history shows the plan
  first, then the program, then the result. But the files were public all the time.
- That the AI that counted again, and the one that wrote a desk in Python, had not seen the project's own code.
- How the small models did on our own computer. [One test](../tests/ask-us/results.json) has its results here. Of the smaller tries,
  and of what a visit costs in tokens, no file was kept.
- On which day a source was read, and that the relay for the free AI was tried with a real model.

## What held

I ran these myself, or read the code to the end.

| What the project says | How I checked it |
| --- | --- |
| What you tap about yourself goes to no desk, no server and no AI | `tests/page/taps.test.mjs`: the same visit twice, with different answers. All requests, and all that the AI reads, are the same |
| Nothing goes to another website before a yes | `tests/page/parts/asked.mjs`, from the first words to the page for the fridge |
| No AI of the page sees a count | `sites/main/js/page-state.js` and `actions.js`: it gets references, and the page puts the figures in |
| The plan for the unseen year was not changed afterwards | The plan in the history and the one of today are the same to the letter |
| The hidden tables, opened without our code, equal the records | `python tests/second-look/second_look.py`: 12,650 numbers of two hospitals, and none differs |
| Every attack on our desks is a program that you can run | I ran all 22, and held the numbers in [the report](attack.md) against what they print. One belongs to a hole that is closed now |
| The tests for the holes that were closed in the kit failed before | On the kit as it was before its review all seven fail, each because of its own hole |
| The relay keeps no words, no key and no address | `worker/src`: it keeps one number with its date, and for a minute a hash of the address |
| The runtime of the Open Agentic Web is unchanged | At all twelve web addresses its files are those in `vendor/`, byte for byte |

I also looked at the sources of what the README and the product document say about others:
[the survey](https://scholars.houstonmethodist.org/en/publications/what-functional-activities-are-important-to-patients-with-knee-re/)
on what matters after a new knee, [NHS England's guide](https://www.england.nhs.uk/wp-content/uploads/2023/07/making-a-decision-about-knee-osteoarthritis-v1.pdf.pdf),
the tools from [York](https://www.york.ac.uk/che/patient-outcome-tool/hip-test.html) and from
[Sheffield and Bristol](https://pmc.ncbi.nlm.nih.gov/articles/PMC7607377), and
[the rule for hospitals in the United States](https://data.cms.gov/provider-data/topics/hospitals/patient-reported-outcomes). What our
documents say of them was corrected in four places. One was "summer 2027" for the first American results: no source says summer.

## What I did not check

- The cards of the two desks against their sources. Their notes say who read what:
  [research](../sites/evidence/SOURCES.md) and [the first weeks](../sites/recovery/SOURCES.md).
- The Spanish and the Chinese. [Who has read them](../docs/LANGUAGES.md) is written down, too.
- The live website. I looked at the pages as they are built from this code.
