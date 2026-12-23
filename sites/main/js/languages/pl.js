// What the guide says in Polish. See en.js. It says neither "Pan" nor "Pani" where it can help it.

const JOINT = {
  knee: { inside: "w kolanie", because: "przez kolano", withIt: "z kolanem", of: "kolana" },
  hip: { inside: "w biodrze", because: "przez biodro", withIt: "z biodrem", of: "biodra" },
};

const COULD = {
  kneel: () => "mogło uklęknąć i znów wstać",
  pain: ({ inside }) => `nie miało bólu ${inside} albo miało tylko bardzo lekki`,
  sudden: ({ of }) => `miało nagły, ostry ból ${of} najwyżej przez jeden lub dwa dni w ciągu czterech tygodni`,
  night: ({ inside }) => `miało ból ${inside} w łóżku najwyżej przez jedną lub dwie noce w ciągu czterech tygodni`,
  wash: ({ withIt }) => `mogło się umyć i wytrzeć prawie bez kłopotów ${withIt} lub całkiem bez nich`,
  transport: ({ withIt }) => `mogło wsiąść do samochodu i wysiąść albo jeździć komunikacją publiczną prawie bez kłopotów ${withIt} lub całkiem bez nich`,
  walk: () => "mogło iść dłużej niż kwadrans, zanim ból stawał się silny",
  stand: ({ inside }) => `mogło wstać z krzesła po posiłku prawie bez bólu ${inside} lub całkiem bez niego`,
  limp: ({ because }) => `nie utykało ${because} albo utykało tylko czasami lub tylko na początku`,
  work: () => "mogło wykonywać zwykłą pracę i prace domowe, a ból przeszkadzał mało lub wcale",
  giveway: () => "nigdy albo tylko od czasu do czasu czuło, że kolano może się ugiąć",
  socks: () => "mogło samodzielnie założyć skarpetki, pończochy lub rajstopy",
  shop: () => "mogło samodzielnie robić zakupy do domu",
  stairs: ({ of }) => `mogło ${of === JOINT.knee.of ? "zejść" : "wejść"} po schodach jedno piętro`,
  better: ({ withIt }) => `mówiło, że problemy ${withIt} są dużo mniejsze niż wcześniej`,
  result: () => "oceniło wynik jako dobry, bardzo dobry lub doskonały",
  again: ({ of }) => `miało kolejną operację tego samego ${of}`,
  readmitted: () => "było po operacji ponownie w szpitalu",
  wound: () => "zgłosiło problemy z raną",
  urine: () => "zgłosiło problemy z oddawaniem moczu",
  bleeding: () => "zgłosiło krwawienie",
  allergy: () => "zgłosiło alergię lub reakcję na lek",
};

export default {
  could: ({ id, joint }) => COULD[id.slice(joint.length + 1)]?.(JOINT[joint]),
  when: ({ kind, joint }) => `${kind === "worry" ? "zapytane " : ""}około pół roku po wszczepieniu endoprotezy ${JOINT[joint].of}`,

  likeYou: (n, could, when) => `${n} na 100 osób, które zaczynały w podobnej sytuacji, ${could}, ${when}.`,
  everyone: (n, could, when) => `${n} na 100 osób ${could}, ${when}.`,
  there: (n, place, could, when) => `${n} na 100 osób operowanych w ${place} ${could}, ${when}.`,
  england: (n) => `W całej Anglii było to ${n} na 100.`,
  inEngland: (n, could) => `W całej Anglii ${n} na 100 osób ${could}.`,
  compared: (n, could, all) => `${n} na 100 osób, które zaczynały w podobnej sytuacji, ${could}. Wśród wszystkich było to ${all} na 100.`,

  notAForecast: "Tak było u innych, a to nie mówi, co stanie się w tym przypadku.",
  tooFew: "Zbyt mało osób zaczynało w podobnej sytuacji, żeby powiedzieć coś rzetelnego, dlatego ta liczba dotyczy wszystkich.",
  tooFewThere: (place) => `Zbyt mało osób operowanych w ${place} odpowiedziało na to pytanie, żeby powiedzieć coś rzetelnego.`,
  notUsed: (place) => `Odpowiedzi osób operowanych w ${place} nie są tu używane, bo coś poszło źle przy ich zapisywaniu.`,
  unreadable: "Nie można teraz odczytać danych tego szpitala. Proszę spróbować za chwilę.",
  noneReadable: "Nie można teraz odczytać żadnych danych. Proszę spróbować za chwilę.",

  helpNow: "Jeśli ktoś jest teraz w niebezpieczeństwie, proszę zadzwonić pod 999 (poza Wielką Brytanią pod swój numer alarmowy) albo pod 111, jeśli nie ma pewności. Jeśli potrzebuje Pan lub Pani z kimś porozmawiać, Samaritans odbierają pod 116 123, bezpłatnie, w dzień i w nocy.",
  whatThisIs: "Ta strona pokazuje, jak było u osób w Anglii, które dostały nowe biodro lub kolano. Proszę napisać, co ma znów być możliwe, a strona pokaże, ile na 100 podobnych osób mogło to robić.",
  whereFrom: "NHS w Anglii zadawał te same pytania przed pierwszą protezą biodra lub kolana i około sześciu miesięcy po niej. NHS England publikuje odpowiedzi bez nazwisk, a ta strona je liczy: operacje od kwietnia 2022 do marca 2025.",
  whoseIsIt: "To niezależna strona: nie prowadzi jej NHS i nie sprawdził jej żaden szpital. Liczy odpowiedzi, które pacjenci dali NHS.",
  whoAmI: "Jestem sztuczną inteligencją, nie człowiekiem i nie lekarzem. Mogę pokazać, jak było u innych, i pomóc zapisać pytania do chirurga.",
  whoSees: "Kliknięcia zostają na tej stronie. Wpisany tekst trafia do AI, która odpowiada, a zanim coś trafi na inną stronę, najpierw zapytam.",
  nobodyCounted: "Tego nikt tu nie policzył. Chirurg może powiedzieć, jakie jest ryzyko przy takim stanie zdrowia.",
  notOurs: "O tym decyduje pacjent razem z chirurgiem. Ta strona pokazuje tylko, jak było u innych.",

  and: "i",
  or: "ani o",
  heard: (words) => `Rozumiem: ${words}.`,
  heardBut: (words, others) => `Rozumiem: ${words}, ale o ${others} nikogo nie pytano.`,
  nobodyAsked: (others) => `O ${others} nikogo nie pytano.`,
  notAsked: "O to nikogo nie pytano.",
  closest: (question, could) => `Najbliższe pytanie: ile osób ${could}?`,
  whichJoint: "Chodzi o kolano czy o biodro?",
  choice: "O tym, czy się operować, decyduje pacjent razem z chirurgiem.",
  keep: () => 'Proszę kliknąć "Keep" przy tym, co się zgadza.',
  nothingHeard: "Nie ma w tym nic do policzenia: co ma znów być możliwe? Jeśli ktoś teraz potrzebuje pomocy, proszę zadzwonić pod 999, albo pod 111, jeśli nie ma pewności.",
  thereAlready: "To już jest na stronie.",
  tapFirst: "Proszę najpierw odpowiedzieć na pytania o sobie na stronie, klikając odpowiedzi. Nigdy nie widzę, co zostało kliknięte.",
  sheetReady: "Kartka z pytaniami jest na stronie. Proszę ją przeczytać, zmienić, co trzeba, i wydrukować.",

  askGoal: "Co mogłoby sprawić, że w moim przypadku będzie to bardziej lub mniej prawdopodobne?",
  askHospital: "Jak to było u osób takich jak ja, które były tu operowane?",
  askNever: (quote) => `Moje słowa: ${quote}. Czy to dla mnie realne i kiedy?`,
};
