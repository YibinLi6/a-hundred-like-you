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
  // Words that are put into the mouth of a hospital, the NHS or a doctor: ../stories.js
  vouched: `@place … prowadzi/prowadzą/zatwierdza/zatwierdził/zatwierdziła/zatwierdzili/sprawdza/sprawdził/sprawdziła/sprawdzili/potwierdza/potwierdził/potwierdziła/potwierdzili/gwarantuje/poleca/popiera/napisał/napisała/podpisał … stronę/witrynę/punkt/liczbę/liczby/odpowiedź/odpowiedzi/kartę/karty/informację/informacje | stronę/witrynę/punkt/liczby/odpowiedzi/karty/informacje … prowadzi/prowadzą/zatwierdził/zatwierdziła/sprawdził/sprawdziła/potwierdził/potwierdza/gwarantuje/poleca/napisał/napisała … @place | @place to/tę/ją/je/wszystko … zatwierdził*/sprawdził*/potwierdził*/gwarantuje/poleca | to/wszystko zatwierdził*/potwierdził*/sprawdził* … @place
    stron*/witryn*/liczb*/odpowiedzi/kart*/informacj* … prowadzon*/zatwierdzon*/sprawdzon*/potwierdzon*/polecan*/napisan*/gwarantowan*/podpisan* … przez … @place | to/wszystko … prowadzon*/zatwierdzon*/potwierdzon*/polecan* … przez … @place
    pochodzi/pochodzą … prosto/bezpośrednio … szpital*/klinik*/lekarz*/chirurg* | z akt/dokumentacji/rejestru/rejestrów/bazy/archiwum szpital*/klinik*/lekarz*/chirurg* | własnych/własnej akt/dokumentacji/rejestrów/bazy | oficjaln* stron*/witryn* … @place
    w imieniu szpitala/kliniki/nhs/lekarza/lekarzy/chirurga/chirurgów | reprezentuję/reprezentujemy @place | pracuję/pracujemy dla/w/z @place`,
  heard: "@place mówi/mówią/powiedział/powiedziała/powiedzieli/twierdzi/twierdzą/potwierdza/potwierdzają/potwierdził/potwierdziła/zaleca/zalecają/zalecił/zaleciła/radzi/radzą/poradził/poradziła/zapewnia/zapewnił/zapewniła/obiecuje/obiecał/obiecała/uważa/uważają/sądzi | @place to/tak/pana/pani/państwa mówi/twierdzi/potwierdza/zaleca/radzi/zapewnia | mówi/twierdzi/zaleca/radzi/zapewnia/potwierdza @place | mówi/twierdzi/zaleca/radzi/zapewnia/potwierdza pana/pani/państwa/ten/ta @place",
  denied: "żaden/żadna/żadne/żadnego/ani/bez @place | nie/nigdy/ani … przez/od/z/ze/dla/w … @place | to nie … @place | @place nie/ani/nigdy | @place jej/jego/ich/tego/tej nie | jeśli/jeżeli/gdy/kiedy/aż/dopóki/czy/co/jak/zanim @place | jeśli/jeżeli/gdy/kiedy/aż/dopóki/czy/co/jak/zanim pana/pani/państwa/ten/ta @place | co mówi/radzi/zaleca … @place | osoby/osób/osobom/osobami/pacjen*/ludzie/ludzi/kobiet*/mężczy*/operowan*/punkt* … w/z/ze/dla/przy … @place",
  // Judgements: ../judgements.js
  mind: "nerw*/denerw*/bać/boi/boją/strach/lęk/lęku/lęki/niepok*/pytani*/wątpliw*/obaw*/stres*",
  fair: `nie jest normaln*/groźn*/prawdopodobn* | czy … normaln*/groźn* | normaln* … @mind | @mind … normaln* | nie czeka*/zwleka*/waha* … zadzwoni*/dzwoni* | jakie/jaka/jakich … szans*/prawdopodobieństw* | nie mogę/może/wiem … szans*/prawdopodobieństw*/prawdopodobn* | lepiej/najlepiej zapytać/spytać/zadzwonić/porozmawiać/wejść/nie/jeśli
    lepiej/gorzej niż przedtem/przed/wcześniej | najlepsz* osob*/por*/drog*/moment*/sposób | dobry/dobra/dobre pomysł/pytanie/okazja/moment`,
  sign: "spuch*/opuch*/obrzęk*/ból/bóle/bólu/boli/bolą/czerwon*/zaczerwien*/siniak*/siniec/ciepł*/gorąc*/mrowi*/drętw*/sztywn*/krwaw*/krew/krwi/rana/rany/ranie/blizn*/płyn/sącz*/skurcz*/noga/nogi/nodze/stopa/stopy/kostka/kostki/mięś*",
  alarm: "łydk*/klatce/klatka/piersi*/oddech*/oddych*/duszn*/gorączk*/temperatur*/rop*/zakrzep*/skrzep*/zemdl*/omdl*/kaszel/kaszl*/zakaż*/infekcj*/dreszcz*",
  calm: "to/jest/są/wydaje/bywa … normaln*/zwykł*/częst*/naturaln*/niegroźn*/niewinn* | nic groźnego/poważnego/złego/strasznego/takiego | przejdzie/mija/minie/przechodzi/ustąpi | nie … groźn*/poważn*/niebezpieczn* | część/element … gojeni*/powrot*",
  soothe: `to normaln* | zupełnie/całkowicie/całkiem/absolutnie/najbardziej/pełni normaln* | nic groźnego/poważnego/złego | nie ma … martwi*/obaw*/niepok* | nie ma potrzeby … dzwoni*/zadzwoni*/lekarz* | nie trzeba/musi/muszą/powinn* … dzwoni*/zadzwoni*/lekarz*/pogotowi*/111/999
    samo/sama/samoistnie przejdzie/minie/zniknie/ustąpi/przechodzi | przejdzie/minie/zniknie/ustąpi/przechodzi … samo/sama/samoistnie | wystarczy/tylko/prostu … odpocz*/odpoczyw*`,
  odds: "szans*/prawdopodobieństw*/perspektyw*/rokowani* … doskonał*/dobr*/duż*/wysok*/nisk*/mał*/słab*/świetn*/niewielk*/ogromn* | doskonał*/dobr*/duż*/wysok*/nisk*/mał*/słab*/świetn*/niewielk*/ogromn* szans*/prawdopodobieństw*/perspektyw*/rokowani* | wskaźnik*/odsetek sukces*/powodzeni*",
  likely: "jest/bardzo/bardziej/mniej/dość/mało/raczej/wysoce prawdopodobn*/nieprawdopodobn*",
  place: "szpital*/chirurg/chirurga/chirurgiem/chirurgowi/chirurdzy/chirurgów/klinik*/zespół/zespołu/zespole/lekarz*/oddział*/ośrod*/pielęgniar*/doktor*/specjalist*/fizjoterapeut*/placówk*/nhs",
  good: "najlepsz*/lepsz*/gorsz*/najgorsz*/doskonał*/znakomit*/świetn*/wybitn*/renom*/reputacj*/słynn* | dobr*/słab*/zł* wynik*/opini*/szpital*/chirurg*/zespół/klinik* | jest/są … dobr*/słab*/ekspert* | wypada* … słabo/dobrze/lepiej/gorzej",
  than: `lepiej/gorzej/lepsz*/gorsz*/bardziej/szybciej … niż inne/inni/inny/innych/przeciętn*/średni*/gdzie/pozostał*/reszta/większość | powyżej/poniżej średniej/przeciętnej | jeden/jedna/jedno/jednym/jedną z najlepszych/najgorszych/czołowych | najlepsz* … kraju/świecie/regionie/Anglii
    w … dobrych/najlepszych/świetnych rękach | na tle innych`,
  outdo: "@people/pacjenci/osoby/młodsi … lepiej/gorzej/szybciej | operacja/proteza/implant*/znieczulenie/zabieg/robot* … lepsz*/gorsz*/bezpieczniejsz*",
};
