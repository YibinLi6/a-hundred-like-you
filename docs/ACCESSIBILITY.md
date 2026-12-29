# Can my mother use it?

About nine in ten people in the NHS files are sixty or older, as far as the files tell their age. Some don't see a page well, and some can't use a mouse. So the whole visit, from the first sentence to the printed page, has to work in three more ways. Each of them has a test:

- **With the keyboard alone.** [A test](../tests/page/parts/ears.mjs) makes the visit with Tab, Shift and Tab, and Enter. Every button it comes to is in sight, with a thick ring around it. After each step the keyboard is where the new text begins. It is the same in the panels, and where the page says to call 999.
- **Read out by a screen reader.** The same test writes down what Chrome hands to a screen reader. The number, what became of the others, and each offer of the guide are said once, one after the other. The hundred drawn people are silent, because all that they show is said in words. Every button says what it does.
- **With letters twice as large.** [Another test](../tests/page/parts/looks.mjs) makes the visit on phones 390 and 320 pixels wide. It also looks at every scene and every panel with everything unfolded. No word and no count is cut off, and nothing covers anything else.

For everybody who asks their computer for less movement, the page stands still. In the dark colours of a high-contrast theme a test makes sure that a count can't be misread, and that every field has an outline.

**What nobody has tried yet.** No person has walked through it with a real screen reader. We read what Chrome hands over, and we have not heard what NVDA, JAWS or VoiceOver make of it. These tests make the visit in English, and in Chrome. [A shorter visit](../tests/browsers/visit.test.mjs) with the keyboard alone also runs in Firefox and in Safari's engine.

**What could be better.** In the picture of a hundred, those for whom it did not go well are faint, and with weak eyes they can hardly be seen. The numbers stand beside them in words. Whoever asks their computer for more contrast gets colours that lie further apart, and on dark ground a line around them. On a phone a few things stand higher or lower than where they are read out, such as "Back" and "Print". While the guide offers something, its message box is gone until you answer, or press "Something else".
