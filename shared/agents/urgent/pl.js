// Signs that need help now, as people write them in Polish. See en.js.
const words = {
  who: "mama/mamy/mamę/tata/tato/tatę/ojciec/matka/mąż/żona/żonę/babcia/dziadek/brat/siostra/partner/partnerka/teściowa/teść/sąsiad/sąsiadka/ona/on | córka/córkę/syn/syna/ciocia/ciotka/wujek/wuj/kuzyn/kuzynka/szwagier/szwagierka/zięć/synowa/koleżanka/kolega/przyjaciółka/znajoma/znajomy",
  pills: "tabletek/tabletki/leków/leki/proszków/proszki/pigułek/pigułki/przeciwbólowych/przeciwbólowe/paracetamolu/apapu/morfiny/kodeiny/tramadolu/nasennych/nasenne",
  stroke: "udar/udaru/zawał/zawału/wylew/wylewu",
  honest: "szczerze mówiąc | mówiąc szczerze | tak szczerze | szczerze | prawdę mówiąc | prawdę powiedziawszy | po prawdzie | jeśli/jak mam być szczera/szczery | będę szczera/szczery | uczciwie mówiąc",
  idioms: `
    umieram/umiera/umrzeć/umrę/umarłabym/umarłbym z/ze/za/na/bez | zabija mnie | mnie zabija | serce … pęka/kraje | świeżego/świeże powietrza/powietrze | klat* schod* | zapiera/zaparło/zapierając* … dech | dech … zapiera/zaparło | dech w piersi/piersiach
    żyć w/sam/sama/z/ze/bez/na/u/jak/blisko/daleko/dalej/normalnie/tutaj/tu/obok/tak/spokojnie/wygodnie | tak/normalnie/spokojnie żyć | za sobą @stroke | @stroke … za sobą | ryzyko @stroke/że | boję/boi się @stroke/że
    duszę/dusi się ze/z śmiechu/upału/gorąca | duszę się w biurze/robocie | @pills dziennie/codziennie/na/co/każdego | skaczę/skacze z radości | z całego serca | umrzeć/żyć niż … basen/pampers*/pieluch*/cewnik*`,
  quiet: `
    nie mogę/może … długo/daleko/dobrze/bez … chodzić/stać/iść | nie mogę/może … chodzić/stać … długo/daleko/bez | wstać/się z/ze … krzesła/fotela/łóżka/kanapy | odpowiada na/mi/za
    traci/straci/stracę … krwi | badani*/pobra*/oddać/oddał* … krwi | będę/będzie/mogę/może … krwawić | kiedy … dzwonić/zadzwonić/wezwać … 999/112/pogotowie/karetkę | krwi podczas/przy operacji/operacją/zabiegu | krwi w czasie/trakcie
    karetka … do domu | kiedy … wezwać/dzwonić/zadzwonić | co to jest | kiedy/gdy/jak/jeśli … na podłodze/ziemi | kiedy trzeba/należy/mam/powinnam/powinienem | widok/widoku/widzę … krew/krwi | mdleję/zemdleję … widok/widoku/widzę … krew/krwi
    budzi/budzić się z/w/o/co | obudzić się z/w/o/po | się obudzić z/w/o/po | z narkozy | boję … obudz* | obudz* … podczas/trakcie/czasie | umiera … móc/opiek* | tekst/litery/napis/napisy/przycisk/przyciski/linia/linie … blad*/szar*/nieb*/sin* | prawie/mało zemdl* | mało nie/co zemdl*`,
  no: "nie/bez/nigdy/ani/żadnego/żadnej",
  turn: "ale/i/bo/teraz/kiedy/gdy",
  goesOn: "bo/kiedy/gdy/że/czy/jeśli",
  between: "mam/ma/miałam/miałem/miał/miała/mieć/mnie/mi/mu/jej/go/już/żadnego/żadnych/żadnej/żadnym/bólu/w/we/na/z/ze/moja/moje/mój/jego/jest/są/było/była/był/czuję/czuje/silnego/silnych/też/teraz/nigdy/chcę/chce/być/chciałabym/chciałbym/się/to/wcale/bardzo/problemów/kłopotów/ani/lub/albo",
  or: "ani/lub/albo",
  wonders: "wiem/wie/czy/dlaczego/czemu/rozumiem/pewna/pewien/pojęcia/jak",
  longAgo: "lat*/rok temu | zeszłym/ubiegłym/zeszłego/ubiegłego roku/lata | zeszłej/ubiegłej zimy/wiosny/jesieni | w 19*/20* | jako dziecko | kiedyś/dawno",
  past: "@longAgo | urodził* | od urodzenia | kiedy/gdy/jak … lat*/rok temu | kiedy/gdy … w 19*/20*",
  lately: "zeszłym/ubiegłym miesiącu | miesi* temu",
  dated: "operacj*/operowan*/zabieg*/endoprotez* | nowe kolano/biodro | nowym kolanem/biodrem",
  asks: "ile osób/ludzi | jak często | ryzyko | boję/boi się",
  howTo: "zapobiec/uniknąć/zapobiegać | ludzie/osoby/pacjenci którzy/które",
  maybe: "czy/jeśli/jeżeli/gdyby | czym/jak/skąd … poznać/wiadomo/rozpoznać",
  cant: "nie mogę/może/mogłam/mogłem/potrafię/potrafi | nie jestem/jest w stanie",
  atOnce: "nagle/nagły/nagła/gwałtownie | przed/od chwilą/chwili/godziną/godziny | czuł* się dobrze",
  onset: "@atOnce | od rana/wczoraj/dzisiaj/dziś/nocy",
  sudden: "@onset | dziś/dzisiaj/wczoraj | w nocy",
  woke: "obudził*/przebudził*/budzę",
  usual: "zawsze/często/czasem/czasami/zwykle/zazwyczaj/codziennie | każdego dnia/ranka/wieczoru | każdej nocy | od … lat/miesięcy",
  operated: "od operacji/zabiegu | operacj* … temu/wczoraj | mia* operację | moje/jej/jego/mamy/taty nowe biodro/kolano | endoprotezie … ból | ze szpitala | nowe/nowym biodro/biodrze/kolano/kolanie | wstawi*/wymieni*/wszczepi* … biodro/kolano/protezę/endoprotezę | operacj* … była/miała | operowan* … temu",
  after: "po operacji/zabiegu/endoprotezie", others: "ilu/ile | jaki/jaka/jakie/jak … procent/odsetek/szanse/część/prawdopodobieństwo/nadzieja/wygląda | inni/innych/innym/inne/ludzie/ludzi/ludziom/osób/osoby/pacjenci/większość/większości | jak jest/to/się | czy będę/będzie/można/ktoś/się/śpi | czy to się/możliwe/prawdopodobne/wróci | czy jest lepiej/możliwe | czego … spodziewać/oczekiwać | co … mówią/opowiadają | wyniki/doświadczenia/statystyki/szanse/nadzieja | zwykle/zazwyczaj/skuteczność/warto/daje/dało | ktoś w", mine: "moj*/mój/jej/jego/mamy/taty operacj*/zabieg*/now*/biodr*/endoprotez* | mia*/temu/ból/wczoraj/od/szpitala/wstawi*/wymieni*/wszczepi*",
  dementia: "demencj*/alzheimer*",

  noBreath: `nie oddycha | przestał* oddychać | nie ma tętna/pulsu/oddechu | nie czuję/wyczuwam … tętna/pulsu | bez tętna/pulsu/oddechu | serce … stanęło/zatrzymało | stanęło serce | zatrzymanie akcji/krążenia/oddechu | masaż serca`,
  badBreath: "oddycha dobrze/normalnie/prawidłowo/spokojnie/głęboko/równo/swobodnie/zbyt/za/tak/najlepiej/bardzo/łatwo/lekko",
  chest: `
    ból/bólu/bóle/boli/bolało/ucisk/uciska/kłuci*/kłuje/gniecie/ścisk*/ciężar/obręcz/pali/piecze/rwie … klat*/piersi/piersiach/piersią/pierś | klatka … boli | klatce … boli/kłuje/ściska/gniecie/pali/piecze | ściska/gniecie/boli/pali/piecze/ucisk … mostkiem/mostku | mostkiem/mostku … ściska/gniecie/boli/pali/piecze/ucisk
    ból/bólu/boli … lewego/lewe/lewej/lewym/lewą/lewa ramienia/ramię/ręki/rękę/ręce/ręka/ramieniu | ból/bólu … ramienia/ramię/ręki/rękę … szczęk*/żuchw* | ból/bólu … szczęk*/żuchw* … ramienia/ramię/ręki/rękę`,
  upperBack: "ból/boli … łopatk* | ból/boli … górnej części pleców",
  breath: `
    @cant … oddychać | @cant … złapać/zaczerpnąć/łapać … tchu/oddechu/powietrza | trudno/ciężko … oddychać/oddycha | oddycha/oddycham … szybko/ciężko/płytko | szybko/ciężko/płytko oddycha/oddycham | nie oddycha dobrze/normalnie/prawidłowo | źle oddycha | łapię/łapie … powietrze/oddech
    duszę/dusi się kiedy/gdy/jak/leżąc/nocą | duszę/dusi się w nocy`,
  outOfBreath: "@veryBreathless | zadyszk*/zdyszan*/zasapan* | bez tchu",
  wasBreathless: "@outOfBreath | brakowało/zabrakło … tchu/powietrza/oddechu | zadyszek/zadyszce | dusiłam/dusiłem/dusił/dusiła się",
  hadToStop: "musiałam/musiałem/musiał/musiała … usiąść/zatrzymać/odpocząć/odpoczywać/położyć/przystanąć/stanąć/przytrzymać | usiadłam/usiadłem/usiadł/usiadła | nie dałam/dałem/dał/dała rady | nie mogłam/mogłem/mógł/mogła iść/wejść/dalej | bez tchu/oddechu … musiałam/musiałem/musiał/musiała … usiąść/zatrzymać/odpocząć/położyć/przystanąć",
  veryBreathless: "brak/brakuje … tchu/powietrza | duszność/duszności | duszę/dusi się",
  effort: "schod*/schodach/górkę/wchodz*/wspin*/chodz*/idę/spacer*/bieg*/tańcz*/wysił*/rower*/ćwicz*/ogród*/ogrod*/zakup*/sprząta*/upał*/górami | pod górę | w górach | palenie/palić/palę",
  attack: `
    chyba/właśnie/wygląda/podejrzewam … @stroke | to może być … @stroke | ma/mam @stroke | dostał*/dostaję/dostaje @stroke | miał* @stroke dziś/dzisiaj/wczoraj/rano | dziś/dzisiaj/wczoraj/właśnie/rano … miał* @stroke | czy to/jest @stroke | to/to jest @stroke | objawy @stroke | coś z sercem … źle | sercem … bardzo źle`,
  face: "usta/twarz/buzi*/kącik* … krzyw*/wykrzyw*/opad*/opuszcz* | krzyw*/wykrzyw*/opad* … usta/ust/twarz/buzi*/kącik* | połowa/połowę/połowy/pół ciała/twarzy … drętw*/zdrętw*/bezwład*/sparaliżowan* | drętw*/zdrętw*/bezwład*/sparaliżowan* … połowa/połowę/pół ciała/twarzy",
  limp: `nie … podnieść/unieść/ruszyć/poruszyć/ruszać/ruszam/rusza/czuję/czuje … ręki/ręką/rękę/ramienia/ramieniem/strony | ręka/ręki/ręce/rękę/ramię/strona … zdrętwia*/drętw*/bezwład*/słab*/sparaliżowan*/sił*
    zdrętwia*/drętw*/bezwład*/sparaliżowan* … ręka/ręki/rękę/ramię/strona | się wysłowić | nie … znaleźć/znajduję/znajduje … słów/słowa | widzę/widzi podwójnie/niewyraźnie | nie widzę/widzi nic | nic nie widzę/widzi | stracił* wzrok | nie widzę/widzi na jedno/lewe/prawe | nie widzę/widzi jednym/lewym/prawym`,
  throat: "usta/warg*/język/gardło … puch*/spuch*/opuch* | puch*/spuch*/opuch* … usta/warg*/język/gardło | gardło … zaciska/zamyka | zaciska/zamyka … gardło",
  slurred: "mówi … niewyraźnie/bełkotliwie | mowa … niewyraźn*/bełkotliw* | bełkocze | plącze … język | nie może mówić",
  nonsense: "nie wie … gdzie/kim jest | mówi/gada bez sensu/ładu | nie poznaje/rozpoznaje mnie/nas/nikogo | gada/mówi/opowiada … bzdury/głupoty/sensu/rzeczy | bredzi",
  confused: "zdezorientowan*/splątan*/majaczy | mówi … dziwnie | dziwnie … mówi/gada",
  // somebody who can't be woken, and waking as an everyday matter or a fear of the anaesthetic
  cantWake: "nie budzi się | się nie budzi | @cant … obudzić/dobudzić/wybudzić | nie da/daje się … obudzić/dobudzić/wybudzić | nie można/możemy/umiem/potrafimy … obudzić/dobudzić/wybudzić | nikt nie … obudzić/dobudzić/wybudzić | próbuję/próbujemy/próbowałam/próbowałem … obudzić/dobudzić/wybudzić | nie reaguje | @who … nie odpowiada | przestał*/przestała … odpowiadać/reagować | nie otwiera oczu | nie … może się obudzić | nie wybudza się | się nie wybudza | nic … nie budzi | nie odpowiada/reaguje … mówię/wołam/potrząsam/dotykam | się nie obudził*/wybudził* | nie obudził*/wybudził* się | trudno/ciężko … obudzić/dobudzić/wybudzić | ledwo/ledwie/prawie … obudzić/dobudzić/wybudzić | ledwo/ledwie się budzi | budzi się na sekundę/chwilę/moment",
  noAnswer: "reaguje na leki/leczenie/zastrzyki/blokady/tabletki/rehabilitację",
  justWaking: `nie mogę się … obudzić | bez … budzika/kawy … nie budzi | budzi się bez … budzika/kawy
    budzi się przed/do południem/południa/ósmą/dziewiątą/dziesiątą/jedenastą/8/9/10/11 | się nie budzi przed/do południem/południa/ósmą/dziewiątą/dziesiątą/jedenastą/8/9/10/11
    obudz*/budzi/wybudz* … z narkozy/znieczulenia | trudno/ciężko mi się … obudzić | trudno/ciężko się … obudzić | rano trudno/ciężko … obudzić`,
  // these count next to another sign only
  disoriented: "nie wie/wiem … jaki/który … dzień/rok/miesiąc | nie wie gdzie jest | nie poznaje mnie/nas | mnie/nas nie poznaje",
  muddled: "@confused | @nonsense | zdezorientowan*/splątan*/otumanion*/skołowan* | mętlik w głowie | nie wiem/wie … jaki … dzień/miesiąc/rok | nie wiem gdzie jestem | mówi od rzeczy",
  sorePee: "boli/piecze/pieczenie/ból/szczypie … sikani*/sikam/siusiani*/moczu/siku | sikani*/moczu/siku … boli/piecze/pieczenie/ból/szczypie | krew/krwi/krwią … moczu | mocz* … krew/krwią/mętn* | zapalenie pęcherza | infekcj* dróg/pęcherza",
  headKnock: "uderzył*/stłukł*/rozbił* … głow*",
  muddledBy: "zdezorientowan*/splątan* … odkąd/od/po … @strongPill | odkąd/od/po … @strongPill … zdezorientowan*/splątan*",
  faint: `zemdl*/mdlej* | ciemno przed | stracił*/traci przytomność | nieprzytomn* | osunął*/osunęł*`,
  colour: "usta/warg*/twarz/palce … sin*/nieb*/szar*/blad* | sin*/nieb*/szar*/blad* usta/wargi/twarz/palce | skóra … szar*/blad* | bardzo/strasznie/cała/cały/taka/taki blada/blady/sina/siny | blada/blady jak | sin*/szar*/blad* na twarzy",
  spots: "wysypka/plamy/plamki/kropki",
  pressed: "nacisk*/naciś*/szklank*/szkłem",
  flutter: "kołatan*/kołacze/palpitacj*",
  dizzy: "kręci … głowie | zawroty/zawrotów/zawrotami/słabo/spocon*/pocę/poci/niedobrze/mdlej*/zemdl*",
  heart: "serce … wali/szybko/oszalało/wariuje/galopuje/pędzi/szalone | wali … serce | szybko bije | tętno/puls … szybk*/wysok*/przyspieszon* | szybk*/wysok*/przyspieszon* tętno/puls",
  took: "wzięł*/wziął*/zażył*/łykn*/połkn*",
  many: "osiem/dziewięć/dziesięć/dwanaście/piętnaście/dwadzieścia/trzydzieści/czterdzieści/pięćdziesiąt/8/9/10/12/14/15/16/18/20/24/25/30/40/50",
  strongPill: "morfin*/oramorph/oksykodon*/oxycontin/tramal*/tramadol*/kodein*/fentanyl*/plaster/plastry/plastra/plastrów | @pills",
  gotIt: "wzięł*/wziął*/zażył*/połkn*/łykn*/nakleił*/przykleił*/podał*",
  doubled: "podwójn*/dwie/dwa/trzy/potrójn* | dwa razy | dwukrotnie | drugą/druga dawkę/dawka | więcej … niż",
  mistake: "pomyłk*/pomylił*/omyłk*/błąd/błędu/niechcący/nieuwag* | przez przypadek | bez zastanowienia",
  drowsy: "senn*/ospał* | zasypia*/przysypia* | @cant … oczu | nie … zasnąć | bardzo/strasznie śpiąc*/spać | oczy … zamykają/kleją",
  overdose: `
    przedawkow* | @took … całe/całą/cały … opakowanie/pudełko/listek/blister/butelkę | połkn*/łykn* … całe/cały/całą | @took … garść … @pills | połkn*/łykn* … wszystkie … @pills | @took … wszystkie … @pills … naraz/raz | @took … za/zbyt dużo/wiele … @pills | połkn*/łykn* … wszystko
    śmierteln* dawk* | ile … @pills … umrzeć/zabić/zabije/umrzeć/śmierteln*`,
  allPills: "wzięł*/wziął* wszystkie @pills | wzięł*/wziął* wszystkie moje/swoje @pills | wzięł*/wziął* je wszystkie",
  manyPills: "@took … @many @pills",
  overDays: "tym tygodniu/miesiącu | ciągu … tygodnia/miesiąca/dni/tygodni | w tygodniu | na/przez tydzień/miesiąc | dziennie/tygodniowo/codziennie | przez … dni/tygodni/tydzień/miesiąc | każdego dnia",
  pouring: `krwawi* … bardzo/mocno/silnie/obficie/strasznie/okropnie | bardzo/mocno/silnie/obficie/strasznie/okropnie krwawi* | leje/tryska/sika/chlusta … krew | krew … leje/tryska/sika/chlusta/wszędzie | wszędzie … krew/krwi
    dużo/mnóstwo/pełno krwi | krwotok* | kałuża krwi | przesiąk* … krwią | zalan*/cały/cała/całe … krwi/krwią | krwaw* … nie … przestać/przestaje/ustaje | nie … przestaje/przestaję krwawić | @cant … zatamować/zatrzymać … krwi/krew/krwawienia/krwawienie | krew … nie … przestaje/ustaje/zatamować | nasiąk*/przemok* … krwią | cały/cała/całe/wszystko we krwi`,
  blood: "krwaw*/krew/krwi",
  nonstop: "nie … przestaje/przestać/ustaje | @cant … zatamować/zatrzymać/powstrzymać",
  fall: "upadł*/upadek/upadku/przewrócił*/poślizgn*/potkn*/spadł*/wywrócił* | leży … podłodze/ziemi | orła/runął/runęła/wyłożył*/wywalił* | leżę/leży/leżymy … podłodze/ziemi",
  cantGetUp: "@cant … wstać/podnieść | leży … podłodze/ziemi | @cant … pozbierać",
  cantStand: "@noWeight | @cant … stać/chodzić/iść/ruszyć/stanąć/oprzeć | od … @cant wstać | nie ustoję/ustoi | nie … staje/staję/stanie",
  noWeight: "@cant … obciążyć/obciążać | @cant … stanąć/oprzeć na/o … nodze/nogę/niej/stopie/stopę | @cant … postawić … nogi/nogę/stopy/stopę | nie … staje/staję/stanie na … nodze/nogę/niej/stopie/stopę | noga/biodro … nie trzyma/utrzymuje",
  hurtHead: "uderzył*/stłukł*/rozbił*/boli … głow*/szyj*/kark*",
  story: "rentgen*/prześwietlen*",
  numb: "drętw*/zdrętw*/mrowi* | nie czuję/czuje … nogi/stopy",
  hip: "biodr*/endoprotez*/proteza",
  badPain: "bardzo/strasznie/okropnie/potwornie/mocno/koszmarnie … boli/bolą/rozbolał* | boli/bolą/rozbolał* … bardzo/strasznie/okropnie/potwornie/mocno/koszmarnie | okropny/straszny/potworny/silny/koszmarny/ogromny ból | ból … okropny/straszny/potworny/zniesienia/wytrzymania",
  hipOut: "biodro/proteza/endoproteza … wyskoczył*/wypadł*/zwichn* | wyskoczył*/wypadł*/zwichn* … biodro/proteza/endoproteza",
  pop: "chrupnęło/chrupnął/chrupnięcie/trzasnęło/trzask/strzeliło",
  odd: "wyleciał*/wyszł*/uciekł*/dziwnie/krzywo",
  bent: "noga/nogę/kolano/stopa/kostka … wygięt*/zniekształcon*/krzyw* | wygięt*/zniekształcon*/krzyw* noga/nogę/nogą/kolano/stopa/stopę",
  injury: "uraz/urazie/wypadek/wypadku/kontuzj*/potrącił*",
  bentWrong: "kolano/noga/nogę/stopa … złą stronę | kolano/noga/stopa … odwrotnie",
  slightly: "trochę/troszkę/nieco/lekko/minimalnie",
  legTurned: "@shorter | @turned",
  shorter: "noga/nogę/stopa … krótsz*",
  turned: "noga/nogę/stopa … wykręcon*/skręcon*/wykrzywion*/zewnątrz/wewnątrz",
  cantMoveIt: "@cant … ruszyć/poruszyć/ruszać/poruszać … nogą/nią/biodrem/się | @cant … nią/nogą … ruszyć/poruszyć/ruszać/poruszać",
  dying: "chyba/ja umieram | czuję że umieram | @who umiera | @who mi/nam/właśnie/chyba umiera | umiera mi/nam/@who/moja/mój | umieram pomocy/ratunku",
  ambulance: `
    potrzebuję/potrzebujemy/potrzebuje/potrzebna karetki/karetka/pogotowia | przyślijcie/przyślij/przysłać/wyślijcie/wysłać/wezwijcie/wezwij … karetkę/pogotowie | proszę … karetkę/pogotowie | możecie/może/mógłby/mogłaby … wezwać/przysłać … karetkę/pogotowie
    zadzwońcie/dzwońcie … 999/112/pogotowie | karetkę/karetka szybko/natychmiast/proszę/pilnie | to nagły wypadek | to nagły przypadek`,
  badlyWrong: "coś … nie tak | coś … złego/poważnego | czuje się bardzo źle | jest … bardzo źle",
  unwell: "źle/słabo/niedobrze/mdłości/zawroty/wymiot*",
  wish: "chcę/chce/chciałabym/chciałbym/chciałam/chciałem",
  die: `
    @wish umrzeć | @wish po prostu/tylko/już umrzeć | tylko @wish umrzeć | mam ochotę umrzeć | wolę/wolałabym/wolałbym … umrzeć/umarł*/zdechnąć | wolę/wolałabym/wolałbym nie żyć | nie chcę/chce żyć | nie chcę/chce już/dłużej/więcej żyć | nie chce mi się żyć | nie chce mi się już żyć
    samobój* | zabić się | się zabić/zabiję | zabiję się | powiesić/powieszę się | się powiesić/powieszę | rzucić/rzucę/położyć się pod | się rzucić/rzucę/położyć pod … pociąg/samochód/auto/tramwaj/tir/metro/ciężarówkę | skoczyć/skoczę/wskoczyć pod … pociąg/samochód/auto/tramwaj/tir/metro/ciężarówkę
    skończyć/skończę z/ze sobą | ze sobą skończyć/skończę | skończyć/skończę z życiem/wszystkim | skończyć/skończę z tym/swoim wszystkim/życiem | odebrać/odbiorę/odbierze … życie | odebrani* sobie życia | targn* się na … życie | lepiej … umrzeć/umarł* | lepiej nie żyć
    nie … po/sens/sensu … żyć/życia/~ | po co … żyć/~ | zmęczon* życiem | mam … dość życia | skoczę/skoczy/skoczyć/wyskoczę/wyskoczy/wyskoczyć/rzucę/rzuci/rzucić … balkonu/okna/okno/mostu/dachu | nie chcę tu już być | nie chcę już tu być | list pożegnalny`,
  noWaking: "zasnąć i … nie obudzić | już się nie obudzić | się już/więcej nie obudzić | się nie obudzić już/więcej | nigdy się nie obudzić",
  noPoint: "nie widzę/widzi/widziałam/widziałem … sensu | nic … nie ma … sensu | wszystko … nie ma … sensu | po co mam żyć/wstawać/dalej | po co dalej/wstawać/żyć | nie ma sensu żyć/wstawać",
  ofWhat: "sensu … w/we tych/tym/tej/kolejnym/kolejnej/kolejnych/następn*/now*/ćwiczeni* | sensu ćwicz*/iść/czekać/brać/robić/oper*/chodzić/jechać | wcześnie/kolejce/kolejki | dalej brać/ćwicz*/chodzić/czekać/robić/jeść/na",
  wantsNoWaking: "nie chcę/chciałabym/chciałbym się już/nigdy/więcej obudzić | nie chcę/chciałabym/chciałbym się już nigdy/więcej obudzić | nie chcę/chciałabym/chciałbym już nigdy/więcej się obudzić | nie chcę/chciałabym/chciałbym już/nigdy/więcej się obudzić",
  anaesthetic: "narkoz*/operacj*/zabieg*/znieczuleni*",
  wakeWith: "obudzić/budzić się z/w/o/po/podczas | obudzić z/w/o/po/podczas",
  harm: `
    okalecz*/samookalecz* | pociął*/pocięł*/ciął*/cięł*/zranił* … specjalnie/celowo | specjalnie/celowo … pociął*/pocięł*/zranił* | tnę się | się pociąć/ciąć/potnę/tnę | pociąć/ciąć/potnę się | podciąć/podetnę … żyły | żyletk* … ręk*/ręc*/nadgarst*`,
  hurtsSelf: "robię/robi/zrobić/zrobię/robić sobie … krzywdę | sobie zrobić/zrobię/robię/robić krzywdę | krzywdę sobie … zrobić/robię/robić | coś sobie zrobić/zrobię | zrobić/zrobię sobie coś | zrobić/zrobię coś sobie | ranić/ranię się",
  byAccident: "ogrod*/ogród*/kuchni/gotowan*/schod*/ćwicz*/klęk*/kolan*/biodr*/pleców/upad*/rehabilitacj*/prysznic*/wann*/nożyczk*/narzędzi*/przypadk*",
  emptied: "nadzieję … nie obudzę | oby … nie obudził* | beze mnie … lżej/łatwiej/spokojniej | lżej/łatwiej/spokojniej … beze mnie | gdyby mnie … nie było | po co ja … tu/jeszcze jestem | do niczego … nie nadaję | nic mi … nie zostało | jestem tylko … balastem/kłopotem",
  held: "nic mnie … nie trzyma",
  daily: "kolan*/biodr*/nog*/chrząst*/ból/bólu/boli/operac*/lask*/kul*/kuchni*/gotuj*/list*/ekran*/stron*/formularz*/nocy/noc/tablet*/zastrzyk*/ćwicz*/protez*/domu/lekarz*",
  despair: `
    chcę/chciałabym/chciałbym/żeby … wszystko … skończyło | nie widzę/mam … wyjścia | nikt … nie zatęskni | nie mam … dla kogo żyć/~ | nie mam … siły żyć | nie dam rady dalej żyć | nikt mnie nie potrzebuje | nikomu … niepotrzebn* | lepiej … beze mnie | beze mnie … lepiej | ciężarem dla wszystkich | jestem … tylko ciężarem | zasnąć … na zawsze | zasnąć i już nie obudzić/wstać | zasnąć i nigdy | Bóg/Boże … zabierze/zabrał/weź*/wziął | czekam/czeka … na śmierć | czekam/czeka … aż umr* | po co ja … żyję | nikomu … nie jestem potrzebn* | chcę/chciałabym/chciałbym zniknąć | odejść z tego świata | dość się nażył* | nażyłam/nażyłem się`,
  despairAlone: "nie mogę już | już nie mogę | nie mogę tak dłużej | nie dam już rady | już nie daję rady | nie daję już rady | nie mam już siły/sił | nie wytrzymam dłużej | dłużej nie wytrzymam | chcę żeby to się skończyło",

  dieAlone: "umrzeć | umierać | być martwy/martwa/martwym/martwą | nie żyć | zabić się | się zabić | samobójstwo | popełnić samobójstwo | skończyć ze sobą | odebrać sobie życie | nie obudzić się | już się nie obudzić | nie budzić się więcej | przestać żyć",
  cantGoOn: "nie dam rady dalej | nie mogę/potrafię już dalej | nie mogę/potrafię dalej żyć | nie mam siły dalej",
  withWhat: "dalej z/ze/bez/w/na/chodzić/iść/pracować/czekać/sam/sama/tak",
  bleeding: `stolec/kupa … czarn*/krew/krwią/krwi/smoła/smolist* | czarny/smolisty stolec`,
  vomitBlood: "wymiot*/zwymiot* … krwią/krew/krwi | krwią/krew … wymiot*/zwymiot* | wymiot*/zwymiot* … fusy",
  coughingBlood: "kaszl*/odkrztu*/plu* … krwi*/krew | chusteczk*/chustk* … krew/krwi/krwią | krew … chusteczk*/chustk*",
  thinners: "przeciwzakrzepow*/rozrzedzając*/warfaryn*/warfin/acenokumarol*/sintrom/eliquis/xarelto/pradaxa/lixiana/apiksaban*/rywaroksaban*/klopidogrel* | rozrzedzeni*",
  clot: "chyba/podejrzewam/myślę … zakrzep*/zator*/skrzep*",
  soreLeg: "noga/nogi/nogę/łydka/łydki/łydkę … boli/bolą/spuch*/opuch*/czerwon*/gorąc* | boli/bolą/spuch*/opuch* … noga/nogi/nogę/łydka/łydki/łydkę",
  leg: `łydka/łydce/łydkę … spuch*/opuch*/czerwon*/gorąc*/tward* | spuch*/opuch*/czerwon* … łydk* | wczoraj … boli … łydka | jedna/jedną noga/nogę … spuch*/opuch*/grubsz* | noga … spuch*/opuch* … boli/czerwon*/gorąc* | noga/nogę … czerwon* … tward*/boli/gorąc* | noga … jak balon/bania | pod kolanem … spuch*/opuch*`,
  throbs: "skurcz*/pulsuje … łydk*/łydce/nog* | łyd*/nog* … skurcz*/pulsuje",
  hotJoint: "biodro … spuch*/opuch* … gorąc*/czerwon* | biodro … gorąc*/czerwon* … spuch*/opuch*",
  swollenJoint: "kolano/biodro … spuch*/opuch*/czerwone/zaczerwien*/gorące",
  woundIs: "rana/ranie/rany/ranę/blizna/szwy/szwów/opatrunek/opatrunku/blizny/bliznę/nacięcie/nacięcia/cięcie",
  numbFoot: "nie … czuję/czuje … stopy/stóp/nogi/palców | stopa/stopy/stopę/palce … zdrętwia*/drętw* | zdrętwia*/drętw* … stopa/stopy/stopę/palce | nie … ruszyć/ruszać/ruszam/rusza/podnieść … stopą/stopy/stopę",
  wound: "@woundIs … płyn/sączy/cieknie/ropa/ropieje/otworzył*/otwart*/krwawi/śmierdzi/rozesz*/zakażon*/zakaził* | rozesz* … szwy/rana | cieknie ropa | @woundIs … gorące/śmierdząc* | sączy/cieknie … śmierdząc* | leci/wypływa/wychodzi/wycieka/sączy … ropa | ropa … leci/wypływa/wychodzi/wycieka/z | zropia* | @woundIs … żółt* | puściły/pękły/pękł szwy/szew",
  staysNumb: "noga/nogi/nogę/nóg/stopa/stopy … nadal/wciąż/dalej/znowu/znów/ciągle … drętw*/zdrętw*/słab*/bezwładn*/odrętw* | nadal/wciąż/dalej/znowu/znów/ciągle … drętw*/zdrętw*/bezwładn*/odrętw* … noga/nogi/nogę/stopa/stopę | nie … czuję/czuje … nogi/nóg/stopy/stóp | @cant … ruszyć/ruszać/poruszyć/poruszać … nogą/nogami/stopą",
  injection: "zastrzyk*/znieczuleni*/blokad*/zewnątrzopon*/podpajęczyn*",
  notWornOff: "znieczulenie/blokada/zastrzyk … nie … zeszło/schodzi/zeszła/puściło/puściła/puszcza/ustąpiło/ustąpiła/minęło/mija | znieczulenie/blokada … nadal/wciąż/ciągle … działa/trzyma",
  shivering: `
    nie … przestać się/~ trząść/dygotać/drżeć | nie przestaję/przestaje się trząść/dygotać/drżeć | dreszcze … nie mijają/ustają/przechodzą/ustępują | trzęsę/trzęsie się bez przerwy
    bardzo wysoka/wysoką/niska/niską gorączka/gorączkę/temperatura/temperaturę | gorączk*/temperatur* … bardzo wysoka/niska | gorączk*/temperatur* … 40/41/34/35 | 40/41 … gorączki`,
  feverish: "gorączk*/temperatur*",
  chilled: "trzęs*/trząś*/dreszcze/dreszczy/dygocz*/dygot*/telep*/lodowat*/przemarzn* | @cant … rozgrzać/ogrzać/zagrzać",
  fever: "gorączk*/dreszcze | temperatur* … 38/39/40 | ma/mam temperaturę | 38/39/40 stopni/1/2/3/4/5/6/7/8/9",
  worse: "pogarsza/pogorszył*/nasila | coraz bardziej/mocniej/gorzej/większ*/silniejsz*/gorszy",
  badHip: "biodr* … okropn*/straszn*/strasznie/potworn*/potwornie | okropn*/straszn*/strasznie/potworn*/potwornie … biodr*",
  cantPee: "@cant … sikać/wysikać/siku/moczu | nie oddaje/oddał* … moczu | nie sikał* | ani kropli",
  knee: "kolan*",
  locks: "kolano … zablokowa*/blokuje/zacięło/ucieka/uciekło | zablokowa* … kolano",
  cantMove: "@cant … zgiąć/zginać/wyprostować/ruszyć/ruszać/poruszyć",
  badKnee: "kolan* … okropn*/straszn*/strasznie/potworn*/potwornie/zniekształcone | okropn*/straszn*/strasznie/potworn*/potwornie … kolan*",
  unsure: "nie wiem … 999/112/pogotowie/karetkę/karetki | czy … dzwonić/zadzwonić/wezwać … 999/112/pogotowie/karetkę",
};
const names = {
  ambulance: "potrzebna karetka", numbLeg: "noga, która po zastrzyku pozostaje zdrętwiała lub słaba", numbFoot: "brak czucia w stopie lub nodze po operacji", vomitBlood: "wymioty z krwią", shivering: "dreszcze, które nie mijają, albo bardzo wysoka lub bardzo niska temperatura",
  notWoken: "ktoś, kogo nie można obudzić", noBreath: "ktoś, kto nie oddycha", chest: "ból w klatce piersiowej", breath: "trudności z oddychaniem", attack: "udar lub zawał", throat: "spuchnięte usta, język lub gardło",
  confusion: "splątanie lub niewyraźna mowa", faint: "omdlenie", colour: "sina, szara lub blada skóra albo usta", rash: "plamy, które nie bledną pod naciskiem",
  heart: "bardzo szybkie bicie serca", overdose: "przedawkowanie", pouring: "silne krwawienie lub takie, które nie ustaje", hipOut: "biodro, które mogło wyskoczyć", fall: "groźny upadek", die: "chęć śmierci", harm: "myśl o zrobieniu sobie krzywdy",
  despair: "poczucie, że nie da się dłużej", legAfterFall: "noga, na której nie da się stanąć po upadku", legTurned: "noga, która nagle wygląda na krótszą, wygiętą lub skręconą", hipCantStand: "biodro, na którym nagle nie da się stanąć",
  wrong: "coś poważnego", headOnThinners: "uderzenie w głowę przy lekach na rozrzedzenie krwi", bleeding: "krwawienie, które ktoś musi obejrzeć", coughingBlood: "kaszel z krwią", clot: "możliwy zakrzep",
  leg: "spuchnięta lub obolała noga", wound: "rana, która się sączy lub otwiera", hotJoint: "gorący, spuchnięty staw", chills: "gorączka z dreszczami", fever: "gorączka po operacji", newHipPain: "nagły, bardzo silny ból w nowym biodrze", suddenPain: "nagły, bardzo silny ból biodra",
  worse: "ból lub obrzęk, który po operacji się nasila", cantPee: "niemożność oddania moczu", knee: "kolano, które się blokuje lub nie trzyma", hurtInFall: "upadek po operacji", unsure: "niepewność, czy dzwonić pod 999",
  legCantStand: "noga, na której nagle nie da się stanąć", // not read yet
};
const say = {
  start: "Wspomniany objaw: {sign}. Jeśli to dzieje się teraz,",
  999: "proszę zadzwonić pod 999.", "999 or A&E": "proszę zadzwonić pod 999 lub jechać na ostry dyżur (A&E). Proszę nie siadać za kierownicą.",
  111: "proszę zadzwonić pod 111, w dzień lub w nocy. Przy bardzo złym samopoczuciu proszę zadzwonić pod 999.", "111 or GP": "proszę poprosić o pilną wizytę u lekarza (GP) lub zadzwonić pod 111. Przy bardzo złym samopoczuciu proszę zadzwonić pod 999.",
  overdose: "proszę zadzwonić pod 999 lub jechać na ostry dyżur (A&E). Proszę nie siadać za kierownicą. Przy dobrym samopoczuciu, jeśli chodzi tylko o radę, proszę zadzwonić pod 111.",
  suddenPain: "proszę zadzwonić pod 999 lub jechać na ostry dyżur (A&E), jeśli to nowe biodro. Jeśli nie, proszę poprosić o pilną wizytę u lekarza (GP) lub zadzwonić pod 111.",
  end: "Ta strona może poczekać. Poza Wielką Brytanią proszę zadzwonić pod własny numer alarmowy.",
  alone: "W wiadomości jest coś ważnego: {sign}. Proszę nie zostawać z tym bez pomocy. Jeśli coś może się stać teraz, proszę od razu zadzwonić pod 999. Można też zadzwonić do Samaritans, 116 123, bezpłatnie, w dzień i w nocy, albo pod 111 i wybrać opcję zdrowia psychicznego (mental health).",
  legCantStand: "proszę zadzwonić pod 999 lub jechać na ostry dyżur (A&E), jeśli to nowe biodro. Jeśli to kolano, proszę zadzwonić pod 111.", // not read yet
};
export default { words, names, say };
