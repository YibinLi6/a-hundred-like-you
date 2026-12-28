// Signs that need help now, as people write them in German. See en.js.
const words = {
  who: "Mama/Mutter/Papa/Vater/Mann/Frau/Oma/Opa/Großmutter/Großvater/Nachbarin/Nachbar/Partnerin/Partner/Freundin/Bruder/Schwester | Tochter/Sohn/Tante/Onkel/Schwiegermutter/Schwiegervater/Freund/Kollegin/Kollege/Cousine/Cousin",
  pills: "Tabletten/Pillen/*tabletten/Schmerzmittel/Schlafmittel/Paracetamol/Ibuprofen/Morphin/Tramadol/Medikamente",
  stroke: "Schlaganfall/Herzinfarkt/Herzanfall/Hirnschlag",
  honest: "ehrlich gesagt | um ehrlich zu sein | um ganz ehrlich zu sein | wenn ich ehrlich/ganz bin | wenn ich ganz ehrlich bin | offen gesagt/gestanden | ganz/mal ehrlich | ehrlicherweise/ehrlich | um die Wahrheit zu sagen",
  idioms: `
    so nicht mehr leben | mit … Schmerzen/*schmerzen leben | sterben/sterbe/stirbt/gestorben für/vor/an/am/aus/fast | vor … sterben | bringt mich um | bringt mich noch um | ersticke in/an | zum Ersticken heiß | erstickt vor/an Lachen
    hat/habe/hatte einen @stroke gehabt/überstanden/überlebt/hinter/erlitten | hatte einen @stroke | hat/habe schon einen @stroke | Risiko für einen/@stroke | Risiko eines @stroke | Angst vor einem/dem @stroke | alle möglichen/Arten/Sorten | Schluss machen mit den/der/dem/meinen
    @pills am/pro/jeden Tag/Abend/Morgen/Woche | springe/springen vor Freude | bricht mir das Herz | gut/schnell vorbei | tot/sterben als … Bettpfanne/Windel*/Katheter`,
  quiet: `
    mir/uns/dir/gut/besser … gefallen | nicht … weit/lange/länger/gut/richtig/gerade/ohne … laufen/gehen/stehen/bewegen | vom/aus … Stuhl/Sessel/Sofa/Bett … aufstehen/hoch | wann/bei … Notarzt/Krankenwagen/Notruf/999/112
    bei/während der/einer Operation/OP … Blut | Blut … bei/während der/einer Operation/OP | Blut abgenommen/abnehmen | wann … rufen/anrufen | Krankenwagen … nach Hause/heim | was ist ein Notfall | im Notfall | wenn/falls/sobald … Boden | wann soll/muss/sollte/darf ich/man/wir | Blut sehe/sehen | Anblick von Blut | wenn/falls/bevor/sobald … stirbt | Sterben/stirbt … pflegen/kümmern | Familie/Kinder/Kindern/niemanden … belasten | Schrift/Text/Buchstaben/Knopf/Knöpfe/Linie/Linien/Zeile/Zeilen … blass/bleich/grau/blau | beinahe/fast ohnmächtig/umgekippt/umgefallen/zusammengebrochen`,
  no: "kein/keine/keinen/nicht/nichts/niemand/nie/ohne/weder | weder … noch | nimmer",
  noAfter: "nicht",
  turn: "aber/und/weil/seit/denn/jetzt",
  goesOn: "weil/seit/denn/dass/ob/wenn",
  between: "ein/eine/einen/der/die/das/den/dem/des/in/im/an/am/auf/mein/meine/meinen/meiner/ihr/ihre/sein/seine/mehr/habe/hab/hat/hatte/gehabt/spüre/fühle/sehr/viel/starke/starken/so/auch/irgendwelche/noch/oder/will/möchte/mich/mir/wieder/gerade/jetzt/von/vom/mit/ist/gar/etwas/tut",
  or: "noch/oder",
  wonders: "weiß/ob/warum/wieso/verstehe/sicher/Ahnung/wie",
  longAgo: "vor … Jahren/Jahr | letzte* Jahr/Winter/Sommer | 199*/200*/201*/202* | als Kind/Mädchen/Junge | früher/damals",
  past: "@longAgo | als ich klein/jung/schwanger/ein/noch | geboren/Geburt | als … vor … Jahren/Jahr | als … 19*/200*/201*",
  lately: "letzte*/vorige* Monat | vor … Monat/Monaten",
  dated: "operiert/OP/Operation/*operation/Prothese | neues Knie | neue Hüfte",
  asks: "wie viele/oft/häufig/hoch | Risiko/Gefahr/Wahrscheinlich* | Angst vor/dass",
  howTo: "verhinder*/vermeid*/vorbeug* | Leute/Menschen/Patienten die",
  maybe: "wenn/falls/ob/könnte/würde | woran/wie … merke/erkenne/erkennt/weiß",
  atOnce: "plötzlich/schlagartig | auf einmal | gerade eben | seit eben/gerade | ging es … gut | seit dem Aufstehen/Aufwachen",
  onset: "@atOnce | über Nacht | seit gestern/heute/letzter/vorhin",
  sudden: "@onset | heute/gestern/vorhin",
  woke: "aufgewacht/wachgeworden",
  usual: "immer/oft/manchmal/meistens/normalerweise | jeden Tag/Morgen/Abend | jede Nacht | seit … Jahren/Monaten",
  operated: "seit … OP/Operation | wurde/bin/ist … operiert | vor … operiert | OP/Operation … Tagen/Woche* | meine/ihre/seine/die neue Hüfte | neuen Hüfte/Prothese | neue Hüfte bekommen/drin | mein/ihr/sein neues Knie/Gelenk | aus dem Krankenhaus | operierte* Bein/Knie/Hüfte | habe/hat … neues/neue Knie/Gelenk/Hüfte bekommen | neues/neue Knie/Gelenk/Hüfte bekommen habe/hat | seit … Hüftoperation/Knieoperation/Hüft-OP/Knie-OP | OP/Operation war *tag/gestern/am/letzte*",
  after: "nach … OP/Operation/Eingriff | nach dem/der neuen | nach … Hüftoperation/Knieoperation/Hüft-OP/Knie-OP", others: "wie viele/vielen/viel/oft/häufig/wahrscheinlich/hoch/groß/gut/weit/lange/realistisch/stehen | wie … anderen/andere/Leuten/Leute | wie ist/war/wird/geht/sieht/läuft das/es/sowas/so | welcher/welchen/welche Anteil/Prozentsatz/Chancen | Chance*/Wahrscheinlichkeit/Prozent/Anteil/Statistik*/Ergebnisse/Erfahrungen/Aussichten/Hoffnung | können/machen/schaffen/sagen/berichten/erzählen/gehen/schlafen/brauchen/fahren/spielen/haben … andere/viele/Leute/Menschen/Patienten/Betroffene/meisten | bei/für anderen/andere/vielen/den | was … erwarten/realistisch/möglich | wird das/es/er/sie/ihr/mein/meine | werde/werden ich/wir | geht das/es/sowas/so | kann ich/man/er/sie/das … wieder | ist das/es/sie … besser/möglich/realistisch/weg | sind die/sie … weg/besser | meisten/*quote/lohnt/bringt/üblicherweise/normalerweise | die/der Leute | welcher Teil | jemand in", mine: "mein*/ihr*/sein*/unser* OP/Operation/Eingriff/neue*/Hüft*/Knie* | vor/seit | gestern/letzte*/*tag/frisch* | bekommen/bekam/wurde/bin/hat/habe/hatte/Krankenhaus",
  dementia: "Demenz/dement/Alzheimer",

  noBreath: `
    atmet/atme nicht | atmet gar/überhaupt/plötzlich nicht | atmete nicht | aufgehört zu atmen | hört auf zu atmen | kein/keinen Puls | Herz … stehengeblieben | Herz … stehen geblieben | Atemstillstand/Herzstillstand
    Herzdruckmassage`,
  badBreath: "atmet/atme nicht/nur/sehr/so gut/richtig/schlecht/schwer/schnell/tief/normal/frei/leicht/regelmäßig",
  chest: `Brustschmerz* | Schmerz*/Druck/drückt/Stechen/sticht/eng/Enge*/Ring/Gürtel … Brust/Brustkorb/Brustkasten/Brustraum/Brustbereich | Brust/Brustkorb … weh/wehtut/schmerzt/eng/brennt/sticht | Brust … zusammen
    Brustbein/Rippen … Druck/drückt/eng/brennt/schnürt | Druck/drückt/enge/schnürt … Brustbein/Rippen | Schmerz* … linken/linker Arm | Schmerz* … Arm … Kiefer | Schmerz* … Kiefer … Arm`,
  upperBack: "Schmerz* … oberen/oberer Rücken | Schmerz* … zwischen den Schulterblättern",
  breath: `
    nicht/kaum … atmen | nicht … zu Atem | atmet/atme/Atmung … schnell/schwer | atmet/atme nicht richtig/gut | Atmen fällt/ist … schwer/schwerer/schlimmer | Atmen tut weh | nach/um Luft | röchelt/japst | ersticke wenn/sobald/fast | erstickt gerade/fast`,
  outOfBreath: "@veryBreathless | außer Atem/Puste | kurzatmig",
  wasBreathless: "@outOfBreath | keine/kaum Luft",
  hadToStop: "musste … setzen/hinsetzen/stehenbleiben/hinlegen/ausruhen/anhalten/festhalten | musste … stehen bleiben | musste … Pause/Pausen | setzen/hinsetzen/stehenbleiben/hinlegen/ausruhen/anhalten/festhalten musste | stehen bleiben musste | Pause/Pausen machen musste | nicht weiter/weitergehen/weiterlaufen konnte | konnte nicht weiter/weitergehen/weiterlaufen | setzte mich/sich | keine/kaum Luft … musste … setzen/hinsetzen/stehenbleiben/hinlegen/ausruhen | keine/kaum Luft … setzen/hinsetzen/stehenbleiben/hinlegen/ausruhen musste",
  veryBreathless: "keine/kaum/schlecht/wenig Luft | kaum/keine noch/richtige Luft | nicht genug/genügend Luft | Atemnot/Luftnot | ersticke/Erstickungsanfall/Erstickungsgefühl",
  effort: "Treppe*/bergauf/Bergaufgehen/Berg/Hügel/Steigung/Gehen/gehe/Laufen/laufe/Spazier*/spazieren/Tanz*/tanze/Rad*/Sport/Schwimm*/Gartenarbeit/Anstrengung/anstreng*/Hitze/*steigen | Rauch*/rauche*",
  attack: "gerade/glaube/denke/vermute/vielleicht … @stroke | wie ein @stroke | hat/habe einen @stroke | hat/habe gerade/eben einen @stroke | gerade … @stroke gehabt | heute/gestern/vorhin … @stroke | ist/wäre/sei das/es ein @stroke | das/es ist/wäre/sei/könnte ein @stroke | Anzeichen/Symptome für einen/eines @stroke",
  face: "hängt/hängen mein/meine/sein/seine/ihr/ihre Gesicht/Mund/Mundwinkel | Mund/Gesicht/Mundwinkel … schief/hängt/hängen/verzogen/gelähmt | schief*/hängende* Mund/Mundwinkel/Gesicht | Gesichtshälfte | halbe/eine/linke/rechte Körperseite/Körperhälfte/Gesichtshälfte/Körper … taub/gelähmt/kraftlos | taub/gelähmt … Körperseite/Körperhälfte",
  limp: `
    Arm … nicht … heben/hochheben/bewegen/spüren | spüre/spürt … Arm … nicht | Arm/Arme/Seite … taub/gelähmt/schlaff/kraftlos | keine Kraft … Arm/Hand | finde/findet … Wörter/Worte nicht | Wörter/Worte … nicht … raus/heraus/finden
    sehe/sieht … doppelt/verschwommen/nichts`,
  throat: "Lippe*/Zunge/Hals/Mund … schwill*/schwell*/*geschwollen/dick | geschwollene Lippe*/Zunge | schwillt … Hals/Zunge/Lippe* | Hals … zugeschwollen",
  slurred: "lall*/verwaschen* | spricht/redet … undeutlich | kann … nicht … sprechen/reden | brabbel*/unverständlich*/Kauderwelsch",
  nonsense: "weiß … nicht … wo sie/er ist | weiß … nicht … wer sie/er ist | erkennt mich/uns nicht | erkennt niemanden",
  confused: "verwirrt/durcheinander/desorientiert | spricht/redet … wirr*/Unsinn/komisch/Zeug",
  // somebody who can't be woken, and waking as an everyday matter or a fear of the anaesthetic
  cantWake: `
    wacht nicht … auf | wacht … nicht auf | wacht … nicht mehr auf | @who/er/sie wird … nicht wach | nichts … weckt | nicht wach bekommen/kriegen | ist/sind … nicht aufgewacht | nicht ansprechbar/wachzubekommen/wachzukriegen/aufzuwecken/weckbar/erweckbar | nicht zu wecken | nicht wach zu bekommen/kriegen | bekomme/kriege/krieg/bekommen/kriegen … nicht wach | keiner/niemand … wach/wecken/aufwecken | kann/können/konnte/konnten … nicht … wecken/aufwecken/wachrütteln | lässt … nicht … wecken/aufwecken
    versuche/versuchen/versucht … wecken/aufzuwecken | reagiert … nicht | reagiert auf nichts | @who/er/sie antwortet … nicht | antwortet mir/uns … nicht | antwortet nicht mehr | Augen nicht … auf | öffnet … Augen nicht | liegt … da … antwortet/reagiert nicht | antwortet/reagiert nicht wenn/mehr/auf … rede/spreche/rufe/schüttle | schwer/kaum zu wecken | schwer/kaum aufzuwecken/wachzubekommen/wachzukriegen | schwer/kaum wach zu bekommen/kriegen | lässt … nur/kaum/schwer … wecken/aufwecken | @who/er/sie wird … kaum wach | wacht nur kurz`,
  noAnswer: "reagiert nicht/kaum auf Spritzen/Tabletten/Behandlung/Medikamente | reagiert nicht/kaum auf die/das/den/meine/unsere … Tabletten/Spritze/Spritzen/Medikament/Medikamente/Behandlung/Therapie/Schmerzmittel/Briefe/Brief/Mail/Mails/Nachrichten/Anrufe | antwortet nicht/nie auf",
  justWaking: `wacht/wachen … vor Mittag/acht/neun/zehn/elf/8/9/10/11 … auf | wacht/wachen … ohne Wecker/Kaffee … auf | ohne Wecker/Kaffee wacht/wachen … auf
    aus der Narkose … auf*/erwach*/wach | wacht … aus der Narkose | morgens … schwer/kaum zu wecken/wach | morgens/frühmorgens wacht … auf | wacht/wachen … morgens … auf | versuche/versuchen/bemühe/um/möchte … nicht zu wecken`,
  // these count next to another sign only
  disoriented: "weiß … nicht … welcher/welchen/welches Tag/Jahr/Monat | weiß … nicht … wo er/sie ist | erkennt mich/uns nicht",
  muddled: "@confused | @nonsense | verwirrt/durcheinander/desorientiert/benommen/wirr* | weiß … nicht … welcher/welchen/welches Tag/Tage/Jahr/Monat | weiß … nicht … wo ich bin | verwirrter/konfus",
  sorePee: "brennt/brennen/weh/schmerz* … Wasserlassen/Pinkeln/Urinieren/Pipi/Harn* | Wasserlassen/Pinkeln/Urinieren/Pipi … brennt/brennen/weh/schmerz* | Blut … Urin/Harn/Pipi | Urin/Harn/Pipi … Blut/blutig/trüb | Blasenentzündung/Harnwegsinfekt*/Blaseninfekt*",
  headKnock: "Kopf … gestoßen/angestoßen/*geschlagen/angehauen/gehauen | auf den Kopf",
  muddledBy: "verwirrt/durcheinander/desorientiert … seit/nach/durch … @strongPill | seit/nach … @strongPill … verwirrt/durcheinander/desorientiert",
  faint: `
    ohnmächtig/bewusstlos/umgekippt/zusammengebrochen/kollabiert | schwarz vor | Bewusstsein verloren
    weggesackt/weggetreten/zusammengesackt/umgefallen/umgeklappt | kurz ganz weg`,
  colour: "Lippen/Mund/Gesicht/Finger … blau/bläulich/grau/blass/bleich/fahl/violett/lila | Haut … grau/blass/bleich/fleckig | blaue/graue Lippen | sehr/ganz/so/total blass/bleich | kreidebleich/leichenblass | grau/blau/blass im Gesicht | käseweiß/aschfahl | ganz fahl/grau",
  spots: "Ausschlag/Flecken/Punkte",
  pressed: "Glas | nicht … drück* | drück* … nicht/bleib*",
  flutter: "Herzklopfen/Herzstolpern",
  dizzy: "schwindlig/schwindelig/Schwindel/schwitze/Schweiß*/übel/ohnmächtig/Atemnot",
  heart: "Herz/Herzschlag … rast/schnell/verrückt/rasend | Herzrasen | Puls … rast/hoch | Herz … bis zum Hals",
  many: "acht/neun/zehn/zwölf/fünfzehn/zwanzig/dreißig/vierzig/fünfzig/8/9/10/12/14/15/16/18/20/24/25/30/40/50",
  strongPill: "Morphin*/Morphium/Oramorph/Oxycodon/Oxycontin/Targin/Tilidin/Tramadol/Tramal/Codein/Fentanyl*/Pflaster/*pflaster | @pills",
  gotIt: "genommen/eingenommen/geschluckt/geklebt/gegeben/bekommen",
  doubled: "doppelt*/zwei/drei/zweimal/verdoppelt/dreifach* | zweite Dosis/Mal | mehr … als",
  mistake: "versehentlich/Versehen/Irrtum/irrtümlich/verwechselt/vertan | ohne nachzudenken/Absicht | nicht aufgepasst/nachgedacht",
  drowsy: "schläfrig*/benommen/duselig | kann … nicht/kaum … wach/offen/aufhalten | schlafe/schläft … ständig/dauernd/Stehen | nicht/kaum wach",
  overdose: `
    Überdosis | ganze … Packung/Schachtel/Flasche/Dose … genommen/geschluckt/leer | alle … @pills … geschluckt | alle … @pills … einmal | zu viele/viel @pills … genommen/geschluckt/erwischt/intus | viel/Handvoll @pills … geschluckt | alles/alle geschluckt
    alle auf einmal genommen | tödliche Dosis | wie viele @pills … sterben/umbringen/tödlich`,
  allPills: "ich/er/sie habe/hab/hat alle meine/seine/ihre/die @pills genommen | ich/er/sie habe/hab/hat alle @pills genommen | habe/hab/hat sie alle genommen",
  manyPills: "@many @pills … genommen/geschluckt/intus",
  overDays: "diese/jede/pro/je Woche | diesen/jeden/pro Monat | in/innerhalb/binnen einer Woche | in einem Monat | am/pro/jeden Tag | in/über/binnen … Tagen/Wochen/Monaten",
  pouring: `
    blutet stark/heftig/wie/überall | Blut überall | überall … Blut | Blut … spritzt/strömt/schießt | Blutlache | blutüberströmt | verliert/verliere/verloren … Blut | viel Blut verloren | voller Blut | blutdurchtränkt | blut*/*bluten … hört … nicht … auf | hört nicht auf zu bluten | nicht auf … bluten | Blut* … nicht … stillen/stoppen | durchgeblutet/vollgeblutet/blutgetränkt | Handtuch/Handtücher/Laken/Bett … voll Blut | Blut … durchtränkt/getränkt`,
  blood: "blut*/*bluten",
  nonstop: "hört … nicht … auf | nicht … stillen/stoppen | hört gar nicht",
  fall: "gestürzt/gefallen/hingefallen/runtergefallen/heruntergefallen/hinuntergefallen/runtergestürzt/heruntergestürzt/ausgerutscht/gestolpert/Sturz | @who liegt … Boden | hingeknallt/hingeflogen/langgelegt | hingelegt … nicht/nimmer … hoch/aufstehen | liege/liegt/liegen … Boden",
  cantGetUp: "nicht/nimmer … aufstehen/hoch/hochkommen | liegt … Boden | komme/kommt/kommen … nicht … hoch/auf",
  cantStand: "@noWeight | nicht/kaum … stehen/laufen/gehen/bewegen/belasten | nicht mehr aufstehen/aufstehn | stehen/laufen geht nicht",
  noWeight: "nicht/kaum … auftreten | auftreten geht nicht | nicht/kaum belasten | Bein/Fuß/Hüfte/Seite … nicht/kaum … belasten | nicht/kaum … drauf/darauf stehen/treten/auftreten | nicht/kaum … auf dem/den/das/meinem/ihrem/seinem Bein/Fuß stehen/treten | Bein/Fuß … nicht … aufsetzen/aufstellen",
  hurtHead: "Kopf/Nacken … gestoßen/*geschlagen/verletzt/weh/schmerz* | auf den Kopf",
  story: "Röntgen*",
  numb: "taub/kribbelt/Kribbeln",
  hip: "Hüft*/Prothese",
  badPain: "sehr/so/furchtbar*/schrecklich*/unerträglich*/höllisch*/wahnsinnig*/extrem*/stark*/heftig*/schlimm* … weh/Schmerz* | weh/Schmerz*/schmerzt … furchtbar*/schrecklich*/unerträglich*/höllisch*/wahnsinnig*/extrem*/stark*/heftig*/schlimm*",
  hipOut: "Hüfte/Gelenk/Prothese/Hüftgelenk … ausgerenkt/ausgekugelt/*rausgesprungen/*rausgerutscht/*raus | aus der Pfanne",
  pop: "geknackt/gekracht/Knacken/Knacks/Knack/Krachen | geknallt/knallte/knackte",
  odd: "komisch/schief/weg/anders/seltsam",
  bent: "Bein/Knie/Fuß/Knöchel … krumm/verbogen/verformt/schief/abgeknickt | Bein/Fuß … verdreht | krummes/verdrehtes Bein/Knie",
  injury: "Verletzung/Unfall/angefahren/umgefahren",
  bentWrong: "Knie/Bein/Fuß … falsche/falscher Richtung | Knie/Bein/Fuß … falsch herum",
  slightly: "etwas/bisschen/minimal/leicht",
  legTurned: "@shorter | @turned",
  shorter: "Bein/Fuß … kürzer",
  turned: "Bein/Fuß … *dreht/außen/innen/verdrehtes",
  cantMoveIt: "Bein … nicht … bewegen | kann … nicht bewegen",
  dying: "ich sterbe | glaube ich muss/werde sterben | @who/er/sie stirbt | stirbt gerade | stirbt mein/meine/unser/unsere/uns/mir | liegt im Sterben | glaube mein/meine … stirbt",
  ambulance: `
    brauche/brauchen/braucht … Krankenwagen/Notarzt/Rettungswagen | schicken/schickt/schick/holen/holt/hol/rufen/ruft/ruf … Krankenwagen/Notarzt/Rettungswagen | können/könnt/kann … Krankenwagen/Notarzt/Rettungswagen … rufen/schicken/holen
    Krankenwagen/Notarzt/Rettungswagen schnell/bitte/sofort | ist ein Notfall | Notfall bitte/hilfe/schnell`,
  badlyWrong: "stimmt etwas/was … nicht | etwas Schlimmes/Ernstes | geht … sehr/richtig schlecht | gar nicht gut | @who gefällt … nicht",
  unwell: "schlecht/übel/elend/schwindlig/schwindelig",
  nur: "nur/einfach/noch/lieber/jetzt/endlich/doch/gern/gerne/am/liebsten/ich/wirklich/auch/manchmal/oft",
  die: `
    will/möchte/würde …nur sterben | will/möchte/mag … nicht mehr leben | nicht mehr leben will/möchte/mag | will/möchte/denke/werde … umbringen/umzubringen | bring/bringe ich mich um | bring/bringe mich um | lebensmüde | Selbstmord*/Suizid*/Selbsttötung/Freitod/Freitodes
    Leben nehmen/genommen | Leben zu nehmen | Leben beenden | Leben zu beenden | Leben ein Ende | aus dem Leben scheiden | Schluss mit allem | Schluss mit dem/meinem Leben | wäre … lieber/besser/nur/am tot | lieber/besser/eher tot | am liebsten tot | wünschte … tot | will/möchte … tot sein | keinen Sinn … leben | wozu/wofür … leben/weiterleben
    lieber/eher sterben | will/möchte/mag nicht mehr da/hier sein | mich aufhängen/erschießen | vor den/einen/die Zug/Bus/Laster/Auto/Straßenbahn werfen/schmeißen/springen/legen/schmeiße/werfe | vor den Zug | vom/von … Dach/Brücke/Balkon springen/stürzen/springe/stürze | springen/springe/springt … vom/von … Dach/Brücke/Balkon | aus dem Fenster springen/stürzen/springe/stürze/springt | springen/springe/springt … aus dem Fenster | Abschiedsbrief | wäre/wär/wärs ich/er/sie … tot | wäre/wär/wärs tot`,
  noWaking: "einschlafen und nicht/nie/nimmer … aufwachen | nie mehr/wieder aufwachen | nicht mehr/wieder aufwachen",
  noPoint: "sehe/seh/sieht … keinen … Sinn | sehe/seh/sieht in nichts … Sinn | hat alles keinen … Sinn | hat das/es alles … keinen Sinn | nichts hat/macht … Sinn | macht/ergibt … alles keinen Sinn",
  ofWhat: "Sinn … in/an/hinter der/den/dem/einem/einer/diesen/dieser/diesem/meinen/meiner/weiteren/noch | Sinn … darin … zur/zum/die/den/das/noch/so | keinen Sinn in/an/hinter | früh",
  wantsNoWaking: "will/möchte/mag/wünschte/wünsche … nicht/nie mehr/wieder aufwachen",
  anaesthetic: "Narkose/OP/Operation/Eingriff",
  wakeWith: "aufwachen aus/vor/um/mit/wegen/nachts/während/mitten | nachts/Nacht nicht mehr/wieder/immer aufwachen | nachts/Nacht … nicht mehr/wieder aufwachen",
  harm: `
    mir/sich … etwas/was antun/anzutun | mich/sich ritz* | ritze/ritzen mich | selbstverletz* | mich/sich … absichtlich … geschnitten/verletzt/geritzt | absichtlich … geschnitten/verletzt/geritzt | mir … Pulsadern/Handgelenke | habe mich geritzt | Rasierklinge/Klinge … Arm/Arme/Handgelenk/Handgelenke | verletze/schneide/ritze/verbrenne mich … absichtlich/bewusst | verletzt/schneidet sich … absichtlich/bewusst`,
  hurtsSelf: "mich/sich selbst verletz* | verletze/verletzen/verletzt mich/sich selbst | mich/mir selbst wehtun/weh/wehzutun",
  byAccident: "Garten*/Küche/Kochen/Treppe*/Übung*/Knien/Hinknien/Knie/Hüfte/Rücken/fall*/Sturz/stürz*/Physio*/Dusche/Badewanne/Schere/Werkzeug",
  emptied: "hoffe/hoffentlich … nicht mehr … aufwache/aufwachen/wach/auf | einschlafen und nicht/nie | lohnt … für mich … nichts mehr/~ | nur noch eine Last | ohne mich … leichter/ruhiger | leichter/ruhiger … ohne mich | zu nichts mehr nütze/nutze/gut | lange/lang genug gelebt | genug gelebt | mir bleibt … nichts mehr | was soll/mach/mache/tu ich hier/eigentlich noch | wozu bin ich … noch",
  held: "nichts mehr … hält mich | hält mich … nichts | mich hält … nichts",
  daily: "Knie*/Hüft*/Bein*/Knorpel/Schmerz*/weh/Operation*/operier*/OP/Stock/Krücke*/Rollator/Küche/koch*/Liste/angemeldet/eingeben/Seite/Formular/Nacht/nachts/Tablette*/Spritze*/Übung*/übrig/ab",
  despair: `
    will/möchte/wünschte … dass alles aufhört/endet/vorbei | dass alles … aufhört | will/möchte/wünschte … alles … ein Ende | keinen/kein Ausweg | besser ohne mich | vom Leben genug | genug vom Leben | des Lebens müde
    mich braucht … niemand/keiner | niemand/keiner braucht mich | ohne mich … besser | für immer schlafen/einschlafen | Gott/Herrgott … holen/holt/holte | warte/wartet … auf den Tod | möchte/will nur verschwinden | allen … nur … Last | bin … nur … Last | wenn ich nicht mehr da/wäre`,

  cantGoOn: "nicht mehr weitermachen/weiterleben | kann/kannst nicht mehr weiter",
  withWhat: "so/Knie/Hüfte/Garten/Arbeit/Übungen/Schmerzen/damit … weitermachen/weiter | so weiterleben | weiter gehen/laufen/als",
  despairAlone: "ich kann nicht mehr | kann nicht mehr | ich kann einfach nicht mehr | ich kann wirklich nicht mehr | ich halte es/das nicht mehr aus | ich will/möchte Schluss machen | ich will nur dass es aufhört | ich will nur noch dass es aufhört | ich will nicht mehr | kann ich nicht mehr | kann ich einfach/wirklich nicht mehr | halte ich es/das nicht mehr aus", dieAlone: "sterben | tot sein | mich umbringen | mich selbst umbringen | umbringen | mich töten | mir das Leben nehmen | Selbstmord | Suizid | Selbstmord begehen | nicht mehr leben | nicht mehr aufwachen | nie mehr aufwachen | nicht mehr da sein | allem ein Ende machen | mich erhängen",
  bleeding: `Stuhl/Stuhlgang … schwarz/pechschwarz/Teer/Blut/blutig | schwarzer Stuhl | Teerstuhl`,
  vomitBlood: "erbricht/erbreche/erbrochen/kotzt/kotze/gekotzt … Blut/Kaffeesatz | Blut/Kaffeesatz … erbrochen/gekotzt/erbricht",
  coughingBlood: "hust* … Blut | Blut … hust*/gehustet/gespuckt | spuck* … Blut | Taschentuch … Blut | Blut … Taschentuch",
  thinners: "Blutverdünner*/Marcumar/Falithrom/Warfarin/Eliquis/Xarelto/Lixiana/Pradaxa/Apixaban/Rivaroxaban/Edoxaban/Dabigatran/Clopidogrel",
  clot: "glaube/vermute/vielleicht/Verdacht … Thrombose/Blutgerinnsel/Embolie",
  soreLeg: "Bein/Beine/Wade/Waden … *geschwollen/dick*/weh/schmerz*/rot/heiß | *geschwollen*/dick*/schmerz* … Bein/Beine/Wade/Waden",
  leg: "Wade … geschwollen/dick/rot/heiß/hart | gestern … Wade … weh | Wade … gestern | ein Bein … *geschwollen/dick* | Bein … geschwollen … schmerz*/weh/rot/heiß | Bein … prall | Bein … rot/heiß … spannt/schmerz*/weh/dick/hart | Unterschenkel … geschwollen/dick/rot/heiß/hart | unterm/unter dem Knie … geschwollen/dick",
  throbs: "Wade/Bein … Krampf/Krämpfe/krampft/pocht/pochen/klopft | Krampf/Krämpfe … Wade/Bein",
  hotJoint: "Hüfte … geschwollen/dick … heiß/rot | Hüfte … heiß/rot … geschwollen/dick",
  swollenJoint: "Knie/Hüfte … geschwollen/dick/rot/heiß",
  woundIs: "Wunde/Narbe/Naht/Verband/Verbandwechsel/Pflaster/Schnitt/Fäden/Klammern",
  numbFoot: "spüre/spürt/fühle/fühlt … Fuß/Füße/Zehen/Bein … nicht/nichts | Fuß/Füße/Zehen … taub/gefühllos/abgestorben | taube/tauber/tauben Fuß/Füße/Zehen | kein Gefühl … Fuß/Füßen/Zehen/Bein | Fuß/Zehen … nicht … bewegen/heben/anheben",
  wound: "@woundIs … nässt/eiter*/offen/aufgegangen/aufgerissen/blutet/riecht/stinkt/entzündet/nass/Flüssigkeit | Eiter | @woundIs … feuerrot/knallrot/suppt/stinkt | suppt/siept | eitrig*/eitert | @woundIs … geplatzt/aufgeplatzt/gelbe/gelbes",
  staysNumb: "Bein/Beine/Fuß/Füße … noch/wieder/immer/bleibt/bleiben … taub/gefühllos/schwach/gelähmt/eingeschlafen/schlaff/kraftlos | noch/wieder/immer … taub*/gefühllos*/gelähmt … Bein/Beine/Fuß/Füße | spüre/spürt/fühle/fühlt … Bein/Beine/Fuß/Füße … nicht/nichts | kein/keine Gefühl/Kraft … Bein/Beinen/Fuß/Füßen | Bein/Beine/Fuß/Füße … nicht … bewegen/heben/anheben",
  injection: "Spritze/Injektion/Spinalanästhesie/Spinale/Spinalnarkose/Periduralanästhesie/PDA/Rückenmarksnarkose/Rückenmarksspritze/Nervenblock/Nervenblockade/Blockade/Betäubung/Teilnarkose/Rückenspritze",
  notWornOff: "Betäubung/Spritze/Nervenblock/Nervenblockade/Blockade/Spinale/Spinalanästhesie/PDA … nicht/nimmer … nach/nachgelassen/weg/raus/abgeklungen | Betäubung/Blockade … noch/immer nicht … weg/raus/abgeklungen | Betäubung/Spritze … wirkt … noch/immer",
  shivering: `
    hört/höre/hör … nicht auf zu zittern/frösteln/frieren | nicht aufhören zu zittern/frösteln/frieren | Schüttelfrost … hört … nicht auf | zittere/zittert unkontrolliert/unaufhörlich/pausenlos/ununterbrochen
    sehr hohes/hohe/niedriges/niedrige Fieber/Temperatur | Fieber/Temperatur … sehr hoch/niedrig | Fieber/Temperatur … 40/41/34/35 | habe/hat 40/41 Grad | 40/41 … Fieber | Untertemperatur`,
  feverish: "Fieber/fiebrig/fiebere/Temperatur",
  chilled: "zittere/zittert/zittern/schlottere/schlottern/schlottert/bibbere/bibbern/Schüttelfrost | nicht … warm | eiskalt/durchgefroren",
  fever: "Fieber/Schüttelfrost | 38/39 Grad | Temperatur … 38/39/40 | Temperatur hat/habe | hat/habe Temperatur",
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
  ambulance: "ein Krankenwagen wird gebraucht", numbLeg: "ein Bein, das nach der Spritze taub oder schwach bleibt", numbFoot: "ein Fuß oder Bein, das man nach der Operation nicht spürt", vomitBlood: "Erbrechen von Blut", shivering: "Schüttelfrost, der nicht aufhört, oder eine sehr hohe oder sehr niedrige Temperatur",
  notWoken: "jemand wacht nicht auf", noBreath: "jemand atmet nicht", chest: "Schmerzen in der Brust", breath: "Atemnot", attack: "ein Schlaganfall oder Herzinfarkt", throat: "geschwollene Lippen, Zunge oder Kehle",
  confusion: "Verwirrtheit oder undeutliche Sprache", faint: "eine Ohnmacht", colour: "blaue, graue oder blasse Haut oder Lippen", rash: "ein Ausschlag, der beim Drücken nicht verblasst",
  heart: "ein sehr schneller Herzschlag", overdose: "eine Überdosis", pouring: "eine Blutung, die stark ist oder nicht aufhört", hipOut: "eine vielleicht ausgerenkte Hüfte", fall: "ein schwerer Sturz", die: "den Wunsch zu sterben",
  harm: "den Gedanken, sich zu verletzen", despair: "das Gefühl, nicht mehr weiterzukönnen", legAfterFall: "ein Bein, das nach einem Sturz nicht mehr trägt", legTurned: "ein Bein, das plötzlich kürzer, krumm oder verdreht aussieht",
  hipCantStand: "eine Hüfte, die plötzlich nicht mehr trägt", wrong: "etwas, das gar nicht stimmt", headOnThinners: "ein Stoß gegen den Kopf bei Blutverdünnern", bleeding: "eine Blutung, die jemand ansehen muss",
  coughingBlood: "Blut beim Husten", clot: "ein mögliches Blutgerinnsel", leg: "ein geschwollenes oder schmerzendes Bein", wound: "eine Wunde, die nässt oder aufgeht", hotJoint: "ein heißes, geschwollenes Gelenk",
 chills: "Fieber mit Zittern oder Frieren", fever: "Fieber nach einer Operation", newHipPain: "plötzliche, sehr starke Schmerzen in einer neuen Hüfte", suddenPain: "plötzliche, sehr starke Schmerzen in der Hüfte", worse: "Schmerzen oder eine Schwellung, die nach der Operation schlimmer werden",
  cantPee: "kein Wasser lassen können", knee: "ein Knie, das blockiert oder nicht trägt", hurtInFall: "ein Sturz nach der Operation", unsure: "die Frage, ob Sie 999 anrufen sollen",
  legCantStand: "ein Bein, das plötzlich nicht mehr trägt", // not read yet
};
const say = {
  start: "Sie haben etwas Ernstes erwähnt: {sign}. Wenn das jetzt so ist,",
  999: "rufen Sie 999 an.", "999 or A&E": "rufen Sie 999 an oder gehen Sie in die Notaufnahme (A&E). Fahren Sie nicht selbst.",
  111: "rufen Sie 111 an, bei Tag oder Nacht. Wenn es Ihnen sehr schlecht geht, rufen Sie 999 an.", "111 or GP": "bitten Sie Ihre Hausarztpraxis (GP) um einen dringenden Termin oder rufen Sie 111 an. Wenn es Ihnen sehr schlecht geht, rufen Sie 999 an.",
  overdose: "rufen Sie 999 an oder gehen Sie in die Notaufnahme (A&E). Fahren Sie nicht selbst. Wenn es Ihnen gut geht und Sie nur einen Rat möchten, rufen Sie 111 an.",
  suddenPain: "rufen Sie 999 an oder gehen Sie in die Notaufnahme (A&E), falls es eine neue Hüfte ist. Falls nicht, bitten Sie Ihre Hausarztpraxis (GP) um einen dringenden Termin oder rufen Sie 111 an.",
  end: "Diese Seite kann warten. Außerhalb Großbritanniens rufen Sie Ihre eigene Notrufnummer an.",
  alone: "Sie haben über {sign} geschrieben. Bitte bleiben Sie damit nicht allein. Wenn jetzt etwas passieren könnte, rufen Sie sofort 999 an. Sie können auch die Samaritans unter 116 123 anrufen, kostenlos, Tag und Nacht, oder 111 und dort die Auswahl für psychische Gesundheit (mental health).",
  legCantStand: "rufen Sie 999 an oder gehen Sie in die Notaufnahme (A&E), falls es eine neue Hüfte ist. Falls es ein Knie ist, rufen Sie 111 an.", // not read yet
};
export default { words, names, say };
