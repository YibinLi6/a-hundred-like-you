// Signs that need help now, as people write them in German. See en.js.
const words = {
  who: "Mama/Mutter/Papa/Vater/Mann/Frau/Oma/Opa/Großmutter/Großvater/Nachbarin/Nachbar/Partnerin/Partner/Freundin/Bruder/Schwester",
  pills: "Tabletten/Pillen/*tabletten/Schmerzmittel/Schlafmittel/Paracetamol/Ibuprofen/Morphin/Tramadol/Medikamente",
  quiet: `
    mir/uns/dir/gut/besser … gefallen | leben im/in/allein/mit/ohne/so | mit … Schmerzen/*schmerzen leben | so nicht mehr leben | sterben für/vor
    nicht … weit/lange/länger/gut/richtig/gerade/ohne … laufen/gehen/stehen/bewegen | vom/aus … Stuhl/Sessel/Sofa/Bett … aufstehen/hoch | Treppe* … Luft/Atemnot/atmen/Atem | Luft/Atemnot/Atem … Treppe*
    Schlaganfall/Herzinfarkt gehabt/überstanden/überlebt/hinter | reagiert nicht/kaum auf Spritzen/Tabletten/Behandlung/Medikamente | reagiert nicht/kaum auf die/das | wann/bei … Notarzt/Krankenwagen/Notruf/999/112 | lieber/eher sterben/tot/sterbe als | lieber/eher sterbe ich als | bei/während der/einer Operation/OP … Blut | Blut … bei/während der/einer Operation/OP | Blut abgenommen/abnehmen | so/Knie/Hüfte … weitermachen`,
  no: "kein/keine/keinen/nicht/nichts/niemand/nie/ohne/weder | weder … noch | nimmer",
  noAfter: "nicht",
  turn: "aber/und/weil/seit/denn/jetzt",
  past: "vor … Jahren/Jahr/Monaten | letzte* Jahr/Monat/Winter/Sommer | 199*/200*/201*/202* | als Kind/Mädchen/Junge | als ich klein/jung/schwanger/ein/noch | früher/damals/geboren/Geburt | als … vor … Jahren/Jahr/Monaten | als … 19*/200*/201*",
  asks: "wie viele/oft/häufig/hoch | Risiko/Gefahr/Wahrscheinlich* | Angst vor/dass | verhinder*/vermeid*/vorbeug* | Leute/Menschen/Patienten die",
  maybe: "wenn/falls/ob/könnte/würde | woran/wie … merke/erkenne/erkennt/weiß",
  atOnce: "plötzlich/schlagartig | auf einmal | gerade eben | ging es … gut",
  sudden: "@atOnce | über Nacht | seit letzter | heute/gestern/vorhin",
  woke: "aufgewacht/wachgeworden",
  usual: "immer/oft/manchmal/meistens/normalerweise | jeden Tag/Morgen/Abend | jede Nacht | seit … Jahren/Monaten",
  operated: "seit … OP/Operation | wurde/bin/ist … operiert | vor … operiert | OP/Operation … Tagen/Woche* | meine/ihre/seine/die neue Hüfte | mein/ihr/sein neues Knie/Gelenk | aus dem Krankenhaus | operierte* Bein/Knie/Hüfte",
  after: "nach … OP/Operation/Eingriff | nach dem/der neuen",
  dementia: "Demenz/dement/Alzheimer",

  noBreath: `
    atmet/atme nicht | atmet gar/überhaupt/plötzlich nicht | atmete nicht | aufgehört zu atmen | hört auf zu atmen | kein/keinen Puls | Herz … stehengeblieben | Herz … stehen geblieben | Atemstillstand/Herzstillstand
    Herzdruckmassage`,
  badBreath: "atmet/atme nicht/nur/sehr/so gut/richtig/schlecht/schwer/schnell/tief/normal/frei/leicht/regelmäßig",
  chest: "Brustschmerz* | Schmerz*/Druck/drückt/Stechen/Enge*/Ring/Gürtel … Brust* | Brust … weh/schmerzt/eng/brennt | Brust … zusammen | Brustbein/Rippen … Druck/drückt/eng/brennt/schnürt | Druck/drückt/enge/schnürt … Brustbein/Rippen",
  upperBack: "Schmerz* … oberen/oberer Rücken | Schmerz* … zwischen den Schulterblättern",
  breath: `
    nicht/kaum … atmen/Atem | keine/kaum/schlecht Luft | Atemnot/Luftnot | atmet/atme/Atmung … schnell/schwer | atmet/atme nicht richtig/gut | erstick* | nach/um Luft | röchelt/japst`,
  outOfBreath: "außer Atem/Puste | kurzatmig",
  attack: "gerade/glaube/vielleicht … Schlaganfall/Herzinfarkt | wie ein Schlaganfall/Herzinfarkt | hat/habe einen Schlaganfall/Herzinfarkt | gerade … Schlaganfall/Herzinfarkt gehabt | heute/gestern/vorhin … Schlaganfall/Herzinfarkt",
  face: "Mund/Gesicht/Mundwinkel … schief/hängt/hängen/verzogen/gelähmt | schief*/hängende* Mund/Mundwinkel/Gesicht | Gesichtshälfte",
  limp: `
    Arm … nicht … heben/hochheben/bewegen/spüren | spüre/spürt … Arm … nicht | Arm/Arme/Seite … taub/gelähmt/schlaff/kraftlos | keine Kraft … Arm/Hand | finde/findet … Wörter/Worte nicht | Wörter/Worte … nicht … raus/heraus/finden
    sehe/sieht … doppelt/verschwommen/nichts`,
  throat: "Lippe*/Zunge/Hals/Mund … schwill*/schwell*/*geschwollen/dick | geschwollene Lippe*/Zunge | schwillt … Hals/Zunge/Lippe* | Hals … zugeschwollen",
  slurred: "lall*/verwaschen* | spricht/redet … undeutlich | kann … nicht … sprechen/reden | brabbel*/unverständlich*/Kauderwelsch",
  nonsense: "weiß … nicht … wo sie/er ist | weiß … nicht … wer sie/er ist | erkennt mich/uns nicht | erkennt niemanden",
  confused: "verwirrt/durcheinander/desorientiert | spricht/redet … wirr*/Unsinn/komisch/Zeug",
  faint: `
    ohnmächtig/bewusstlos/umgekippt/zusammengebrochen/kollabiert | schwarz vor | nicht ansprechbar | Bewusstsein verloren | wacht nicht … auf | bekomme/kriege … nicht wach | reagiert … nicht | reagiert auf nichts
    antwortet nicht mehr | nicht … aufwecken/wecken | weggesackt/weggetreten/zusammengesackt/umgefallen/umgeklappt | kurz ganz weg`,
  colour: "Lippen/Mund/Gesicht/Finger … blau/bläulich/grau/blass/bleich/fahl/violett/lila | Haut … grau/blass/bleich/fleckig | blaue/graue Lippen | sehr/ganz/so/total blass/bleich | kreidebleich/leichenblass | grau/blau/blass im Gesicht | käseweiß/aschfahl | ganz fahl/grau",
  spots: "Ausschlag/Flecken/Punkte",
  pressed: "Glas | nicht … drück* | drück* … nicht/bleib*",
  heart: "Herz* … rast/schnell | Herzrasen | Puls … rast/hoch",
  overdose: `
    Überdosis | alle/ganze … @pills/Packung/Schachtel … genommen/geschluckt | zu viele/viel @pills | viel/Handvoll @pills … geschluckt | zehn/zwölf/fünfzehn/zwanzig/dreißig/10/12/15/20/30 @pills … genommen/geschluckt | alles/alle geschluckt`,
  pouring: `
    blutet stark/heftig/wie/überall | Blut überall | überall … Blut | Blut … spritzt/strömt/schießt | Blutlache | blutüberströmt | verliert/verliere/verloren … Blut | viel Blut verloren | voller Blut | blutdurchtränkt`,
  blood: "blut*/*bluten",
  nonstop: "hört … nicht … auf | nicht … stillen/stoppen | hört gar nicht",
  heavily: "stark/heftig/viel/sehr/schlimm/überall",
  fall: "gestürzt/gefallen/hingefallen/ausgerutscht/gestolpert/Sturz | @who liegt … Boden | hingeknallt/hingeflogen/langgelegt | hingelegt … nicht/nimmer … hoch/aufstehen",
  cantGetUp: "nicht/nimmer … aufstehen/hoch/hochkommen | liegt … Boden",
  cantStand: "nicht/kaum … auftreten/stehen/laufen/gehen/belasten/bewegen | auftreten/stehen/laufen geht nicht",
  hurtHead: "Kopf/Nacken … gestoßen/*geschlagen/verletzt/weh/schmerz* | auf den Kopf",
  story: "gebrochen/Bruch/Röntgen*/Arthrose",
  numb: "taub/kribbelt/Kribbeln",
  hip: "Hüfte/Hüftgelenk/Prothese",
  hipOut: "Hüfte/Gelenk/Prothese/Hüftgelenk … ausgerenkt/ausgekugelt/*rausgesprungen/*rausgerutscht/*raus | aus der Pfanne",
  pop: "geknackt/gekracht/Knacken/Knacks/Knack/Krachen | geknallt/knallte",
  odd: "komisch/schief/weg/anders/seltsam",
  bentWrong: "Knie/Bein/Fuß … falsche/falscher Richtung | Knie/Bein/Fuß … falsch herum",
  legTurned: "@shorter | @turned",
  shorter: "Bein/Fuß … kürzer",
  turned: "Bein/Fuß … *dreht/außen/innen/verdrehtes",
  cantMoveIt: "Bein … nicht … bewegen | kann … nicht bewegen",
  wrong: "stimmt etwas/was … nicht | etwas Schlimmes/Ernstes | geht … sehr/richtig schlecht | gar nicht gut | @who gefällt … nicht",
  unwell: "schlecht/übel/elend/schwindlig/schwindelig",
  die: `
    will/möchte/würde … sterben | will/möchte/mag … nicht mehr leben/aufwachen | will/möchte/denke/werde … um*bringen | bringe mich um | lebensmüde | Selbstmord*/Suizid*
    mir/sich das Leben nehmen | Leben beenden | tot sein | besser tot | keinen Sinn … leben | mich aufhängen/erschießen | vom/von Dach/Brücke/Balkon springen | vor den Zug | Dach/Brücke/Balkon/Fenster … springen/springe/springt/stürzen/stürzt | springen/springe/springt … Dach/Brücke/Balkon/Fenster | ~ leben/weiterleben | ~ ~`,
  harm: `
    mir/sich … etwas/was antun/anzutun | mich/sich selbst verletz* | mich/sich ritz* | selbstverletz* | mich/sich … absichtlich … geschnitten/verletzt/geritzt | absichtlich … geschnitten/verletzt/geritzt
    mich/mir selbst wehtun | mir … Pulsadern/Handgelenke | habe mich geritzt`,
  despair: `
    will/möchte/wünschte … dass alles … vorbei/aufhört/endet | alles … ein Ende | will … nur … dass es aufhört | keinen Ausweg | kein Ausweg | besser ohne mich | kann … nicht mehr weitermachen/weiterleben
    vom Leben genug | genug vom Leben | des Lebens müde`,

  bleeding: `
    blut*/*bluten … hört … nicht … auf | hört nicht auf zu bluten | nicht auf … bluten | Blut* … nicht … stillen/stoppen | Stuhl/Stuhlgang … schwarz/Blut/blutig | schwarzer Stuhl | erbricht/erbrochen/kotzt … Blut | Blut … erbrochen`,
  coughingBlood: "hust* … Blut | Blut … hust*/gehustet/gespuckt | spuck* … Blut",
  thinners: "Blutverdünner*/Marcumar/Falithrom/Warfarin/Eliquis/Xarelto/Lixiana/Pradaxa/Apixaban/Rivaroxaban/Edoxaban/Dabigatran/Clopidogrel",
  clot: "glaube/vermute/vielleicht/Verdacht … Thrombose/Blutgerinnsel/Embolie",
  leg: "Wade … geschwollen/dick/rot/heiß/hart | gestern … Wade … weh | Wade … gestern | ein Bein … *geschwollen/dick* | Bein … geschwollen … schmerz*/weh/rot/heiß | Bein … prall | Bein … rot/heiß … spannt/schmerz*/weh/dick/hart",
  throbs: "Wade/Bein … Krampf/Krämpfe/krampft/pocht/pochen/klopft | Krampf/Krämpfe … Wade/Bein",
  hotJoint: "Hüfte … geschwollen/dick … heiß/rot | Hüfte … heiß/rot … geschwollen/dick",
  swollenJoint: "Knie/Hüfte … geschwollen/dick/rot/heiß",
  woundIs: "Wunde/Narbe/Naht/Verband/Verbandwechsel/Pflaster",
  wound: "@woundIs … nässt/eiter*/offen/aufgegangen/aufgerissen/blutet/riecht/stinkt/entzündet/nass/Flüssigkeit | Eiter | @woundIs … feuerrot/knallrot/suppt/stinkt | suppt/siept",
  fever: "Fieber/Schüttelfrost | 38/39/40 Grad | Temperatur … 38/39/40 | Temperatur hat/habe | hat/habe Temperatur",
  worse: "Schmerz*/Schwellung/Rötung/Wunde/Narbe … schlimmer/stärker/schlechter | immer dicker/röter/heißer | schlimmere/stärkere Schmerzen",
  badHip: "Hüfte … furchtbar*/schrecklich*/unerträglich*/höllisch* | furchtbar*/schrecklich*/unerträglich*/höllisch* … Hüfte",
  cantPee: "kein/nicht … Wasser *lassen | nicht … wasserlassen | nicht … pinkeln/gepinkelt/urinieren/Pipi",
  knee: "Knie",
  locks: "Knie … blockiert/klemmt/nachgegeben/weggeknickt/knickt",
  cantMove: "nicht … bewegen/beugen/strecken/knicken",
  badKnee: "Knie … furchtbar*/schrecklich*/unerträglich*/höllisch*/verformt | furchtbar*/schrecklich*/unerträglich*/höllisch* … Knie",
  unsure: "weiß nicht … 999/112/Notarzt/Krankenwagen/Notruf | soll/muss ich … 999/112/Notarzt/Krankenwagen/Notruf/Notaufnahme",
};
const names = {
  noBreath: "jemand atmet nicht", chest: "Schmerzen in der Brust", breath: "Atemnot", attack: "ein Schlaganfall oder Herzinfarkt", throat: "geschwollene Lippen, Zunge oder Kehle",
  confusion: "Verwirrtheit oder undeutliche Sprache", faint: "eine Ohnmacht", colour: "blaue, graue oder blasse Haut oder Lippen", rash: "ein Ausschlag, der beim Drücken nicht verblasst",
  heart: "ein sehr schneller Herzschlag", overdose: "eine Überdosis", pouring: "eine starke Blutung", hipOut: "eine vielleicht ausgerenkte Hüfte", fall: "ein schwerer Sturz", die: "den Wunsch zu sterben",
  harm: "den Gedanken, sich zu verletzen", despair: "das Gefühl, nicht mehr weiterzukönnen", legAfterFall: "ein Bein, das nach einem Sturz nicht mehr trägt", legTurned: "ein Bein, das kürzer oder verdreht aussieht",
  hipCantStand: "eine Hüfte, die plötzlich nicht mehr trägt", wrong: "etwas, das gar nicht stimmt", headOnThinners: "ein Stoß gegen den Kopf bei Blutverdünnern", bleeding: "eine Blutung, die jemand ansehen muss",
  coughingBlood: "Blut beim Husten", clot: "ein mögliches Blutgerinnsel", leg: "ein geschwollenes oder schmerzendes Bein", wound: "eine Wunde, die nässt oder aufgeht", hotJoint: "ein heißes, geschwollenes Gelenk",
  fever: "Fieber nach einer Operation", suddenPain: "plötzliche, sehr starke Schmerzen in der Hüfte", worse: "Schmerzen oder eine Schwellung, die nach der Operation schlimmer werden",
  cantPee: "kein Wasser lassen können", knee: "ein Knie, das blockiert oder nicht trägt", hurtInFall: "ein Sturz nach der Operation", unsure: "die Frage, ob Sie 999 anrufen sollen",
};
const say = {
  start: "Sie haben etwas Ernstes erwähnt: {sign}. Wenn das jetzt so ist,",
  999: "rufen Sie 999 an.", "999 or A&E": "rufen Sie 999 an oder gehen Sie in die Notaufnahme (A&E). Fahren Sie nicht selbst.",
  111: "rufen Sie 111 an, bei Tag oder Nacht. Wenn es Ihnen sehr schlecht geht, rufen Sie 999 an.", "111 or GP": "bitten Sie Ihre Hausarztpraxis (GP) um einen dringenden Termin oder rufen Sie 111 an. Wenn es Ihnen sehr schlecht geht, rufen Sie 999 an.",
  "111 or A&E": "rufen Sie 111 an oder gehen Sie in die Notaufnahme (A&E). Wenn es Ihnen sehr schlecht geht, rufen Sie 999 an.",
  end: "Diese Seite kann warten. Außerhalb Großbritanniens rufen Sie Ihre eigene Notrufnummer an.",
  alone: "Sie haben über {sign} geschrieben. Bitte bleiben Sie damit nicht allein. Wenn jetzt etwas passieren könnte, rufen Sie sofort 999 an. Sie können auch die Samaritans unter 116 123 anrufen, kostenlos, Tag und Nacht, oder 111 und dort die Auswahl für psychische Gesundheit (mental health).",
};
export default { words, names, say };
