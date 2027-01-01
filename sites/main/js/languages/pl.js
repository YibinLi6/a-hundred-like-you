// What the guide says in Polish. See en.js. It says neither "Pan" nor "Pani" where it can help it.

const JOINT = {
  knee: { inside: "w kolanie", because: "przez kolano", withIt: "z kolanem", of: "kolana" },
  hip: { inside: "w biodrze", because: "przez biodro", withIt: "z biodrem", of: "biodra" },
};

const COULD = {
  kneel: () => "mogło bez trudu lub z niewielkim trudem uklęknąć i znów wstać",
  pain: ({ inside }) => `nie miało bólu ${inside} albo miało tylko bardzo lekki`,
  sudden: ({ of }) => `nie miało nagłego, ostrego bólu ${of} albo miało go tylko przez jeden lub dwa dni w ciągu czterech tygodni`,
  night: ({ inside }) => `nie miało w nocy w łóżku bólu ${inside} albo miało go tylko przez jedną lub dwie noce w ciągu czterech tygodni`,
  wash: ({ withIt }) => `mogło się umyć i wytrzeć prawie bez kłopotów ${withIt} lub całkiem bez nich`,
  transport: ({ withIt }) => `mogło wsiąść do samochodu i wysiąść albo jeździć komunikacją publiczną prawie bez kłopotów ${withIt} lub całkiem bez nich`,
  walk: () => "mogło iść dłużej niż kwadrans bez silnego bólu",
  stand: ({ inside }) => `mogło po posiłku wstać z krzesła bez bólu ${inside} lub prawie bez bólu`,
  limp: ({ because }) => `nie utykało ${because} albo utykało tylko od czasu do czasu`,
  work: () => "mogło wykonywać zwykłą pracę i prace domowe, a ból przeszkadzał mało lub wcale",
  giveway: () => "nie czuło, że kolano może się ugiąć, albo czuło to tylko od czasu do czasu",
  socks: () => "mogło bez trudu lub z niewielkim trudem samodzielnie założyć skarpetki, pończochy lub rajstopy",
  shop: () => "mogło bez trudu lub z niewielkim trudem samodzielnie robić zakupy do domu",
  stairs: ({ of }) => `mogło bez trudu lub z niewielkim trudem ${of === JOINT.knee.of ? "zejść" : "wejść"} po schodach o jedno piętro`,
  better: ({ withIt }) => `mówiło, że problemy ${withIt} są dużo mniejsze niż wcześniej`,
  result: () => "oceniło wynik jako dobry, bardzo dobry lub doskonały",
  again: ({ of }) => `miało już za sobą kolejną operację tego samego ${of}`,
  readmitted: () => "miało już za sobą ponowny pobyt w szpitalu po operacji",
  wound: () => "zgłosiło problemy z raną",
  urine: () => "zgłosiło problemy z oddawaniem moczu",
  bleeding: () => "zgłosiło krwawienie",
  allergy: () => "zgłosiło alergię lub reakcję na lek",
};

// What became of the others: first those who came close. After a worry it is everybody else.
const HARDER = ["kolejne {n} mogło, ale z większym trudem", "{n} nie mogło"];
const NOT_SO = ["u {n} tego nie było"];
const NOT_SAID = ["{n} tego nie zgłosiło"];
const OTHERS = {
  kneel: HARDER, shop: HARDER, socks: HARDER, stairs: HARDER, wash: HARDER, transport: HARDER,
  pain: ["kolejne {n} miało lekki ból", "{n} miało umiarkowany lub silny ból"],
  night: ["{n} miało go w niektóre noce", "{n} miało go w większość nocy lub każdej nocy"],
  sudden: ["{n} miało go w niektóre dni", "{n} miało go przez większość dni lub codziennie"],
  walk: ["kolejne {n} mogło iść od 5 do 15 minut", "{n} mogło chodzić tylko po domu albo wcale"],
  stand: ["kolejne {n} mogło, ale z umiarkowanym bólem", "{n} miało bardzo silny ból"],
  limp: ["{n} utykało często", "{n} utykało przez większość czasu lub cały czas"],
  work: ["w przypadku {n} ból przeszkadzał umiarkowanie", "w przypadku {n} przeszkadzał bardzo lub całkowicie"],
  giveway: ["{n} czuło to często", "{n} czuło to przez większość czasu lub cały czas"],
  better: ["kolejne {n} mówiło, że są trochę mniejsze", "{n} mówiło, że są takie same lub większe"],
  wound: NOT_SAID, urine: NOT_SAID, bleeding: NOT_SAID, allergy: NOT_SAID,
  result: ["{n} oceniło go jako przeciętny", "{n} oceniło go jako słaby"],
};

// How the age mattered, where it did.
const BY_AGE = { young: ", a poniżej 60 lat ta liczba była trochę niższa", old: ", a od 80 lat ta liczba była trochę niższa", each: ", a ta strona może policzyć tę liczbę dla każdego wieku", none: "" };

// "w marcu", for an operation in a month. The months as they are called: "marzec".
const IN_MONTH = {
  styczeń: "w styczniu", luty: "w lutym", marzec: "w marcu", kwiecień: "w kwietniu", maj: "w maju", czerwiec: "w czerwcu",
  lipiec: "w lipcu", sierpień: "w sierpniu", wrzesień: "we wrześniu", październik: "w październiku", listopad: "w listopadzie", grudzień: "w grudniu",
};

export default {
  label: { knee: "Endoproteza kolana", hip: "Endoproteza biodra" },
  could: ({ id, joint }) => COULD[id.slice(joint.length + 1)]?.(JOINT[joint]),
  when: ({ kind, joint }) => `${kind === "worry" ? "zapytane " : ""}około pół roku po wszczepieniu endoprotezy ${JOINT[joint].of}`,
  others: ({ id, joint }) => OTHERS[id.slice(joint.length + 1)] ?? NOT_SO,

  likeYou: (n, could, when) => `${n} na 100 osób, które przed operacją były w podobnej sytuacji jak Pani lub Pan, ${could} ${when}.`, // not read yet
  everyone: (n, could, when) => `${n} na 100 osób ${could} ${when}.`, // not read yet
  there: (n, place, could, when) => `${n} na 100 osób operowanych w ${place} ${could} ${when}.`, // not read yet
  inEngland: (n, could) => `W całej Anglii ${n} na 100 osób ${could}.`,
  compared: (n, could, all) => `${n} na 100 osób, które przed operacją były w podobnej sytuacji jak Pani lub Pan, ${could}. Wśród wszystkich było to ${all} na 100.`, // not read yet

  between: [", ", ", a ", "."],
  thanBefore: ["u {n} na 100 było lepiej niż przed operacją", "u {n} było tak samo", "u {n} było gorzej", "u {n} na 100 było tak samo jak przed operacją", "u nikogo nie było gorzej"],
  worseFirst: (joint) => [`mówiło, że problemy ${JOINT[joint].withIt} są takie same jak wcześniej lub większe`, "{n} mówiło, że są dużo mniejsze"],

  within: (usual, low, high) => `Sam przypadek może dać taki wynik: ${usual}, a przez sam przypadek większość szpitali z tyloma odpowiedziami wypada między ${low} a ${high}.`, // not read yet
  outside: (usual, low, high) => `Sam przypadek rzadko daje aż taki wynik: ${usual}, a przez sam przypadek większość szpitali z tyloma odpowiedziami wypada między ${low} a ${high}, ale nie wszystkie.`, // not read yet
  far: (usual, low, high) => `Sam przypadek prawie nie tłumaczy tej różnicy: ${usual}, a przez przypadek większość szpitali z tyloma odpowiedziami wypada między ${low} a ${high}.`, // not read yet
  usual: (n, alike) => `${alike ? "u osób, które przed operacją były w podobnej sytuacji jak tamte," : "w całej Anglii"} zwykle jest to ${n} na 100`, // not read yet
  form: (usual) => `${usual}, ale różnica może wynikać z formularza: wiele z tego szpitala zebrano chyba w inny sposób.`,
  noUsual: "Ta strona nie może powiedzieć, co byłoby tam zwykłe, więc sama liczba mówi niewiele.",
  everybodyThere: "Ta liczba dotyczy łącznie wszystkich, którzy tam odpowiedzieli. Strona żadnego szpitala nie podaje jej osobno dla części z nich, bo można by kogoś rozpoznać.",

  topics: { now: "jak było przed operacją", disability: "niepełnosprawność lub jej brak", conditions: "inne choroby", sex: "płeć", long: "jak długo trwał ten problem", anxious: "niepokój lub przygnębienie" },
  sameAnswers: (n, topics) => `To ${n} osób, które tak samo odpowiedziały na te pytania: ${topics}.`,
  everybody: (n, joint) => `To wszystkie osoby z nowym ${{ knee: "kolanem", hip: "biodrem" }[joint]}, które odpowiedziały na to pytanie: ${n}.`,
  ages: ({ joint, byAge }) => `Większość osób z nowym ${{ knee: "kolanem", hip: "biodrem" }[joint]} miała od 60 do 79 lat${BY_AGE[byAge]}.`,

  wentWrong: ({ when, joint, wound, urine, allergy, bleeding, readmitted, again }) =>
    `${when} ${wound} na 100 osób zgłosiło problemy z raną, ${urine} problemy z oddawaniem moczu, ${allergy} reakcję na lek, a ${bleeding} krwawienie; ${readmitted} było znów w szpitalu, a ${again} miało kolejną operację tego samego ${JOINT[joint].of}.`,
  withHips: (figures) => `Przy nowym biodrze było to ${figures}, a ile osób zmarło, nikt tu nie policzył.`,
  notCounted: "Nikt tu nie policzył, ile osób zmarło ani jak było u tych, które nie odpowiedziały.",

  notAForecast: "Tak było u innych, a to nie mówi, co stanie się w tym przypadku.",
  tooFew: "Zbyt mało osób było przed operacją w podobnej sytuacji jak Pani lub Pan, żeby podać rzetelny wynik, dlatego ta liczba dotyczy wszystkich.", // not read yet
  tooFewThere: (place) => `Zbyt mało osób operowanych w ${place} odpowiedziało na to pytanie, żeby powiedzieć coś rzetelnego.`,
  notUsed: (place) => `Odpowiedzi osób operowanych w ${place} nie są tu używane, bo coś poszło źle przy ich zapisywaniu.`,
  unreadable: "Nie można teraz odczytać danych tego szpitala. Proszę spróbować za chwilę.",
  noneReadable: "Nie można teraz odczytać żadnych danych. Proszę spróbować za chwilę.",
  missing: (regions) => `Nie liczono tu: ${regions}, bo nie można teraz użyć danych stamtąd.`,
  notSent: (site) => `Nic nie zostało wysłane, więc nie wiem, co powiedziałaby ta strona. Można zapytać mnie jeszcze raz albo samodzielnie ją otworzyć: ${site}.`,
  noAnswer: (site) => `Ta strona nie odpowiedziała, więc nie wiem, co by powiedziała. Proszę spróbować za chwilę albo samodzielnie ją otworzyć: ${site}.`,
  tooMuch: (site) => `${site}: ta strona chciała od AI więcej, niż warte jest jedno pytanie, więc trzeba było to przerwać. Można ją otworzyć samodzielnie.`,
  noHospital: "Nie wybrano szpitala, więc nikogo nie zapytano. Proszę zapytać mnie jeszcze raz, gdy będzie wiadomo, który wybrać.",
  takeToo: "W takim razie proszę wziąć też tę kartę.",
  notNeeded: "W takim razie ta karta nie jest potrzebna.",

  desks: { evidence: "Punkt informacji o badaniach", recovery: "Punkt informacji o rekonwalescencji", hospital: (place) => `Punkt informacji dla szpitala ${place}` },
  says: (site) => `${site} podaje:`,
  othersSay: (site) => `${site}, strona, która nie jest nasza, podaje:`,
  nothingThere: (site) => `${site} nie ma nic na ten temat.`,
  mayKnow: "Może to wiedzieć chirurg lub fizjoterapeuta.", // not read yet

  whenIsIt: "W którym miesiącu jest operacja?",
  whichMonth: "O który miesiąc chodzi?",
  byThen: (planned, then) => `Po operacji ${IN_MONTH[planned] ?? planned} można spróbować klękać najwcześniej ${IN_MONTH[then] ?? then}.`,
  askSowClock: "Sow Clock, strona innego zespołu, ma listę tego, co i kiedy można siać, a trafia tam tylko prośba o tę listę. Czy mam zapytać?",
  isAskingSowClock: "Pytam Sow Clock.",
  sown: (month, isBefore, plants) => `Na ${month}, ${isBefore ? "przed ostatnimi przymrozkami" : "po ostatnich przymrozkach"}, lista Sow Clock podaje następujące rośliny (z liczbą dni do pierwszego zbioru): ${plants.join(", ")}.`, // not read yet
  plant: (name, from, to) => `${name} (od ${from} do ${to})`,
  plants: { "bush-bean": "fasola", sunflower: "słoneczniki", basil: "bazylia", zucchini: "cukinia", cucumber: "ogórki", pumpkin: "dynia", "sweet-corn": "kukurydza cukrowa", pea: "groszek", carrot: "marchew", lettuce: "sałata", radish: "rzodkiewka", spinach: "szpinak", kale: "jarmuż" },

  whomToCall: "Ból w klatce piersiowej, duszność albo ciężki upadek: proszę dzwonić pod numer 999. Wszystko inne, co nie może czekać: proszę dzwonić pod numer 111.", // written by an AI, checked by another one, no person has read it
  whatThisIs: "Ta strona pokazuje, jak było u osób w Anglii, którym wszczepiono nowe biodro lub kolano. Proszę napisać, co chce Pani lub Pan znów robić, a strona pokaże, ile na 100 osób, które przed operacją były w podobnej sytuacji jak Pani lub Pan, mogło to potem robić.", // not read yet
  whereFrom: "NHS w Anglii zadawał te same pytania przed pierwszą protezą biodra lub kolana i około sześciu miesięcy po niej. NHS England publikuje odpowiedzi bez nazwisk, a ta strona je liczy: operacje od kwietnia 2022 do marca 2025.",
  whoseIsIt: "To nie jest NHS: to niezależna strona, której nie prowadzi ani nie sprawdził żaden szpital. Liczy odpowiedzi, które pacjenci dali NHS, i niczego nie sprzedaje.",
  whoAmI: "Jestem programem komputerowym, sztuczną inteligencją, nie człowiekiem i nie lekarzem. Mogę pokazać, jak było u innych, i pomóc zapisać pytania do chirurga.",
  whoSees: "Gdy AI jest włączona, czyta wpisany tekst i cele z listy. Odpowiedzi o sobie nigdy nie opuszczają tej strony, a zanim coś trafi na inną stronę, najpierw zapytam.",
  aboutDesks: "Każdy punkt informacji to nasza mała strona, która mówi w imieniu osób operowanych w jednym szpitalu. Gdy otwiera się cel, wszystkie liczą razem.",
  whoRuns: (all) => `Żaden szpital nie prowadzi jeszcze swojego punktu. Wszystkie${all ? ` ${all}` : ""} zrobiliśmy sami z publicznej listy, więc wiemy, co jest w każdej tabeli. Gdy szpitale będą prowadzić własne, nikt nie odczyta ani jednej z tych tabel, my też nie.`,
  neverCounts: "AI potrafi zmyślać, dlatego tutaj dobiera słowa i nigdy nie liczy: odpowiedzi ludzi liczy sama strona.", // not read yet
  crossesOut: "Strona szuka liczb, które AI zmyśla, i je skreśla.", // not read yet
  withoutAi: "AI można wyłączyć i dalej dotykać przycisków: strona liczy tak samo.", // not read yet
  hidesTables: "Strona każdego szpitala ukrywa swoją tabelę pod losowymi liczbami, a odczytać można tylko sumę całego regionu.", // not read yet
  whatAgentsAre: "Agent to AI z jednym zadaniem: tutaj jeden znajduje cele, drugi czuwa, czy nie dzieje się coś nagłego, trzeci pisze pytania do chirurga, a ja, przewodnik, pytam agentów z innych stron.", // not read yet
  othersCanAsk: "Agent innej strony też może nas zapytać: wystarczy podać mu nasz adres, a nasz agent odpowie tam, w przeglądarce osoby, która ją odwiedza. Jak to zrobić, mówi \"How to ask us\" na naszej pierwszej stronie.", // not read yet
  codeIsOpen: "Wszystko tu jest otwarte: \"Source code\" na samym dole naszej pierwszej strony prowadzi do kodu, a każdy może go używać na licencji Apache.", // not read yet
  assistants: "Asystent AI, który umie korzystać z serwerów MCP, też może nas zapytać, a jak to zrobić, mówi nasz kod źródłowy. Udało się to z dwiema AI, ale nikt nie próbował jeszcze z ChatGPT ani z Claude.", // not read yet
  whoToTalkTo: "Od tego są lekarz rodzinny i szpital: proszę zapytać w szpitalu, do kogo dzwonić, gdy coś niepokoi. Jeśli nie wiadomo, czy to może poczekać, proszę zadzwonić pod 111.", // not read yet
  howToJoin: "Szpital liczy odpowiedzi swoich pacjentów naszym zestawem i wystawia własną małą stronę. Jak to zrobić, pokazuje \"Run a desk of your own\" na naszej pierwszej stronie.", // not read yet
  areReal: "Szpitale są prawdziwe, a liczby pochodzą z tego, co pacjenci powiedzieli NHS. Małe strony szpitali zrobiliśmy my i żaden szpital nie prowadzi jeszcze swojej.", // not read yet
  checkIt: "Można to sprawdzić samemu: w \"Check our work\" na naszej pierwszej stronie można policzyć liczbę od nowa albo kazać szpitalowi skłamać.", // not read yet
  falseTable: "Gdy szpital poda fałszywą tabelę, strona pomija jego region, jeśli nie pasuje on do pozostałych. Mniejsze kłamstwo i tak przejdzie.", // not read yet
  sheetToSend: "Kartka z pytaniami jest na stronie. Proszę ją przeczytać, zmienić, co trzeba, a potem skopiować lub udostępnić tekst.", // not read yet
  changeAnswers: "Przy liczbie wystarczy dotknąć słów, które się nie zgadzają, a strona policzy od nowa. Krok wstecz robi przycisk Wstecz w przeglądarce.", // not read yet
  howToStartAgain: "Wystarczy dotknąć \"A Hundred Like You\" na górze, a potem \"Start again\". To usuwa wszystko, co zostało napisane i dotknięte.", // not read yet
  howToListen: "Wystarczy dotknąć \"Read this aloud\" pod liczbą. Strona czyta po angielsku.", // not read yet
  howToEnlarge: "Na telefonie wystarczy rozsunąć dwa palce na stronie, a na komputerze przytrzymać Ctrl lub Cmd i nacisnąć klawisz plus.", // not read yet
  anyLanguage: "Można pisać w swoim języku, a ja w nim odpowiem. Po hiszpańsku i po chińsku zmienia się też cała strona, a po polsku najważniejsze zdania stoją pod angielskimi.", // not read yet
  oneMoreGoal: "Wystarczy napisać, co jeszcze ma znów być możliwe, a dodam to do listy.", // not read yet
  thePicture: "Obrazek pokazuje sto osób, a te w kolorze to te, które liczy wynik. Osoby, którym szło to trudniej, stoją w bledszym świetle, a pozostałe w cieniu.", // not read yet
  howAgentsTalk: "Wystarczy zapytać mnie, co pomaga po operacji, i popatrzeć: piszę do agenta innej strony, która wie więcej, a każde słowo widać tu, zanim wyjdzie. Odpowiedź wraca razem ze źródłem.", // not read yet
  whyAHundred: "Sto osób łatwiej sobie wyobrazić niż procenty, dlatego strona pokazuje, ile z nich mogło to robić.", // not read yet
  leaveOneOut: "Trzeba cofać się przyciskiem Wstecz w przeglądarce, aż pojawi się lista, i dotknąć \"Not this\" obok celu.", // not read yet
  anyDevice: "Ta strona działa w przeglądarce telefonu, tabletu lub komputera i nie trzeba niczego instalować.", // not read yet
  otherSites: (all) => `Dla każdego ${all ? `z ${all} szpitali` : "szpitala"} jest mała strona, do tego jedna o badaniach i jedna o rekonwalescencji, wszystkie zrobione przez nas. Za zgodą mogę też zapytać trzy strony innych zespołów: CiteGuard o badania, Endpoint Primer o pojęcia z badań, a Sow Clock o siew.`, // not read yet
  noCookies: "Nie ma tu kont ani plików cookie i nie liczymy odwiedzin.", // not read yet
  slow: "Kieruję się tu słowami kluczowymi, bo AI działa teraz wolno.",
  noAi: "Bez AI szukam słów, które rozpoznaję.",
  needsAi: "Bez AI nie odpowiem na to pytanie.",
  askLater: "Proszę zapytać mnie później jeszcze raz.",
  setOneUp: "Można ją ustawić albo dalej korzystać ze strony, dotykając przycisków.",
  inEnglish: "To jest po angielsku. Bez AI tego nie przetłumaczę.",
  byWords: "Wpisany tekst został przeszukany pod kątem słów kluczowych.",
  check: "Proszę to sprawdzić.",
  leaveOut: "Proszę usunąć to, co nie pasuje, i przejść dalej.",
  nothingNew: "W tekście nie ma nowych słów kluczowych.",
  noGoal: "Nie znajduję w tym celu. Proszę dotknąć tego, co ważne, albo napisać to innymi słowami.",
  otherFigure: "Nikt stąd nie powie, jak policzono tamtą liczbę.",
  onlyThen: "Po operacji pytano tylko raz, po około sześciu miesiącach, więc ta strona nie powie, jak jest wcześniej albo później.",
  whateverHealth: "Te liczby nie mówią, jak jest przy tej czy innej chorobie. Chirurg może powiedzieć więcej o kimś w takim stanie zdrowia.",
  ownWords: "To odpowiedzi samych pacjentów, a nie wynik badania lekarza, i nikogo nie pytano dlaczego.",
  abroad: "Liczone są tu tylko operacje opłacone przez NHS w Anglii, więc ta strona nie powie, jak jest w innym kraju.",
  partial: "W danych nie ma informacji, które protezy kolana były częściowe, więc nikt tego tu nie policzy. Chirurg wie, o którą chodzi.",
  both: "Ta strona liczy operacje, więc ktoś po dwóch może być tu dwa razy. W danych nie ma informacji, kto to jest.",
  otherJoint: "Nikogo nie pytano, czy boli też inny staw. Liczby dotyczą operowanego stawu.",
  redone: "Liczone są tu tylko pierwsze operacje, więc ta strona nie powie, jak jest, gdy protezę wymienia się ponownie.",
  paid: "Liczone są tu tylko operacje opłacone przez NHS, bez względu na to, gdzie je zrobiono.",
  waiting: "Wszyscy policzeni tutaj przeszli operację, więc ta strona nie powie, co dałoby czekanie.",
  whoAnswered: "Mniej więcej jedna osoba na cztery powiedziała NHS, jak jej poszło; tylko te osoby są tu liczone, i nikt nie wie, co u pozostałych.", // not read yet
  ifTheyDidWorse: (worse, everyone) => `Gdyby u nich było gorzej o tyle, co u osób, którym ktoś pomagał z formularzem, byłoby to ${worse} na 100 wśród wszystkich, a nie ${everyone}.`,
  howSure: "Więcej jest na tej stronie w części \"How sure is this?\".",
  itsRange: "Przedział wokół tej liczby i to, jak go obliczyliśmy, są na tej stronie w części \"How sure is this?\".", // not read yet
  nobodyCounted: "Tego nikt tu nie policzył. Chirurg może powiedzieć, jakie jest ryzyko przy takim stanie zdrowia.",
  sorry: "Bardzo mi przykro.",
  lasts: "Nikogo nie pytano, jak długo wytrzymuje nowy staw. Chirurg może powiedzieć, co o tym wiadomo.",
  notOurs: "O tym decyduje pacjent razem z chirurgiem. Ta strona pokazuje tylko, jak było u innych.",
  noRanking: "Ta strona nic nie wie o poszczególnych chirurgach i nie układa rankingu szpitali. Proszę podać swój szpital, a mogę zapytać, jak poszło osobom tam operowanym.",
  noCoward: "Zastanawianie się nad operacją to nie tchórzostwo. Nie mogę powiedzieć, kto ma rację, ale mogę pokazać, jak było u innych, albo pomóc zapisać pytania do chirurga.",
  afraid: "Strach przed operacją to żaden wstyd. Mogę pokazać, jak było u innych, albo pomóc zapisać pytania do chirurga.",

  onTheCards: "Każda karta mówi, ile osób zbadano i o czym trzeba pamiętać.",
  askCiteGuard: "CiteGuard, strona innego zespołu, może sprawdzić, czy badanie zostało wycofane, a trafiają tam tylko numery badań. Czy mam zapytać?",
  isLooking: "CiteGuard sprawdza.",
  notWithdrawn: (n, name) => (n === 1 ? `To badanie nie zostało wycofane: ${name}.` : `Żadne z tych ${n} badań nie zostało wycofane.`),
  withdrawn: (name) => `To badanie zostało wycofane: ${name}. Nie należy na nim polegać.`,
  lookedOn: (day) => `CiteGuard, strona innego zespołu, sprawdził to ${day}.`,
  citesWithdrawn: (name) => `To badanie (${name}) cytuje pracę, która została wycofana, ale samo to nie znaczy, że jest błędne.`,
  halfLooked: "Nie zawsze udało się zajrzeć do obu rejestrów badań.",
  noWordOn: (n) => (n === 1 ? "O jeszcze jednym badaniu nie było odpowiedzi, a to nic o nim nie mówi." : `O jeszcze ${n} badaniach nie było odpowiedzi, a to nic o nich nie mówi.`),
  noCiteGuard: "Strona CiteGuard jest teraz nieosiągalna, a to nic nie mówi o badaniach.",

  and: "i",
  or: "ani o",
  heard: (words) => `Rozumiem: ${words}.`,
  heardBut: (words, others) => `Rozumiem: ${words}, ale o ${others} nikogo nie pytano.`,
  nobodyAsked: (others) => `O ${others} nikogo nie pytano.`,
  notAsked: "O to nikogo nie pytano.",
  onlyThere: { kneel: "klękanie", giveway: "uginanie się kolana", sudden: "nagły, ostry ból", socks: "zakładanie skarpetek, pończoch lub rajstop" },
  notWith: (joint, topics) => `Osób z nowym ${{ knee: "kolanem", hip: "biodrem" }[joint]} nie pytano o ${topics}.`,
  whatElse: "Co jeszcze jest ważne?",
  closest: (question, could) => `Najbliższe pytanie: ile osób ${could}?`,
  whichJoint: "Chodzi o kolano czy o biodro?",
  choice: "O tym, czy się operować, decyduje pacjent razem z chirurgiem.",
  ifRight: "Jeśli to się zgadza, proszę przejść dalej.",
  onePerson: "Mogę zajmować się tylko jedną osobą naraz.", // not read yet
  forAnother: "Dla kogoś innego proszę zacząć od nowa i napisać tylko o tej osobie.", // not read yet
  nothingHeard: "Nie ma w tym nic do policzenia: co ma znów być możliwe?",
  ifHelpIsNeeded: "Jeśli ktoś teraz potrzebuje pomocy, proszę zadzwonić pod numer 999. Wszystko inne, co nie może czekać: proszę dzwonić pod numer 111.", // not read yet
  thereAlready: "To już jest na stronie.",
  ofEveryone: "To dotyczy wszystkich.",
  thenLikeYou: "Aby zobaczyć wyniki dla osób, które przed operacją były w podobnej sytuacji jak Pani lub Pan, proszę odpowiedzieć na pytania o sobie na stronie, klikając wybrane opcje.", // not read yet
  tapFirst: "Proszę najpierw odpowiedzieć na pytania o sobie na stronie, klikając odpowiedzi. Te odpowiedzi nigdy nie opuszczają strony.",
  sheetReady: "Kartka z pytaniami jest na stronie. Proszę ją przeczytać, zmienić, co trzeba, i wydrukować.",
  whatAgain: "Co ma znów być możliwe?",
  whatNext: "Można obejrzeć inny cel, zapytać mnie, co pomaga albo jak było w danym szpitalu, lub poprosić o kartkę z pytaniami na wizytę.",

  askGoal: "Co mogłoby sprawić, że w moim przypadku będzie to bardziej lub mniej prawdopodobne?",
  askHospital: "Jak to było u osób takich jak ja, które były tu operowane?",
  askNever: (quote) => `Moje słowa: ${quote}. Czy to dla mnie realne i kiedy?`,
};
