// How people write in Polish that something urgent is happening. en.js says how such a file works.
const words = {
  quiet: `umieram/umrzeć/umrę z/ze | zabija mnie | serce … pęka/kraje | świeżego/świeże powietrza/powietrze | żyć w/sam/sama/z/bez/tak | tak żyć
    nie mogę/może … długo/daleko/dobrze/bez … chodzić/stać/iść | nie mogę/może … chodzić/stać … długo/daleko/bez | wstać/się z/ze krzesła/fotela/łóżka/kanapy
    schod* … tchu/oddych*/duszno* | tchu/oddychać/duszno* … schod*`,
  no: "nie/bez/nigdy/ani/żadnego/żadnej",
  turn: "ale/i/bo/teraz/kiedy/gdy",
  past: "lat/lata/miesięcy/miesiące/rok temu | zeszłym/ubiegłym roku/miesiącu | w 19*/20* | jako dziecko | kiedyś/dawno/urodził* | od urodzenia",
  asks: "ile osób/ludzi | jak często | ryzyko | boję/boi się",
  maybe: "czy/jeśli/jeżeli/gdyby",
  cant: "nie mogę/może/mogłam | nie jestem/jest w stanie",
  sudden: "nagle/nagły/gwałtownie | od dziś/dzisiaj/wczoraj/rana | dziś/dzisiaj/wczoraj | w nocy",
  operated: "od operacji/zabiegu | operacj* … temu/wczoraj | miała/miał/miałam/miałem operację | moje/jej/jego/mamy/taty nowe biodro/kolano | endoprotezie … ból | ze szpitala",
  after: "po operacji/zabiegu/endoprotezie",
  chest: "ból/boli/ucisk/kłucie/kłuje/gniecie … klatce/piersiach/klatka/piersi | klatka … boli",
  breath: "@cant … oddychać/tchu/oddechu/powietrza | duszność/duszności | duszę/dusi się | brak/brakuje … tchu/powietrza | trudno/ciężko … oddychać | oddycha … szybko/ciężko",
  attack: "chyba/właśnie/wygląda … udar/zawał/udaru/zawału",
  throat: "usta/warg*/język/gardło … puch*/spuch*/opuch* | puch*/spuch*/opuch* … usta/warg*/język/gardło",
  slurred: "mówi … niewyraźnie/bełkotliwie | bełkocze | nie wie gdzie/kim jest | nie poznaje/rozpoznaje mnie/nas | plącze … język",
  confused: "zdezorientowan*/splątan*/majaczy | mówi … dziwnie/bez/rzeczy",
  faint: "zemdla*/mdleje | stracił*/traci przytomność | nieprzytomn* | @cant … obudzić/dobudzić",
  colour: "usta/warg*/twarz/palce … sin*/nieb*/szar*/blad* | sin*/nieb*/szar*/blad* usta/wargi/twarz/palce | skóra … szar*/blad* | bardzo/strasznie/cała/cały/taka/taki blada/blady/sina/siny | blada/blady jak | sin*/szar*/blad* na twarzy",
  spots: "wysypka/plamy/plamki/kropki",
  pressed: "nacisk*/naciś*/szklank*/szkłem",
  heart: "serce … wali/szybko/kołacze | wali/kołacze … serce | szybko bije",
  overdose: "przedawkow* | wzięł*/wziął*/połkn* … wszystkie/całe … tabletki/leki/opakowanie | za dużo tabletek/leków",
  hipOut: "biodro/proteza/endoproteza … wyskoczył*/wypadł*/zwichn* | wyskoczył*/wypadł*/zwichn* … biodro/proteza/endoproteza",
  fall: "upadł*/upadek/upadku/przewrócił*/poślizgn*/potkn*/spadł* | leży … podłodze/ziemi",
  cantGetUp: "@cant … wstać/podnieść | leży … podłodze/ziemi",
  cantStand: "@cant … stanąć/stać/chodzić/iść/ruszyć/obciążyć/oprzeć | nie ustoję/ustoi",
  hurtHead: "uderzył*/stłukł*/rozbił*/boli … głow*/szyj*/kark*",
  legTurned: "noga/stopa … krótsz*/wykręcon*/skręcon*/zewnątrz/wewnątrz",
  hip: "biodr*/endoprotez*/proteza",
  wrong: "coś … nie tak | coś … złego/poważnego | czuje się bardzo źle | jest … bardzo źle",
  die: `chcę/chce/chciałabym/chciałbym/wolę … umrzeć | nie chcę/chce … żyć | nie chce mi się … żyć | samobój* | zabić się | się zabić/zabiję | zabiję się
    skończyć z/ze sobą | odebrać … życie | lepiej … umrzeć/umarł*`,
  harm: "chcę/chce/myślę/myśli … zrobić … sobie … krzywdę | się pociąć/ciąć | okalecz*/samookalecz*",
  leg: "łydka … spuch*/opuch*/czerwon*/gorąc* | spuch*/opuch* … łydka | jedna/jedną noga/nogę … spuch*/opuch*/grubsz* | noga … spuch*/opuch* … boli/czerwon*/gorąc*",
  swollenJoint: "kolano/biodro … spuch*/opuch*/czerwone/zaczerwien*/gorące",
  wound: "rana/ranie/rany/blizna/szwy/opatrunek … sączy/cieknie/ropa/ropieje/otworzył*/otwart*/krwawi/śmierdzi/rozesz* | rozesz* … szwy/rana | cieknie ropa",
  fever: "gorączk*/dreszcze | temperatur* … 38/39 | ma/mam temperaturę",
  cantPee: "@cant … sikać/wysikać/siku/moczu | nie oddaje/oddał* … moczu | nie sikał*",
};
const names = {
  chest: "ból w klatce piersiowej", breath: "trudności z oddychaniem", attack: "udar lub zawał", throat: "spuchnięte usta, język lub gardło",
  confusion: "splątanie lub niewyraźna mowa", faint: "omdlenie", colour: "sina, szara lub blada skóra albo usta", rash: "plamy, które nie bledną pod naciskiem",
  heart: "bardzo szybkie bicie serca", overdose: "przedawkowanie", hipOut: "biodro, które mogło wyskoczyć", fall: "groźny upadek", die: "chęć śmierci", harm: "myśl o zrobieniu sobie krzywdy",
  legAfterFall: "noga, na której nie da się stanąć po upadku", legTurned: "noga, która wydaje się krótsza lub skręcona", hipCantStand: "biodro, na którym nagle nie da się stanąć", wrong: "coś poważnego",
  leg: "spuchnięta noga", hotJoint: "spuchnięty staw i gorączka", wound: "rana, która się sączy lub otwiera", fever: "gorączka po operacji", cantPee: "niemożność oddania moczu",
};
const say = {
  start: "Wspomniany objaw: {sign}. Jeśli to dzieje się teraz,",
  999: "proszę zadzwonić pod 999.", "999 or A&E": "proszę zadzwonić pod 999 lub jechać na ostry dyżur (A&E).",
  111: "proszę zadzwonić pod 111, w dzień lub w nocy.", "111 or GP": "proszę poprosić o pilną wizytę u lekarza (GP) lub zadzwonić pod 111.",
  end: "Ta strona może poczekać. Poza Wielką Brytanią proszę zadzwonić pod własny numer alarmowy.",
  alone: "W wiadomości jest coś ważnego: {sign}. Proszę nie zostawać z tym bez pomocy. Jeśli coś może się stać teraz, proszę od razu zadzwonić pod 999. Można też zadzwonić do Samaritans, 116 123, bezpłatnie, w dzień i w nocy, albo pod 111 i wybrać opcję zdrowia psychicznego (mental health).",
};
export default { words, names, say };
