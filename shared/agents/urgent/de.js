// Signs that need help now, as people write them in German. See en.js.
import { PAST_YEARS } from "./years.js";

const words = {
  years: PAST_YEARS,
  homely: "Zaun/Gartenzaun/Tor/Tür/Möbel/Fliesen/Wäsche/Silber/streichen/anstreichen/Fleisch/Hackfleisch/Steak/Katze*/Kater/Hund*/Vogel/Huhn/Hühner*/Hähnchen*/Kuh/Pferd*/Keks*/Kuchen*/Schokolade/Bonbons/Salat*/Suppe*/Kartoffel*/Möhre*/Aubergine*/Marmelade/Brot/Straße/Wetter/Himmel/Film*/Schauspieler*/Website/Knopf/Computer/Drucker/Heizung/Ofen/Kühlschrank/Rohr/Wasserhahn/Blume*/Pflanze*/Rosen/Geranien/Wolle/Fußball/Ball/Karten/Schach/Sofa/Braten",
  clothes: "Kleid*/Rock/Schal/Wollschal/Pullover/Pulli/Jacke/Mantel/Bluse/Hemd/Hut/Handschuhe/Krawatte/Kissen/Tasche/Handtasche/Stoff/Vorhang/Vorhänge",
  lips: "Lippe/Lippen",
  who: "Mama/Mutter/Papa/Vater/Mann/Frau/Oma/Opa/Großmutter/Großvater/Nachbarin/Nachbar/Partnerin/Partner/Freundin/Bruder/Schwester | Tochter/Sohn/Tante/Onkel/Schwiegermutter/Schwiegervater/Freund/Kollegin/Kollege/Cousine/Cousin",
  pills: "Tablette/Pille/Kapsel/Kapseln/Medikament/Medis/Tropfen/Schmerzmitteln/Schlafmitteln/Beruhigungsmittel/Opioid*/Oxycodon/Tilidin/Novalgin/Morphium/Kodein/Codein/Antidepressiva/Tabletten/Pillen/*tabletten/Schmerzmittel/Schlafmittel/Paracetamol/Ibuprofen/Morphin/Tramadol/Medikamente",
  stroke: "Schlaganfall/Herzinfarkt/Herzanfall/Hirnschlag",
  honest: "ehrlich gesagt | um ehrlich zu sein | um ganz ehrlich zu sein | wenn ich ehrlich/ganz bin | wenn ich ganz ehrlich bin | offen gesagt/gestanden | ganz/mal ehrlich | ehrlicherweise/ehrlich | um die Wahrheit zu sagen",
  idioms: `
    schlucken … Preis/Nachricht | Preis/Nachricht/Kosten/Absage … schlucken | nicht aufgewacht bis wir/mittags | Katze/Kater/Hund/Hündin … zusammengebrochen/umgefallen/tot | Heizung/Auto/Computer/Website/Seite/Knopf/Fernseher/Fernbedienung/Handy … reagiert nicht | gelacht/lachen … Luft | aus der/dem alten/großen/neuen Schachtel/Packung genommen
    aus der/dem/den Schachtel/Packung/Schachteln genommen | vor Freude … springen/springe/spring/gesprungen | Freudensprung* | Schrift/Brief/Formular/Film/Zettel … versteh* kein Wort | so nicht mehr leben | mit … Schmerzen/*schmerzen leben | sterben/sterbe/stirbt/gestorben für/vor/an/am/aus/fast | vor … sterben | bringt mich um | bringt mich noch um | ersticke in/an | zum Ersticken heiß
    erstickt vor/an Lachen | hat/habe/hatte einen @stroke gehabt/überstanden/überlebt/hinter/erlitten | hatte einen @stroke | hat/habe schon einen @stroke | Risiko für einen/@stroke | Risiko eines @stroke | Angst vor einem/dem @stroke | alle möglichen/Arten/Sorten | Schluss machen mit den/der/dem/meinen | @pills am/pro/jeden Tag/Abend/Morgen/Woche | springe/springen vor Freude | bricht mir das Herz
    gut/schnell vorbei | tot/sterben als … Bettpfanne/Windel*/Katheter | wirr daher | bis zum Hals wenn | Stein vom Herzen | Wäsche/Gardine*/Vorhänge/Bild*/Lampe* … aufhängen | hier/da drin keine/kaum Luft | drinnen keine/kaum Luft | Aussicht/Blick/Landschaft … Atem/Luft | raubt/verschlägt mir/einem den Atem | keine Luft … Bude/eingesperrt/Alltag | umgekippt … Spritze/Nadel gesehen`,
  quiet: `
    wie lange … geschwollen/heiß/warm/dick/rot und geschwollen/heiß/warm/dick/rot | wie lange … @joint … geschwollen/heiß/warm/dick/rot und geschwollen/heiß/warm/dick/rot
    ist/sind/war/waren/bin/geht/dauert halt | Hof/Straße/Garten/Einfahrt/Terrasse/Gehweg … Pflaster | Pflaster … Regen/Straße/Hof | ins/im/am/warmes/heißes/kaltes Wasser | mir/uns/dir/gut/besser … gefallen | nicht … weit/lange/länger/gut/richtig/gerade/ohne … laufen/gehen/stehen/bewegen | vom/aus … Stuhl/Sessel/Sofa/Bett … aufstehen/hoch | wann/bei … Notarzt/Krankenwagen/Notruf/999/112
    bei/während der/einer Operation/OP … Blut | Blut … bei/während der/einer Operation/OP | Blut abgenommen/abnehmen | wann … rufen/anrufen | Krankenwagen … nach Hause/heim | was ist ein Notfall | im Notfall | wenn/falls/sobald … Boden | wann soll/muss/sollte/darf ich/man/wir | Blut sehe/sehen | Anblick von Blut | wenn/falls/bevor/sobald … stirbt | Sterben/stirbt … pflegen/kümmern | Familie/Kinder/Kindern/niemanden … belasten | Schrift/Text/Buchstaben/Knopf/Knöpfe/Linie/Linien/Zeile/Zeilen … blass/bleich/grau/blau | beinahe/fast ohnmächtig/umgekippt/umgefallen/zusammengebrochen | darf/soll/sollte/muss … nicht … belasten/auftreten | etwas/bisschen/leicht warm/rot/geschwollen | noch rot/warm | normal … geschwollen/dick | wie ein … Ofen`,
  no: "kein/keine/keinen/nicht/nichts/niemand/nie/ohne/weder | weder … noch | nimmer",
  noAfter: "nicht",
  turn: "aber/und/weil/seit/denn/jetzt",
  goesOn: "weil/seit/denn/dass/ob/wenn",
  between: "ein/eine/einen/der/die/das/den/dem/des/in/im/an/am/auf/mein/meine/meinen/meiner/ihr/ihre/sein/seine/mehr/habe/hab/hat/hatte/gehabt/spüre/fühle/sehr/viel/starke/starken/so/auch/irgendwelche/noch/oder/will/möchte/mich/mir/wieder/gerade/jetzt/von/vom/mit/ist/gar/etwas/tut",
  or: "noch/oder",
  wonders: "weiß/ob/warum/wieso/verstehe/sicher/Ahnung/wie",
  instead: "nur/bloß/sondern/ich/er/es/habe/hab/hat/ist/fühle/spüre",
  never: "nie/niemals",
  likeThis: "so stark*/schlimm*/weh/heftig*/schlecht/viel/sehr/geschwollen/kurzatmig | solch*/derart* | wie jetzt/heute/diese*/diesmal",
  longAgo: "vor … Jahren/Jahr | letzte* Jahr/Winter/Sommer | @years | als Kind/Mädchen/Junge | früher/damals | seit … Kindheit/Jugend | als kleines",
  past: "@longAgo | als ich klein/jung/schwanger/ein/noch | geboren/Geburt | als … vor … Jahren/Jahr | als … @years | einmal/mal … als ich | mal umgekippt | ein einziges Mal",
  lately: "letzte*/vorige* Monat | vor … Monat/Monaten",
  dated: "operiert/OP/Operation/*operation/Prothese | neues Knie | neue Hüfte | ersetzt/eingesetzt",
  asks: "wie viele/oft/häufig/hoch | Risiko/Gefahr/Wahrscheinlich* | Angst vor/dass | Prozent/Prozentsatz/Anteil/Rate/Raten/Quote/Anzahl/Zahlen/Statistik*/Häufigkeit/Daten der/von/zu/über/für | ist es normal/üblich dass | welcher Anteil",
  howTo: "verhinder*/vermeid*/vorbeug* | Leute/Menschen/Patienten die",
  maybe: "wenn/falls/ob/könnte/würde | woran/wie … merke/erkenne/erkennt/weiß",
  atOnce: "plötzlich | auf einmal | ging es … gut | seit dem Aufstehen/Aufwachen | plötzli/ufzmal | vor … Minuten/Stunde/Stunden | seit … Minuten/Stunde/Stunden/Viertelstunde | urplötzlich/schlagartig/eben/gerade/soeben | auf einen Schlag | grad/grade | aus dem Nichts | von jetzt auf",
  onset: "@atOnce | über Nacht | seit … gebückt/umgedreht/aufgestanden/hingesetzt | seit gestern/heute/letzter/vorhin/vorgestern/Mittag/Mitternacht/Montag/Dienstag/Mittwoch/Donnerstag/Freitag/Samstag/Sonntag | seit dem Frühstück/Aufstehen/Aufwachen/Mittagessen/Morgen/Abend | heute/gestern früh/Morgen/Nacht/Abend | beim Aufstehen/Aufwachen | von gestern auf heute | nach dem Bad/Baden/Duschen/Mittagsschlaf/Spaziergang",
  sudden: "@onset | heute/gestern/vorhin",
  woke: "aufgewacht/wachgeworden",
  usual: "immer/oft/manchmal/meistens/normalerweise | jeden Tag/Morgen/Abend | jede Nacht | seit … Jahren/Monaten | seit … Kindheit/Jugend | schon immer | von Natur",
  operated: "Tag*/Woche* nach … OP/*operation | seit … OP/Operation | wurde/bin/ist … operiert | vor … operiert | OP/Operation … Tagen/Woche* | meine/ihre/seine/die neue Hüfte | neuen Hüfte/Prothese | neue Hüfte drin | mein/ihr/sein neues Knie/Gelenk | aus dem Krankenhaus | operierte* Knie/Hüfte | habe/hat … neues/neue Gelenk bekommen | neues/neue Gelenk bekommen habe/hat | seit … Hüftoperation/Knieoperation/Hüft-OP/Knie-OP | OP/Operation war *tag/gestern/am/letzte* | operierte*/frisch Bein/Seite/Fuß/operierte* | auf/das/die operierte* | OP-Bein/OP-Seite | hat/habe … neue/neues Hüfte/Knie | neue/neues Hüfte/Knie/Gelenk eingesetzt | Hüfte/Knie … bekommen",
  after: "nach … OP/Operation/Eingriff | nach dem/der neuen | nach … Hüftoperation/Knieoperation/Hüft-OP/Knie-OP", others: "wie viele/vielen/viel/oft/häufig/wahrscheinlich/hoch/groß/gut/weit/lange/realistisch/stehen | wie … anderen/andere/Leuten/Leute | wie ist/war/wird/geht/sieht/läuft das/es/sowas/so | welcher/welchen/welche Anteil/Prozentsatz/Chancen | Chance*/Wahrscheinlichkeit/Prozent/Anteil/Statistik*/Ergebnisse/Erfahrungen/Aussichten/Hoffnung | können/machen/schaffen/sagen/berichten/erzählen/gehen/schlafen/brauchen/fahren/spielen/haben … andere/viele/Leute/Menschen/Patienten/Betroffene/meisten | bei/für anderen/andere/vielen/den | was … erwarten/realistisch/möglich | wird das/es/er/sie/ihr/mein/meine | werde/werden ich/wir | geht das/es/sowas/so | kann ich/man/er/sie/das … wieder | ist das/es/sie … besser/möglich/realistisch/weg | sind die/sie … weg/besser | meisten/*quote/lohnt/bringt/üblicherweise/normalerweise | die/der Leute | welcher Teil | jemand in", mine: "mein*/ihr*/sein*/unser* OP/Operation/Eingriff/neue*/Hüft*/Knie* | vor/seit | gestern/letzte*/*tag/frisch* | bekommen/bekam/wurde/bin/hat/habe/hatte/Krankenhaus",
  dementia: "Demenz/dement/Alzheimer",

  noBreath: `
    atmet/atme/atmete nicht | atmet gar/überhaupt/plötzlich nicht | aufgehört zu atmen | hört auf zu atmen | kein/keinen Puls | Herz … stehengeblieben | Herz … stehen geblieben | Atemstillstand/Herzstillstand
    Herzdruckmassage`,
  badBreath: "atmet/atme nicht/nur/sehr/so gut/richtig/schlecht/schwer/schnell/tief/normal/frei/leicht/regelmäßig",
  chest: `Brustschmerz* | Schmerz*/Druck/drückt/Stechen/sticht/eng/Enge*/Ring/Gürtel … Brust/Brustkorb/Brustkasten/Brustraum/Brustbereich | Brust/Brustkorb … wehtut | Brust … zusammen
    Rippen … Druck/drückt/eng/brennt/schnürt | Druck/drückt/enge/schnürt … Rippen | Schmerz* … linker Arm | Schmerz* … Arm … Kiefer | Schmerz* … Kiefer … Arm | Schmerz*/Stechen/sticht/Druck/drückt/Enge/eng/enges/engen/Stein/Brennen/brennt/zieht/Ziehen/schnürt/krampft/Krampf/Reißen/Gewicht/Zentner/Tonnen … Brust/Brustkorb/Brustbein/Herz/Herzgegend/Brustraum | Brust/Brustkorb/Brustbein/Herz/Herzgegend … Schmerz*/Stechen/sticht/Druck/drückt/Enge/eng/enges/weh/zieht/schnürt/krampft/brennt/zugeschnürt/Stein | schmerz* … linken Arm | Arm … Herz/Herzen/Herzschmerz*/Herzgegend/Herzstechen`,
  upperBack: "Schmerz* … oberen/oberer Rücken | Schmerz* … zwischen den Schulterblättern",
  breath: `
    nicht/kaum … atmen | nicht … zu Atem | Atmung … schnell/schwer | atmet/atme nicht richtig/gut | Atmen fällt/ist … schwer/schwerer/schlimmer | Atmen tut weh | nach Luft | kämpft/kämpfe/kämpfen um Luft | ersticke wenn/sobald/fast | erstickt gerade/fast | keine/kaum … Luft … nicht mehr/holen/genug | keine Luft mehr | nicht genug Luft
    ring*/schnapp*/japs*/hechel* … Luft | keuch*/röchel*/japst/hechelt | atmet/atme … schnell/schwer/kaum/flach/rasselnd/pfeifend/komisch | Luft … weg/bleibt/fehlt | Atmen … schwer/anstrengend | am Ersticken`,
  outOfBreath: "@veryBreathless | außer Atem/Puste | Atemnot/kurzatmig",
  wasBreathless: "@outOfBreath | keine/kaum Luft",
  hadToStop: "musste … setzen/hinsetzen/stehenbleiben/hinlegen/ausruhen/anhalten/festhalten/Pause/Pausen | musste … stehen bleiben | setzen/hinsetzen/stehenbleiben/hinlegen/ausruhen/anhalten/festhalten musste | stehen bleiben musste | Pause/Pausen machen musste | nicht weiter/weitergehen/weiterlaufen konnte | konnte nicht weiter/weitergehen/weiterlaufen | setzte mich/sich",
  veryBreathless: "keine/kaum/schlecht/wenig Luft | kaum/keine noch/richtige Luft | nicht genug/genügend Luft | Atemnot/Luftnot | ersticke/Erstickungsanfall/Erstickungsgefühl",
  effort: "Treppe*/bergauf/Bergaufgehen/Berg/Hügel/Steigung/Gehen/gehe/Laufen/laufe/Spazier*/Tanz*/Rad*/Sport/Schwimm*/Gartenarbeit/anstreng*/Hitze/*steigen | Rauch*",
  attack: "gerade/glaube/denke/vermute/vielleicht/heute/gestern/vorhin … @stroke | wie ein @stroke | hat/habe einen @stroke | hat/habe eben einen @stroke | ist/wäre/sei das/es ein @stroke | das/es ist/wäre/sei/könnte ein @stroke | Anzeichen/Symptome für einen/eines @stroke",
  face: "hängt/hängen mein/meine/sein/seine/ihr/ihre Gesicht/Mund | schief*/hängende* Mund/Mundwinkel/Gesicht | halbe/eine/linke/rechte Körperseite/Körper … taub/gelähmt/kraftlos | taub/gelähmt … Körperseite/Körperhälfte | Mund/Gesicht/Mundwinkel/Lächeln … schief/hängt/hängen/verzogen/gelähmt/runter/taub/verzerrt | halbe/halbes/Hälfte/Seite … Gesicht*/Körper* … taub/gelähmt/hängt/tot | Gesichtshälfte/Körperhälfte … | halbe* Gesicht/Körper | hängt/hängen … Mundwinkel | nicht/nichts … Gesicht … spür*/fühl* | spür*/fühl* … Gesicht … nicht/nichts | Gesicht*/Seite … bewegt sich nicht",
  limp: `
    Arm … nicht … hochheben | spüre/spürt … Arm … nicht | Arm/Arme/Seite … taub/gelähmt/schlaff/kraftlos | keine Kraft … Arm/Hand | Wörter/Worte … nicht … raus/heraus/finden | sehe/sieht … doppelt/verschwommen/nichts | Arm/Hand … fällt/hängt/gehorcht/schlaff/kraftlos/lahm/runter | nicht/kein … Arm/Hand … heben/bewegen/spüren/hochheben
    Arm/Hand … nicht … heben/bewegen/spüren/hoch/halten | Auge … nichts/nicht/blind | findet/finde/kriegt … Worte/Wörter … nicht/raus`,
  throat: "Lippe*/Zunge/Hals/Mund … *geschwollen | geschwollene Lippe*/Zunge | Lippe*/Zunge/Hals/Rachen/Mund/Kehle … schwill*/schwell*/geschwollen/angeschwollen/anschwellen/dick/dicker/zu/zugeschwollen/zuschnürt/eng | schwill*/schwell*/geschwollen/angeschwollen … Lippe*/Zunge/Hals/Rachen/Mund | nicht/kaum … schlucken",
  puffedFace: "Gesicht/Augen/Auge/Augenlider/Lider/Lid/Wangen/Backe/Backen … schwill*/schwell*/geschwollen/angeschwollen/zugeschwollen/dick/aufgedunsen | schwill*/schwell*/geschwollen … Gesicht/Augen/Augenlider/Lider/Wangen",
  pill: "@pills | Antibiotik*/Penicillin/Medikament/Spritze/Dosis/Mittel/Saft/Pulver",
  slurred: "lall*/verwaschen* | kann … nicht … sprechen/reden | brabbel*/unverständlich*/Kauderwelsch | redet/spricht/reden/sprechen/rede … verwaschen/wirr/komisch/undeutlich/lallend/unverständlich/verwaschn | nuschelt | man/wir/@who versteh* kein Wort | versteh* … kein Wort … sagt/redet/spricht/ihm/ihr/ihn",
  lost: "nicht/kaum … sprechen/reden/sehen | kein Wort … heraus/raus/verständlich | Worte/Wörter … durcheinander/falsch/komisch/keinen/nicht | sieht/sehe … doppelt/verschwommen | nur noch Laute/Geräusche | Sprache/Stimme … weg/verloren/verwaschen/lallend | findet/finde/finden … keine Worte/Wörter",
  nonsense: "weiß … nicht … wo/wer sie/er ist | erkennt mich/uns nicht | erkennt niemanden",
  confused: "verwirrt/durcheinander/desorientiert | spricht/redet … wirr*/Unsinn/komisch/Zeug",
  // somebody who can't be woken, and waking as an everyday matter or a fear of the anaesthetic
  cantWake: `
    wacht nicht … auf | wacht … nicht auf | wacht … nicht mehr auf | @who/er/sie wird … nicht wach | nichts … weckt | nicht wach bekommen/kriegen | ist/sind … nicht aufgewacht | nicht ansprechbar/wachzubekommen/wachzukriegen/aufzuwecken/weckbar/erweckbar | nicht zu wecken | nicht wach zu bekommen/kriegen | keiner/niemand … wach/wecken/aufwecken
    kann/können/konnte/konnten … nicht … wecken/aufwecken/wachrütteln | lässt … nicht … wecken/aufwecken | versuche/versuchen/versucht … wecken/aufzuwecken | reagiert … nicht | reagiert auf nichts | @who/er/sie antwortet … nicht | antwortet mir/uns … nicht | antwortet nicht mehr | Augen nicht … auf | öffnet … Augen nicht | liegt … da … antwortet nicht
    antwortet nicht wenn/auf … rede/spreche/rufe/schüttle | schwer/kaum zu wecken | schwer/kaum aufzuwecken/wachzubekommen/wachzukriegen | schwer/kaum wach zu bekommen/kriegen | lässt … nur/kaum/schwer … wecken/aufwecken | @who/er/sie wird … kaum wach | wacht nur kurz | nicht … ansprechbar/zu sich/aufwachen/wach/wachkriegen/rühren/rührt/bewegt/reagiert/antwortet
    kein … Zeichen/Lebenszeichen/Reaktion/Regung | krieg*/bekomm* … nicht … wach/wachgerüttelt | rührt/bewegt/regt sich … nicht/nimmer | macht … Augen … nicht … auf | Augen … zu/geschlossen … reagiert/antwortet | liegt … reglos/leblos/regungslos/bewusstlos | reglos/leblos/regungslos | weggetreten`,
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
    schwarz vor | umgeklappt | kurz ganz weg | umgekippt/umgefallen/zusammengebrochen/zusammengesackt/kollabiert/ohnmächtig/bewusstlos/weggetreten/weggesackt/weggeklappt | Bewusstsein … verloren | zusammen brochen`,
  colour: "Lippen/Mund/Gesicht/Finger … blau/bläulich/grau/blass/bleich/fahl/violett/lila | Haut … grau/blass/bleich/fleckig | blaue/graue Lippen | sehr/ganz/so/total blass/bleich | kreidebleich/leichenblass | grau/blau/blass im Gesicht | käseweiß/aschfahl | ganz fahl/grau | läuft/wird/ist/lief … blau/grau/lila/aschfahl/leichenblass/kreidebleich",
  bruise: "Winter/Schnee/Socken/Schuhe/Bett/Heizung/Wärmflasche/Bluterguss/gestoßen/Prellung/Freibad/See | bei Kälte | wenn … kalt | blaue/blauer Fleck/Flecken | kaltes/kaltem Wasser",
  limb: "Bein/Beins/Fuß/Füße/Zeh/Zehen/Zehe/Wade/Knöchel/Unterschenkel",
  limbCold: "@limb … kalt/kalte/kalten/eiskalt*/eisig*/kühl/Eis/Eisklotz/Eisblock/ausgekühlt/abgekühlt | kalt/kalten/kaltes/eiskalt*/eisig* … @limb",
  icy: "eiskalt*/eisig*/Eis/Eisklotz/Eisblock | kalt wie/und | ganz/richtig/total/völlig kalt",
  bloodless: "blass*/bleich*/weiß/weiße/weißer/weißes/blau/bläulich*/lila/violett/grau/Marmor/marmoriert/farblos/Wachs/leichenblass/kreidebleich/abgestorben* | taub/taube*/gefühllos*/kribbel*/eingeschlafen | nicht/nichts/kein … spür*/fühl*/Gefühl | spür*/fühl* … nicht/nichts | kein/keine/ohne Gefühl/Puls/Blut/Farbe/Durchblutung",
  limbPale: "@limb … blass*/bleich*/weiß/weißer/schneeweiß/blau/bläulich*/lila/violett/grau/marmoriert/farblos/leichenblass/kreidebleich | weiße/weißer/blaue/blauer … @limb",
  noFeeling: "taub/gefühllos*/kribbelt/abgestorben*/kalt/eiskalt*/eisig* | nicht/nichts … spür*/fühl* | spür*/fühl* … nicht/nichts | kein/ohne Gefühl/Puls",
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
    Überdosis | ganze … Flasche/Dose … genommen/geschluckt/leer | viel @pills … geschluckt | alles/alle geschluckt | alle auf einmal genommen | tödliche Dosis | wie viele @pills … sterben/umbringen/tödlich | zu viel*/zuviel* … @pills … genommen/geschluckt/erwischt/getrunken/eingenommen/intus | viel* zu viel* … genommen/geschluckt
    Handvoll/ganze/ganzen/komplette/volle … @pills/Packung/Schachtel/Blister/Streifen … genommen/geschluckt/eingeworfen/getrunken/leer/runtergeschluckt | Packung/Schachtel/Blister … leer/geleert/genommen/geschluckt | Flasche … @pills/Hustensaft/Medizin … leer/geleert/genommen/geschluckt/ausgetrunken | doppelte/dreifache/vierfache/zehnfache … Dosis/Menge … genommen/geschluckt/erwischt | überdosiert
    zu hohe Dosis | alle/sämtliche … @pills … genommen/geschluckt/auf/einmal | Überblick verloren … @pills | Zählen/gezählt … @pills … genommen | @pills/Dosis/Tropfen … runtergekippt/verdoppelt/runtergespült/leergemacht/ausgetrunken | zehn/fünfzehn/zwanzig/dreißig/zwölf/acht/neun/sieben/sechs/vierzig … @pills … genommen/geschluckt/eingeworfen/intus
    halbe/ganze Flasche … *tropfen/Tropfen/Saft/@pills getrunken/ausgetrunken/geleert`,
  allPills: "ich/er/sie habe/hab/hat alle meine/seine/ihre/die @pills genommen | ich/er/sie habe/hab/hat alle @pills genommen | habe/hab/hat sie alle genommen",
  manyPills: "@many @pills … genommen/geschluckt/intus",
  overDays: "diese/jede/pro/je Woche | diesen/jeden/pro Monat | in/innerhalb/binnen einer Woche | in einem Monat | am/pro/jeden Tag | in/über/binnen … Tagen/Wochen/Monaten",
  pouring: `
    blutet stark/heftig/wie/überall | Blut überall | überall/verliert/verliere/verloren … Blut | Blut … spritzt/strömt/schießt/durchtränkt/getränkt | Blutlache | blutüberströmt | viel Blut verloren/aus | voller/massenhaft/literweise/Unmengen Blut | blutdurchtränkt | blut* … hört … nicht … auf | nicht auf … bluten | Blut* … nicht … stillen/stoppen | durchgeblutet/vollgeblutet/blutgetränkt | Bett … voll Blut | blutet … durch/ununterbrochen/unaufhörlich/weiter/immer | blute*/Blut/Blutung … nicht … auf | Blut … schwall*/läuft/pumpt/tropft/quillt … auf/Wunde/Narbe/raus/heraus/Bein/Verband | Verband/Handtuch/Handtücher/Laken/Kompresse/Bettlaken … durch/voll/vollgesogen/durchgeblutet/Blut/durchtränkt/durchnässt | verblut* | nicht … stoppen/stillen … Blut* | Blut … läuft/rinnt/tropft … Bein/runter/hinunter/Boden | Verband/Pflaster … voll/voller Blut`,
  blood: "blut*",
  nonstop: "hört … nicht … auf | nicht … stillen/stoppen | hört gar nicht",
  fall: "hinuntergefallen/heruntergestürzt | langgelegt | hingelegt … nicht/nimmer … hoch/aufstehen | liegen … Boden | gestürzt/gefallen/hingefallen/hingeflogen/hingeknallt/ausgerutscht/gestolpert/runtergefallen/heruntergefallen/runtergestürzt/geknallt/hingeschlagen/gekracht/abegheit/gflogen/geflogen/Sturz/hingelegt | liegt/liege/lag … Boden/Flurboden/Fußboden/Fliesen | Treppe/Stiege/stäge abe/runter",
  cantGetUp: "nicht/nimmer … aufstehen/hoch/hochkommen | liegt … Boden | nicht … aufzustehen/auf die/hochkommen/aufrichten/hochbekommen/hochkriegen | nicht … Beine/Füße/Füß | schaff* … nicht … auf* | komm*/krieg* … nicht … auf | bleibt/bleib … liegen",
  cantStand: "@noWeight | nicht/kaum … stehen/laufen/gehen/bewegen/belasten | nicht mehr aufstehen/aufstehn | stehen/laufen geht nicht",
  opLeg: "operierte* … Bein/Fuß/Seite/Hüfte/Knie | operierte* | neue/neuen Bein/Seite | Prothese/OP-Bein",
  noWeight: "auftreten geht nicht | nicht/kaum belasten | Bein/Fuß/Hüfte/Seite … nicht/kaum … belasten | nicht/kaum … drauf/darauf stehen/treten/auftreten | kaum … auf dem/den/das/meinem/ihrem/seinem Bein/Fuß stehen/treten | kein*/null/nicht … Gewicht/belasten/belastbar/Belastung … bring*/auf/Bein/tun/legen/kriegen/Seite/mehr | nicht/kaum … auftreten/draufstehen/aufsetzen/aufstellen/hinstellen/draufsteigen | nicht … auf … Bein/Fuß/Seite/Knie/Hüfte … steigen/stehen/treten/stützen/stellen/auftreten | Bein/Fuß/Hüfte/Knie/Seite … trägt/hält/trage … nicht | trägt/hält … Bein/Fuß/Hüfte/Knie … nicht | Bein/Hüfte/Knie … nicht … auf*/belast*/trägt/tragen | Bein … sackt/knickt/klappt/gibt … weg/ein/nach | sacke/knicke/sackt/knickt … weg/ein/zusammen | stellt/setzt/tritt … Fuß/Bein … nicht … auf/ab | tritt/trete nicht mehr auf | trägt/hält mich/ihn/sie … Bein/Knie … nicht",
  hurtHead: "Kopf/Nacken … gestoßen/*geschlagen/verletzt/weh/schmerz* | auf den Kopf",
  story: "Röntgen*",
  numb: "taub/kribbelt/Kribbeln",
  hip: "Hüft*/Prothese",
  badPain: "sehr/so/furchtbar*/schrecklich*/unerträglich*/höllisch*/wahnsinnig*/extrem*/stark*/heftig*/schlimm* … weh/Schmerz* | weh/Schmerz* … furchtbar*/schrecklich*/unerträglich*/höllisch*/wahnsinnig*/extrem*/stark*/heftig*/schlimm* | schreit/schreie/brüllt/heult/wimmert … Schmerz*",
  hipOut: "Hüfte/Gelenk/Prothese/Hüftgelenk … *rausgesprungen/*rausgerutscht/*raus | aus der Pfanne | Hüfte/Hüftprothese/Prothese/Gelenk/Hüftgelenk/Kugel … ausgekugelt/rausgesprungen/herausgesprungen/raus/rausgerutscht/ausgerenkt/usgränkt/luxiert/verrutscht/rausgegangen/herausgerutscht/draußen/verschoben | ausgekugelt/ausgerenkt/luxiert … Hüft*",
  pop: "Knack | knallte/knackte | geknackt/knackt/Knacken/Knacks/Knall/geknallt/gekracht/Krachen/Schnalzer/Schnalzen/Plopp/ploppt/geploppt/Ruck/Knirschen",
  odd: "komisch/weg/anders/seltsam | verdreht/schief/blockiert/fest/steif/krumm/steckt",
  bent: "Bein/Knie/Fuß/Knöchel … krumm/verbogen/verformt/schief/abgeknickt | Bein/Fuß … verdreht | krummes/verdrehtes Bein/Knie",
  injury: "Verletzung/Unfall/angefahren/umgefahren",
  bentWrong: "Knie/Bein/Fuß … falsche/falscher Richtung | Knie/Bein/Fuß … falsch herum",
  slightly: "etwas/bisschen/minimal/leicht",
  legTurned: "@shorter | @turned",
  shorter: "Fuß … kürzer | Bein … verkürzt/kürzer/kurz | kürzer … Bein",
  turned: "Bein/Fuß … *dreht/verdrehtes/verdreht/außen/innen/seitlich/gedreht/umgedreht",
  cantMoveIt: "kann … nicht bewegen | Bein … nicht … bewegen/rühren/heben | nicht … Bein … bewegen/rühren/heben",
  dying: "ich sterbe | glaube ich muss/werde sterben | @who/er/sie stirbt | stirbt gerade/mein/meine/unser/unsere/uns/mir | liegt im Sterben | glaube mein/meine … stirbt",
  ambulance: `
    brauche/brauchen/braucht/schicken/schickt/schick/holen/holt/hol/rufen/ruft/ruf … Krankenwagen/Notarzt/Rettungswagen | können/könnt/kann … Krankenwagen/Notarzt/Rettungswagen … rufen/schicken/holen
    Krankenwagen/Notarzt/Rettungswagen schnell/bitte/sofort | ist ein Notfall | Notfall bitte/hilfe/schnell`,
  badlyWrong: "stimmt etwas/was … nicht | etwas Schlimmes/Ernstes | geht … sehr/richtig schlecht | gar nicht gut | @who gefällt … nicht",
  unwell: "schlecht/übel/elend/schwindlig/schwindelig",
  nur: "nur/einfach/noch/lieber/jetzt/endlich/doch/gern/gerne/am/liebsten/ich/wirklich/auch/manchmal/oft",
  die: `
    will/möchte/würde …nur sterben | will/möchte/mag … nicht mehr leben | nicht mehr leben möchte/mag | will/möchte/denke/werde … umbringen/umzubringen | bring/bringe ich mich um | lebensmüde | Selbstmord*/Suizid*/Selbsttötung/Freitod/Freitodes | Leben nehmen/genommen/beenden | Leben zu nehmen/beenden | Leben ein Ende | aus dem Leben scheiden | Schluss mit allem
    Schluss mit dem/meinem Leben | wäre … lieber/besser/nur/am tot | lieber/besser/eher tot | am liebsten tot | wünschte … tot | keinen Sinn … leben | wozu/wofür … leben/weiterleben | lieber/eher sterben | vor den/einen/die Zug/Bus/Laster/Auto/Straßenbahn werfen/schmeißen/springen/legen/schmeiße/werfe
    vor den Zug | vom/von … Dach/Brücke/Balkon springen/stürzen/springe/stürze | springen/springe/springt … vom/von … Dach/Brücke/Balkon | aus dem Fenster springen/stürzen/springe/stürze/springt | springen/springe/springt … aus dem Fenster | Abschiedsbrief | wäre/wär/wärs ich/er/sie … tot | wäre/wär/wärs tot | nimmt/nehme/nehm … Leben | tu/tue/tut mir/sich … was/etwas an | heute Abend/Nacht … Schluss
    bring/bringe/bringt mich/sich um | springt/spring/springe/springen … Balkon/Brücke/Dach/Fenster/Zug/Hochhaus | nicht mehr da/leben/hier/aufwachen/weiterleben sein/will | will/möchte nicht mehr aufwachen/weiterleben | mich/sich … aufhängen | häng/hänge … mich auf | erhängen/erschießen | allem ein Ende | ein Ende setzen/machen | endlich/dann ist/a … Ruhe/ruah | sterben wollen/will
    will/möchte … sterben/tot | überlebe/überstehe/überlebt … heute/diese Nacht nicht | mach/mache/macht … heute … Ende | beschlossen … zu beenden | beschlossen zu gehen | nehme/nimmt mir/sich … Leben`,
  noWaking: "einschlafen und nicht/nie/nimmer … aufwachen | nie/nicht mehr/wieder aufwachen",
  noPoint: "sehe/seh/sieht … keinen … Sinn | sehe/seh/sieht in nichts … Sinn | hat alles keinen … Sinn | hat das/es alles … keinen Sinn | nichts hat/macht … Sinn | macht/ergibt … alles keinen Sinn",
  ofWhat: "Sinn … in/an/hinter der/den/dem/einem/einer/diesen/dieser/diesem/meinen/meiner/weiteren/noch | Sinn … darin … zur/zum/die/den/das/noch/so | keinen Sinn in/an/hinter | früh",
  wantsNoWaking: "will/möchte/mag/wünschte/wünsche … nicht/nie mehr/wieder aufwachen",
  anaesthetic: "Narkose/OP/Operation/Eingriff",
  wakeWith: "aufwachen aus/vor/um/mit/wegen/nachts/während/mitten | nachts/Nacht nicht immer aufwachen | nachts/Nacht … nicht mehr/wieder aufwachen",
  harm: `
    mir/sich … etwas/was antun/anzutun | mich/sich ritz* | ritze/ritzen mich | selbstverletz* | absichtlich … geschnitten/verletzt/geritzt | mir … Pulsadern/Handgelenke | habe mich geritzt | Rasierklinge/Klinge … Arm/Arme/Handgelenk/Handgelenke | verletze/schneide/ritze/verbrenne mich … absichtlich/bewusst | verletzt/schneidet sich … absichtlich/bewusst`,
  hurtsSelf: "mich/sich selbst verletz* | verletze/verletzen/verletzt mich/sich selbst | mich/mir selbst weh/wehzutun | mich/mir/sich … ritzen/verletzen/wehtun",
  byAccident: "Garten*/Küche/Kochen/Treppe*/Übung*/Knien/Hinknien/Knie/Hüfte/Rücken/fall*/stürz*/Physio*/Dusche/Badewanne/Schere/Werkzeug",
  emptied: "hoffe/hoffentlich … nicht mehr … aufwache/aufwachen/wach/auf | einschlafen und nicht/nie | lohnt … für mich … nichts mehr/~ | nur noch eine Last | ohne mich … leichter/ruhiger | leichter/ruhiger … ohne mich | zu nichts mehr nütze/gut | genug gelebt | mir bleibt … nichts mehr | was soll/mach/mache/tu ich hier/eigentlich noch | wozu bin ich … noch",
  held: "nichts mehr … hält mich | hält mich … nichts | mich hält … nichts",
  daily: "Knie*/Hüft*/Bein*/Knorpel/Schmerz*/weh/Operation*/operier*/OP/Stock/Krücke*/Rollator/Küche/koch*/Liste/angemeldet/eingeben/Seite/Formular/Nacht/nachts/Tablette*/Spritze*/Übung*/übrig/ab",
  despair: `
    will/möchte/wünschte … dass alles endet/vorbei | dass alles … aufhört | will/möchte/wünschte … alles … ein Ende | keinen/kein Ausweg | besser ohne mich | vom Leben genug | genug vom Leben | des Lebens müde
    mich braucht … niemand/keiner | niemand/keiner braucht mich | ohne mich … besser | für immer schlafen/einschlafen | Gott/Herrgott … holen/holt/holte | warte/wartet … auf den Tod | möchte/will nur verschwinden | allen/bin … nur … Last | wenn ich nicht mehr da/wäre`,

  cantGoOn: "nicht mehr weitermachen/weiterleben | kann/kannst nicht mehr weiter",
  withWhat: "so/Knie/Hüfte/Garten/Arbeit/Übungen/Schmerzen/damit … weitermachen/weiter | so weiterleben | weiter gehen/laufen/als",
  despairAlone: "ich kann nicht mehr | kann nicht mehr | ich kann einfach/wirklich nicht mehr | ich halte es/das nicht mehr aus | ich will/möchte Schluss machen | ich will nur dass es aufhört | ich will nur noch dass es aufhört | ich will nicht mehr | kann ich nicht mehr | kann ich einfach/wirklich nicht mehr | halte ich es/das nicht mehr aus", dieAlone: "sterben | tot sein | mich umbringen | mich selbst umbringen | umbringen | mich töten | mir das Leben nehmen | Selbstmord | Suizid | Selbstmord begehen | nicht mehr leben | nicht mehr aufwachen | nie mehr aufwachen | nicht mehr da sein | allem ein Ende machen | mich erhängen",
  bleeding: `Stuhl/Stuhlgang … schwarz/pechschwarz/Teer/Blut/blutig | schwarzer Stuhl | Teerstuhl`,
  vomitBlood: "erbricht/erbreche/erbrochen/kotzt/kotze/gekotzt … Blut/Kaffeesatz | Blut/Kaffeesatz … erbrochen/gekotzt/erbricht",
  coughingBlood: "hust*/spuck*/Taschentuch … Blut | Blut … hust*/gehustet/gespuckt/Taschentuch",
  thinners: "Blutverdünner*/Marcumar/Falithrom/Warfarin/Eliquis/Xarelto/Lixiana/Pradaxa/Apixaban/Rivaroxaban/Edoxaban/Dabigatran/Clopidogrel",
  clot: "glaube/vermute/vielleicht/Verdacht … Thrombose/Blutgerinnsel/Embolie",
  soreLeg: "Bein/Beine/Wade/Waden … *geschwollen/dick*/weh/schmerz*/rot/heiß | *geschwollen*/dick*/schmerz* … Bein/Beine/Wade/Waden",
  leg: "gestern … Wade … weh | Wade … gestern | ein Bein … *geschwollen/dick* | Bein … geschwollen … schmerz*/weh | Bein … prall | Bein … rot/heiß … spannt/schmerz*/weh/dick/hart | unterm/unter dem Knie … geschwollen/dick | Wade*/Unterschenkel … dick*/geschwollen/angeschwollen/heiß*/rot*/hart/harte/Schwellung/pocht/glüht/warm/brennt/prall/Krämpf*/gespannt | Schwellung/geschwollen*/angeschwollen* … Wade/Unterschenkel | Bein … geschwollen/angeschwollen/dick … doppelt/heiß/rot/warm | Bein … doppelt so dick | dickes/geschwollenes/angeschwollenes Bein | linke*/rechte*/operierte* Bein … *geschwollen | *geschwollen … linke*/rechte* Bein",
  isOver: "nicht mehr geschwollen/dick | wieder gut/weg/normal/abgeschwollen | verheilt/ausgeheilt/geheilt/verschwunden/abgeklungen | ist/sind … weg | war/alles/ganz weg",
  notClot: "Fahrrad*/Radfahren/laufen/Lauf/Joggen/Sport/Fußball/Training/beide/Beine/Hose/Jeans/immer/abends/Sommer/Hitze/Muskelkater/nachts | rote/roten Streifen/Abdrücke/Druckstellen/Ränder/Spuren/Striemen",
  oneSide: "das/die/der andere/anderen/gesunde/linke/rechte nicht/normal/ist | als das/die andere | nur ein/eins/das/an/am | ein Bein",
  sore: "Schmerz*/weh/pocht/pochen/zieht/Krampf/Krämpfe*/hämmert",
  red: "rot/rote/roter/rotes/gerötet*/knallrot*/feuerrot/bläulich*/lila/violett",
  warm: "heiß*/warm*/glüh*/brenn*/kocht/knallheiß*",
  big: "angeschwollen*/geschwoll*/schwillt/anschwillt/Schwellung/dick*/hart/harte/hartes/prall/gespannt/doppelt/riesig*/Ballon/Baumstamm/aufgebläht",
  aLeg: "Bein/Beins/Fuß/Knöchel/Wade/Unterschenkel/Oberschenkel",
  calf: "Wade*/Unterschenkel/Schienbein | unterhalb/unter vom/des/dem Knie/Knies",
  joint: "Knie/Hüft*/Prothese/Gelenk/Kniegelenk/Knieprothese",
  bigLeg: "Bein … *geschwollen",
  throbs: "Wade/Bein … Krampf/Krämpfe/krampft/pocht/pochen/klopft | Krampf/Krämpfe … Wade/Bein",
  hotJoint: "Hüfte … geschwollen/dick … heiß/rot | Hüfte … heiß/rot … geschwollen/dick",
  swollenJoint: "Knie/Hüfte … geschwollen/rot/heiß/angeschwollen/dick/glüht/knallrot",
  hadIt: "@operated | @after | *prothese*/*TEP/Kunstgelenk/Kunstknie/Kunsthüfte/Implantat/*gelenkersatz | neue*/künstliche* Knie/Hüfte/Hüften/*gelenk/*gelenke | Knie/Hüfte/*gelenk … operiert/ausgetauscht/bekommen/eingesetzt/gemacht | operiert … Knie/Hüfte | operieren lassen | ersetzt | nach meiner/ihrer/seiner/der … *operation/OP | OP/Operation … her | eingesetzt* … *gelenk | Narbe/Klammern | neia Gelenk",
  hotOrRed: "heiß/heiße/heißer/heißes/heis/heise/brennheiß/brennheis/warm/warme/warmes/wärmer/Hitze/glüht/rot/rote/roter/rotes/rötlich*/Rötung/knallrot/feuerrot/dunkelrot/gerötet*/geroetet/krebsrot/überwärmt*/Überwärmung/erwärmt/glühend/brennt/brennend/siedend/kochend/glühen/Ofen/Feuer",
  puffed: "geschwol*/angeschwol*/schwillt/schwellen/aufgequollen/dick/dicke/dickes/dicker/aufgedunsen/aufgebläht/verdickt/Schwellung*/prall/aufgeblaeht/aufgeblasen/Ballon/gschwoll*/gschwoin",
  harmless: "heiße*/warme* Wetter/Sommerwetter/Sommer/Bad/Tag/Tage/Tagen/Dusche/Duschen/Wasser | der/dieser/die Hitze | Sommerhitze/Wärmflasche/Wärmekissen/Sauna",
  aJoint: "*prothese/*TEP/*OP/*operation/neue/neues/künstlich*",
  stung: "Wespe*/Biene*/gestochen/Insektenstich/Mückenstich/Gicht*/umgeknickt",
  justDone: "vor … Tagen/Woche/Wochen … @dated | @dated … vor … Tagen/Woche/Wochen | letzte Woche … @dated | Tage/Wochen nach … @dated",
  cutItself: "Wunde/Narbe",
  planned: "noch nicht operiert | noch keine/kein/ein/eine @aJoint | überlege mir | nie/bald operiert | kein künstliches | warte/wartet/warten auf … @aJoint/*Termin | Warteliste/Wartezeit* | brauche/braucht/bräuchte/bekomme/bekommt/kriege/kriegt … eine/ein … *prothese/Hüfte/Knie/*gelenk | vor der/meiner/ihrer/seiner Knie/Hüft TEP/OP | vor der/meiner/ihrer/seiner *OP/*operation/*prothese | *OP/*operation ist/steht/findet nächste*/bald/morgen/erst/im/bevor/an/geplant | nächste* Woche/Monat/Jahr … *OP/operiert | geplante/geplanten @aJoint | @aJoint/Gelenk empfohlen/geraten/vorgeschlagen | lohnt/Sinn/Zeit/Zeitpunkt/überlege* … @aJoint | @aJoint … Sinn/sinnvoll/lohnt | wie lange … wartet | muss/müsste/müssen/soll/sollte … ersetzt/ausgetauscht/operiert werden | Arthrose/arthrotisch*/verschlissen*/abgenutzt*/Verschleiß/Knorpel | noch keinen … Termin | operieren/operiert … noch/überhaupt | dem/diesem/ihrem/seinem Alter | ob a/ein/eine neia/neie",
  legItself: "@calf | Bein/Beine/Unterschenkel*/Oberschenkel*",
  mishap: "@stung | vertreten/verstaucht/eingeklemmt/gestürzt/gestolpert",
  hasOne: "habe/hat/hab/hatte/wurde/bin/ist/war/bekam … eingesetzt/operiert/ersetzt/ausgetauscht/*OP/*operation | habe/hat/hab/bekam … @aJoint … bekommen/gekriegt/seit | bekam … neue*/*prothese | operierte* | mein*/sein*/ihr*/dem/das neue*/neia/künstliche* Knie/Hüfte/*gelenk | vor/seit … Tagen/Woche*/Monat*/Jahr* … *OP/*operation/*TEP/*prothese/*gelenk/operiert/Knie/Hüfte | *OP/*operation/*TEP/*prothese/operiert vor/seit/von … Tagen/Woche*/Monat*/Jahr*/20* | operiert im/am | erste Prothese/Hüfte/Seite | habe/hab/mit … *prothese/*TEP | *prothese*/*TEP ist/wird/fühlt/heute … @hotOrRed/@puffed | *prothese/*TEP @hotOrRed/@puffed",
  settled: "@isOver | nichts geschwollen/dick/davon | das war vor | das ist … her | zurückgegangen | jetzt/inzwischen/längst/mittlerweile … weg/vorbei/bestens/verheilt | schon/seit lange/langem … gut/weg/vorbei | jetzt/inzwischen/mittlerweile ist/geht alles/es gut/super/prima",
  elsewhere: "@stung | Zeh/Zehe/Zehen/Finger/Daumen/Handgelenk*/Ellbogen/Schulter*/Arm/Arme/Unterarm*/Hände/Händen/Fingern/Füße/Füßen/Auge/Augen/Gesicht/Nacken/Zahnfleisch/Zahn/Wange/Hals/Knöchel/Nase/Ohr/Ohren/Sonnenbrand | rechte/linke/rechten/linken/meine/meiner Hand | Hand ist/wird/war",
  hotOrBig: "@hotOrRed | @puffed | und/oder/noch/nicht/auch/kein/keine/nichts/nix",
  neither: "weder/nicht/kein/keine/nichts/nix …,hotOrBig @puffed/@hotOrRed",
  awhile: "wie lange bleibt/dauert/ist/hält | ersten/erste Woche/Wochen/Tage/Tagen/Monat/Monate/Monaten/Zeit | anfangs | am Anfang",
  hotSwollen: "@hotOrRed … @puffed | @puffed … @hotOrRed",
  woundIs: "Wunde/Narbe/Naht/Verband/Verbandwechsel/Pflaster/Schnitt/Fäden/Klammern",
  numbFoot: "spüre/spürt/fühle/fühlt … Fuß/Füße/Zehen/Bein … nicht/nichts | Fuß/Füße/Zehen … taub/gefühllos/abgestorben | taube/tauber/tauben Fuß/Füße/Zehen | kein Gefühl … Fuß/Füßen/Zehen/Bein | Fuß/Zehen … nicht … bewegen/heben/anheben",
  wound: "@woundIs … aufgerissen/blutet/geplatzt/näss*/suppt/eiter*/stink*/riech*/übelriechend*/offen/aufgegangen/aufgeplatzt/klafft/entzündet/entzündlich/läuft/Flüssigkeit/gelb*/grün*/siff*/trübe/heiß/knallrot/feuerrot | Eiter | suppt/siept | eitrig*/eitert | Eiter/Flüssigkeit/Sekret/Gestank … @woundIs | Operationswunde*/OP-Wunde/OP-Narbe/Operationsnarbe … offen/aufgegangen/näss*/eiter*/stink*/riecht/rot/heiß",
  hot: "heiß/warm/glüht/brennt",
  weeps: "näss*/suppt/sifft/eitert/Eiter/eitrig*/stink*/riech*/übelriechend*/aufgegangen/aufgeplatzt/klafft/entzündet/Flüssigkeit/Sekret/Gestank/offen/trieft/tropft/sickert/gerissen",
  staysNumb: "Bein/Beine/Fuß/Füße … noch/wieder/immer/bleibt/bleiben … taub/gefühllos/schwach/gelähmt/eingeschlafen/schlaff/kraftlos | noch/wieder/immer … taub*/gefühllos*/gelähmt … Bein/Beine/Fuß/Füße | spüre/spürt/fühle/fühlt … Bein/Beine/Fuß/Füße … nicht/nichts | kein/keine Gefühl/Kraft … Bein/Beinen/Fuß/Füßen | Bein/Beine/Fuß/Füße … nicht … bewegen/heben/anheben",
  injection: "Spritze/Injektion/Spinalanästhesie/Spinale/Spinalnarkose/Periduralanästhesie/PDA/Rückenmarksnarkose/Rückenmarksspritze/Nervenblock/Nervenblockade/Blockade/Betäubung/Teilnarkose/Rückenspritze",
  notWornOff: "Betäubung/Spritze/Nervenblock/Nervenblockade/Blockade/Spinale/Spinalanästhesie/PDA … nicht/nimmer … nach/nachgelassen/weg/raus/abgeklungen | Betäubung/Blockade … noch/immer nicht … weg/raus/abgeklungen | Betäubung/Spritze … wirkt … noch/immer",
  shivering: `
    hört/höre/hör … nicht auf zu zittern/frösteln/frieren | nicht aufhören zu zittern/frösteln/frieren | Schüttelfrost … hört … nicht auf | zittere/zittert unaufhörlich/pausenlos/ununterbrochen
    sehr hohes/hohe/niedriges/niedrige Fieber/Temperatur | Fieber/Temperatur … sehr hoch/niedrig | Fieber/Temperatur … 40/41/34/35 | habe/hat 40/41 Grad | 40/41 … Fieber | Untertemperatur | zittert/zittere/schlottert/schlottere … Espenlaub/ganzen/Körper/aufhören/unkontrolliert | klappern/klappert … Zähne* | Zähne* … klappern/klappert`,
  feverish: "Fieber/fiebrig/fiebere/Temperatur",
  chilled: "zittere/zittert/zittern/schlottere/schlottern/schlottert/bibbere/bibbern/Schüttelfrost | nicht … warm | eiskalt/durchgefroren",
  fever: "38/39 Grad | Temperatur … 38/39/40 | Temperatur hat/habe | hat/habe Temperatur | Fieber*/Schüttelfrost/glüht/glühe/glühend/fiebrig | fast/über 39/40 | 38/39/40 fünf",
  worse: "Schmerz*/Schwellung/Rötung/Wunde/Narbe … schlimmer/stärker/schlechter | immer dicker/röter/heißer | schlimmere/stärkere Schmerzen",
  badHip: "Hüfte … furchtbar*/schrecklich*/unerträglich*/höllisch* | furchtbar*/schrecklich*/unerträglich*/höllisch* … Hüfte",
  cantPee: "kann/konnte seit kein/nicht Wasser | nicht/kein … Wasser … lassen/gelassen/lasse | kein/nicht … Wasser *lassen | nicht … gepinkelt | nicht/kein* … pinkeln/pieseln/biesle/Wasserlassen/urinieren/pissen/Pipi/Harn/Urin | pinkeln/pieseln/Wasserlassen/Pipi/urinieren/Klo … kein*/nicht/nichts … Tropfen/kommt/geht/raus | kein*/nur … Tropfen/Urin/Tröpfchen | Blase … platzt/voll/steinhart/hart/prall/zu | Harnverhalt*",
  cantGo: "nicht … Klo/Toilette/WC … gehen | verstopft/zu",
  nothingComes: "kommt/geht … nichts | nichts … kommt/raus | nur … tröpfelt/Tröpfchen/Tropfen",
  fullBladder: "Blase/Harn/Urin/pinkeln/Pipi/pieseln/Wasserlassen | Bauch/Unterbauch … dick/hart/gebläht/prall/geschwollen/aufgebläht",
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
  legCantStand: "ein Bein, das plötzlich nicht mehr trägt",
  coldLeg: "ein Bein oder ein Fuß, der plötzlich kalt, blass oder taub ist",
};
const say = {
  start: "Sie haben etwas Ernstes erwähnt: {sign}. Wenn das jetzt so ist,",
  999: "rufen Sie 999 an.", "999 or A&E": "rufen Sie 999 an oder gehen Sie in die Notaufnahme (A&E). Fahren Sie nicht selbst.",
  111: "rufen Sie 111 an, bei Tag oder Nacht. Wenn es Ihnen sehr schlecht geht, rufen Sie 999 an.", "111 or GP": "bitten Sie Ihre Hausarztpraxis (GP) um einen dringenden Termin oder rufen Sie 111 an. Wenn es Ihnen sehr schlecht geht, rufen Sie 999 an.",
  overdose: "rufen Sie 999 an oder gehen Sie in die Notaufnahme (A&E). Fahren Sie nicht selbst. Wenn es Ihnen gut geht und Sie nur einen Rat möchten, rufen Sie 111 an.",
  suddenPain: "rufen Sie 999 an oder gehen Sie in die Notaufnahme (A&E), falls es um eine neue Hüfte geht. Falls nicht, bitten Sie Ihre Hausarztpraxis (GP) um einen dringenden Termin oder rufen Sie 111 an.",
  end: "Sie können später auf diese Seite zurückkehren. Außerhalb Großbritanniens rufen Sie die örtliche Notrufnummer an.", // written by an AI, checked by another one, no person has read it
  alone: "Sie haben über {sign} geschrieben. Bitte bleiben Sie damit nicht allein. Wenn jetzt etwas Schlimmes passieren könnte, rufen Sie sofort 999 an. Sie können auch die Samaritans unter 116 123 anrufen, kostenlos, Tag und Nacht, oder 111 anrufen und dort die Option für psychische Gesundheit (mental health) wählen.", // written by an AI, checked by another one, no person has read it
  legCantStand: "rufen Sie 999 an oder gehen Sie in die Notaufnahme (A&E), falls es um eine neue Hüfte geht. Falls es um ein Knie geht, rufen Sie 111 an.",
};
// What people write without umlauts, and as they speak in Bavaria, in Austria and in Switzerland.
const short = [
  ["(\\w*[b-df-hj-prstv-z])ue(\\w*)", "$1ü$2"], ["ue(b\\w*)", "ü$1"], ["(\\w*[b-df-hj-np-tv-z])oe(\\w*)", "$1ö$2"], ["(\\w*[b-df-hj-np-tv-z])ae(\\w*)", "$1ä$2"],
  ["nimmer|nimma|nüm|nümm|nümme|nix mehr|net mehr", "nicht mehr"], ["net|nöd|nid|ned", "nicht"], ["nix|nüt", "nichts"], ["koa|koan|koane|kei|keis|krieg keine|ka", "kein"], ["mer|me(?= (?:vo|uf))", "mehr"], ["hax(?:e|n|erl)|haxen", "Bein"], ["wadl|wadn", "Wade"],
  ["(?<=(?:mis|mein|sis|s|operierte) )bei", "Bein"], ["fest i de(?= brust)", "auf die"], ["u huere|huere|mega", "sehr"], ["vil", "viel"], ["z vil", "zu viel"], ["usem", "aus dem"], ["pille", "Pillen"], ["zämebroche", "zusammengebrochen"], ["fallt", "fällt"], ["abe", "runter"], ["redt", "redet"], ["auge", "Augen"], ["d", "die"], ["de", "der"], ["isch|is", "ist"], ["mis|mi|mini", "mein"], ["cha", "kann"], ["chas", "kann es"], ["sit", "seit"], ["heut|hüt", "heute"], ["wiiss", "weiß"], ["chalt", "kalt"], ["gspüre?|gspür", "spüre"], ["uf", "auf"], ["bluet", "Blut"], ["chunt|kimmt", "kommt"], ["(an|auf|ein|zu)?g(schwollen\\w*)", "$1ge$2"], ["gwicht", "Gewicht"], ["gno|gnommen", "genommen"], ["geschter", "gestern"], ["chönne", "können"],
];
export default { words, short, names, say };
