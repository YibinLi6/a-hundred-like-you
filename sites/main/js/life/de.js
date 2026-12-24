// What people tell about their life beside their goals, in German. ../life.js says what the lines are for.
export default {
  quiet: `kümmere/kümmern/pflege/pflegen … garten/haus/hund/katze/blumen/enkel/enkelkinder/gräber/grab | allein/alleine … gehen/laufen/spazieren | gehen/laufen … allein/alleine | fahre/fährt/fahr … nachts/abends/dunkeln … auto | kann/könnte/darf … kein auto | fährt/fahren/bringt/bringen mich/uns
    nicht im erdgeschoss/parterre/bungalow/ruhestand | kein bungalow/rentner | keine rentnerin | nicht/bald/fast in rente/pension | nicht pensioniert | keine treppe/treppen mehr/hoch/steigen/gehen/laufen/geschafft/schaffen`,
  who: "tochter/töchter/sohn/söhne/mann/frau/partner/partnerin/schwester/bruder/nachbarin/nachbar/freundin/freund/familie/kinder/schwiegertochter/enkelin/jemand",
  month: ["januar/jänner", "februar", "märz/maerz", "april", "mai", "juni", "juli", "august", "september", "oktober", "november", "dezember"],
  now: "jetzt/heute/momentan/derzeit/zurzeit/aktuell | zur zeit | diese/nächste woche | diesen monat | in diesem monat | dieses wochenende | im moment | vor der/meiner op/operation | vor dem eingriff",
  nextMonth: "nächsten/kommenden monat",
  operation: "operation/operationen/op/eingriff/operiert/operieren/prothese/knieoperation/knieprothese/hüftoperation/hüftprothese | neues/neue/neuen/neuem knie/hüfte/gelenk",
  joint: "knie/knien/hinknien/hinzuknien/niederknien/hüfte/hüften/gelenk/genesen/verheilt",

  alone: "lebe/lebt/wohne/wohnt … allein/alleine | bin/ist … allein/alleine seit/zuhause/daheim | bin/ist seit … allein/alleine | allein/alleine zuhause/daheim | allein/alleine zu hause | allein/alleine … wohnung/haus | niemand/niemanden … hause/daheim/hilft/helfen/kümmert | habe/hat niemanden | alleinstehend/alleinlebend/witwe/witwer/verwitwet",
  caring: `pflege/pflegt … meine/meinen/mutter/vater/mann/frau/eltern/schwester/bruder/sohn/schwiegermutter/oma | kümmere/kümmert mich/sich … um meine/meinen/mein/ihn/sie/unsere/unseren
    betreue/betreut … meine/meinen/mutter/vater/mann/frau/eltern | versorge/versorgt … meine/meinen/mutter/vater/mann/frau/eltern | pflegebedürftig* | auf mich angewiesen | braucht mich/meine`,
  helped: "@who … hilft/helfen/bleibt/unterstützt/versorgt | @who kommt/zieht … mir/uns/woche/wochen/helfen | @who kümmert sich … um mich | @who wird … helfen/kümmern/bleiben/unterstützen/versorgen",
  upstairs: `schlafzimmer/bett/bad/badezimmer/toilette/wc/dusche … oben/stock/etage/obergeschoss/treppe | treppe/treppen … zum/zur/ins bad/schlafzimmer/toilette/bett/wohnung | ersten/zweiten/dritten/vierten/fünften/sechsten/obersten stock/stockwerk/etage/og | wohne/wohnt … im 1/2/3/4/5/6
    ohne/kein/keinen aufzug/lift/fahrstuhl | aufzug/lift/fahrstuhl … kaputt/defekt | treppen/treppe/stufen … im haus | haus … mit/viele/hat … treppen/stufen | schlafe/schlafen oben`,
  noStairs: `wohne/wohnen/lebe/leben … bungalow/erdgeschoss/parterre/ebenerdig | im bungalow | in einem/meinem/unserem bungalow | ist ein bungalow | erdgeschosswohnung/parterrewohnung | wohnung im erdgeschoss/parterre | wohnung ist/liegt im erdgeschoss/parterre | haus/wohnung/alles ist ebenerdig | alles auf einer ebene/etage
    habe/haben/hat/gibt … keine treppe/treppen | haus/wohnung … ohne treppe/treppen`,
  drives: "muss/müsste … auto/viel fahren | fahre/fährt … auto/arbeit | auto … angewiesen | wieder … auto/autofahren fahren | wieder autofahren/fahren | zur arbeit fahren/fahre | brauche/braucht … auto/führerschein | ohne … auto | auto … jeden tag",
  noDriver: `kein auto | keinen wagen/führerschein | keine fahrerlaubnis | fahre/fährt/fahr … nicht/nie/niemals auto/selbst/selber | fahre/fährt/fahr … nicht/nie mehr auto/selbst/selber | nie/niemals auto/selbst gefahren | nie/niemals … führerschein/autofahren
    auto/wagen/führerschein … verkauft/abgegeben/abgeschafft/weggegeben | autofahren … aufgegeben/aufgehört | lebe/leben/lebt … ohne auto | ohne auto zurecht/aus/klar`,
  works: `mein/meine/meinen/meiner/meinem/der/dem/neuen chef/chefin/arbeit/job/beruf/arbeitgeber/schicht/schichten | arbeite/arbeitet als/in/im/bei/noch/auf/am/an/voll/halbtags/nachts | berufstätig/selbstständig/selbständig | stehe/steht … tag/stunden | krankgeschrieben/krankschreibung
    wieder arbeiten gehen/können | wieder zur arbeit | bin/ist verkäuferin/verkäufer/krankenschwester/krankenpfleger/pflegerin/pfleger/altenpflegerin/altenpfleger/lehrerin/lehrer/erzieherin/erzieher/maurer/köchin/koch/kellnerin/kellner/busfahrer/postbote/briefträger/friseurin/friseur/landwirtin/landwirt/bäuerin/bauer/elektriker/tischler/putzfrau/handwerker`,
  noJob: "rentner/rentnerin/pensioniert/pensionär/pensionärin/berentet/verrentet/arbeitslos | bin/sind … in rente/frührente/pension | bin/sind im ruhestand | seit meiner rente/pensionierung",
  worked: "@noJob | rente/pension/ruhestand/früher/war/ehemalige/ehemaliger",
  waits: "warteliste/wartelisten | warte/wartet/warten … monate/monaten/jahre/jahren/jahr/wochen/lange/ewig | warte/wartet immer noch | wartezeit … monate/jahr/lang | vertröstet/vertrösten | verschoben/verschiebt/verschieben … operation/op/termin/immer/wieder | operation/op/termin … verschoben/abgesagt",
  planned: "werde/wird/lasse … @month/woche/wochen/monat … operiert/operieren | operation/op/eingriff/operationstermin/knieoperation/hüftoperation/knieprothese/hüftprothese … @month/geplant/angesetzt/gebucht/wochen/nächste/nächsten/monaten | neues/neue knie/hüfte … geplant/angesetzt | termin … operation/op | operation/op … termin | im @month … operation/op/operiert",
  tablets: "vertrage/verträgt/vertragen … nicht/kein/keine/schlecht | allergisch/allergie/unverträglichkeit | morphin/morphium/codein/ibuprofen/narkose/schmerzmittel/schmerzmitteln/tabletten … schlecht/übel/erbrechen/krank/schlimm | schlecht/übel/elend … nach der … narkose",
};
