// The words for numbers, by value: English, Spanish, French, German, Italian, Portuguese, Dutch,
// Polish, Romanian, Russian, Turkish, Hindi, Punjabi, Urdu and Arabic. numbers.js puts them
// together. Left out because they are common words elsewhere: "once" (eleven in Spanish), "seize"
// (sixteen in French) and "mie" (a thousand in Romanian, "my" in Italian).
const LINES = `
  1 one uno una un une ein eine einer einem um uma een één jeden jedna jednym jednego unu bir один एक ਇੱਕ ایک واحد
  1.5 anderthalb półtora półtorej
  2 two dos deux zwei due dois duas twee dwa dwie dwóch doi două два двое iki दो ਦੋ دو اثنان اثنين
  3 three tres trois drei tre três drie trzy trzech trei три üç तीन ਤਿੰਨ تین ثلاثة
  4 four cuatro quatre vier quattro quatro cztery czterech patru четыре dört चार
  5 five cinco cinq fünf cinque vijf pięć pięciu cinci пять beş पांच पाँच ਪੰਜ پانچ خمسة
  6 six seis sechs sei zes sześć sześciu șase шесть altı छह
  7 seven siete sept sieben sette sete zeven siedem siedmiu șapte семь yedi सात
  8 eight ocho huit acht otto oito osiem ośmiu opt восемь sekiz आठ
  9 nine nueve neuf neun nove negen dziewięć dziewięciu nouă девять dokuz नौ
  10 ten diez dix zehn dieci dez tien dziesięć dziesięciu zece десять десяти on दस ਦਸ دس عشرة
  11 eleven onze elf undici jedenaście unsprezece
  12 twelve doce douze zwölf dodici doze twaalf dwanaście dwunastu doisprezece douăsprezece
  13 thirteen trece treize dreizehn tredici treze trzynaście treisprezece
  14 fourteen catorce quatorze vierzehn quattordici catorze czternaście paisprezece
  15 fifteen quince quinze fünfzehn quindici piętnaście cincisprezece
  16 sixteen dieciséis sechzehn sedici dezasseis dezesseis szesnaście șaisprezece
  17 seventeen diecisiete siebzehn diciassette dezassete dezessete siedemnaście șaptesprezece
  18 eighteen dieciocho achtzehn diciotto dezoito osiemnaście optsprezece
  19 nineteen diecinueve neunzehn diciannove dezanove dezenove dziewiętnaście nouăsprezece
  20 twenty veinte vingt vingts zwanzig venti vinte twintig dwadzieścia dwudziestu douăzeci yirmi
  30 thirty treinta trente dreißig trenta trinta dertig trzydzieści trzydziestu treizeci otuz
  40 forty cuarenta quarante vierzig quaranta quarenta veertig czterdzieści czterdziestu patruzeci kırk
  50 fifty cincuenta cinquante fünfzig cinquanta cinquenta vijftig pięćdziesiąt pięćdziesięciu cincizeci elli
  60 sixty sesenta soixante sechzig sessanta sessenta zestig sześćdziesiąt sześćdziesięciu șaizeci altmış
  70 seventy setenta siebzig settanta zeventig siedemdziesiąt siedemdziesięciu șaptezeci yetmiş
  80 eighty ochenta achtzig ottanta oitenta tachtig osiemdziesiąt osiemdziesięciu optzeci seksen
  90 ninety noventa neunzig novanta negentig dziewięćdziesiąt dziewięćdziesięciu nouăzeci doksan
  100 hundred cien ciento cent cents hundert cento cem honderd sto stu sută sute сто ста yüz सौ ਸੌ سو مائة مئة
  200 doscientos doscientas duzentos duzentas dwieście
  300 trescientos trescientas trezentos trezentas trzysta
  400 cuatrocientos cuatrocientas quatrocentos quatrocentas czterysta
  500 quinientos quinientas quinhentos quinhentas pięćset
  600 seiscientos seiscientas seiscentos seiscentas sześćset
  700 setecientos setecientas setecentos setecentas siedemset
  800 ochocientos ochocientas oitocentos oitocentas osiemset
  900 novecientos novecientas novecentos novecentas dziewięćset
  1000 thousand mil mille mila tausend duizend tysiąc tysiące tysięcy mii
  1000000 million millions millón millones millionen milione milioni milhão milhões milion miliony milionów milioane milyon
`;

export const NUMBER_WORDS = new Map(
  LINES.trim()
    .split("\n")
    .flatMap((line) => {
      const [value, ...words] = line.trim().split(" ");
      return words.map((word) => [word, Number(value)]);
    }),
);

// Spanish, German and Italian write many of them as one word: "veinticinco", "fünfundneunzig",
// "novantacinque", "zweihundert".
const GERMAN = ["ein", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun"];
const ITALIAN = ["uno", "due", "tre", "quattro", "cinque", "sei", "sette", "otto", "nove"];
["uno", "dós", "trés", "cuatro", "cinco", "séis", "siete", "ocho", "nueve"].forEach((word, i) =>
  NUMBER_WORDS.set(`veinti${word}`, 21 + i),
);
["zwanzig", "dreißig", "vierzig", "fünfzig", "sechzig", "siebzig", "achtzig", "neunzig"].forEach((tens, t) =>
  GERMAN.forEach((word, i) => NUMBER_WORDS.set(`${word}und${tens}`, 21 + 10 * t + i)),
);
["venti", "trenta", "quaranta", "cinquanta", "sessanta", "settanta", "ottanta", "novanta"].forEach((tens, t) =>
  ITALIAN.forEach((word, i) =>
    NUMBER_WORDS.set(`${/^[uo]/.test(word) ? tens.slice(0, -1) : tens}${word}`, 21 + 10 * t + i),
  ),
);
GERMAN.forEach((word, i) => NUMBER_WORDS.set(`${word}hundert`, 100 * (i + 1)));
ITALIAN.slice(1).forEach((word, i) => NUMBER_WORDS.set(`${word}cento`, 100 * (i + 2)));
GERMAN.forEach((word, i) => NUMBER_WORDS.set(`${word}einhalb`, i + 1.5)); // "zweieinhalb Jahre"

// Turkish puts an ending on the part of a group: "on kişiden dokuzu" is nine of ten people, "yüzde
// doksanının" of 90 per cent. They have a list of their own, because alone "ikisi" is "both".
const TURKISH = {
  biri: 1,
  ikisi: 2,
  üçü: 3,
  dördü: 4,
  beşi: 5,
  altısı: 6,
  yedisi: 7,
  sekizi: 8,
  dokuzu: 9,
  yirmisi: 20,
  otuzu: 30,
  kırkı: 40,
  ellisi: 50,
  altmışı: 60,
  yetmişi: 70,
  sekseni: 80,
  doksanı: 90,
};
export const TURKISH_PARTS = new Map(
  Object.entries(TURKISH).flatMap(([word, value]) => [
    [word, value],
    [`${word}n${word.at(-1)}n`, value],
  ]),
);

// "In the sixth week": ordinals, for times only.
const ORDINAL_LINES = `
  2 second segund[oa] deuxième zweiten? second[oa] drugi\\p{L}* doua ikinci
  3 third tercer[oa]? troisième dritten? terz[oa] terceir[oa] trzeci\\p{L}* treia üçüncü
  4 fourth cuart[oa] quatrième vierten? quart[oa] czwart\\p{L}* patra dördüncü
  5 fifth quint[oa] cinquième fünften? piąt\\p{L}* cincea beşinci
  6 sixth sext[oa] sixième sechsten? sest[oa] szóst\\p{L}* șasea altıncı
  7 seventh séptim[oa] septième siebten? settim[oa] sétim[oa] siódm\\p{L}* șaptea yedinci
  8 eighth octav[oa] huitième achten? ottav[oa] oitav[oa] ósm\\p{L}* opta sekizinci
  9 ninth noven[oa] neuvième neunten? non[oa] dziewiąt\\p{L}* noua dokuzuncu
  10 tenth décim[oa] dixième zehnten? decim[oa] dziesiąt\\p{L}* zecea onuncu
  12 twelfth douzième zwölften? dodicesim[oa] dwunast\\p{L}* douăsprezecea`;
/** [{ value, written }]: written is the source of a pattern. */
export const ORDINALS = ORDINAL_LINES.trim()
  .split("\n")
  .map((line) => {
    const [value, ...words] = line.trim().split(" ");
    return { value: Number(value), written: words.join("|") };
  });

// Mostly they say something else: "a flight of stairs" ("un tramo de escaleras"), "you are" ("sei" in
// Italian), "new" ("neuf"). They are numbers in front of a hundred, after a comma or next to a whole.
export const ALSO_ARTICLES = [
  "un",
  "una",
  "une",
  "um",
  "uma",
  "ein",
  "eine",
  "einer",
  "einem",
  "een",
  "bir",
  "sei",
  "neuf",
];

// "On" is ten in Turkish and all sorts of things in English, so it needs more Turkish next to it.
export const TURKISH_TEN =
  /(?<=yüzde\s)on(?!\p{L})|on(?=\s+(?:bir|iki|üç|dört|beş|altı|yedi|sekiz|dokuz|kişi|hasta|insan|kadın|erkek|gün|hafta|ay|yıl|yaş|saat|dakika|soru))/iuy;
// "15 per cent" and "15 la sută" are not "15 per 100".
export const OF_PERCENT = /(?<!\p{L})(?:per|pour|por|la)\s?$/u;
