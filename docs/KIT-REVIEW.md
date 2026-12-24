# A review of the desk kit

23 December 2026

**An AI model did this review. No cryptographer has looked at the code yet.** Claude, an AI model by
Anthropic, had helped us to write the kit. So that the reader would not share the writer's blind
spots, we gave the finished files to a model of another company: Gemini, by Google, in its tool
Antigravity. We asked it to read them the way a cryptographer would. We judged each finding
ourselves, and then changed the kit.

## What held up

The way two desks agree on a secret, the way it hides their tables, the signatures, the order of the
desks, and the arithmetic that starts again at 0 after 65,535.

## What was found, and what we changed

1. **Files from other people were used without a check.** A list of desks could say that its noise is
   "5" with an invisible sign behind it. Then every desk saw "noise of 5", and none added any. A desk's
   code could lead out of the region's folder. Now all such files are checked before they are used.
2. **The random numbers did not depend on the whole list of desks.** Whoever used an edition's name
   again with another list got the same random numbers again. Two such tables show what changed. Now
   the hash of the whole list is part of all random numbers.
3. **The private key file remembers what was published, and we had not said so.** An old copy of it, or
   a second computer, does not know. Now the README says it. Every edition gets new keys, and every
   desk deletes the old file once the region is checked.
4. **Each desk gave a few figures of its own unless it said no.** Next to exact totals, they say
   something about the other desks, too. Now a desk gives none unless it asks for that. The README
   names them all, and says what can be worked out from them.
5. **Not every hash was compared.** `verify` did not read the lists of hashes next to the bundles.
   `combine` took a bundle that was too short, or one without a hash. The README's example for web
   pages checked nothing. Now one function opens a region and checks it, and all of them use it.
6. **Noise was drawn too coarsely, and its table told only half.** Some very rare draws could never
   come up. And the table is right only for somebody who is in the data once. Now the noise is drawn
   in smaller parts, and the README says what more operations or editions do.
7. **The README did not name every limit.** One desk can spoil a region, and nobody can prove which one
   it was. Somebody can list desks that do not exist. With three desks, two can uncover the third. Now
   the README says so, and what to do about it.

Each hole in 1, 2, 4 and 5 has a test in `tests/kit/review.test.mjs`. All of them failed when we ran
them on the kit as it was before. On the way we found and closed three more gaps ourselves: a made-up
desk could have the name of a real one, `combine` could count a region twice, and a text in somebody
else's file could wipe lines off the screen.

## A second look: an attack

On 24 December 2026 an AI model attacked the kit with what a region publishes, and with the mistakes that
people could make. It was made by the same company as the one that had helped to write the kit. It found no
way through the hiding. But if a hospital was late, the kit told the others to start again without it, and
that could open its table. A figure that a desk gave of its own could be about a single person. Now the kit
holds a figure back if only five people or fewer are on one side of it. Some of our words promised too much,
too. `review/attack.md` in our repository says what it found. `tests/kit/attack.test.mjs` has a
test for everything that could be closed.

## What is still open

- A cryptographer has to look at the code before anyone uses it for answers that are not public.
- No kit can tell whether a desk counts honestly, adds the noise it agreed to, or really blurs the figures that
  it gives of its own. One false table is enough to make its region's total say anything. Our main page compares
  nine regions and leaves out one that doesn't fit. A small lie still gets through there, and in a single region
  there is nothing to compare.
- Blurred figures of a desk's own came after both reviews. So far only we have tried to break them, in
  `tests/kit/own-noise.test.mjs` and `review/attacks/noise.mjs`.
- A hospital that has published must not be left out of a second round. The old tables minus the new total
  would be its table. The kit warns of that. Only a longer method, with one more step for everybody, could
  prevent it.
- Exact totals can give people away, even more so next to a public file about the same patients. Noise
  helps, and makes figures about small groups worse.
- With only a few desks, the exact total can still show what one of them holds back.
- If all other desks work together, they can uncover the last one.
- Each desk has to compare the list number with all the others, and to delete its old keys. The kit can
  ask for that. It can't make sure.
- For our own nine regions, one computer plays all desks. That shows that the arithmetic is right. It
  does not show that hospitals would get along with the steps.
- Whoever keeps today's files could open them if anyone ever builds a large quantum computer.
