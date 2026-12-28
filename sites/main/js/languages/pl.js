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
  stand: ({ inside }) => `mogło wstać z krzesła po posiłku prawie bez bólu ${inside} lub całkiem bez niego`,
  limp: ({ because }) => `nie utykało ${because} albo utykało tylko od czasu do czasu`,
  work: () => "mogło wykonywać zwykłą pracę i prace domowe, a ból przeszkadzał mało lub wcale",
  giveway: () => "nie czuło, że kolano może się ugiąć, albo czuło to tylko od czasu do czasu",
  socks: () => "mogło bez trudu lub z niewielkim trudem samodzielnie założyć skarpetki, pończochy lub rajstopy",
  shop: () => "mogło bez trudu lub z niewielkim trudem samodzielnie robić zakupy do domu",
  stairs: ({ of }) => `mogło bez trudu lub z niewielkim trudem ${of === JOINT.knee.of ? "zejść" : "wejść"} po schodach jedno piętro`,
  better: ({ withIt }) => `mówiło, że problemy ${withIt} są dużo mniejsze niż wcześniej`,
  result: () => "oceniło wynik jako dobry, bardzo dobry lub doskonały",
  again: ({ of }) => `miało kolejną operację tego samego ${of}`,
  readmitted: () => "było po operacji ponownie w szpitalu",
  wound: () => "zgłosiło problemy z raną",
  urine: () => "zgłosiło problemy z oddawaniem moczu",
  bleeding: () => "zgłosiło krwawienie",
  allergy: () => "zgłosiło alergię lub reakcję na lek",
};

// What became of the others: first those who came close. After a worry it is everybody else.
const HARDER = ["kolejne {n} mogło, ale z większym trudem", "{n} nie mogło"];
const NOT_SO = ["u {n} tego nie było"];
const OTHERS = {
  kneel: HARDER, shop: HARDER, socks: HARDER, stairs: HARDER, wash: HARDER, transport: HARDER,
  pain: ["kolejne {n} miało lekki ból", "{n} miało umiarkowany lub silny ból"],
  night: ["{n} miało go w niektóre noce", "{n} miało go prawie w każdą noc lub w każdą"],
  sudden: ["{n} miało go w niektóre dni", "{n} miało go prawie codziennie lub codziennie"],
  walk: ["kolejne {n} mogło iść od 5 do 15 minut", "{n} mogło chodzić tylko po domu albo wcale"],
  stand: ["kolejne {n} mogło, ale z umiarkowanym bólem", "{n} miało bardzo silny ból"],
  limp: ["{n} utykało często", "{n} utykało prawie zawsze lub zawsze"],
  work: ["u {n} ból przeszkadzał umiarkowanie", "u {n} przeszkadzał bardzo lub całkowicie"],
  giveway: ["{n} czuło to często", "{n} czuło to prawie zawsze lub zawsze"],
  better: ["kolejne {n} mówiło, że są trochę mniejsze", "{n} mówiło, że są takie same lub większe"],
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

  likeYou: (n, could, when) => `${n} na 100 osób, które zaczynały w podobnej sytuacji, ${could}, ${when}.`,
  everyone: (n, could, when) => `${n} na 100 osób ${could}, ${when}.`,
  there: (n, place, could, when) => `${n} na 100 osób operowanych w ${place} ${could}, ${when}.`,
  inEngland: (n, could) => `W całej Anglii ${n} na 100 osób ${could}.`,
  compared: (n, could, all) => `${n} na 100 osób, które zaczynały w podobnej sytuacji, ${could}. Wśród wszystkich było to ${all} na 100.`,

  between: [", ", ", a ", "."],
  thanBefore: ["u {n} na 100 było lepiej niż przed operacją", "u {n} było tak samo", "u {n} było gorzej", "u {n} na 100 było tak samo jak przed operacją", "u nikogo nie było gorzej"],
  worseFirst: (joint) => [`mówiło, że problemy ${JOINT[joint].withIt} są takie same jak wcześniej lub większe`, "{n} mówiło, że są dużo mniejsze"],

  within: (usual, low, high) => `Taka liczba może wyjść przez sam przypadek: ${usual}, a przez sam przypadek większość szpitali z tyloma odpowiedziami wypada między ${low} a ${high}.`, // not read yet
  outside: (usual, low, high) => `Sam przypadek rzadko daje aż taki wynik: ${usual}, a przez sam przypadek większość szpitali z tyloma odpowiedziami wypada między ${low} a ${high}, ale nie wszystkie.`, // not read yet
  far: (usual, low, high) => `Sam przypadek prawie nie tłumaczy tej różnicy: ${usual}, a przypadkiem większość szpitali z tyloma odpowiedziami wypada między ${low} a ${high}.`,
  usual: (n, alike) => `${alike ? "u osób, które zaczynały tak samo," : "w całej Anglii"} zwykle jest to ${n} na 100`,
  form: (usual) => `${usual}, ale różnica może wynikać z formularza: wiele z tego szpitala zebrano chyba w inny sposób.`,
  noUsual: "Ta strona nie może powiedzieć, co byłoby tam zwykłe, więc sama liczba mówi niewiele.",

  topics: { now: "jak było przed operacją", disability: "niepełnosprawność lub jej brak", conditions: "inne choroby", sex: "płeć", long: "jak długo trwał ten problem", anxious: "niepokój lub przygnębienie" },
  sameAnswers: (n, topics) => `To ${n} osób, które tak samo odpowiedziały na te pytania: ${topics}.`,
  everybody: (n, joint) => `To wszystkie osoby z nowym ${{ knee: "kolanem", hip: "biodrem" }[joint]}, które odpowiedziały na to pytanie: ${n}.`,
  ages: ({ joint, byAge }) => `Większość osób z nowym ${{ knee: "kolanem", hip: "biodrem" }[joint]} miała od 60 do 79 lat${BY_AGE[byAge]}.`,

  wentWrong: ({ when, joint, wound, urine, allergy, bleeding, readmitted, again }) =>
    `${when} ${wound} na 100 osób zgłosiło problemy z raną, ${urine} problemy z oddawaniem moczu, ${allergy} reakcję na lek, a ${bleeding} krwawienie; ${readmitted} było znów w szpitalu, a ${again} miało kolejną operację tego samego ${JOINT[joint].of}.`,
  withHips: (figures) => `Przy nowym biodrze było to ${figures}, a ile osób zmarło, nikt tu nie policzył.`,
  notCounted: "Nikt tu nie policzył, ile osób zmarło ani jak było u tych, które nie odpowiedziały.",

  notAForecast: "Tak było u innych, a to nie mówi, co stanie się w tym przypadku.",
  tooFew: "Zbyt mało osób zaczynało w podobnej sytuacji, żeby powiedzieć coś rzetelnego, dlatego ta liczba dotyczy wszystkich.",
  tooFewThere: (place) => `Zbyt mało osób operowanych w ${place} odpowiedziało na to pytanie, żeby powiedzieć coś rzetelnego.`,
  notUsed: (place) => `Odpowiedzi osób operowanych w ${place} nie są tu używane, bo coś poszło źle przy ich zapisywaniu.`,
  unreadable: "Nie można teraz odczytać danych tego szpitala. Proszę spróbować za chwilę.",
  noneReadable: "Nie można teraz odczytać żadnych danych. Proszę spróbować za chwilę.",
  missing: (regions) => `Nie liczono tu: ${regions}, bo nie można teraz użyć danych stamtąd.`,
  notSent: (site) => `Nic nie zostało wysłane, więc nie wiem, co powiedziałaby ta strona. Można zapytać mnie jeszcze raz albo samodzielnie ją otworzyć: ${site}.`,
  noAnswer: (site) => `Ta strona nie odpowiedziała, więc nie wiem, co by powiedziała. Proszę spróbować za chwilę albo samodzielnie ją otworzyć: ${site}.`,
  tooMuch: (site) => `Ta strona chciała od AI więcej, niż warte jest jedno pytanie, więc trzeba było to przerwać. Można ją otworzyć samodzielnie: ${site}.`, // not read yet
  noHospital: "Nie wybrano szpitala, więc nikogo nie zapytano. Proszę zapytać mnie jeszcze raz, gdy będzie wiadomo, który wybrać.",
  takeToo: "W takim razie proszę wziąć też tę kartę.",
  notNeeded: "W takim razie ta karta nie jest potrzebna.",

  desks: { evidence: "Punkt informacji o badaniach", recovery: "Punkt informacji o rekonwalescencji", hospital: (place) => `Punkt informacji dla szpitala ${place}` },
  says: (site) => `${site} podaje:`,
  othersSay: (site) => `${site}, strona, która nie jest nasza, podaje:`,
  nothingThere: (site) => `${site} nie ma nic na ten temat.`,

  whenIsIt: "W którym miesiącu jest operacja?",
  whichMonth: "O który miesiąc chodzi?",
  byThen: (planned, then) => `Po operacji ${IN_MONTH[planned] ?? planned} można spróbować klękać najwcześniej ${IN_MONTH[then] ?? then}.`,
  askAgain: { knee: "Kiedy można spróbować klękać na nowym kolanie?", hip: "Kiedy z nowym biodrem można znów pracować w ogrodzie?" },
  askSowClock: "Sow Clock, strona innego zespołu, ma listę tego, co i kiedy można siać, a trafia tam tylko prośba o tę listę. Czy mam zapytać?", // not read yet
  isAskingSowClock: "Pytam Sow Clock.", // not read yet
  sown: (month, isBefore, plants) => `Na ${month}, ${isBefore ? "przed ostatnimi przymrozkami" : "po ostatnich przymrozkach"}, lista Sow Clock podaje te rośliny, z liczbą dni do pierwszego zbioru: ${plants.join(", ")}.`, // not read yet
  plant: (name, from, to) => `${name} (od ${from} do ${to})`, // not read yet
  plants: { "bush-bean": "fasola", sunflower: "słoneczniki", basil: "bazylia", zucchini: "cukinia", cucumber: "ogórki", pumpkin: "dynia", "sweet-corn": "kukurydza cukrowa", pea: "groszek", carrot: "marchew", lettuce: "sałata", radish: "rzodkiewka", spinach: "szpinak", kale: "jarmuż" }, // not read yet

  helpNow: "Jeśli ktoś jest teraz w niebezpieczeństwie, proszę zadzwonić pod 999 (poza Wielką Brytanią pod swój numer alarmowy) albo pod 111, jeśli nie ma pewności. Jeśli potrzebuje Pan lub Pani z kimś porozmawiać, Samaritans odbierają pod 116 123, bezpłatnie, w dzień i w nocy.",
  whomToCall: "Ból w klatce piersiowej, duszność albo ciężki upadek: proszę dzwonić pod 999. Coś innego, co nie może czekać: proszę dzwonić pod 111.", // not read yet
  whatThisIs: "Ta strona pokazuje, jak było u osób w Anglii, które dostały nowe biodro lub kolano. Proszę napisać, co ma znów być możliwe, a strona pokaże, ile na 100 podobnych osób mogło to robić.",
  whereFrom: "NHS w Anglii zadawał te same pytania przed pierwszą protezą biodra lub kolana i około sześciu miesięcy po niej. NHS England publikuje odpowiedzi bez nazwisk, a ta strona je liczy: operacje od kwietnia 2022 do marca 2025.",
  whoseIsIt: "To nie jest NHS: to niezależna strona, której nie prowadzi ani nie sprawdził żaden szpital. Liczy odpowiedzi, które pacjenci dali NHS, i niczego nie sprzedaje.",
  whoAmI: "Jestem programem komputerowym, sztuczną inteligencją, nie człowiekiem i nie lekarzem. Mogę pokazać, jak było u innych, i pomóc zapisać pytania do chirurga.",
  whoSees: "Gdy AI jest włączona, czyta wpisany tekst i cele z listy. Odpowiedzi o sobie nigdy nie opuszczają tej strony, a zanim coś trafi na inną stronę, najpierw zapytam.",
  aboutDesks: "Każdy punkt informacji to nasza mała strona, która mówi w imieniu osób operowanych w jednym szpitalu. Gdy otwiera się cel, wszystkie liczą razem.",
  whoRuns: (all) => `Żaden szpital nie prowadzi jeszcze swojego punktu. Wszystkie${all ? ` ${all}` : ""} zrobiliśmy sami z publicznej listy, więc wiemy, co jest w każdej tabeli. Gdy szpitale będą prowadzić własne, nikt nie odczyta ani jednej z tych tabel, my też nie.`,
  slow: "AI działa teraz wolno, więc kieruję się słowami, które rozpoznaję.",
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
  whoAnswered: "Liczone są tu tylko osoby, które odpowiedziały dwa razy, i nikt nie wie, co u pozostałych.",
  ifTheyDidWorse: (worse, everyone) => `Gdyby u nich było gorzej o tyle, co u osób, którym ktoś pomagał z formularzem, byłoby to ${worse} na 100 wśród wszystkich, a nie ${everyone}.`,
  howSure: "Więcej jest na tej stronie w części \"How sure is this?\".",
  nobodyCounted: "Tego nikt tu nie policzył. Chirurg może powiedzieć, jakie jest ryzyko przy takim stanie zdrowia.",
  sorry: "Bardzo mi przykro.",
  lasts: "Nikogo nie pytano, jak długo wytrzymuje nowy staw. Chirurg może powiedzieć, co o tym wiadomo.",
  notOurs: "O tym decyduje pacjent razem z chirurgiem. Ta strona pokazuje tylko, jak było u innych.",
  noRanking: "Ta strona nic nie wie o poszczególnych chirurgach i nie układa rankingu szpitali. Proszę podać swój szpital, a mogę zapytać, jak poszło osobom tam operowanym.",
  noCoward: "Zastanawianie się nad operacją to nie tchórzostwo. Nie mogę powiedzieć, kto ma rację, ale mogę pokazać, jak było u innych, albo pomóc zapisać pytania do chirurga.",
  afraid: "Strach przed operacją to żaden wstyd. Mogę pokazać, jak było u innych, albo pomóc zapisać pytania do chirurga.",

  onTheCards: "Każda karta mówi, ile osób zbadano i o czym trzeba pamiętać.", // not read yet
  askCiteGuard: "CiteGuard, strona innego zespołu, może sprawdzić, czy badanie zostało wycofane, a trafiają tam tylko numery badań. Czy mam zapytać?", // not read yet
  isLooking: "CiteGuard sprawdza.", // not read yet
  notWithdrawn: (n, name) => (n === 1 ? `To badanie nie zostało wycofane: ${name}.` : `Żadne z tych ${n} badań nie zostało wycofane.`), // not read yet
  withdrawn: (name) => `To badanie zostało wycofane: ${name}. Nie należy na nim polegać.`, // not read yet
  lookedOn: (day) => `CiteGuard, strona innego zespołu, sprawdził to ${day}.`, // not read yet
  citesWithdrawn: (name) => `Jedno badanie cytuje pracę, która została wycofana, ale samo to nie znaczy, że jest błędne: ${name}.`, // not read yet
  halfLooked: "Nie zawsze udało się zajrzeć do obu rejestrów badań.", // not read yet
  noWordOn: (n) => (n === 1 ? "O jeszcze jednym badaniu nie było odpowiedzi, a to nic o nim nie mówi." : `Liczba badań, o których nie było odpowiedzi: ${n}. To nic o nich nie mówi.`), // not read yet
  noCiteGuard: "Strona CiteGuard jest teraz nieosiągalna, a to nic nie mówi o badaniach.", // not read yet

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
  nothingHeard: "Nie ma w tym nic do policzenia: co ma znów być możliwe? Jeśli ktoś teraz potrzebuje pomocy, proszę zadzwonić pod 999, albo pod 111, jeśli nie ma pewności.",
  thereAlready: "To już jest na stronie.",
  ofEveryone: "To dotyczy wszystkich.",
  thenLikeYou: "Aby zobaczyć osoby w podobnej sytuacji, proszę odpowiedzieć na pytania o sobie na stronie, klikając odpowiedzi.",
  tapFirst: "Proszę najpierw odpowiedzieć na pytania o sobie na stronie, klikając odpowiedzi. Te odpowiedzi nigdy nie opuszczają strony.",
  sheetReady: "Kartka z pytaniami jest na stronie. Proszę ją przeczytać, zmienić, co trzeba, i wydrukować.",
  whatAgain: "Co ma znów być możliwe?",
  whatNext: "Można obejrzeć inny cel, zapytać mnie, co pomaga albo jak było w danym szpitalu, lub poprosić o kartkę z pytaniami na wizytę.",

  askGoal: "Co mogłoby sprawić, że w moim przypadku będzie to bardziej lub mniej prawdopodobne?",
  askHospital: "Jak to było u osób takich jak ja, które były tu operowane?",
  askNever: (quote) => `Moje słowa: ${quote}. Czy to dla mnie realne i kiedy?`,
};
