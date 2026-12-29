// "I don't need to kneel", "I can already climb stairs": somebody names a thing there, and says that they don't wish for it.
// On our main page English has rules of its own for that (sites/main/js/openly). These few are for what an AI proposes, for our
// desks, and for the other nine languages. They are narrow: a wish that gets lost is worse than one too many, which a tap takes away.
//
// The patterns read a clause as fold() leaves it, from its beginning. What stands after it can say how badly it goes, and
// then it is a wish: "ya puedo caminar pero con dolor".

import { fold } from "./quotes.js";

const from = (list, unless) => new RegExp(`^(?:${list})(?!.*\\b(?:${unless})\\b)`);

const NO_WISH = {
  en: from(
    "(?:and |but )?(?:i|we) (?:(?:do not|dont) (?:really )?need to|can already|already can)",
    "but|only|just|barely|hardly|if|when|with|without|pain\\w*|slowly|a little|a bit",
  ),
  es: from(
    "(?:y |pero )?(?:yo )?(?:no (?:necesito|me hace falta)|ya puedo)",
    "pero|solo|apenas|cuando|con|sin|dolor|duele|poco|despacio|olvidar\\w*",
  ),
  fr: from(
    "(?:et |mais )?(?:je nai pas besoin de|je peux deja|jarrive deja a)",
    "mais|seulement|que|quand|avec|sans|mal|douleur\\w*|peu|lentement",
  ),
  de: from(
    "(?:und |aber )?ich (?:muss nicht|kann (?:schon|bereits))",
    "aber|nur|nicht mehr|kein\\w*|kaum|lange|seit|wenn|mit|ohne|schmerz\\w*|bisschen|wenig|langsam",
  ),
  it: from(
    "(?:e |ma )?(?:io )?(?:non (?:ho bisogno di|mi serve)|posso gia|riesco gia a)",
    "ma|solo|appena|quando|con|senza|male|dolor\\w*|poco|po|piano",
  ),
  pt: from(
    "(?:e |mas )?(?:eu )?(?:nao preciso(?: de)?|ja (?:consigo|posso))",
    "mas|so|apenas|quando|com|sem|dor|doi|pouco|devagar",
  ),
  pl: from(
    "(?:i |ale )?(?:ja )?(?:nie (?:musze|potrzebuje)|juz (?:moge|potrafie)|(?:moge|potrafie) juz)",
    "ale|tylko|ledwo|kiedy|gdy|z|bez|bol\\w*|troche|powoli",
  ),
  ro: from(
    "(?:si |dar )?(?:eu )?(?:nu (?:am nevoie sa|trebuie sa)|pot deja|deja pot)",
    "dar|doar|numai|abia|cand|cu|fara|dor|doare|dureri?|putin|incet",
  ),
  tr: /^(?!.*\b(?:ama|sadece|ancak|agri\w*|zor\w*|biraz|yavas)\b)(?:(?:ben )?(?:zaten|simdiden) .*[ae]bili(?:yorum|rim)|.*m[ae]m(?:e|a)? (?:gerekmiyor|gerek yok))$/,
  zh: /^(?:[我但而])*(?:(?:不需要|没必要)[跪蹲爬上下走去洗穿做开]|(?:现在)?(?:已经|早就|就)(?:能|可以)(?!.*[一二两三四五六七八九十只但痛疼慢点]))/,
};

/** Whether a clause only says that they don't need something, or can do it already. A question never does. */
export const saysNoWish = (clause, language) =>
  !/[?？]/.test(clause) && !/\d/.test(clause) && Boolean(NO_WISH[language ?? "en"]?.test(fold(clause).text));
