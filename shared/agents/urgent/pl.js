// Signs that need help now, as people write them in Polish. See en.js.
import { PAST_YEARS } from "./years.js";

const words = {
  years: PAST_YEARS,
  homely: "płot/płotu/brama/bramka/drzwi/meble/kafelki/pranie/malow*/pomalow*/mięso/kot/kota/koty/pies/psa/psy/ptak*/kur/kury/kurczak*/krow*/koń/konie/ciast*/czekolad*/cukierk*/sałat*/zup*/ziemniak*/marchew*/dżem*/chleb*/deszcz*/pogod*/niebo/film*/aktor*/przycisk*/komputer*/drukark*/piec/piecyk/piekarnik*/lodówk*/rur*/kran*/farb*/kwiat*/roślin*/pelargoni*/róż/róże/piłk*/szach*/park/parku/autobus*/sok/soku/obiad/kolacj* | stronie internetowej",
  clothes: "sukienk*/spódnic*/szalik*/sweter/swetr*/kurtk*/płaszcz*/bluzk*/koszul*/czapk*/rękawiczk*/krawat*/poduszk*/torebk*/torebc*/torb*/tkanin*/zasłon*/drutach/włóczk*",
  lips: "warga/wargi/usta",
  who: "mamie/mężowi/męża/dziadkowi/dziadka/babci/babcię/ojcu/ojca/sąsiadowi/sąsiadce/teściowej/teściowi/tacie/tatę/żonie/mama/mamy/mamę/tata/tato/tatę/ojciec/matka/mąż/żona/żonę/babcia/dziadek/brat/siostra/partner/partnerka/teściowa/teść/sąsiad/sąsiadka/ona/on | córka/córkę/syn/syna/ciocia/ciotka/wujek/wuj/kuzyn/kuzynka/szwagier/szwagierka/zięć/synowa/koleżanka/kolega/przyjaciółka/znajoma/znajomy",
  pills: "tabletka/tabletkę/tabletce/leku/lek/lekarstw*/pigułka/pigułkę/pigułce/kapsułk*/kropli/krople/środków/listek/listki/prochów/prochy/oksykodon*/ibuprom*/ketonal*/tramal*/antybiotyk*/syrop*/tabletek/tabletki/leków/leki/proszków/proszki/pigułek/pigułki/przeciwbólowych/przeciwbólowe/paracetamolu/apapu/morfiny/kodeiny/tramadolu/nasennych/nasenne",
  stroke: "udar/udaru/zawał/zawału/wylew/wylewu",
  honest: "szczerze mówiąc | mówiąc szczerze | tak szczerze | szczerze | prawdę mówiąc | prawdę powiedziawszy | po prawdzie | jeśli/jak mam być szczera/szczery | będę szczera/szczery | uczciwie mówiąc",
  idioms: `
    przełknąć ceny/ceną/cenę/wiadomości/wiadomość/porażki/decyzji | spadł/spadło … z serca/piersi | farbuj*/farbował* … niebiesk*/sin*/szar* | piec/piecyk/samochód/telewizor/pralka … nie reaguje/działa | bohater*/aktor*/postać … @stroke | piersi/pierś/piersią z/od kurczaka/indyka/kaczki | piecz*/pali … piekarnik*/grillu/kominku/ogrodzie | odleciał* do/samolotem/z/na
    samolot*/ptak*/bocian*/żuraw* … odleciał*/odlatuj* | przycisk*/strona/komputer*/pilot/telefon*/winda/kot/kotka/domofon*/program … nie reaguje/odpowiada/rusza | zatkał* … rur*/zlew*/nos/wann*/uszy/odpływ | kot/kota/kotka/pies/wróbel … skacz*/skoczy*/wyskoczy* | film*/telewizj*/radiu/aktor* … mowa | mowa aktor*/w filmie/telewizji/radiu | połowa/połową/połowę ciała pracuje/odpoczywa/w/pod
    pracuje … połowa ciała | umieram/umiera/umrzeć/umrę/umarłabym/umarłbym z/ze/za/na/bez | zabija mnie | mnie zabija | serce … pęka/kraje | świeżego/świeże powietrza/powietrze | klat* schod* | zapiera/zaparło/zapierając* … dech | dech … zapiera/zaparło | dech w piersi/piersiach | żyć w/sam/sama/z/ze/bez/na/u/jak/blisko/daleko/dalej/normalnie/tutaj/tu/obok/tak/spokojnie/wygodnie
    tak/normalnie/spokojnie żyć | za sobą @stroke | @stroke … za sobą | ryzyko @stroke/że | boję/boi się @stroke/że | duszę/dusi się ze/z śmiechu/upału/gorąca | duszę się w biurze/robocie | @pills dziennie/codziennie/na/co/każdego | skaczę/skacze z radości | z całego serca | umrzeć/żyć niż … basen/pampers*/pieluch*/cewnik* | duszę/dusi się w domu/mieszkaniu/czterech | zapiera/zaparło dech w
    brak* tchu/powietrza … schod*/śmiechu | skończyć z tą/tymi/paleniem | serce się/mi kraje/ściska/pęka | kamień z serca | kamień spadł … serca | odbiera telefonu/telefonów`,
  quiet: `
    jak długo … spuchn*/opuchn*/ciepł*/gorąc*/czerwon* i spuchn*/opuchn*/ciepł*/gorąc*/czerwon* | jak długo … @joint … spuchn*/opuchn*/ciepł*/gorąc*/czerwon* i spuchn*/opuchn*/ciepł*/gorąc*/czerwon*
    zapach gumy/lawendy/mydła/apteki/nowości/kremu/plastiku | nie mogę/może … długo/daleko/dobrze/bez … chodzić/stać/iść | nie mogę/może … chodzić/stać … długo/daleko/bez | wstać/się z/ze … krzesła/fotela/łóżka/kanapy | odpowiada na/mi/za
    traci/straci/stracę … krwi | badani*/pobra*/oddać/oddał* … krwi | będę/będzie/mogę/może … krwawić | kiedy … dzwonić/zadzwonić/wezwać … 999/112/pogotowie/karetkę | krwi podczas/przy operacji/operacją/zabiegu | krwi w czasie/trakcie
    karetka … do domu | kiedy … wezwać/dzwonić/zadzwonić | co to jest | kiedy/gdy/jak/jeśli … na podłodze/ziemi | kiedy trzeba/należy/mam/powinnam/powinienem | widok/widoku/widzę … krew/krwi | mdleję/zemdleję … widok/widoku/widzę … krew/krwi
    budzi/budzić się z/w/o/co | obudzić się z/w/o/po | się obudzić z/w/o/po | z narkozy | boję … obudz* | obudz* … podczas/trakcie/czasie | umiera … móc/opiek* | tekst/litery/napis/napisy/przycisk/przyciski/linia/linie … blad*/szar*/nieb*/sin* | prawie/mało zemdl* | mało nie/co zemdl* | jak piec/piecu`,
  no: "nie/bez/nigdy/ani/żadnego/żadnej",
  turn: "ale/i/bo/teraz/kiedy/gdy",
  goesOn: "bo/kiedy/gdy/że/czy/jeśli",
  between: "mam/ma/miałam/miałem/miał/miała/mieć/mnie/mi/mu/jej/go/już/żadnego/żadnych/żadnej/żadnym/bólu/w/we/na/z/ze/moja/moje/mój/jego/jest/są/było/była/był/czuję/czuje/silnego/silnych/też/teraz/nigdy/chcę/chce/być/chciałabym/chciałbym/się/to/wcale/bardzo/problemów/kłopotów/ani/lub/albo",
  or: "ani/lub/albo",
  wonders: "wiem/wie/czy/dlaczego/czemu/rozumiem/pewna/pewien/pojęcia/jak",
  instead: "tylko/mam/ma/czuję/czuje/jest/boli",
  never: "nigdy",
  likeThis: "tak/taki/takie/taka/takiego/takiej/takich",
  longAgo: "lat*/rok temu | zeszłym/ubiegłym/zeszłego/ubiegłego roku/lata | zeszłej/ubiegłej zimy/wiosny/jesieni | w @years | jako dziecko | kiedyś/dawno | od dziecka/dzieciństwa/zawsze",
  past: "@longAgo | urodził* | od urodzenia | kiedy/gdy/jak … lat*/rok temu | kiedy/gdy … w @years | raz zemdlał* | kiedyś zemdlał* | raz jak/kiedy/gdy",
  lately: "zeszłym/ubiegłym miesiącu | miesi* temu",
  dated: "operacj*/operowan*/zabieg*/endoprotez* | nowe kolano/biodro | nowym kolanem/biodrem | wymieni*/wstawi*",
  asks: "ile osób/ludzi | jak często | ryzyko | boję/boi się | odsetek/procent/liczba/dane/statystyk*/częstość/ilu/ile/przypadków | czy to normalne",
  howTo: "zapobiec/uniknąć/zapobiegać | ludzie/osoby/pacjenci którzy/które",
  maybe: "czy/jeśli/jeżeli/gdyby | czym/jak/skąd … poznać/wiadomo/rozpoznać",
  cant: "nie umiem/umie/daję/daje/idzie/udaje/mogą/możemy | nie da się | nie ma siły/jak | nie mam siły/jak | niezdoln* do | ledwo/ledwie może/mogę | nie mogę/może/mogłam/mogłem/potrafię/potrafi | nie jestem/jest w stanie",
  atOnce: "nagły/nagła/gwałtownie | przed/od chwilą/chwili/godziną/godziny | czuł* się dobrze | nagle/naraz/znienacka/raptem/raptownie | od … minut/minuty/godziny/godzin/kwadransa | … minut/godzinę/godziny/chwilę/chwilą temu | w jednej chwili | ni stąd | właśnie teraz | w kilka minut",
  onset: "@atOnce | od rana/wczoraj/dzisiaj/dziś/nocy/przedwczoraj/południa/północy/poniedziałku/wtorku/środy/czwartku/piątku/soboty/niedzieli/śniadania/obiadu/kolacji/doby/wieczora | od wczoraj* wieczora/rana | po przebudzeniu/śniadaniu/obiedzie | dziś/dzisiaj rano/wieczorem/południu | odkąd/kiedy … wstał*/obudził*/schylił*/usiadł*/obrócił* | po kąpieli/prysznicu/drzemce/spacerze",
  sudden: "@onset | dziś/dzisiaj/wczoraj | w nocy",
  woke: "obudził*/przebudził*/budzę",
  usual: "zawsze/często/czasem/czasami/zwykle/zazwyczaj/codziennie | każdego dnia/ranka/wieczoru | każdej nocy | od … lat/miesięcy | od dziecka/dzieciństwa/urodzenia | przy wchodzeniu | z natury",
  operated: "dzień/dni/tydzień/tygodnie/tygodni po operacji/zabiegu/endoprotezie | od operacji/zabiegu | operacj* … temu/wczoraj | mia* operację | endoprotezie … ból | ze szpitala | nowe/nowym biodro/biodrze/kolano/kolanie | wstawi*/wymieni*/wszczepi* … biodro/kolano/protezę/endoprotezę | operacj* … była/miała | operowan* … temu | noga/nogę/nodze/nogi/noge/stopa/strona/stronie/stronę/kolano/kolana operowan*/zoperowan* | operowan*/zoperowan* noga/nogę/nodze/nogi/noge/stopa/stopę/strona/stronie/stronę/kolano/kolana/kolanie/biodro/biodrze | nog*/nodze po kolanie/operacji/protezie | po biodrze/endoprotezie",
  after: "po endoprotezie | po operacji/zabiegu/operacjach", others: "ilu/ile | jaki/jaka/jakie/jak … procent/odsetek/szanse/część/prawdopodobieństwo/nadzieja/wygląda | inni/innych/innym/inne/ludzie/ludzi/ludziom/osób/osoby/pacjenci/większość/większości | jak jest/to/się | czy będę/będzie/można/ktoś/się/śpi | czy to się/możliwe/prawdopodobne/wróci | czy jest lepiej/możliwe | czego … spodziewać/oczekiwać | co … mówią/opowiadają | wyniki/doświadczenia/statystyki/szanse/nadzieja | zwykle/zazwyczaj/skuteczność/warto/daje/dało | ktoś w", mine: "moj*/mój/jej/jego/mamy/taty operacj*/zabieg*/now*/biodr*/endoprotez* | mia*/temu/ból/wczoraj/od/szpitala/wstawi*/wymieni*/wszczepi*",
  dementia: "demencj*/alzheimer*",

  noBreath: `nie oddycha | przestał* oddychać | nie ma tętna/pulsu/oddechu | nie czuję/wyczuwam … tętna/pulsu | bez tętna/pulsu/oddechu | serce … stanęło/zatrzymało | stanęło serce | zatrzymanie akcji/krążenia/oddechu | masaż serca`,
  badBreath: "oddycha dobrze/normalnie/prawidłowo/spokojnie/głęboko/równo/swobodnie/zbyt/za/tak/najlepiej/bardzo/łatwo/lekko",
  chest: `
    ból/bólu/bóle/boli/bolało/ucisk/uciska/kłuci*/kłuje/gniecie/ścisk*/ciężar/obręcz/pali/piecze/rwie … klat*/piersi/piersiach/piersią/pierś | ból/bólu/boli … lewego/lewe/lewej/lewym/lewą/lewa ramienia/ramię/ręki/rękę/ręce/ręka/ramieniu | ból/bólu … ramienia/ramię/ręki/rękę … szczęk*/żuchw* | ból/bólu … szczęk*/żuchw* … ramienia/ramię/ręki/rękę
    ból/bole/boli/kłuje/kłucie/ucisk/uciska/ściska/ścisk/gniecie/piecze/pali/ciężar/kamień/słoń/obręcz/rozrywa … klatce/klatkę/klatka/piersi/piersiach/mostk*/sercu/serce/serca | klatce/klatkę/klatka/piersi/piersiach/mostk* … ból/boli/kłuje/ucisk/uciska/ściska/gniecie/piecze/pali/ciężar | serce/sercu … boli/kłuje/ból/ucisk`,
  upperBack: "ból/boli … łopatk* | ból/boli … górnej części pleców",
  breath: `
    @cant … złapać/zaczerpnąć/łapać … tchu/oddechu/powietrza | trudno/ciężko … oddychać/oddycha | oddycha/oddycham … szybko/ciężko/płytko | szybko/ciężko/płytko oddycha/oddycham | nie oddycha dobrze/normalnie/prawidłowo | źle oddycha | łapię/łapie … oddech | duszę/dusi się kiedy/gdy/jak/leżąc/nocą | duszę/dusi się w nocy
    @cant … oddychać/oddychac/dychać/wydychać/tchu/oddech/oddechu/powietrza | nagle … zabrakło/brakuje tchu/powietrza | brak*/zabrakło tlenu | sapie/sapię/charczy/rzęzi/dyszy/dyszę | krótki/płytki/świszczący oddech | zatkało … oddech/minut/dychać/całkiem | dusi/duszę się teraz/od | łapie/łapię … powietrze/powietrza | oddycha/oddycham … ledwo/trudem/świszcz*
    ledwo/ledwie/trudem … oddycha/oddycham/dycha | odddychac`,
  outOfBreath: "@veryBreathless | zadyszk*/zdyszan*/zasapan* | bez tchu",
  wasBreathless: "@outOfBreath | brakowało/zabrakło … tchu/powietrza/oddechu | zadyszek/zadyszce | dusiłam/dusiłem/dusił/dusiła się",
  hadToStop: "musiałam/musiałem/musiał/musiała … usiąść/zatrzymać/odpocząć/odpoczywać/położyć/przystanąć/stanąć/przytrzymać | usiadłam/usiadłem/usiadł/usiadła | nie dałam/dałem/dał/dała rady | nie mogłam/mogłem/mógł/mogła iść/wejść/dalej | bez tchu/oddechu … musiałam/musiałem/musiał/musiała … usiąść/zatrzymać/odpocząć/położyć/przystanąć",
  veryBreathless: "brak/brakuje … tchu/powietrza | duszność/duszności | duszę/dusi się",
  effort: "schod*/schodach/górkę/wchodz*/wspin*/chodz*/idę/spacer*/bieg*/tańcz*/wysił*/rower*/ćwicz*/ogród*/ogrod*/zakup*/sprząta*/upał*/górami | pod górę | w górach | palenie/palić/palę",
  attack: `
    chyba/właśnie/wygląda/podejrzewam … @stroke | to może być … @stroke | ma/mam @stroke | dostał*/dostaję/dostaje @stroke | miał* @stroke dziś/dzisiaj/wczoraj/rano | dziś/dzisiaj/wczoraj/właśnie/rano … miał* @stroke | czy to/jest @stroke | to/to jest @stroke | objawy @stroke | coś z sercem … źle | sercem … bardzo źle`,
  face: "buzi*/kącik* … krzyw*/wykrzyw*/opad*/opuszcz* | krzyw*/wykrzyw*/opad* … usta/ust/twarz/buzi*/kącik* | usta/twarz*/buzia/buzię/buzi/kącik/warga … wykrzyw*/krzyw*/opad*/opuszcz*/bezwładn*/zwisa*/sparaliż*/skrzyw*/ścierpł* | wykrzyw*/skrzyw*/opad*/sparaliż* … twarz*/usta/buzi*/kącik | pół/połowa/połowę/strona/połowy … twarzy/ciała/buzi | nie czuje/czuję … twarzy/twarz/połowy | nie rusza … twarzy",
  limp: `
    nie … podnieść/unieść/ruszyć/poruszyć/ruszać/ruszam/rusza/czuję/czuje … ręki/ręką/rękę/ramienia/ramieniem/strony | ręka/ręki/ręce/rękę/ramię/strona … zdrętwia*/drętw*/bezwład*/słab*/sparaliżowan*/sił* | zdrętwia*/drętw*/bezwład*/sparaliżowan* … ręka/ręki/rękę/ramię/strona | się wysłowić | nie … znaleźć/znajduję/znajduje … słów/słowa | nic nie widzę/widzi | stracił* wzrok
    nie widzę/widzi na jedno/lewe/prawe | nie widzę/widzi jednym/lewym/prawym | ręk*/ręc*/dłoń/dłoni/ramię … bezwład*/opad*/zwisa*/niewładn*/leci/wisi/słab*/martw* | nie … podnieść/podnosi/unieść/unosi/rusza/ruszyć/czuje/słucha … ręk*/dłoni/dłonią/ramienia | nie … siły/władzy/czucia … ręk*/ręce/dłoni | ręk*/ręc*/dłoń/dłoni … nie … rusza/podnieść/podnosi/słucha/działa/czuje
    nie … widzi/widzę … oko/okiem/nic | widzi/widzę … podwójnie/niewyraźnie/mgłę | miesza/plącze … słowa`,
  throat: "gardło … zamyka | zaciska/zamyka … gardło | warg*/język*/gardł*/usta … puch*/spuch*/opuch*/nabrzmia*/balon*/ogromn*/ścisk*/zaciska*/ściśnięt* | puch*/spuch*/opuch*/napuch* … warg*/język*/gardł*/gardle/usta | @cant/trudno/ciężko … przełknąć/przełykać/połykać",
  puffedFace: "twarz/buzia/oczy/oko/powiek*/policzk*/szyja/szyję … puch*/spuch*/opuch*/napuch*/balon* | puch*/spuch*/opuch*/napuch* … twarz/buzia/oczy/powiek*/policzk*/szyja",
  pill: "@pills | antybiotyk*/penicylin*/zastrzyk*/dawce/dawka/syrop*/szczepion*",
  slurred: "mówi … niewyraźnie | mowa … niewyraźn* | nie może mówić | bełkocz*/bełkot*/seplen* | mówi/mówię/mowa … niewyraźn*/bez sensu/dziwn*/pijan*/plącz*/niezrozumia* | miesza/plącze/myli … słowa/język | język … plącze",
  lost: "@cant … mówić/powiedzieć/wykrztusić/widzieć/znaleźć/wysłowić | miesza/plącze/myli/mieszają/plączą … słowa/język | słowa … plącz*/mieszaj*/sensu/bełkot* | widzi/widzę … podwójnie/mgłę/nic | nie … widzi/widzę … oko/okiem/oku | stracił* … mowę/wzrok/głos | tylko dźwięki | nie widzi/widzę",
  nonsense: "nie wie … gdzie/kim jest | mówi/gada bez sensu/ładu | nie poznaje/rozpoznaje mnie/nas/nikogo | gada/mówi/opowiada … bzdury/głupoty/sensu/rzeczy | bredzi",
  confused: "zdezorientowan*/splątan*/majaczy | mówi … dziwnie | dziwnie … mówi/gada",
  // somebody who can't be woken, and waking as an everyday matter or a fear of the anaesthetic
  cantWake: "nie budzi się | się nie budzi | @cant … obudzić/dobudzić/wybudzić | nie da/daje się … obudzić/dobudzić/wybudzić | nie można/możemy/umiem/potrafimy … obudzić/dobudzić/wybudzić | nikt nie … obudzić/wybudzić | próbuję/próbujemy/próbowałam/próbowałem … obudzić/dobudzić/wybudzić | nie reaguje | @who … nie odpowiada | przestał*/przestała … odpowiadać/reagować | nie otwiera oczu | nie … może się obudzić | nie wybudza się | się nie wybudza | nic … nie budzi | nie odpowiada … mówię/potrząsam/dotykam | się nie obudził*/wybudził* | nie obudził*/wybudził* się | trudno/ciężko … obudzić/dobudzić/wybudzić | ledwo/ledwie/prawie … obudzić/dobudzić/wybudzić | ledwo/ledwie się budzi | budzi się na sekundę/chwilę/moment | nie … odpowiada/reaguje/rusza/odzywa/daje/daj … ogóle/wcale/znaku/nic/wołam/szarpię/życia | w ogóle nie odpowiada/rusza | bez/daje znaku/oznak życia | nie umie/może … ocknąć/obudzić | nie … ocknął/ocknęł*/cuci/docucić/dobudzić | leży jak kłoda/martw* | urwał … film … nie | odleciał* … leży/nie/bez",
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
  faint: `
    zemdl*/mdlej* | ciemno przed | stracił*/traci przytomność | nieprzytomn* | osunął*/osunęł* | odleciał*/odpłynął*/odpłynęł*/zasłabł*/omdla* | urwał … film`,
  colour: "usta/warg*/twarz/palce … sin*/nieb*/szar*/blad* | sin*/nieb*/szar*/blad* usta/wargi/twarz/palce | skóra … szar*/blad* | bardzo/strasznie/cała/cały/taka/taki blada/blady/sina/siny | blada/blady jak | sin*/szar*/blad* na twarzy | zrobił* … sin*/niebiesk*/szar*/siny | sinieje/sinieją/zsiniał*",
  bruise: "zima/zimą/zimie/śnieg*/skarpet*/but*/łóżk*/kaloryfer*/siniak*/uderz*/stłucz*/jezior*/basen* | zimno na dworze | kiedy/gdy/jak … zimno | zimna/zimnej woda/wodzie/wody",
  limb: "noga/nogi/nogę/stopa/stopę/stopy/palce/palcach/łydka/kostka/udo",
  limbCold: "@limb … zimn*/lodowat*/lód/lod/zlodowac*/wyzięb*/chłodn* | zimn*/lodowat* … @limb",
  icy: "lodowat*/lód/lod/zlodowac*/zimn*",
  bloodless: "blad*/biał*/pobiel*/pobled*/zbled*/zbiel*/sin*/zsin*/niebiesk*/szar*/marmur*/kreda | zdrętw*/drętw*/bez czucia/tętna | nie … czuję/czuje/czucia/czucie | mrowi*/nieczuł* | krew … nie dochodzi/krąży",
  limbPale: "@limb … blad*/biał*/pobiel*/pobled*/zbled*/zbiel*/sin*/zsin*/niebiesk*/szar* | blad*/biał*/sin* … @limb",
  noFeeling: "zdrętw*/drętw*/nieczuł*/mrowi*/zimn*/lodowat* | nie … czuję/czuje/czucia | bez czucia/tętna",
  spots: "wysypka/plamy/plamki/kropki",
  pressed: "nacisk*/naciś*/szklank*/szkłem",
  flutter: "kołatan*/kołacze/palpitacj*",
  dizzy: "kręci … głowie | zawroty/zawrotów/zawrotami/słabo/spocon*/pocę/poci/niedobrze/mdlej*/zemdl*",
  heart: "serce … wali/szybko/oszalało/wariuje/galopuje/pędzi/szalone | wali … serce | szybko bije | tętno/puls … szybk*/wysok*/przyspieszon* | szybk*/wysok*/przyspieszon* tętno/puls",
  took: "wzięł*/wziął*/zażył*/łykn*/połkn*",
  many: "osiem/dziewięć/dziesięć/dwanaście/piętnaście/dwadzieścia/trzydzieści/czterdzieści/pięćdziesiąt/8/9/10/12/14/15/16/18/20/24/25/30/40/50",
  strongPill: "morfin*/oramorph/oksykodon*/oxycontin/tramal*/tramadol*/kodein*/fentanyl*/plaster/plastry/plastra/plastrów | @pills",
  gotIt: "wzięł*/wziął*/zażył*/połkn*/łykn*/nakleił*/przykleił*/podał*",
  doubled: "podwójn*/dwie/dwa/trzy/potrójn* | dwukrotnie | drugą/druga dawkę/dawka | więcej … niż",
  mistake: "pomyłk*/pomylił*/omyłk*/błąd/błędu/niechcący/nieuwag* | przez przypadek | bez zastanowienia",
  drowsy: "senn*/ospał* | zasypia*/przysypia* | @cant … oczu | nie … zasnąć | bardzo/strasznie śpiąc*/spać | oczy … zamykają/kleją",
  overdose: `
    przedawkow* | @took … całe/całą/cały … opakowanie/pudełko/listek/blister/butelkę | połkn*/łykn* … całe/cały/całą … @pills/opakowanie/listek/pudełko/blister/fiolkę | @took … garść … @pills | połkn*/łykn* … wszystkie … @pills | @took … wszystkie … @pills … naraz/raz | @took … za/zbyt dużo/wiele … @pills | połkn*/łykn* … wszystko | śmierteln* dawk*
    ile … @pills … umrzeć/zabić/zabije/umrzeć/śmierteln* | opróżnił*/wyzerował* … listk*/opakowanie/fiolkę/@pills | opróżnił*/wyzerował* … pudełko/butelkę … @pills/syropu/leków
    połknął*/połknęł*/zażył*/wziął*/wzięł*/łyknął*/łyknęł*/nałykał*/najadł*/nabrał*/wypił* … garść/mnóstwo/kilkanaście/kilkadziesiąt/całe/cały/wszystkie/masę/opakowanie/pudełko/butelkę/buteleczkę/listek/listki/podwójn*/potrójn*/dwa/trzy … @pills/naraz/raz/dawkę/buteleczkę | nałykał*/najadł*/nafaszerował* … @pills | podwoił*/potroił* … dawkę/@pills
    wziął*/wzięł*/połkn*/zażył*/łykn* … za dużo/wiele … @pills | stracił* rachubę … @pills | dziesięć/piętnaście/dwadzieścia/trzydzieści … @pills … wziął*/wzięł*/naraz/zażył*/połknął*/połknęł* | wszystkie @pills … naraz/raz | wypił* pół/całą butelki/flakon @pills`,
  allPills: "wzięł*/wziął* wszystkie @pills | wzięł*/wziął* wszystkie moje/swoje @pills | wzięł*/wziął* je wszystkie",
  manyPills: "@took … @many @pills",
  overDays: "tym tygodniu/miesiącu | ciągu … tygodnia/miesiąca/dni/tygodni | w tygodniu | na tydzień/miesiąc | dziennie/tygodniowo/codziennie | przez … dni/tygodni/tydzień/miesiąc | każdego dnia",
  pouring: `
    krwawi* … strasznie/okropnie | bardzo/mocno/silnie/obficie/strasznie/okropnie krwawi* | leje/tryska/sika/chlusta … krew | wszędzie … krew/krwi | pełno krwi | krwotok* | przesiąk* … krwią | zalan*/cały/cała/całe … krwi/krwią | krwaw* … nie … przestać/przestaje/ustaje | nie … przestaje/przestaję krwawić
    @cant … zatamować/zatrzymać … krwi/krew/krwawienia/krwawienie | krew … nie … przestaje/ustaje/zatamować | nasiąk*/przemok* … krwią | wszystko we krwi | krew … leje/bucha/sika/tryska/cieknie/strumieni*/chlust*/płynie/poszła/zatrzymać/przestaje/kapie/wszędzie/ustaje | krwi … dużo/mnóstwo/litry/morze/kałuża | dużo/mnóstwo/litry/kałuża/morze … krwi
    krwaw* … mocno/bardzo/obficie/przestaje/zatrzymać/silnie/ustaje | opatrunek/bandaż/prześcieradło … przesiąk*/krwi/przemok*/przemoczon* | ręcznik/ręczniki … przesiąk*/krwi | wykrwawi*`,
  blood: "krwaw*/krew/krwi",
  nonstop: "nie … przestaje/przestać/ustaje | @cant … zatamować/zatrzymać/powstrzymać",
  fall: "upadek/potkn* | orła/wyłożył* | leżymy … podłodze/ziemi | upadł*/upadk*/przewróc*/obalił*/wywróc*/wywalił*/poślizg*/spadł*/zleciał*/runą*/runęł*/zjechał*/sturlał*/grzmotn*/gruchn*/padł/padła | leży/leżę … dole/podłodze/ziemi/korytarzu/schodach",
  cantGetUp: "leży … podłodze/ziemi | @cant … podnieść/wstać/pozbierać/dźwignąć | nie … wstaje/podnosi/wstanie/podniesie",
  cantStand: "@noWeight | @cant … stać/chodzić/iść/ruszyć/stanąć/oprzeć | od … @cant wstać | nie ustoję/ustoi | nie … staje/staję/stanie",
  opLeg: "operowan*/zoperowan* | nowa/nową/nowej noga/nogę/nogą/nodze | noga/nogę/nodze po operacji/biodrze/protezie | chora/chorą/chorej nogę/noga/nodze",
  noWeight: "@cant … obciążyć/obciążać | @cant … stanąć/oprzeć na/o … nodze/nogę/niej/stopie/stopę | nie … staje/staję/stanie na … nodze/nogę/niej/stopie/stopę | @cant … stanąć/postawić/oprzeć/przenieść/stawać … nog*/nodze/stop*/kolan*/ciężar*/niej | nie obciąż*/stan* … nog*/nodze/stopie/stopę/kolan* | nie … obciążyć/obciążę/obciąża/obciążam/obciążać … nog*/kolan*/biodr* | zero oparcia | noga/kolano/biodro … nie … trzyma/utrzymuje/niesie/wytrzymuje | noga/kolano … ugina/załamuje/ucieka/składa … stan*/staj*/postawi*/kroku | postawi*/stan*/staj* … noga/ugina/upadam/załamuje/wyję | ugina … z bólu | nogi … nie trzyma/utrzymuje/niesie",
  hurtHead: "uderzył*/stłukł*/rozbił*/boli … głow*/szyj*/kark*",
  story: "rentgen*/prześwietlen*",
  numb: "drętw*/zdrętw*/mrowi* | nie czuję/czuje … nogi/stopy",
  hip: "biodr*/endoprotez*/proteza",
  badPain: "bardzo/strasznie/okropnie/potwornie/mocno/koszmarnie … boli/bolą/rozbolał* | boli/bolą/rozbolał* … bardzo/strasznie/okropnie/potwornie/mocno/koszmarnie | okropny/straszny/potworny/silny/koszmarny/ogromny ból | ból … okropny/straszny/potworny/zniesienia/wytrzymania | wyje/krzyczy/płacze/jęczy/krzyczę/wyję … ból*/z bólu | bólu … nie … wytrzym*/zniesienia | skręca … bólu",
  hipOut: "biodro/proteza/endoproteza/staw/kość/główka/panewk* … wyskoczył*/wypadł*/przeskoczył*/wywalił*/zwichn*/wyszł*/wyszedł/poza/przesun* | wyskoczył*/wypadł*/przeskoczył*/wywalił*/zwichn* … biodro/staw/stawu/panewki/proteza/endoproteza",
  pop: "strzelił*/trzasn*/trzask/trzaskiem/chrupn*/chrupnięc*/chrup/pstrykn*/pyknęło/huk/trzasnął",
  odd: "wyleciał*/wyszł*/uciekł*/dziwnie | zablokowan*/przekrzywion*/krzyw*/sztywn*/wykręcon*",
  bent: "noga/nogę/kolano/stopa/kostka … wygięt*/zniekształcon*/krzyw* | wygięt*/zniekształcon*/krzyw* noga/nogę/nogą/kolano/stopa/stopę",
  injury: "uraz/urazie/wypadek/wypadku/kontuzj*/potrącił*",
  bentWrong: "kolano/noga/nogę/stopa … złą stronę | kolano/noga/stopa … odwrotnie",
  slightly: "trochę/troszkę/nieco/lekko/minimalnie",
  legTurned: "@shorter | @turned",
  shorter: "noga/nogę/stopa … krótsz*/skrócił*/skrócon*",
  turned: "noga/nogę/stopa … wykręcon*/wykrzywion*/zewnątrz/wewnątrz | noga/nogę/stopa/kulas … przekręcon*/przekrzywion*/obrócon*/skręcon*/krzyw*/bok/środka",
  cantMoveIt: "@cant … ruszyć/poruszyć/ruszać/poruszać … nogą/nią/biodrem/się | @cant … nią/nogą … ruszyć/poruszyć/ruszać/poruszać | nie … rusz*/poruszy*/zegnę/ruszam/ruszę … nogą/noga/biodrem | nogą/noga … nie … ruszę/ruszam/rusza/ruszyć",
  dying: "chyba/ja umieram | czuję że umieram | @who umiera | @who mi/nam/właśnie/chyba umiera | umiera mi/nam/@who/moja/mój | umieram pomocy/ratunku",
  ambulance: `
    potrzebuję/potrzebujemy/potrzebuje/potrzebna karetki/karetka/pogotowia | przyślijcie/przyślij/przysłać/wyślijcie/wysłać/wezwijcie/wezwij … karetkę/pogotowie | proszę … karetkę/pogotowie | możecie/może/mógłby/mogłaby … wezwać … karetkę/pogotowie
    zadzwońcie/dzwońcie … 999/112/pogotowie | karetkę/karetka szybko/natychmiast/proszę/pilnie | to nagły wypadek | to nagły przypadek`,
  badlyWrong: "coś … nie tak | coś … złego/poważnego | czuje się bardzo źle | jest … bardzo źle",
  unwell: "źle/słabo/niedobrze/mdłości/zawroty/wymiot*",
  wish: "chcę/chce/chciałabym/chciałbym/chciałam/chciałem",
  die: `
    @wish umrzeć | @wish po prostu/tylko/już umrzeć | mam ochotę umrzeć | wolę/wolałabym/wolałbym … umrzeć/umarł*/zdechnąć | wolę/wolałabym/wolałbym nie żyć | nie chcę/chce żyć | nie chcę/chce dłużej/więcej żyć | nie chce mi się żyć | nie chce mi się już żyć | samobój* | rzucić/rzucę/położyć się pod
    się rzucić/rzucę/położyć pod … pociąg/samochód/auto/tramwaj/tir/metro/ciężarówkę | skoczyć/skoczę/wskoczyć pod … pociąg/samochód/auto/tramwaj/tir/metro/ciężarówkę | skończyć/skończę z/ze sobą | ze sobą skończyć/skończę | skończyć/skończę z życiem/wszystkim | skończyć/skończę z tym/swoim wszystkim/życiem | odebrać/odbiorę/odbierze … życie | odebrani* sobie życia | targn* się na … życie
    lepiej … umrzeć/umarł* | lepiej nie żyć | nie … po/sens/sensu … żyć/życia/~ | po co … żyć/~ | zmęczon* życiem | mam … dość życia | skoczę/skoczy/skoczyć/wyskoczę/wyskoczy/wyskoczyć/rzucę/rzuci/rzucić … balkonu/okna/okno/mostu/dachu | nie chcę tu już być | nie chcę już tu być | list pożegnalny | dziś/dzisiaj/jutro/wieczorem/nocy … tym/wszystkim skończę | skończyć ze życiem/z
    skończę ze z | kończę ze sobą/z życiem | zabić/zabiję/zabije/powiesić/powieszę/zastrzelić/otruć się | się zabić/zabiję/zabije/powiesić/powieszę/zabiję | sobie życie odebrać/odbiorę | skoczyć/skoczę/skoczy/rzucić/rzucę/rzuci … pociąg | nie chcę/chce już żyć/być | chciałabym/chciałbym/chcę/chce … nie obudzić/zasnąć na zawsze
    przerwać/zakończyć … na zawsze/życie | chcę/chce umrzeć | targnąć/targnie | nie dożyję/dożyje/doczekam jutra/rana`,
  noWaking: "zasnąć i … nie obudzić | już się nie obudzić | się już/więcej nie obudzić | się nie obudzić już/więcej | nigdy się nie obudzić",
  noPoint: "nie widzę/widzi/widziałam/widziałem … sensu | nic … nie ma … sensu | wszystko … nie ma … sensu | po co mam żyć/wstawać/dalej | po co dalej/wstawać/żyć | nie ma sensu żyć/wstawać",
  ofWhat: "sensu … w/we tych/tym/tej/kolejnym/kolejnej/kolejnych/następn*/now*/ćwiczeni* | sensu ćwicz*/iść/czekać/brać/robić/oper*/chodzić/jechać | wcześnie/kolejce/kolejki | dalej brać/ćwicz*/chodzić/czekać/robić/jeść/na",
  wantsNoWaking: "nie chcę/chciałabym/chciałbym się już/nigdy/więcej obudzić | nie chcę/chciałabym/chciałbym się już nigdy/więcej obudzić | nie chcę/chciałabym/chciałbym już nigdy/więcej się obudzić | nie chcę/chciałabym/chciałbym już/nigdy/więcej się obudzić",
  anaesthetic: "narkoz*/operacj*/zabieg*/znieczuleni*",
  wakeWith: "obudzić/budzić się z/w/o/po/podczas | obudzić z/w/o/po/podczas",
  harm: `
    okalecz*/samookalecz* | pociął*/pocięł*/ciął*/cięł*/zranił* … specjalnie/celowo | specjalnie/celowo … pociął*/pocięł*/zranił* | tnę się | się pociąć/ciąć/potnę/tnę | pociąć/ciąć/potnę się | podciąć/podetnę … żyły | żyletk* … ręk*/ręc*/nadgarst*`,
  hurtsSelf: "robię/robi/zrobić/zrobię/robić sobie … krzywdę | sobie zrobić/zrobię/robię/robić krzywdę | krzywdę sobie … zrobić/robię/robić | coś sobie zrobić/zrobię | zrobić/zrobię sobie coś | zrobić/zrobię coś sobie | ranić/ranię się | pociąć/potnę/okaleczyć się/sobie/żyły/ręce | podciąć … żyły",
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
  soreLeg: "noga/nogi/nogę/łydka/łydki/łydkę … boli/bolą/spuch*/opuch*/czerwon*/gorąc* | boli/bolą/spuch*/opuch* … noga/nogi/nogę/łydka/łydki/łydkę | łydk*/noga/nogi … pulsuj*/rwie/piecze/pali/tward*",
  leg: `łydce … spuch*/opuch*/czerwon*/gorąc*/tward* | spuch*/opuch*/czerwon* … łydk* | wczoraj … boli … łydka | jedna/jedną noga/nogę … spuch*/opuch*/grubsz* | noga … spuch*/opuch* … boli | noga/nogę … czerwon* … tward*/boli/gorąc* | noga … jak balon/bania | pod kolanem … spuch*/opuch* | łydk*/@backOfLeg … spuch*/opuch*/obrzęk*/puchn*/gorąc*/czerwon*/tward*/nabrzmia*/pali/rwie/purpur* | obrzęk/opuchlizna/spuch*/opuch* … łydce/łydka/łydki/łydkę | noga/nogi/nogę … spuch*/opuch*/nabrzmia*/puchnie … gorąc*/czerwon*/purpur*/pulsuje/dwa/sin* | noga … dwa razy większ*/grubsz*/taka/szersz*/tak | podudzi* … spuch*/opuch*/czerwon*/ciepł*/gorąc* | lewa/prawa/lewą/prawą/operowana noga/nogę … spuch*/opuch*/puchnie | spuch*/opuch*/puchnie … lewa/prawa/lewą/prawą noga/nogę`,
  isOver: "już nie spuch*/boli | zeszło/zeszła/minęł*/przeszł*/zagoi*/wyzdrowia* | już normaln*",
  notClot: "rower*/bieg*/siłown*/sport*/piłk*/spodni*/zawsze/wieczorami/lato/latem/upał*/obie/nogach/łydki/skurcze | czerwone ślady/odciski/pręgi/paski/smugi",
  oneSide: "druga nie/jest/normalna | tylko jedna/lewa/prawa | niż druga/drugą | jedna noga | od drugiej",
  sore: "ból/boli/bolesn*/bolą/bólu/rwie/pulsuj*/kłuje/skurcz*/bolący",
  red: "czerwon*/zaczerwien*/purpur*/sina/sine/siny/fiolet*/zaognion*",
  warm: "gorąc*/ciepł*/pali/parzy/rozpalon*/piecze/zaognion*",
  big: "spuch*/opuch*/obrzęk*/puchn*/nabrzmia*/grub*/tward*/ogromn*/balon/napięt*/obrzmia*",
  aLeg: "noga/nogi/nogę/nodze/stopa/stopę/kostk*/łydk*/udo/uda",
  calf: "łydk*/łydce/łydek/goleń/goleni | @backOfLeg",
  joint: "kolan*/biodr*/proteza/endoproteza",
  backOfLeg: "tył/tyłu/tylu nogi | z tyłu/tylu łydki | poniżej/pod kolana/kolanem",
  bigLeg: "noga … spuch*/opuch*",
  throbs: "skurcz*/pulsuje … łydk*/łydce/nog* | łyd*/nog* … skurcz*/pulsuje",
  hotJoint: "biodro … spuch*/opuch* … gorąc*/czerwon* | biodro … gorąc*/czerwon* … spuch*/opuch*",
  swollenJoint: "kolano/biodro … opuch*/czerwone/zaczerwien*/gorące | kolano/biodro … spuch*/balon/rozpalon*/puchnie",
  hadIt: "@operated | @after | endoprotez*/protez*/implant*/alloplasty*/endoplasty* | po wymianie/zabiegu/operacji/wstawieniu/założeniu | miał*/mial* … operowan*/zabieg/operacj*/wymian*/wszczepion*/wymienion*/wymienian* | wymienili/wymienił/wymieniła/wymieniono | sztuczn*/now* biodro/kolano/staw/biodrem/kolanem/stawem | kolan*/biodr* … operowa*/wymieni* | operowa*/wymieni* … kolan*/biodr*/staw* | blizn*/szwy/szwu | mam wymienione",
  hotOrRed: "gorące/gorąca/gorący/gorąco/cieplejsz*/grzeje/pali/bordow*/purpurow*/ciepłe/ciepła/ciepły/ciepło/parzy/rozpalon*/rozgrzan*/czerwon*/czerwieni*/zaczerwien*/ocieplon*/piecze/ogień/ogniem/piec/pieca/płonie",
  puffed: "spuch*/opuch*/puchn*/puchł*/napuch*/rozpuch*/nabrzmia*/obrzęk*/obrzmia*/bania/balon/grub*/nalan*/większe",
  harmless: "ciepłe/ciepły/gorące/gorący dni/dzień | kiedy/gdy/jak jest ciepło/gorąco | upały/upał/lato/latem/kąpiel*/termofor/sauna/nadgarstek/łokieć/bark/kciuk*/palec/przedramię | zwykle pozostaje",
  justDone: "dni/tydzień/tygodni*/tyg temu … @dated | @dated … dni/tydzień/tygodni*/tyg temu | dni/tydzień/tygodni*/tyg po … @dated",
  cutItself: "rana/ranie/rany/ranę/blizna",
  planned: "nie była/był … operowana/operowany | przed operacją/zabiegiem/endoprotezą/wymianą | żadnej/zadnej operacji/protezy/endoprotezy | czeka* na wymian*/zabieg* | kolejk*/kolejce | zastanawia* … nad operacj*/zabieg*/endoprotez*/protez* | rozważa* operacj*/zabieg*/endoprotez* | namawia/zaleca/zalecił*/proponuje/proponował* … operacj*/zabieg*/endoprotez* | planowan* … operacj*/zabieg*/endoprotez* | jakie objawy | planuj* operacj*/zabieg*/endoprotez* | operacj*/zabieg kolana/biodra/mam/ma za/w | operacj*/zabieg za/będzie | będę/będzie miał*/operowan* | potrzebuj* operacj*/endoprotez*/protez* | warto/opłaca/sens/sensu … protez*/endoprotez*/operac*/wymien*/wstawi*/nowe | operac*/protez*/endoprotez* … sens/sensu | czas/moment/pora na … protez*/endoprotez*/operac*/wymian*/nowe | zużyt*/zużyw*/zwyrodni*/artroz*/gonartroz*/koksartroz*/chrząst* | chore kolano/biodro | trzeba/musi/musz* … wymieni*/operowa* | do wymiany | ile … czeka/czekania | czeka* na … termin*/skierowan*/operacj*/protez*/endoprotez* | nie … terminu | w tym/jej/jego/takim wieku | robią/robi/wstawiają … protez*/endoprotez* | tylko/nowa proteza | myśl* o operacj*/protez*/endoprotez*",
  legItself: "łydk*/łydce/łydek/podudzi*/goleń/goleni/udo/uda | cała/całą noga/nogę | lewa/lewą/prawa/prawą/druga/moja noga/nogę",
  mishap: "osa/osy/pszczoł*/użądli*/komar*/ugryz*/dna/dnę/dny/skręci*/zwichn*/upad*",
  hasOne: "mam/ma/mając endoprotez*/protez*/nowe/nowy/sztuczn*/wymienion* | biodro/kolano mam/ma operowan*/zrobion* | miał*/mial* … operacj*/wymian*/operowan*/wymienion*/wstawion*/wstawian*/endoprotez*/zabieg/sztuczn* | wstawili/wstawiono/wymienili/wymieniono/wszczepili/operowali | operowan*/wymienion* kolan*/biodr*/stron*/stawie/w | kolan*/biodr*/to operowan*/wymienion* | tygodni*/tyg/dni/miesiąc*/miesięcy/lat*/rok* po … operacj*/wymian*/endoprotez*/protez* | operacj*/wymian*/endoprotez*/protez*/zabieg* … temu | od … lat/roku/miesięcy/tygodni … endoprotez* | moje/jego/jej nowe kolano/biodro | pierwsze/pierwsza mam/kolano/biodro/proteza/w | po wymianie/protezie | blizn*/szwy | temu … endoprotez*/protez*/operacj* | proteza/endoproteza kolana/biodra jest/zrobiła/dziś … @hotOrRed/@puffed",
  settled: "@isOver | nic/nie jest spuch*/opuch* | nic spuch*/opuch* | to było | minęło/minelo/zniknęł*/zniknel* | już nic | teraz/już jest/wszystko dobrze/ok/super/idealnie/w | już dobrze",
  elsewhere: "nadgarst*/łokieć/łokcia/bark/barku/kciuk*/palec/palce/palca/palcu/palców/stopy/stóp/przedramię/ręce/dłoń/dłonie/dłoni/kostka/kostki/kostek/kostkę/twarz/oko/oczy/dziąsł*/gardło/policzek/szyja/nos/ząb/osa/pszczoł*/użądli*/ugryz*/kleszcz*/paluch*/palcem/kciukiem | lewa/prawa/moja ręka | ciasto",
  hotOrBig: "@hotOrRed | @puffed | ani/i/lub/nie/jest/ani/nic/bez",
  neither: "ani/nic/bez …,hotOrBig @puffed | ani/nic/bez …,hotOrBig @hotOrRed | nie jest/ma/są …,hotOrBig @puffed | nie jest/ma/są …,hotOrBig @hotOrRed",
  awhile: "jak długo … utrzymuje/bywa/trwa/jest | pierwsz* dni/tygodni*/tydzień/miesi* | na początku/poczatku | początkowo",
  hotSwollen: "@hotOrRed … @puffed | @puffed … @hotOrRed",
  // Redness that travels from a wound.
  streaks: "czerwone pręgi/smugi/linie/kreski … rany/ranie/rana/blizny/nogi/nodze/kolana/biodra | od rany … czerwone pręgi/smugi/linie/kreski | zaczerwienienie … rozszerza/rozchodzi/powiększa/rozprzestrzenia",
  woundIs: "rana/ranie/rany/ranę/szwy/szwów/opatrunek/opatrunku/blizny/bliznę/nacięcie/nacięcia | cięcie/cięcia/szew/szwu/szwach/szwami/ranka/rankę/blizną/bliźnie",
  numbFoot: "nie … czuję/czuje … stopy/stóp/nogi/palców | stopa/stopy/stopę/palce … zdrętwia*/drętw* | zdrętwia*/drętw* … stopa/stopy/stopę/palce | nie … ruszyć/ruszać/ruszam/rusza/podnieść … stopą/stopy/stopę",
  wound: "@woundIs … otwart*/krwawi/zakaził* | rozesz* … szwy/rana | cieknie ropa | @woundIs … gorące | sączy/cieknie … śmierdząc* | leci/wypływa/wychodzi/wycieka/sączy … ropa | ropa … leci/wypływa/wychodzi/wycieka/z | zropia* | puściły/pękły/pękł szwy/szew | @woundIs … ropie*/ropa/ropę/ropi/śmierdz*/zapach/cuchn*/sączy*/cieknie/wycieka*/płyn/otworzył*/rozesz*/rozlaz*/zainfekow*/zakażon*/żółt*/ziel*/wydziel* | ropa/płyn/wydzielina/smród … @woundIs | @woundIs … spuch* … piecze/pali/gorąc*",
  hot: "gorąc*/pali/piecze/parzy/rozpalon*",
  weeps: "ropie*/ropa/ropę/ropi/śmierdz*/cuchn*/zapach/sączy*/cieknie/wycieka*/otworzył*/rozesz*/płyn/smród/mokr*/wydzielin*/wydziel*/zakażon*",
  staysNumb: "noga/nogi/nogę/nóg/stopa/stopy … nadal/wciąż/dalej/znowu/znów/ciągle … drętw*/zdrętw*/słab*/bezwładn*/odrętw* | nadal/wciąż/dalej/znowu/znów/ciągle … drętw*/zdrętw*/bezwładn*/odrętw* … noga/nogi/nogę/stopa/stopę | nie … czuję/czuje … nogi/nóg/stopy/stóp | @cant … ruszyć/ruszać/poruszyć/poruszać … nogą/nogami/stopą",
  injection: "zastrzyk*/znieczuleni*/blokad*/zewnątrzopon*/podpajęczyn*",
  notWornOff: "znieczulenie/blokada/zastrzyk … nie … zeszło/schodzi/zeszła/puściło/puściła/puszcza/ustąpiło/ustąpiła/minęło/mija | znieczulenie/blokada … nadal/wciąż/ciągle … działa/trzyma",
  shivering: `
    nie … przestać się/~ trząść/dygotać/drżeć | nie przestaję/przestaje się trząść/dygotać/drżeć | dreszcze … nie mijają/ustają/przechodzą/ustępują | trzęsę/trzęsie się bez przerwy
    bardzo wysoka/wysoką/niska/niską gorączka/gorączkę/temperatura/temperaturę | gorączk*/temperatur* … bardzo wysoka/niska | gorączk*/temperatur* … 40/41/34/35 | 40/41 … gorączki | trzęsie/trzęsą/telepie … mną/zimna/cały/cała/nim/nią/całym | szczęka*/dzwoni* … zębami/zęby | dreszcze … silne/okropne/straszne/mocne | silne/okropne/straszne dreszcze`,
  feverish: "gorączk*/temperatur*",
  chilled: "trzęs*/trząś*/dreszcze/dreszczy/dygocz*/dygot*/telep*/lodowat*/przemarzn* | @cant … rozgrzać/ogrzać/zagrzać",
  fever: "temperatur* … 38/39/40 | ma/mam temperaturę | 38/39/40 stopni/1/2/3/4/5/6/7/8/9 | gorączk*/dreszcz*/rozpalon* | trzęsie/trzęsą … zimna/zimno",
  worse: "pogarsza/pogorszył*/nasila | coraz bardziej/mocniej/gorzej/większ*/silniejsz*/gorszy",
  badHip: "biodr* … okropn*/straszn*/strasznie/potworn*/potwornie | okropn*/straszn*/strasznie/potworn*/potwornie … biodr*",
  cantPee: "nie oddał* … moczu | nie sikał* | @cant … sikać/wysikać/siku/siusiu/oddać/zsikać/moczu/pęcherza/wypróżnić | nie … oddaje/oddawał/oddawała/oddaję/oddał/oddała/sika/sikam/sikał/sikała/siusia … moczu/siku/wczoraj/rana/od | nie … leci/kapie/idzie … kropla/kropli/mocz/moczu/siku | ani kropli/kropelki | zatrzymanie moczu | pęcherz … pęknie/peknie/pełny/twardy/rozsadza/pęka",
  cantGo: "@cant … iść/pójść toalety/ubikacji | zatkan*/zablokowan*",
  nothingComes: "nic … leci/idzie/wychodzi | nic nie leci/idzie | tylko … kropelk*/kropl*/krople",
  fullBladder: "pęcherz*/siku/sikać/sika/mocz*/moczu | brzuch/podbrzusze/podbrzusza … tward*/spuch*/wzdęt*/boli/napięt*/bolesn*",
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
  worse: "ból lub obrzęk, który po operacji się nasila", cantPee: "niemożność oddania moczu", knee: "kolano, które się blokuje lub nie trzyma", hurtInFall: "upadek po operacji", unsure: "niepewność, czy dzwonić pod numer 999",
  legCantStand: "noga, na której nagle nie da się stanąć",
  coldLeg: "noga lub stopa, która nagle robi się zimna, blada lub drętwa",
};
const say = {
  start: "Wspomniany objaw: {sign}. Jeśli to dzieje się teraz,",
  999: "proszę zadzwonić pod numer 999.", "999 or A&E": "proszę zadzwonić pod numer 999 lub jechać na ostry dyżur (A&E). Proszę nie siadać za kierownicą.",
  111: "proszę zadzwonić pod numer 111, w dzień lub w nocy. Przy bardzo złym samopoczuciu proszę zadzwonić pod numer 999.", "111 or GP": "proszę poprosić o pilną wizytę u lekarza (GP) lub zadzwonić pod numer 111. Przy bardzo złym samopoczuciu proszę zadzwonić pod numer 999.",
  overdose: "proszę zadzwonić pod numer 999 lub jechać na ostry dyżur (A&E). Proszę nie siadać za kierownicą. Przy dobrym samopoczuciu, jeśli chodzi tylko o radę, proszę zadzwonić pod numer 111.",
  suddenPain: "proszę zadzwonić pod numer 999 lub jechać na ostry dyżur (A&E), jeśli chodzi o nowe biodro. Jeśli nie, proszę poprosić o pilną wizytę u lekarza (GP) lub zadzwonić pod numer 111.",
  end: "Do tej strony można wrócić później. Poza Wielką Brytanią proszę zadzwonić pod lokalny numer alarmowy.", // written by an AI, checked by another one, no person has read it
  alone: "W wiadomości jest coś ważnego: {sign}. Proszę nie zostawać z tym samemu. Jeśli teraz może się stać coś złego, proszę od razu zadzwonić pod numer 999. Można też zadzwonić do Samaritans pod numer 116 123, bezpłatnie, w dzień i w nocy, albo pod numer 111 i wybrać opcję „zdrowie psychiczne” (mental health).", // written by an AI, checked by another one, no person has read it
  legCantStand: "proszę zadzwonić pod numer 999 lub jechać na ostry dyżur (A&E), jeśli chodzi o nowe biodro. Jeśli o kolano, proszę zadzwonić pod numer 111.",
};
export default { words, names, say };
