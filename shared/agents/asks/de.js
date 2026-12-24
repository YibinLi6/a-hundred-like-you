// What people ask in German. asks.js says what the lines are for, and phrases.js how they are written.
export default {
  quiet: "hilft/helfen/bringt mir/ihr/ihm/eine/ein/die/das/es … operation/op/neues/neue/knie/hüfte | operation/op/knie/hüfte … hilft/helfen/bringt",
  training: "übung*/physio*/krankengymnastik/reha/training/trainieren/kurs/kurse/kraftsport/gymnastik/gleichgewicht*/gewichte",
  n: "0*/1*/2*/3*/4*/5*/6*/7*/8*/9*",
  and: "und/oder",
  bare: `was/welche*/wer/wem/wen/wann/wie/wo/warum/wieso/etwas/nichts/alles/andere*/sache/sachen/dinge/möglichkeiten | hilft/hilf/helfen/geholfen/hilfreich/wirkt/wirken/nützt/nutzt/nützen/bringt/bringen/nützlich/besser/beste*/am/gut/gute/tun/tue/tut/machen/mache/macht
    möglich/probieren/versuchen/anfangen/beginnen/brauch*/passiert/weiß/wissen/kann/können/könnte/darf/sollte | ersten/lange/bald/schnell/oft/viel/viele/mehr/meisten/wirklich/eigentlich/noch/jetzt/dann/danach/davor/vorher/nachher/zuerst/nach/vor/bis/dauert/dauern/tag/tage/tagen/zeit/mal
    leute/leuten/menschen/anderen/jemand/es/ich/man/wir/gibt/da | studie*/forschung/beweis*/bewiesen/belegt | leben/alltag*/täglich*/zurecht
    | ist/sind/das/den/dem/denn/hier/sie/ihnen/empfehl*/empfiehlt/rat/raten/ratet/rät/tipp/tipps/idee/ideen/haben/habe/einen/einem/einer`,
  wish: "will/möchte/möchten/würde/wünsche/wünscht/hoffe/hofft/träume/träumt/vermisse/vermisst/wieder/auch/können",
  us: "ich/man/er/sie/wir/mama/papa/mutter/vater",

  it: "sind sie | bist du | seid ihr | ist das | ist hier | ist da | spreche ich | rede ich | schreibe ich",

  sheet: "frage/fragen für/an | was … fragen | schreib*/druck* … fragen/liste/blatt | fragen aufschreiben",
  hospital: "mein/meine/meinem/meiner/unser/unserem/unserer/sein/seinem/ihr/ihrem krankenhaus/klinik/spital",

  science: "bewiesen/nachgewiesen/beweis*/beleg*/studie*/forschung*/wissenschaft*/erwiesen/untersucht",
  without: "wenn/falls … nicht operieren/operiert/operation/machen/mache lasse/lassen/wird/werde/werden | wenn/falls … keine operation/op | ohne operation/op/eingriff | ohne die/eine/diese operation/op | statt/anstatt/anstelle … operation/op | alternative/alternativen | operation/op … vermeiden/umgehen/herumkommen",
  evidence: `was … hilft/helfen/geholfen/wirkt | hilft/helfen/hilf … @training | @training … hilft/helfen/bringt/bringen/nützt/nützen/lohnt/lohnen/sinnvoll/nützlich/wirksam/wirkt/wirken | bringt/bringen/nützt/nützen/lohnt/lohnen … @training | etwas/was/überhaupt bringt/bringen/nützt/nützen
    @science | @without | stimmt es dass | besser als | was ist besser | schneller/eher/früher wieder | was kann/können @us … tun | wie kann/können/lerne @us … besser/lernen/üben/verbessern/trainieren
    warteliste/wartelisten/wartezeit/wartezeiten | wie lange … warten | krankenhaus/klinik … aussuchen/wählen/wechseln/auswählen | aussuchen/wählen … krankenhaus/klinik | anderes/andere/anderen krankenhaus/klinik | wie viele … auto/autofahren`,
  onEvidence: "@training",
  may: `wann kann/darf/könnte/muss/soll/sollte/werde/wird/werden/kommen/ist/bin/geht/können/dürfen | ab wann | wie lange/schnell/bald | wie viele tage/wochen/monate/nächte | darf/dürfen/dürfte @us | gefährlich/sicher/normal/erlaubt/schlimm/schädlich/ok/okay wenn/dass
    gefährlich/sicher/erlaubt/schlimm/schädlich … zu | kann/können @us … schon/jetzt/gleich/sofort/noch/danach/nach | zu früh | was ist/passiert wenn | wen/wem … anrufen/rufe/fragen/sagen | soll/sollte/muss @us … anrufen/arzt/sorgen`,
  howTo: `soll/sollte/sollen/muss/müsste/müssen/brauche/braucht/brauchen @us | wie soll/muss/kann/komme/kommt/geht/schlafe/pflege/mache/helfe/steige/gehe/bereite/sollen/müssen/können @us/es/das | was brauche/braucht/muss/soll/sollte/mache/macht/kaufe/brauchen/sollen/müssen @us
    was … brauchen/vorbereiten/besorgen/kaufen/mitnehmen/beachten/vermeiden/einpacken | welches/welchem bein | welcher fuß | welche schuhe/stellung/position/lage | wer hilft/kümmert/pflegt | zurecht/klarkommen`,
  onRecovery: `fäden/klammern/wunde/narbe/verband/pflaster/strümpfe/thrombose*/blutgerinnsel/blutverdünn*/spritze*/tablette*/schmerzmittel*/schmerztablette*/morphium/verstopf*/abführ*/geschwollen/schwellung*/bluterguss*/eis/kissen/krücke*/gehhilfe*/rollator/gehstock/stock/geländer/teppich*/staubsaug*
    versicherung/krankschreib*/krankgeschrieben/chef/arbeitgeber/entlass* | lebe/wohne/bin/lebt/wohnt … allein/alleine | erste/ersten/erster/erstes tag/tage/tagen/woche/wochen/nacht/nächte/monate/monaten/zeit | zu/nach hause | vorbereit*`,

  went: "wie ist/sind/lief/liefen/war/waren/ging/erging/geht | welche ergebnisse | und mit/bei/für",
  worse: "schlechter/besser/schlimmer/gut/schlecht/beste/besten/gute/schlechte",
  compare: "ist/sind das/es/@n … viel/viele/wenig/wenige/normal/üblich | über/unter dem durchschnitt | im vergleich",
  meaning: "was bedeutet/bedeuten/heißt/heißen/sagt/sagen das/dies/diese/dieser/die/der/@n | verstehe/versteh/kapiere … nicht | was heißt | erklär*",
  wrong: "was … schiefgehen/schief/passieren/schiefläuft/schiefgeht | etwas/wenn … schief/schiefgeht | komplikation* | welche/die/gibt/das/ein/viele risiko/risiken/gefahren | wie riskant/gefährlich | die/eine/der op/operation/eingriff riskant/gefährlich | im schlimmsten fall | das schlimmste",
  safe: "sicher/gefährlich/riskant/risiko für mich/sie/ihn/jemand/jemanden/meine/meinen | in meinem/ihrem/seinem alter",
  safeAlone: "ist das/es/sowas sicher/gefährlich/riskant | ist die/eine/so/diese operation/op sicher/gefährlich/riskant | ist so eine operation/op sicher/gefährlich/riskant | wie sicher/gefährlich/riskant ist das/es/sowas | wie sicher/gefährlich/riskant ist die/eine/so/diese operation/op | ist der eingriff sicher/gefährlich/riskant",
  ill: "herz/herzen/herzkrank/herzfehler/herztablette*/herzmedikament*/blutdrucktablette*/blutdruckmittel/blutdruckmedikament*/herzschwäche/herzkrankheit/diabetes/diabetiker/diabetikerin/zucker/blutdruck/bluthochdruck/asthma/copd/krebs/niere/nieren/leber/schlaganfall/herzinfarkt/herzschrittmacher/epilepsie/übergewicht/übergewichtig/rauche/raucher/raucherin/demenz/parkinson/osteoporose/blutarmut/cholesterin",
  doctor: `kann/darf/können/dürfen @us/mich/sich … @ill … operieren/operiert/op/operation | kann/darf/können/dürfen … operieren/operiert/op/operation … @ill | @ill … operieren/operiert/op/operation | sicher/gefährlich/riskant … @ill | zu dick/schwer/schwach/krank … für/zum/um
    @ill/tabletten/medikamente/medikament/blutverdünner/aspirin/ass/marcumar/insulin … absetzen/weglassen/aufhören/pausieren/absetze/weglasse | nehmen/einnehmen/nehme … @ill/aspirin/marcumar | mit … @ill … nehmen/einnehmen`,
  food: "was/welche/welches/wann/wie/kann/darf/muss/soll/sollte/ist/sind/gibt/nichts/etwas … essen/esse/trinken/trinke/lebensmittel/nahrungsmittel/alkohol/wein/bier/kaffee/grapefruit/frühstücken | nüchtern/diät/ernährung/vitamine/vitamin/alkohol/nahrungsergänzung*",
  behind: `nur/bloß/lediglich @n | gerade mal @n | @n … nicht | ist das alles/schon | die/den anderen/andern/übrigen/restlichen | der rest | und die/der | die meisten … nicht | gut oder schlecht | schlecht oder gut | viel oder wenig | ist/sind/klingt/das … wenig/wenige/schlecht
    so/sehr/ziemlich/zu/echt wenig/wenige | nicht viel/viele/gerade/toll/berauschend | hätte/dachte/hatte/habe/hoffte … mehr/besser | enttäusch*/entmutig*/deprimier*/traurig/hoffnungslos/ernüchternd | vor der op/operation | als vorher/davor/zuvor | warum so`,
  alike: `wie alt sind/waren/war | welches alter | mein/meinem/gleichen alter | so alt wie | älter/jünger als ich | leute/menschen/die/denen/genauso/so/genau/schlecht/gut/patienten wie ich/mir | wie mir/ich so | wer sind/waren diese/die/das/sie | inwiefern/inwieweit | männer oder frauen | frauen oder männer
    wie … ausgewählt/ausgesucht | gemeinsam/gemeinsamkeit* | waren die/sie/das … männer/frauen/alt/jung/älter/jünger/krank`,
  coward: "bin/bist/ist/sei/wäre/ich … feig/feige/feigling/dumm/albern/lächerlich/egoistisch/blöd/angsthase/weichei/überempfindlich/kindisch | feigling | stelle/stell … an",
  afraid: "habe/hat/hab/haben/macht/machen/vor … angst/panik/bammel/schiss | angst vor | fürchte/fürchtet/graut/ängstlich/verängstigt",

  owner: `ist/gehört das/dies/diese/es/hier … nhs | sind/bist sie/du … nhs | wer … diese/die/dieser/das seite/website | wer hat das gemacht | wer steckt dahinter | wer … bezahlt/zahlt/finanziert das/diese/hier | verkaufen/verkauft sie/mir/ihr/man | mir/uns … verkaufen | kostet das/die/diese hier/seite/etwas/was
    ist das/es/die/diese … kostenlos/gratis/umsonst/seriös/betrug/abzocke/offiziell/werbung | sind sie vom/von/aus | was haben sie davon`,
  source: "woher … kommen/kommt/stammen/haben/hast/wissen/weißt | was ist/sind die/ihre/deine quelle/quellen | kann nicht sein/stimmen | kann das sein/stimmen | stimmt das | ist das wahr/richtig/sicher | wie sicher/zuverlässig/genau",
  guide: `@it … mensch/menschen/person/roboter/maschine/computer/arzt/ärztin/krankenschwester/pfleger/ki/bot/echt/echter/jemand | mit wem … rede/spreche/schreibe/chatte | wer sind sie | wer bist du | was bist du
    ihnen/dir/euch vertrauen/trauen/glauben | mit einem menschen/arzt … sprechen/reden`,
  guideAlone: "wer sind sie/da | und sie/du",
  page: "wie funktioniert das/diese/dies | was kann ich/man hier | wozu ist/dient das/diese | was ist das/dies für eine/ne seite/website | was können sie für mich | was kannst du für mich | was macht diese/die seite",
  pageAlone: "was ist das/dies/hier | was ist das/dies hier | was können sie | was kannst du | und/aber was ist das",
  privacy: "wer kann/sieht/liest/bekommt/hat sehen/lesen/das/meine/was/zugriff | wer sieht/liest | datenschutz | vertraulich/anonym/privat | speichern/teilen/verkaufen sie/ihr/meine | wohin gehen/geht meine/das",
  lasts: `hält/halten/hielte ein/eine/das/die/mein/meine/so knie*/hüft*/gelenk*/prothese*/implantat*/kunstgelenk*/endoprothese* | hält/halten ein/eine/das/die/mein/meine neue/neues/künstliche/künstliches/künstlichen knie*/hüft*/gelenk*/prothese*
    hält/halten so ein/eine neues/neue/künstliches/künstliche knie*/hüft*/gelenk*/prothese* | hält/halten neue/künstliche knie*/hüft*/gelenk*/prothese* | haltbarkeit/lebensdauer`,
  elsewhere: `grauer/grauen/graue star | katarakt*/schulter*/ellbogen*/ellenbogen*/sprunggelenk*/handgelenk*/leistenbruch*/gallenblase*/gallenstein*/blinddarm*/mandeln/mandeloperation*/prostata*/herzschrittmacher*/wirbelsäule*/bandscheibe*/herzoperation*/herzop/rückenoperation*/augenoperation*
    operation/op am/an herz/herzen/rücken/auge/augen/fuß/hals | operation/op an der/den hand/füßen/augen/wirbelsäule`,
  helloAlone: "hallo/hi/hey/moin/servus/tag/grüezi | guten morgen/tag/abend | grüß gott/dich/sie | hallo zusammen | hallo guten morgen/tag/abend | wie geht es dir/ihnen | wie gehts | hallo wie gehts | hallo wie geht es dir/ihnen",
  thanksAlone: `danke/dankeschön | danke schön/sehr/dir/ihnen | vielen/besten/herzlichen/tausend dank | danke für die/ihre/deine/diese hilfe/antwort/antworten/auskunft | vielen/besten/herzlichen dank für die/ihre/deine/diese hilfe/antwort/antworten/auskunft
    ok/okay/super/gut/prima/toll/nein/alles danke`,
};
