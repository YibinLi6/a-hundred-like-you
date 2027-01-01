// Figures move from one year to the next by more than chance alone explains, and some more than others. So the range beside a
// figure is wider than the one for chance, by so many points of 100 on each side. research/ranges.py finds for each question
// the smallest half point with which its range held for 95 of 100 people in both later years that we have.

/** No question gets less. */
const LEAST = 1.5;

/** The questions that need more. */
const MORE = {
  "knee-kneel": 2.5,
  "knee-pain": 4.5,
  "knee-night": 2,
  "knee-transport": 3.5,
  "knee-better": 2.5,
  "hip-sudden": 3.5,
  "hip-night": 3,
  "hip-shop": 2,
};

/** :param questionId: such as "knee-kneel" */
export const pointsWider = (questionId) => MORE[questionId] ?? LEAST;
