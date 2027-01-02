# Trust and limits

This is for whoever doubts it, and one should. The [README](../README.md) says what the page does.

## Are the figures any good?

We wrote down the rule and the test first, and committed both. Then we opened the answers of the newest year, which nobody here had looked at. For that you have only our word. For a typical goal the page's figure was **0.9 points off, where chance alone makes 0.6** ([the plan and what came out](../research/unseen-year.md)). Furthest off was kneeling, the question of our own example: 2.5 points. Our [comparison with AIs](WITHOUT-US.md) says 1.3 and 0.8 instead of 0.9 and 0.6, because it is about 96 single groups, some of them small.

The figure of every answer has a range. For each question we made it so wide that it held for at least 95 of 100 people in both years that we could try. Until the end of 2026 all ranges were equally much wider than for chance alone. Over all goals that was enough, but for kneeling such a range held for only 71 of 100 people, because that goes down a little every year. We had seen both years when we chose the widths, so nothing here proves that they will hold in the next one. [That test](../research/NEXT-YEAR.md) is written down. The page says so under *How sure is this?*

An AI that had not seen the project counted the figures again from the raw files, with none of our code. They came out the same, but the range beside them was too narrow, so it is wider now. [Its review](../review/statistician.md) says what else had to change and what stays open, and anybody can run its count.

NHS England publishes some of the same figures itself, and ours are within 1 point of them. A full statistical model does somewhat better. We keep the counts, because anyone can check a count. At a few hospital groups we found answers that can hardly be right, such as best and worst swapped in one column, and left them out. All of it, with where we are weak, is in [research/](../research/).

## What it can't tell you

- It is what happened to other people, not a forecast for you.
- It is what people said about themselves. Nobody watched them, and some never tried. In [a study](https://pubmed.ncbi.nlm.nih.gov/12897983/) of 122 people with a full or partial new knee, more than twice as many could kneel when they tried as thought they could.
- We see about one in four of the people who were operated on: those who answered both times and could be matched. Nobody can tell from these records how the others did. If they did as much worse as people who needed help with the form, a typical figure would be about 6 of 100 lower.
- It is about six months after the operation. The records say nothing about later.
- Nobody here was left without an operation, so it can't say what waiting would do.
- One AI wrote the cards of advice. Another one, and then an AI of another maker, read them against their sources ([the first weeks at home](../sites/recovery/SOURCES.md), [what research found](../sites/evidence/SOURCES.md)). No doctor has read them yet.
- It gives no advice on whether to have the operation. When an AI does so all the same, the page takes out what it recognises.

## The hidden tables

**Couldn't NHS England add this up itself?** For this list, yes. It holds every answer, and could publish the sums of the nine regions. We use the list because anyone can check us against it. The desks are for answers that no public list has: another operation, this year's patients, a country without such a list.

With answers that aren't public, hospitals would also blur the total a little. Then nobody has to be blanked out.

**What if a hospital drops out, or some of them get together?** No server holds a key: each desk makes its own. If a desk is missing on the closing day, the sum stays noise, and the others start again without it ([how, and when they must not](../kit/README.md#starting-a-group-leaving-it-joining-it)). To open one hospital's table, somebody needs that desk's key, or all the other desks of its region together. That holds as long as each desk checks the list of the others, and no answers go out twice. [What the hiding protects, and what it does not](../kit/README.md#what-the-hiding-protects-and-what-it-does-not) goes through the rest.

**We had our own desks attacked, by an AI.** It found no way through the hiding. But it showed that exact totals can give people away, that one dishonest hospital could make our page say anything, and that one of our instructions could open the table of a hospital that is late. One made-up table had turned a true 36 of 100 into 97. The page now compares the nine regions, leaves out one that doesn't fit, and says 38. A smaller lie still gets through. Our pages no longer print a number below 8 from a table that they have added up, though anyone who adds it up still has it. [What we closed and what stays open](../review/attack.md) is written down, and every attack is a program that you can run.

**Has anybody from outside looked at it?** Not a person. The code is open, and the readers whose reports lie in [review/](../review/) were AI models. A cryptographer has to review the code before it is used for answers that aren't public, and so does whoever is responsible for data protection. [What they would ask](FOR-HOSPITALS.md) is written down, with what we have not done.

## When another team's website answers

**What if it lies, or gives our AI orders?** We don't run Sow Clock and haven't checked it. What its agent says stands on our page under its own name, and our code takes out what it recognises as talk about health, as figures about people or as orders. In unusual words some of it can still get through.

One agent of ours reads such an answer, the go-between, and writes a question of it for one of our own two desks. So we treat that agent like somebody who may have been talked into anything. [What it writes](ARCHITECTURE.md#agents-and-tools) has to be made of phrases that our code knows, for what a body does, how and where. With anything else in it, nobody gets to see the question. Then you read it, and only your tap sends it. What can still happen is a question about the wrong thing, such as walking where kneeling would be the trouble. That takes no lie: an AI works out what an answer asks of a body, and it can be wrong.

## Who did this before us

- [After my surgery](https://www.york.ac.uk/che/patient-outcome-tool/) (Centre for Health Economics, University of York) showed "how 100 patients like you felt six months after their operation", for five areas of life.
- The [decision support tool for joint replacement](https://jointcalc.shef.ac.uk/) (Universities of Sheffield and Bristol) says what score for pain and quality of life to expect six months after, from what you tell it about yourself, and shows the risks. It goes well with ours.

What we add: you say in your own words what you want to do again, and the answer is about that one activity. Hidden tables add it up, and any website's agent can ask for it.
