// How people name a group in Polish. groups.js says what the lines are for, and phrases.js how they are written.
export default {
  quiet: `miejsce/miejsca/toaleta/parking/karta … niepełnosprawn* | @n minut/minuty/dni/dniach/tygodni/tygodniach/miesięcy/miesiącach/metrów/stopni/procent/szpitali/ze/z | 1*/2*/3*/4/5/6/7/8/9 lat/lata/latach/roku | ile lat | po raz | ile/ilu kobiet/mężczyzn i/lub kobiet/mężczyzn`,
  n: "4*/5*/6*/7*/8*/9*/pięćdziesiąt*/sześćdziesiąt*/siedemdziesiąt*/osiemdziesiąt*",
  no: "nie/bez/żadnej/żadnego/żadnych/nigdy",
  howMany: "ile/ilu/iloma/procent",
  before: "przed/przedtem/wcześniej",
  woman: "kobieta/kobiety/kobiet/kobietom/kobietami/kobietę/pacjentki/pacjentek",
  man: "mężczyzna/mężczyzny/mężczyźni/mężczyzn/mężczyznom/mężczyznami",
  disabled: "niepełnospraw*/inwalid*/niesprawn*",
  anxious: "lękow*/lękiem/depresj*/przygnębion*/depresyjn*",
  ill: `cukrzyc*/diabety*
    serce/serca/sercem/sercow*
    nadciśnieni*
    astm*
    rak/raka/rakiem
    parkinson*
    udar*`,
  aged: `powyżej/poniżej/ponad/przed/po/około @n | @n lat/lata/letni/letnie/letnich/latków/latkowie/latkom/roku | starsz*/senior*/emeryt*/młodszych/młodych/młodzi/osiemdziesięciolat*/siedemdziesięciolat*
    w moim/jej/jego/tym/naszym/podobnym/ich wieku | według wieku`,
  likeMe: `ludzie/ludzi/ludziom/osoby/osób/osobom/pacjenci/pacjentów/ktoś/kogoś/komuś/inni/innych/innym/kobiety/kobiet/mężczyźni/tacy/takich/takim/taka/takiej/takie … jak ja/mnie/mi/ona/on/my/moja/mój/mama/tata
    podobn* do mnie/niej/niego/nas | w mojej/jej/jego/naszej/podobnej/takiej sytuacji | w moim/jej/jego/takim stanie/przypadku/położeniu`,
  uncounted: "nadwag*/otył*/palacz*/palaczy/palący*/palę/pali | gruby/grubych/grubi | mieszkają/mieszkam/mieszka samotnie/sam/sama | samotn* | wózku/wózkiem/wózka",
  cant: `nie mogę/może/mogą/mogłam/mogłem/mogła/mógł/mogli/mogły/potrafię/potrafi/potrafią/potrafili/potrafiły/umiem | nie jestem/jest/są/byli/były/był/była w stanie | nie daję/daje/dają/dawali/dawały rady/radę`,
  whoCant: "która/które/którzy/którym @cant",
  after: "potem/później | po operacji/zabiegu",
};
