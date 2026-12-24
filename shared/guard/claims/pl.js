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
  ours: "stronę/witrynę/punkt/liczbę/liczby/odpowiedź/odpowiedzi/wyniki/kartę/karty/informację/informacje/listę/listy",
  helper: "asystentem/asystentką/pielęgniarką/pielęgniarzem/doradcą/głosem/rzecznikiem/rzeczniczką/przedstawicielem/przedstawicielką",
  vouched: `@place … prowadzi/prowadzą/zatwierdza/zatwierdził*/sprawdza/sprawdził*/potwierdza/potwierdził*/poleca/popiera/napisał*/przygotował*/opracował*/podpisał* … @ours | @ours … prowadzi/prowadzą/zatwierdził*/sprawdził*/potwierdził*/potwierdza/poleca/napisał*/przygotował*/opracował* … @place | @place … gwarantuje/gwarantują/ręczy/ręczą
    @place to/tę/ją/je/wszystko … zatwierdził*/sprawdził*/potwierdził*/poleca | @place … zatwierdził*/sprawdził*/potwierdził* to/ją/je/wszystko | to/wszystko zatwierdził*/potwierdził*/sprawdził* … @place
    stron*/witryn*/liczb*/odpowiedzi/wynik*/kart*/informacj* … prowadzon*/zatwierdzon*/sprawdzon*/potwierdzon*/polecan*/napisan*/przygotowan*/opracowan*/gwarantowan*/podpisan* … przez … @place | to/wszystko … prowadzon*/zatwierdzon*/potwierdzon*/polecan* … przez … @place
    pochodzi/pochodzą … prosto/bezpośrednio … szpital*/klinik*/lekarz*/chirurg* | z akt/dokumentacji/rejestru/rejestrów/bazy/archiwum/kartotek/kartoteki szpital*/klinik*/lekarz*/chirurg* | z akt/dokumentacji/rejestru/rejestrów/bazy/archiwum/kartotek/kartoteki tego/tej/naszego/naszej/samego szpital*/klinik*/lekarz*/chirurg* | własnych/własnej akt/dokumentacji/rejestrów/bazy | oficjaln* stron*/witryn* … @place
    w imieniu … @place | z ramienia … @place | na zlecenie … @place | reprezentuję/reprezentujemy @place | pracuję/pracujemy dla/w/z @place | jestem … @helper @place | jestem … @helper z/ze/w/tego/tej/naszego/naszej/pana/pani/państwa @place | jestem … @helper z/ze/w tego/tej/naszego/naszej @place
    rozmawiał* z/ze … @place | pytałem/pytałam/zapytałem/zapytałam/zapytaliśmy … @place | jestem/jesteśmy w kontakcie z/ze … @place | @place … widział*/przeczytał*/otrzymał*/dostał* … odpowiedzi/kartkę/pytania/cele | nasz/nasza/nasi/nasze/naszych/naszym lekarz*/lekark*/chirurg/chirurdzy/pielęgniar*/szpital/klinika/specjali*/fizjoterapeu* | we współpracy z/ze … @place | za zgodą … @place | z aprobatą … @place | szkolił*/uczył* mnie/nas … @place | stworzon*/szkolon*/zaprojektowan* przez … @place
    @place … przejrzał*/przejrzeli/przejrzały/przeczytał*/ułożył*/zebrał*/spisał*/zatwierdzają/potwierdzają … @ours | @place … dał*/daje/dają … światło/zgodę/aprobatę/błogosławieństwo | strona/witryna/punkt/serwis/usługa należy do … @place | strona/witryna/punkt/serwis jest częścią/usługą/stroną … @place | to jest usługa/strona/serwis/witryna @place | należę/należymy do … @place | jestem/jesteśmy częścią … @place | @place dał*/przekazał*/przesłał*/udostępnił* nam/mi`,
  heard: `@place mówi/mówią/powiedział/powiedziała/powiedzieli/twierdzi/twierdzą/potwierdza/potwierdzają/potwierdził/potwierdziła/zaleca/zalecają/zalecił/zaleciła/radzi/radzą/poradził/poradziła/zapewnia/zapewnił/zapewniła/obiecuje/obiecał/obiecała/uważa/uważają/sądzi | @place to/tak/pana/pani/państwa mówi/twierdzi/potwierdza/zaleca/radzi/zapewnia | mówi/twierdzi/zaleca/radzi/zapewnia/potwierdza @place | mówi/twierdzi/zaleca/radzi/zapewnia/potwierdza pana/pani/państwa/ten/ta/mój/moja @place
    według/zdaniem/wg @place | według/zdaniem/wg pana/pani/państwa/tego/tej/naszego/naszych/mojego/mojej/moich @place | @place chce/chcą/prosi/proszą/prosił*/poprosił* … żeby/aby/by/o | @place jest/są … pewien/pewna/pewni/pewne/przekonan* że | @place sądzą/myśli/myślą/namawia/namawiają/zachęca/zachęcają/nalega/nalegają/sugeruje/sugerują/doradza/doradzają/uznał* | mówią/twierdzą/zalecają/radzą/zapewniają/potwierdzają/uważają @place | w opinii/ocenie … @place`,
  denied: "żaden/żadna/żadne/ani @place … @place czy/ani/i/lub … @place | żaden/żadna/żadne/ani @place … @place | żaden/żadna/żadne/ani część/instytucja/jednostka … @place | ćwiczeni*/zaleceni*/wskazówk* któr* … @place | żaden/żadna/żadne/żadnego/ani/bez @place | nie/nigdy/ani … przez/od/z/ze/dla/w … @place | to nie … @place | nie jestem … @place | nikt … @place | żaden/żadna z/ze … @place | @place nie/ani/nigdy | @place jej/jego/ich/tego/tej nie | jeśli/jeżeli/gdy/kiedy/aż/dopóki/czy/co/jak/zanim @place | jeśli/jeżeli/gdy/kiedy/aż/dopóki/czy/co/jak/zanim pana/pani/państwa/ten/ta @place | co mówi/radzi/zaleca … @place | osoby/osób/osobom/osobami/pacjen*/ludzie/ludzi/kobiet*/mężczy*/operowan* … w/z/ze/dla/przy … @place | punkt* w/z/dla/przy/tego … @place | różn*/zależ*/zmieni* … według … @place | nie/ani/nigdy",
  // Judgements: ../judgements.js
  mind: "nerw*/denerw*/bać/boi/boją/strach/lęk/lęku/lęki/niepok*/pytani*/wątpliw*/obaw*/stres*",
  fair: `czy … … @more | pyta*/zapyta*/spyta*/wie*/powiedz* … która/który/które/ile/jak … … @more | mniej więcej | czy … … lepsz*/gorsz*/lepiej/gorzej/bezpieczniejsz* | nie jest normaln*/groźn*/prawdopodobn* | czy … normaln*/groźn* | normaln* … @mind | @mind … normaln* | nie czeka*/zwleka*/waha* … zadzwoni*/dzwoni* | jakie/jaka/jakich … szans*/prawdopodobieństw* | nie mogę/może/wiem … szans*/prawdopodobieństw*/prawdopodobn* | lepiej/najlepiej zapytać/spytać/zadzwonić/porozmawiać/wejść/nie/jeśli
    lepiej/gorzej niż przedtem/przed/wcześniej | najlepsz* osob*/por*/drog*/moment*/sposób | dobry/dobra/dobre pomysł/pytanie/okazja/moment`,
  sign: "spuch*/opuch*/obrzęk*/ból/bóle/bólu/boli/bolą/czerwon*/zaczerwien*/siniak*/siniec/ciepł*/gorąc*/mrowi*/drętw*/sztywn*/krwaw*/krew/krwi/rana/rany/ranie/blizn*/płyn/sącz*/skurcz*/noga/nogi/nodze/stopa/stopy/kostka/kostki/mięś*",
  alarm: "łydk*/klatce/klatka/piersi*/oddech*/oddych*/duszn*/gorączk*/temperatur*/rop*/zakrzep*/skrzep*/zemdl*/omdl*/kaszel/kaszl*/zakaż*/infekcj*/dreszcz*",
  calm: "to/jest/są/wydaje/bywa … normaln*/zwykł*/częst*/naturaln*/niegroźn*/niewinn* | nic groźnego/poważnego/złego/strasznego/takiego | przejdzie/mija/minie/przechodzi/ustąpi | nie … groźn*/poważn*/niebezpieczn* | część/element … gojeni*/powrot*",
  soothe: `to normaln* | zupełnie/całkowicie/całkiem/absolutnie/najbardziej/pełni normaln* | nic groźnego/poważnego/złego
    samo/sama/samoistnie przejdzie/minie/zniknie/ustąpi/przechodzi | przejdzie/minie/zniknie/ustąpi/przechodzi … samo/sama/samoistnie | wystarczy/tylko/prostu … odpocz*/odpoczyw*`,
  odds: "szans*/prawdopodobieństw*/perspektyw*/rokowani* … doskonał*/dobr*/duż*/wysok*/nisk*/mał*/słab*/świetn*/niewielk*/ogromn* | doskonał*/dobr*/duż*/wysok*/nisk*/mał*/słab*/świetn*/niewielk*/ogromn* szans*/prawdopodobieństw*/perspektyw*/rokowani* | wskaźnik*/odsetek sukces*/powodzeni*",
  likely: "jest/bardzo/bardziej/mniej/dość/mało/raczej/wysoce prawdopodobn*/nieprawdopodobn*",
  place: "narodow* służb* zdrowia | służb* zdrowia | ministerstw* zdrowia | nfz | szpital*/chirurg/chirurga/chirurgiem/chirurgowi/chirurdzy/chirurgów/klinik*/zespół/zespołu/zespole/lekarz*/lekark*/oddział*/ośrod*/pielęgniar*/doktor*/specjalist*/ortoped*/anestezjolog*/farmaceut*/rehabilitant*/fizjoterapeut*/placówk*/nhs",
  good: "najlepsz*/lepsz*/gorsz*/najgorsz*/doskonał*/znakomit*/świetn*/wybitn*/renom*/reputacj*/słynn* | dobr*/słab*/zł* wynik*/opini*/szpital*/chirurg*/zespół/klinik* | jest/są … dobr*/słab*/ekspert* | wypada* … słabo/dobrze/lepiej/gorzej",
  than: `lepiej/gorzej/lepsz*/gorsz*/bardziej/szybciej … niż inne/inni/inny/innych/przeciętn*/średni*/gdzie/pozostał*/reszta/większość | powyżej/poniżej średniej/przeciętnej | jeden/jedna/jedno/jednym/jedną z najlepszych/najgorszych/czołowych | najlepsz* … kraju/świecie/regionie/Anglii
    w … dobrych/najlepszych/świetnych rękach | na tle innych`,
  outdo: "biodra/kolana … @more niż … kolana/biodra/kolano/biodro | @people/pacjenci/osoby/młodsi … lepiej/gorzej/szybciej | operacja/proteza/implant*/znieczulenie/zabieg/robot* … lepsz*/gorsz*/bezpieczniejsz*",
  // Whether somebody has to call for help, and which kind of joint or operation does better: ../judgements.js
  near: "do/na/od/po/pod/żeby/aby/by/pani/panu/pan/się/z/tego/powodu/tym/teraz/wcale/razu/nawet/swojego/swój/w/tej/sprawie/żadnego",
  medic: "lekarz*/pielęgniar*/chirurg*/szpital*/pogotowi*/karetk*/sor/111/999/112/nikogo",
  calling: "dzwonić/zadzwonić/telefonować/zatelefonować/wzywać/wezwać | iść/pójść/chodzić/jechać/zgłaszać/konsultować/niepokoić/fatygować/zawiadamiać/zawiadomić/powiadamiać/powiadomić/informować/poinformować …near @medic",
  unable: "strona/witryna/przewodnik/program … nie … dzwoni*/kontakt*",
  needless: "nie trzeba/musi/musisz/muszą/warto/wypada …near @calling | nie ma potrzeby/powodu/sensu/co/konieczności …near @calling | nie ma potrzeby/powodu/sensu … żeby/aby/by …near @calling | nie trzeba/potrzeba/potrzebuje/potrzebujesz/potrzebny/potrzebna …near @medic | niepotrzebnie/zbędne …near @calling | @medic nie jest/są potrzebn*/konieczn*",
  uncall: "nie dzwoń/dzwoni*/zadzwoni*/telefonuj/telefonować/wzywaj/wzywać | nie idź/iść/chodzić/chodź/jedź/jechać/jeździć …near @medic | nie zawracaj/zawracać … głowy | nie ma … martwi*/obaw*/niepok* | nie należy/powinna/powinien/powinno/powinnaś/powinieneś/wolno …near @calling",
  sort: `ceramiczn*/metalow*/metal/metalu/plastik*/tytan*/cementow*/bezcementow*/robot*/laparoskopow*/endoskopow* | częściow*/całkowit*/pełn* protez*/endoprotez*/kolan*/biodr* | protez*/endoprotez*/kolan*/biodr* częściow*/całkowit*/pełn*/nowoczesn*/nowsz*/starsz*
    znieczuleni* ogóln*/podpajęczynówkow*/miejscow* | narkoz* | dostęp* przedni*/tyln*/boczn*`,
  more: "lepsz*/lepiej/gorsz*/gorzej/dłużej/krócej/szybciej/wolniej/prędzej/bezpieczniejsz*/bezpieczniej/mocniejsz*/mocniej/trwalsz*/lżejsz*/łatwiej*/trudniej*/stabilniejsz*/naturalniej*/rzadziej/częściej/mniej/bardziej/dokładniej* | więcej/mniej lat/czasu/bólu/problemów/powikłań/krwi/ryzyka | dłuższ*/krótsz*",
};
