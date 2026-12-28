// Where a line may end in the headlines and buttons of a Chinese page. Chinese has no spaces, so a browser ends a line
// behind any sign, also in the middle of a word. In a paragraph nobody minds. In large letters it reads like a slip of
// the pen: 另外两个网站已经回 / 答。

const HAN = /\p{Script=Han}/u,
  ONE = /^\p{Script=Han}$/u,
  MARK = /^[^\p{L}\p{N}“‘（《]/u,
  OPENS = /^[“‘（《]/u;
const COUNTS = /[一二两三四五六七八九十几每各这那哪\d]$/; // a number stays beside what it counts, and so does 这
const CLINGS = /^(?:了(?!解)|的(?!确))/; // 了 and 的 belong to what stands before them

// Every browser knows the words of Chinese, but cuts 膝关节 in two, and leaves many a sign alone. Such a one mostly belongs
// to what stands beside it. With these a line may begin, and with those below it may end.
const BEGINS =
  "和或与第每不没要请先把从在给让对向也都还再又就才约能想会这那哪下坐走换新比按只已被为用到去来做有是最更越很太几一两三各全多早头整别谁怎像说谈该应可以当因如但而于";
const ENDS = "的了后前时吗呢吧啊么着过里中内外们上下人我您他她它";
const UNITS = "次周天年月岁分项张家位名"; // the same behind a number

const JOINTS = /([膝髋]关节)/;

let words = null; // made for the first such headline
const wordsOf = (text) =>
  text.split(JOINTS).flatMap((some, i) => (i % 2 ? some : [...words.segment(some)].map(({ segment }) => segment)));

/** A text in pieces, so that a line may end between any two of them. Most texts are one piece. */
export function atWords(text) {
  if (!HAN.test(text) || !Intl.Segmenter) return [text]; // Firefox before 125 has none
  words ??= new Intl.Segmenter("zh", { granularity: "word" });
  const all = [""],
    join = (piece) => all.push(all.pop() + piece);
  const joinLone = () => {
    if (all.length > 1 && ONE.test(all.at(-1))) join(all.pop());
  }; // 怎么 and 做， become 怎么做，
  let isHeld = true,
    isInside = true,
    isAfterMark = true,
    isCounted = false; // held: whatever comes next belongs to what is there
  for (const segment of wordsOf(text)) {
    const isOne = ONE.test(segment),
      isMark = MARK.test(segment),
      isOpening = OPENS.test(segment);
    const isEnd = isOne && !isAfterMark && (ENDS.includes(segment) || (isCounted && UNITS.includes(segment)));
    if (isMark) joinLone();
    const belongs = isOpening
      ? isInside
      : isHeld || isMark || isEnd || CLINGS.test(segment) || (isOne && !isAfterMark && !BEGINS.includes(segment));
    if (belongs) join(segment);
    else all.push(segment);
    isInside = isOpening;
    isAfterMark = isMark || isOpening;
    isCounted = COUNTS.test(segment);
    isHeld = isOpening || isCounted || (isOne && !isEnd);
  }
  joinLone();
  return all;
}
