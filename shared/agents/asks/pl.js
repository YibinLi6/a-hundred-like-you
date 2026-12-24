// What people ask in Polish. asks.js says what the lines are for, and phrases.js how they are written.
export default {
  quiet: "pomoże/pomoga/pomaga mi/jej/mu/nowe/nowy/operacja/proteza … operacja/kolano/biodro/proteza | operacja/kolano/biodro/proteza … pomoże/zmieni",
  training: "ćwiczeni*/ćwiczyć/fizjoterap*/rehabilitac*/trening*/gimnastyk*/lekcj*/równowag*/ciężark*",
  n: "0*/1*/2*/3*/4*/5*/6*/7*/8*/9*",
  and: "i/oraz/albo/lub",
  bare: `co/jaki*/jaka/który*/która/kto/kiedy/jak/ile/gdzie/dlaczego/czy/coś/nic/wszystko/inne*/inny*/rzecz*/sposób/sposoby | pomaga*/pomóc/pomoże/pomogło/działa*/skutkuj*/skuteczn*/warto/lepiej/lepsz*/najlep*/dobr*/dobrze/robić/zrobić/robię/można/mogę/może/możliwe/spróbować
    zacząć/zaczynać/potrzeb*/trzeba/należy/dzieje/wiedzieć/powinnam/powinienem | pierwsz*/czas*/długo/szybko/wcześnie/przed/po/teraz/potem/bardziej/najbardziej/więcej/naprawdę/jeszcze/już/często/się/to/jest/dzień/dni/razy/raz | ludzi*/osob*/ktoś | badani*/badań/dowod*/dowód/udowodni* | życi*/codzienn*
    | są/mi/mnie/ma/pan/pani/państwo/poleca*/polecić/radzi/radzicie/rada/rady/radę/porada/porady/pomysł/pomysły`,
  no: "nie/nigdy",
  wish: "chcę/chce/chciałabym/chciałbym/chciałaby/chciałby/marzę/marzy/pragnę/pragnie/znowu/znów/ponownie/też/także/móc | brakuje mi/jej/mu",

  sheet: "pytania na/do/dla | o co … pytać/zapytać/spytać | co … zapytać/spytać | napisz*/przygotuj*/wydrukuj* … pytania/listę/kartkę",
  hospital: "mój/mojego/moim/nasz/naszym/naszego/swoim/swojego szpital*",

  science: "udowodnion*/dowód/dowody/dowodów/badania/badaniach/badań/naukow*/potwierdzon*",
  without: "jeśli/jeżeli/jak/gdy/gdybym … nie … operacj*/operow*/zoperuj*/zabieg* | bez operacji/zabiegu | uniknąć/uniknę operacji/zabiegu | zamiast operacji/zabiegu | alternatyw*",
  evidence: `co/coś … pomaga/pomoże/pomóc/pomogło/działa/działają | @training … pomaga/pomagają/pomogą/pomoże/warto/sens/dają/daje/działa/działają | warto/pomaga/pomagają/dają/daje/sens … @training | @science | @without | czy to prawda że
    lepsze/lepszy/lepiej niż | co jest lepsze | szybciej | co mogę/można/możemy zrobić żeby | jak mogę/można … lepiej/nauczyć/poprawić/ćwiczyć | kolejka/kolejki/kolejce | czas/czasy oczekiwania | ile/jak długo … czeka/czekać | wybrać/zmienić … szpital* | inny/innym/innego szpital* | ile … prowadzi/prowadzić/kierowcą`,
  onEvidence: "@training",
  may: `kiedy mogę/będę/można/będzie/mam/muszę/powinnam/powinienem/wrócę/zdejmą/zdejmują/zacząć/mama/dzwonić | od kiedy | jak długo/szybko/prędko | ile dni/tygodni/miesięcy/nocy/czasu/trwa/to | czy wolno/można | wolno mi | czy to/jest … bezpieczne/niebezpieczne/normalne/dozwolone/groźne/złe że/jeśli/jest
    bezpiecznie/niebezpiecznie/normalne/normalnie/dozwolone że/jeśli/gdy/jest/klękać/spać/chodzić/robić | czy mogę … już/teraz/jeszcze/od/po | za wcześnie | co się dzieje/stanie | co jeśli/jeżeli | do kogo … dzwonić/zadzwonić | czy powinnam/powinienem/mam zadzwonić/dzwonić/martwić`,
  howTo: `czy muszę/powinnam/powinienem/trzeba/należy/mam/mogę/potrzebuję | jak mam/mogę/powinnam/powinienem/się/należy/trzeba/dbać/wchodzić/schodzić/spać/myć/ubierać/ubrać/wsiąść/wsiadać/pomóc/pomagać/przygotować/wstawać/radzić | co muszę/powinnam/powinienem/mam/trzeba/należy/robić/kupić/przygotować/zabrać/spakować
    czego potrzebuję/potrzeba/unikać/będę/nie | która/którą/której noga/nogę/nogą/nodze | w jakiej pozycji | jakie buty/krzesło | kto mi/się/jej pomoże/zajmie/będzie | poradzę sobie | dam/da radę`,
  onRecovery: `szwy/szwów/zszywki/ran*/blizn*/opatrun*/pończoch*/zakrzep*/rozrzedz*/zastrzyk*/tabletk*/przeciwbólow*/morfin*/zaparci*/przeczyszcz*/opuchli*/opuchnięt*/spuchnięt*/siniak*/siniec/lód/lodem/poduszk*/kule/kulach/chodzik*/laska/laską/poręcz*/dywan*/odkurz*/ubezpiecz*/zwolnieni*/szef*/pracodawc*/wypis*
    mieszkam/mieszka/jestem/będę/będzie … sam/sama | pierwszy/pierwsza/pierwsze/pierwszych/pierwszym dzień/dni/dniach/noc/noce/tydzień/tygodnie/tygodniach/tygodni/miesiąc/miesiące | w/do domu/domem | przygotow* | prysznic czy/lub`,

  went: "jak poszło/było/wypadło/wypadła/wygląda/wyglądało/im/ludziom | jakie są/były wyniki | jakie wyniki | a co/jak z/ze",
  worse: "gorszy/gorsza/gorsze/gorzej/lepszy/lepsza/lepsze/lepiej/dobry/zły",
  compare: "czy to dużo/mało/normalne/normalna/zwykłe/częste/sporo | to dużo/mało/normalne | powyżej/poniżej średniej",
  meaning: "co to/ta/te/ten znaczy/oznacza | co … znaczy/oznacza/oznaczają/znaczą | nie rozumiem | wyjaśni*/wytłumacz*",
  wrong: "co może/mogłoby/się … pójść/iść/stać źle/nie | coś … pójdzie/poszło/pójść nie/źle | powikłan*/komplikac* | jakie/jest/duże/są ryzyko/ryzyka/zagrożenia/niebezpieczeństwa | czy operacja/to jest ryzykowna/niebezpieczna/ryzykowne/niebezpieczne | najgorsz*",
  safe: "bezpieczne/bezpieczna/ryzykowne/ryzyko dla mnie/niej/niego/mamy/taty | w moim/jej/jego/tym wieku",
  safeAlone: "czy to jest bezpieczne/niebezpieczne/ryzykowne | czy to/jest bezpieczne/niebezpieczne/ryzykowne | czy operacja jest bezpieczna/niebezpieczna/ryzykowna | czy ta/taka operacja jest bezpieczna/niebezpieczna/ryzykowna | jak/na ile bezpieczna/niebezpieczna/ryzykowna jest operacja | czy zabieg jest bezpieczny/niebezpieczny/ryzykowny",
  ill: "serc*/cukrzyc*/ciśnieni*/nadciśnieni*/astm*/pochp/nerki/nerek/nerkami/wątrob*/udar/udarze/zawał/zawale/rozrusznik*/padaczk*/nadwag*/otyłoś*/otyła/otyły/palę/palaczk*/palacz*/demencj*/parkinson*/osteoporoz*/anemi*/cholesterol*",
  doctor: `@ill … operacj*/operow*/zoperow* | operacj*/operow*/zoperow* … @ill | bezpieczn*/niebezpieczn*/ryzykown* … @ill | za/zbyt gruba/gruby/słaba/słaby/ciężka/ciężki … na/do/żeby
    odstawić/odstawiam/przestać/przerwać … lek/leki/tabletki/aspirynę/insulinę/przeciwzakrzepowe | brać/biorę/zażywać … @ill/aspiryn*/warfaryn*/przeciwzakrzepow*`,
  food: "co/czego/jakie/jakich/kiedy/jak/czy/mogę/można/muszę/powinnam/powinienem/wolno … jeść/zjeść/jem/pić/wypić/jedzenie/jedzenia/alkohol*/wino/wina/piwo/kawę/kawy/grejpfrut* | dieta/dietę/diety/czczo/witamin*/suplement*/alkohol*",
  behind: `tylko/zaledwie/jedynie @n | @n … nie | to wszystko | pozostałych/pozostali/pozostałymi/reszta/resztą/inni/innymi/innych | większość … nie | dobrze czy źle | źle czy dobrze | dużo czy mało | to … mało/niewiele/słabo/źle | tak/bardzo/za/strasznie mało/niewiele | nie jest/za dużo/wiele
    myślałam/myślałem/liczyłam/liczyłem/spodziewałam/spodziewałem … więcej/lepiej/że | rozczarow*/zawied*/zniechęc*/smutn*/przygnęb*/nadziei/beznadziejn* | przed operacją | niż przed/przedtem/wcześniej | dlaczego/czemu tak`,
  alike: `ile mieli/mają/miały lat | w jakim wieku | w moim/tym/podobnym wieku | starsi/młodsi ode mnie/niż | jak ja | podobni/podobne/podobnych do mnie | ludzie/ludzi/osoby/osób tacy/takich/takie jak | pod jakim względem | kim są/byli | kto to są/był | mężczyźni czy/i | kobiety czy/i
    jak … wybrano/wybraliście/wybrani/dobrano/wybrane | wspólnego`,
  coward: "jestem/jest/że/być … tchórz*/głupi*/śmieszn*/egoist*/egoistycz*/histeryz*/mięczak* | tchórz*/tchórzem | przesadzam/histeryzuję",
  afraid: "boję/boi/boimy się | bardzo/tak się boję/boi | przeraż*/przestrasz*/panik*/strach*/lęk*",

  owner: `jest/są/należy/to … nhs | kto to zrobił/stworzył/prowadzi | kto zrobił/stworzył/prowadzi/finansuje to/tym/ta/te/tę/tej | kto stoi za | kto … płaci/finansuje to/tę/tym/wszystko | sprzedajecie/sprzedaje/sprzedać/sprzedają coś/mi | czy to/strona … darmowe/bezpłatne/płatne/oszustwo/oficjalna/oficjalne/reklama/wiarygodne
    ile to/ta kosztuje | jesteście/jest ze/z szpitala/szpital* | co z tego macie`,
  source: "skąd … pochodzą/są/macie/masz/biorą/wzięte/wzięły/wiecie/wiesz/wiadomo | skąd to | jakie są/jest źródła/źródło | to niemożliwe | nie może być prawda/prawdą | to prawda",
  sourceAlone: "nie może być | to nie może być",
  guide: `jesteś/jest/pan/pani/to … człowiek*/osob*/robot*/maszyn*/lekarz*/pielęgniar*/ai/sztuczn*/bot*/komputer* | kim jesteś | kim pan/pani jest | z kim rozmawiam/piszę | rozmawiam/rozmawiać/porozmawiać z … człowiek*/osob*/robot*/lekarz* | czy ktoś/jest tu/ktoś | mogę/można … ufać/zaufać/wierzyć`,
  guideAlone: "a ty/pan/pani | kto to",
  page: "co to za strona | jak to działa | do czego to służy | do czego służy ta/ten/to | co mogę/można tu/tutaj | co potrafisz/umiesz",
  pageAlone: "co to jest | co to | a co to jest | co potrafisz/umiesz",
  privacy: "kto widzi/czyta/może/zobaczy/ma to/moje/zobaczyć/przeczytać/co/dostęp | kto widzi/czyta | prywatn*/poufn*/anonimow* | przechowujecie/zapisujecie/udostępniacie/sprzedajecie … dane/odpowiedzi/to | gdzie trafia/trafiają/idą",
  lasts: "wytrzyma/wytrzymuje/wytrzymają/wytrzymują/posłuży/posłużą/starczy/starcza … endoprotez*/protez*/kolano/kolana/biodro/biodra/staw/stawy | endoprotez*/protez* … wytrzyma/wytrzymuje/wytrzymają/posłuży/starczy/starcza | żywotność/trwałość",
  elsewhere: `zaćm*/bark/barku/barki/barków/łokieć/łokcia/łokci/kostka/kostki/kostkę/nadgarst*/przepuklin*/wyrostek/wyrostka/migdał*/prostat*/rozrusznik*/kręgosłup*/haluks*
    operacj*/zabieg* serca/oka/oczu/stopy/ręki/szyi/pleców/mózgu | operacj* na serce/oko/oczy/stopę/rękę/plecy`,
  helloAlone: "cześć/hej/witam/witaj/siema/dobry | dzień dobry | dobry wieczór | dzień dobry państwu/wszystkim/pani/panu | jak się masz | co słychać",
  thanksAlone: "dziękuję/dzięki/dziękujemy/dziękuje | dziękuję/dzięki/dziękuje bardzo/serdecznie | bardzo/serdecznie/wielkie/ok/dobrze/super/nie dziękuję/dzięki/dziękuje | dziękuję/dzięki/dziękuje za pomoc/odpowiedź/odpowiedzi/informację/informacje/wszystko | bardzo dziękuję/dzięki/dziękuje za pomoc/odpowiedź/odpowiedzi/informację/informacje/wszystko",
};
