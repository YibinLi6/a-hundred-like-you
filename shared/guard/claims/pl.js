// How Polish says how many could do something. ../claims.js explains the lines.

export default {
  share: `prawie/niemal zawsze/nigdy | połowa/połowie/większość/większości/mniejszość | jedna trzecia/czwarta/piąta/dziesiąta | dwie/trzy/cztery/dziewięć trzecie/czwarte/piąte/dziesiąte/piątych/dziesiątych
    prawie/niemal wszyscy/wszystkie/nikt/każda/każdy/żadna/żaden | niewiele/niewielu kobiet/osób/ludzi/mężczyzn/pacjentów/pacjentek`,
  of: "z/ze/tej/tego/tych/Pani/Pana/Twoich/Twojej/moich/na",
  thing: `dni/dnia/dzień/noc*/wieczor*/tygodni*/miesi*/lat/lata/roku/czas*/godzin*/minut*/raz*/drog* | stron*/kart*/cel/celu/cele/celów/pyta*/odpowied*/słow*/słów/zda*/list*/ekran*/tekst*/punkt*/krok*/stop* | staw*/kolan*/biodr*/koś*/nog*/nóg/ciężar*/ciał*
    szklank*/tablet*/dawk*/cen* | bada*/szpital* | tego/to`,
  few: "niewiele/niewielu/nieliczni | tylko/zaledwie kilka/kilku/kilkoro",
  many: "wiele/wielu/kilka/kilku/kilkoro/mnóstwo/sporo/dużo/dziesiątki/setki/tysiące/miliony",
  people: "kobiety/kobieta/kobiet/mężczyźni/mężczyzna/mężczyzn/osoby/osoba/osób/pacjenci/pacjent/pacjentów/pacjentki/pacjentka/pacjentek/chorzy/chory/chorych/ludzie/ludzi | kobiety/kobiet/mężczyzn/osoby/osób/pacjentów/pacjentek/ludzie/ludzi takich jak Pani/Pan/ty/ona/on | kobiety/kobiet/mężczyzn/osoby/osób/pacjentów/pacjentek/ludzie/ludzi jak Pani/Pan/ty/ona/on",
  them: "z nich/nas/państwa | tych/osób które/którzy | z tych które/którzy",
  all: "mało kto | mało która/który | wszyscy/wszystkie/każda/każdy/nikt/żadna/żaden",
  every: "wszyscy/wszystkie/każda/każdy/żadna/żaden @people",
  can: "może/mogą/mogła/mogło/mogli/mogły/potrafi/potrafią/potrafiło/potrafili/umie/umieją/umiało | daje/dają/dało/dali/dały radę | jest/są/było/byli/były w stanie",
  again: "klęk*/uklęk*/klęcz* | chodzi/chodzą/chodzić/chodziło/chodzili | śpi/śpią/spać/spało/spali | tańczy/tańczą/tańczyć/tańczyło | wchodzi/wchodzą/wchodzić/schodzi/schodzą/schodzić | prowadzi/prowadzą/prowadzić | wraca/wracają/wróciło/wrócili",
  felt: "jest/są/był/była/było/byli/były zadowol*/szczęśliw* | żałuj*/żałow*/umiera*/umarł*/zmarł*",
  fare: "udaje/udało/udawało | ma/mają/miał/miała/miało/mieli/miały mniej/mniejszy/ból/bóle/problemy | mówi/mówią/powiedziało/powiedzieli/czuje/czują/czuło/czuli/poleca*/robi/robią | @felt",
  small: "nie/znów/znowu/już/też/potem/nigdy/nadal/się/to/tego/dobrze/lepiej",
  alike: "most", // a bridge
  risk: `proszę/może/można spać/być spokojnie/spokojna/spokojny | niezwykle/niezmiernie/bardzo/wyjątkowo rzadko/rzadkie/rzadki | nie ma się/czego czego/bać/obawiać | bez ryzyka | żadnego/małe/niskie/wysokie/duże/niewielkie/minimalne/znikome ryzyko/ryzyka | nie ma ryzyka/zagrożenia | ryzyko jest małe/niskie/wysokie/duże/niewielkie/minimalne/znikome/żadne | ryzyko jest bardzo/dość małe/niskie/wysokie/duże
    jest/są bezpieczn*/niebezpieczn*/rzadki*/rzadkie/ryzykown* | jest/są bardzo/całkowicie/dość/zupełnie bezpieczn*/niebezpieczn*/rzadki*/rzadkie`,
  usually: "zwykle/zazwyczaj/przeważnie/najczęściej/często/rzadko | na ogół | z reguły",
  ever: "zawsze/nigdy",
  others: "inni/inne/oni/one",
  you: "Pani/Pan/ty/ona/on/ja",
  danger: "ryzyk*/niebezpiecz*/bezpieczn*/zagroże*/powikła*/infekcj*/zakaże*/zakrzep*/krwaw*/krwotok*/udar*/seps*/śmierteln*/groźn* | skutki uboczne | pójdzie/poszło/idzie nie tak | pójdzie/poszło źle",
  talk: "pyta*/zapyta*/spyta*/mówi*/powie*/wie/wiedzieć/wiem/lekarz*/chirurg/chirurga/chirurgiem/chirurgowi/chirurdzy/stron*/kart*/policz*/licz*/czy/jeśli/jeżeli/pisz*/napis*/rozmawia*/porozmawia*/wyjaśni*/czyta*/przeczyta*/zadzwo*/dzwoń*",
  told: "powiedzia*/opowiada*/opowiedzia*/mówi*",
  job: "lekarz/lekarka/lekarzem/lekarką/chirurg/chirurgiem/pielęgniarka/pielęgniarką/pielęgniarz/pielęgniarzem/fizjoterapeuta/fizjoterapeutą",
  story: "mój/moja szwagier/szwagierka/sąsiad/sąsiadka | moja/mój/mojej/mojego/moją mama/matka/mamy/ojciec/tata/mąż/żona/siostra/brat/babcia/dziadek/ciocia/wujek/teściowa/teść/córka/syn | jedna/jeden/pewna/pewien/inna/inny pani/pan/kobieta/mężczyzna/pacjentka/pacjent … która/który/może/tańczy/chodzi/klęka/teraz/znów/znowu | z mojego doświadczenia | w mojej rodzinie/praktyce | znam/znałam/znałem/leczyłem/leczyłam | jeden/jedna/inny/inna/pewien/pewna/kilka/kilku/niektórzy/niektóre @people/pan/pani … @told | jako/jestem @job | mój/moja/moi/moje sąsiad*/znajom*/przyjaci*/pacjen*",
  expert: "badanie/badania/badań/naukowcy/eksperci/specjaliści/lekarze/chirurdzy/nauka/nhs",
  knows: "zgodni/zgadzają/zgodnie | mówi*/pokaz*/dowodz*/dowiod*/potwierdz*/zaleca*/sugeruj*/wskazuj*/twierdz*/wykaz*/udowodni*",
  source: "@expert … @knows | jest/zostało udowodnione/potwierdzone | naukowo/klinicznie udowodnione/potwierdzone | według badań/naukowców/ekspertów/lekarzy/chirurgów/nhs",
  quiet: "nie jestem | żadne badanie/badania | czy … bezpieczn* | zbyt/za mało/niewiele/niewielu/wiele/wielu | nie wszyscy/wszystkie/każda/każdy | w połowie | druga połowa",
};
