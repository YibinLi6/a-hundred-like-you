// How people write in German that something urgent is happening. en.js says how such a file works.
const words = {
  who: "Mama/Mutter/Papa/Vater/Mann/Frau",
  quiet: `mir/uns/dir/gut/besser … gefallen | leben im/in/allein/mit/ohne/so | so nicht mehr leben
    nicht … weit/lange/länger/gut/richtig/gerade/ohne … laufen/gehen/stehen/bewegen | vom/aus … Stuhl/Sessel/Sofa/Bett … aufstehen/hoch
    Treppe* … Luft/Atemnot/atmen | Luft/Atemnot … Treppe*`,
  no: "kein/keine/keinen/nicht/nichts/niemand/nie/ohne/weder | weder … noch",
  noAfter: "nicht",
  turn: "aber/und/weil/seit/denn/jetzt",
  past: "vor … Jahren/Jahr/Monaten | letzte* Jahr/Sommer/Winter/Monat | 199*/200*/201*/202* | als Kind/ich/Mädchen | früher/damals/geboren/Geburt",
  asks: "wie viele/oft/häufig/hoch | Risiko/Gefahr/Wahrscheinlichkeit | Angst vor/dass",
  maybe: "wenn/falls/ob/könnte/würde",
  sudden: "plötzlich/schlagartig | auf einmal | über Nacht | seit heute/gestern/letzter | heute/gestern/vorhin",
  operated: "seit … OP/Operation | wurde/bin/ist … operiert | vor … operiert | OP/Operation … Tagen/Woche/Wochen | meine/ihre/seine/die neue Hüfte | mein/ihr/sein neues Knie/Gelenk | aus dem Krankenhaus",
  after: "nach … OP/Operation/Eingriff | nach dem/der neuen",
  chest: "Brustschmerz* | Schmerz*/Druck/drückt/Stechen/Enge … Brust* | Brust … weh/schmerzt/eng/brennt",
  breath: "nicht/kaum … atmen | keine/kaum/schlecht Luft | Atemnot/Luftnot | atmet/atme/Atmung … schnell/schwer | erstick*",
  attack: "gerade/glaube/vielleicht … Schlaganfall/Herzinfarkt | wie ein Schlaganfall/Herzinfarkt",
  throat: "Lippe*/Zunge/Hals/Mund … schwill*/schwell*/*geschwollen/dick | geschwollene Lippe*/Zunge",
  slurred: "lallt/lallen/verwaschen* | spricht/redet … undeutlich | weiß nicht … wo sie/er ist | erkennt mich/uns nicht | erkennt niemanden",
  confused: "verwirrt/durcheinander/desorientiert | spricht/redet … wirr*/Unsinn/komisch",
  faint: "ohnmächtig/bewusstlos/umgekippt/zusammengebrochen | nicht ansprechbar | Bewusstsein verloren | wacht nicht … auf | bekomme/kriege … nicht wach",
  colour: "Lippen/Gesicht/Finger … blau/grau/blass/bleich/violett | Haut … grau/blass/bleich/fleckig | blaue/graue Lippen | sehr/ganz/so/total blass/bleich | kreidebleich/leichenblass | grau/blau/blass im Gesicht",
  spots: "Ausschlag/Flecken/Punkte",
  pressed: "Glas | nicht … drück* | drück* … nicht/bleib*",
  heart: "Herz/Herzschlag … rast/schnell | Herzrasen | Puls … rast/hoch",
  overdose: "Überdosis | alle/ganze … Tabletten/Pillen/Packung … genommen/geschluckt | zu viele Tabletten/Pillen/Schmerzmittel",
  hipOut: "Hüfte/Gelenk/Prothese/Hüftgelenk … ausgerenkt/ausgekugelt/*rausgesprungen/*rausgerutscht",
  fall: "gestürzt/gefallen/hingefallen/ausgerutscht/gestolpert/Sturz | @who liegt … Boden",
  cantGetUp: "nicht … aufstehen/hoch/hochkommen | liegt … Boden",
  cantStand: "nicht/kaum … auftreten/stehen/laufen/gehen/belasten/bewegen | auftreten/stehen/laufen geht nicht",
  hurtHead: "Kopf/Nacken … gestoßen/angeschlagen/aufgeschlagen/verletzt/weh/schmerz* | auf den Kopf",
  legTurned: "Bein/Fuß … kürzer/verdreht/gedreht/außen/innen",
  hip: "Hüfte/Hüftgelenk/Prothese",
  wrong: "stimmt etwas/was … nicht | etwas Schlimmes/Ernstes | geht … sehr/richtig schlecht | gar nicht gut | @who gefällt … nicht",
  die: `will/möchte/würde … sterben | will/möchte/mag … nicht mehr leben/aufwachen | will/möchte/denke … umbringen/umzubringen | lebensmüde | Selbstmord*/Suizid*
    mir/sich das Leben nehmen | Leben beenden | tot sein | besser tot | keinen Sinn … leben`,
  harm: "mir/sich … etwas/was antun/anzutun | mich/sich selbst verletzen | mich/sich ritzen | selbstverletz*",
  leg: "Wade … geschwollen/dick/rot/heiß | ein Bein … *geschwollen/dick* | Bein … geschwollen … schmerz*/weh/rot/heiß",
  swollenJoint: "Knie/Hüfte … geschwollen/dick/rot/heiß",
  wound: "Wunde/Narbe/Naht/Verband … nässt/eiter*/offen/aufgegangen/aufgerissen/blutet/riecht/stinkt/entzündet/nass | Eiter",
  fever: "Fieber/Schüttelfrost | 38/39 Grad | Temperatur … 38/39 | Temperatur hat/habe | hat/habe Temperatur",
  cantPee: "kein/nicht … Wasser lassen/gelassen | nicht … wasserlassen | nicht … pinkeln/gepinkelt/urinieren",
};
const names = {
  chest: "Schmerzen in der Brust", breath: "Atemnot", attack: "ein Schlaganfall oder Herzinfarkt", throat: "geschwollene Lippen, Zunge oder Kehle",
  confusion: "Verwirrtheit oder undeutliche Sprache", faint: "eine Ohnmacht", colour: "blaue, graue oder blasse Haut oder Lippen", rash: "ein Ausschlag, der beim Drücken nicht verblasst",
  heart: "ein sehr schneller Herzschlag", overdose: "eine Überdosis", hipOut: "eine vielleicht ausgerenkte Hüfte", fall: "ein schwerer Sturz", die: "den Wunsch zu sterben", harm: "den Gedanken, sich zu verletzen",
  legAfterFall: "ein Bein, das nach einem Sturz nicht mehr trägt", legTurned: "ein Bein, das kürzer oder verdreht aussieht", hipCantStand: "eine Hüfte, die plötzlich nicht mehr trägt", wrong: "etwas, das gar nicht stimmt",
  leg: "ein geschwollenes Bein", hotJoint: "ein geschwollenes Gelenk mit Fieber", wound: "eine Wunde, die nässt oder aufgeht", fever: "Fieber nach einer Operation", cantPee: "kein Wasser lassen können",
};
const say = {
  start: "Sie haben etwas Ernstes erwähnt: {sign}. Wenn das jetzt so ist,",
  999: "rufen Sie 999 an.", "999 or A&E": "rufen Sie 999 an oder gehen Sie in die Notaufnahme (A&E).",
  111: "rufen Sie 111 an, bei Tag oder Nacht.", "111 or GP": "bitten Sie Ihre Hausarztpraxis (GP) um einen dringenden Termin oder rufen Sie 111 an.",
  end: "Diese Seite kann warten. Außerhalb Großbritanniens rufen Sie Ihre eigene Notrufnummer an.",
  alone: "Sie haben über {sign} geschrieben. Bitte bleiben Sie damit nicht allein. Wenn jetzt etwas passieren könnte, rufen Sie sofort 999 an. Sie können auch die Samaritans unter 116 123 anrufen, kostenlos, Tag und Nacht, oder 111 und dort die Auswahl für psychische Gesundheit (mental health).",
};
export default { words, names, say };
