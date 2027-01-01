// "Ich sehe in der ganzen Verschlüsselung keinen Sinn" is about this page, and "… in den ganzen Übungen …" about care. But "Ich
// sehe in allem keinen Sinn" needs somebody to call. English has the same lines in en.js, and in Turkish a
// sentence about a thing set off no notice. They stand here, and urgent.js puts them with the other phrases of their language.
// So do the few lines that the two longest of those files have no room for.
//
//   ofThings     a thing that somebody may see no point in
//   andTheRest   a thing like that, and life or pain besides: that one counts
//   ofLife       no point in life itself: it always counts, whatever else stands there. "No le veo sentido a la vida" set off no
//                notice, because it reads like "… a la rehabilitación"
//   beingHere    no point in being here, or in all this: it counts, but not with one of the things above, or with hereAt
//   hereAt       words that tell of an appointment: "no point in being here so early"
//   seesNoPoint  "Nu mai văd rostul la nimic" is no trouble with the eyes, as "Nu mai văd nimic" is

export const THE_POINT = {
  de: {
    // Redness that travels from a wound.
    streaks: "rote/roten Streifen/Linien … Wunde/Narbe/Naht/Schnitt/Bein/Knie/Hüfte | Wunde/Narbe/Naht … rote/roten Streifen/Linien | Rötung … breitet/ausbreitet/ausgebreitet/wandert/größer",
    ofThings: "ganze/ganzen/all/alle/allen den/die/der/dem/diesem/diesen/diese/dieser/euren/eure/ihren/ihre … @things | ganze/ganzen/alle/allen @things",
    things: "kryptographie/kryptografie/verschlüsselung/code/mathematik/zahlen/daten/tabellen/statistik/statistiken/prozente/prozenten/agenten/roboter/robotern/webseiten/websites/seiten/krankenhäuser/krankenhäusern/kliniken/fragen/karten/knöpfe/knöpfen/übungen/physiotherapie/krankengymnastik/termine/terminen/formulare/formularen/papierkram/briefe/briefen",
    andTheRest: "sehe/seh/sieht … und/oder … leben/schmerzen/leiden/leid/allem … sinn | sinn … und/oder … leben/schmerzen/leiden/leid/allem",
    ofLife: "leben/dasein hat/hatte/macht/ergibt … keinen/kein … sinn | keinen/kein … sinn in/an/am/im meinem/diesem/dem/unserem/so … leben/dasein | keinen/kein … sinn im/am … leben/dasein/weiterleben | im/am/meinem/diesem … leben/dasein/weiterleben … keinen/kein … sinn",
    beingHere: "keinen/kein … sinn in allem/alledem/alldem | keinen/kein … sinn in all dem/diesem | keinen/kein … sinn in dem/diesem ganzen | wozu/wofür ich eigentlich/überhaupt noch da/hier/lebe | wozu/wofür ich noch … da/hier/lebe | wozu/wofür bin ich … noch da/hier | weiß/weiss nicht … wozu/wofür ich … noch da/hier/lebe",
    hereAt: "früh/uhr/heute/morgen/termin/warte*/angemeldet",
  },
  es: {
    // Redness that travels from a wound.
    streaks: "líneas/rayas rojas … herida/cicatriz/puntos/pierna/rodilla/cadera | herida/cicatriz … líneas/rayas rojas | enrojecimiento/rojez … extiende/extendiendo/extendido",
    ofThings: "tod* _ @things | tant* @things",
    things: "criptografía/cifrado/código/matemáticas/números/cifras/porcentajes/estadísticas/datos/tablas/agentes/robots/webs/páginas/hospitales/preguntas/fichas/tarjetas/botones/ejercicio*/fisio*/citas/formularios/papeleo/cartas",
    andTheRest: "sentido … y/ni/o … vida/vivir/dolor*/nada",
    ofLife: "no/ningún/ninguno/nunca/sin/perdido … sentido a/de/en/para la/mi/esta/su/nuestra/tanta vida/existencia",
    beingHere: "vida/existencia … no/nunca tiene/tenía/tendrá/tendría/veo/encuentro … sentido",
    hereAt: "etapa/momento/punto/fase/altura/alturas/años/operar*/operación/prótesis/ejercicio*",
  },
  fr: {
    ofThings: "tout/toute/tous/toutes ce/cet/cette/ces/le/la/les/l/vos @things",
    things: "cryptographie/chiffrement/code/calculs/maths/chiffres/nombres/pourcentages/statistiques/données/tableaux/agents/robots/sites/hôpitaux/questions/fiches/cartes/boutons/exercices/kiné/kinésithérapie/rendez/formulaires/paperasse/lettres",
    andTheRest: "bon tout/toute/tous/toutes … et/ou/ni … vie/vivre/douleur/douleurs/souffrance/souffrances/rien",
    ofLife: "plus/pas/aucun/aucune … sens/intérêt/but/utilité/raison à/de/dans/pour la/ma/cette/sa/notre/une vie/existence | vie/existence n'a/n'avait/n'aura plus/pas/aucun/aucune … sens/intérêt/but",
    beingHere: "plus/pas/aucun … sens/intérêt/but/utilité d'être … là/ici/encore/vivant/vivante | sais/vois/voit/sait plus/pas … à quoi je/il/elle sers/sert ici/encore/là/maintenant | sais/vois/voit/sait plus/pas … à quoi je sers",
    hereAt: "tôt/avance/heure/heures/aujourd'hui/demain/rendez/attendre/opération/matin",
  },
  it: {
    ofThings: "tutto/tutta/tutti/tutte questo/questa/questi/queste/quella/quelle/quei/quegli/il/la/i/gli/le/l/vostri/vostre @things | senso dell' operazione/intervento/iniezione/infiltrazione/esercizio/esame/anestesia",
    things: "crittografia/codice/matematica/numeri/cifre/percentuali/statistiche/dati/tabelle/agenti/robot/siti/pagine/ospedali/domande/schede/pulsanti/esercizi/fisioterapia/appuntamenti/visite/moduli/scartoffie/lettere",
    andTheRest: "senso … e/o/né … vita/vivere/dolore/dolori/sofferenza/niente/nulla",
    ofLife: "non/nessun/alcun/più … senso di/in/a questa/mia/una/sua vita/esistenza | non/nessun/alcun/più … senso della/nella/alla/dalla mia/sua/nostra vita/esistenza | non/nessun/alcun/più … senso della/nella/alla/dalla vita/esistenza",
    beingHere: "vita/esistenza … non/più ha/aveva/avrà/avrebbe … senso",
    hereAt: "punto/momento/fase/periodo/età/anni/oper*/intervento/protesi/esercizi*",
  },
  pt: {
    ofThings: "todo/toda/todos/todas/tanto/tanta/tantos/tantas o/a/os/as/este/esta/estes/estas/esse/essa/esses/essas/vossos/vossas @things | tanto/tanta/tantos/tantas @things",
    things: "criptografia/encriptação/código/matemática/números/percentagens/estatísticas/dados/tabelas/agentes/robôs/sites/páginas/hospitais/perguntas/cartões/fichas/botões/exercícios/exercício/fisioterapia/consultas/formulários/papelada/cartas",
    andTheRest: "sentido … e/ou/nem … vida/viver/dor/dores/sofrimento/nada",
    ofLife: "não/nenhum/sem/nunca … sentido na/à/da/nesta/desta/a/nessa vida/existência | não/nenhum/sem/nunca … sentido na/à/da/em/para/a minha/sua/nossa/esta/a vida/existência",
    beingHere: "vida/existência … não/já/nunca tem/faz/tinha/fazia/terá/faria … sentido",
    hereAt: "fase/altura/momento/ponto/idade/anos/oper*/prótese/exercício*",
  },
  pl: {
    ofThings: "całej/całego/wszystkich tej/tego/tych/waszych/waszej @things | tej/tego/tych całej/całego/wszystkich @things | sensu w/we operacji/rehabilitacji/fizjoterapii/zabiegu/zastrzyku/badaniu/terapii/diecie/drugim/drugiej/trzecim/trzeciej",
    things: "kryptografii/szyfrowania/szyfrowaniu/kodu/kodzie/matematyki/matematyce/liczb/liczbach/procentów/procentach/statystyk/statystykach/danych/tabel/tabelach/agentów/agentach/robotów/robotach/stron/stronach/szpitali/szpitalach/pytań/pytaniach/kart/kartach/przycisków/ćwiczeń/ćwiczeniach/rehabilitacji/wizyt/wizytach/formularzy/formularzach/papierów/listów",
    andTheRest: "sensu … i/ani/lub/albo … życia/życiu/życie/żyć/bólu/cierpienia/cierpieniu/niczym/niczego",
    ofLife: "nie/żadnego … sensu w/we tym/swoim/moim/takim/całym życiu/istnieniu | nie/żadnego … sensu w życiu/istnieniu | nie/żadnego … sensu mojego/swojego/tego/takiego życia/istnienia | życie/istnienie … nie ma/miało … sensu | nie ma … sensu moje/to/takie/całe życie",
    beingHere: "nie/żadnego … sensu w/we tym/tego wszystkim/wszystkiego/całym",
  },
  ro: {
    ofThings: "tuturor/toată/toate/toți/tot @things | la toate/toată/toți @things",
    things: "criptografia/criptografiei/codul/codului/matematica/numerelor/numerele/cifrelor/cifrele/procentelor/procentele/statisticilor/statisticile/datelor/datele/tabelelor/tabelele/agenților/agenții/roboților/roboții/site/spitalelor/spitalele/întrebărilor/întrebările/fișelor/fișele/butoanelor/butoanele/exercițiilor/exercițiile/fizioterapia/programărilor/programările/formularelor/formularele/hârtiilor/hârtiile/scrisorilor/scrisorile",
    andTheRest: "rostul/rost/sensul/sens … și/nici/sau … viață/viața/vieții/trăiesc/durere/durerea/durerii/durerilor/suferință/suferința/suferinței/nimic",
    ofLife: "nu/nici … rost/rostul/sens/sensul la/în nimic | nu/niciun/nici/fără … rost/rostul/sens/sensul în/la/pe/al viață/viața/vieții/existență/existența | viața/viață/existența … nu are/avea … rost/rostul/sens/sensul | viața/viață/existența … nu mai are/avea … rost/rostul/sens/sensul",
    beingHere: "nu/niciun/nici … rost/rostul/sens/sensul în/la/din toate astea/acestea/alea/acelea | toate astea/acestea nu au … rost/sens | toate astea/acestea nu mai au … rost/sens",
    seesNoPoint: "văd/vede rostul/rost/sensul/sens | văd/vede niciun/nici rost/sens",
  },
  tr: {
    ofLife: "hayat/hayatta/hayatın/hayatım/hayatımın/yaşam/yaşamda/yaşamın/yaşamım/yaşamımın/yaşamanın/yaşamamın/yaşamakta/yaşamaya … anlam/anlamı/anlamını yok/kalmadı/göremiyor*/görmüyor*/bulamıyor* | hayat/hayatım/yaşam/yaşamım/yaşamak … anlamsız | hayatımda bir/hiçbir anlam | hiçbir şeyin/şeyde/şeyi … anlam/anlamı/anlamını yok/kalmadı/göremiyor*/görmüyor*/bulamıyor*",
    beingHere: "her şey … anlamsız | bütün/tüm bunların/bunun/bunlarda … anlam/anlamı/anlamını yok/kalmadı/göremiyor*/görmüyor*/bulamıyor* | burada/burda/buralarda/hayatta … olmamın/olmanın/kalmamın/kalmanın/bulunmamın … anlam/anlamı/anlamını yok/kalmadı/göremiyor*/görmüyor*/bulamıyor*",
    hereAt: "erken/saat*/sonra/önce/bugün/yarın/bekle*/ameliyat*/hastane*/randevu*/test*/gece/refakat*",
  },
  zh: {
    ofThings: "所有/一切/什么 … 加密/密码学/代码/数学/数字/数据/表格/百分比/统计/智能体/机器人/网站/网页/医院/问题/卡片/按钮/练习/锻炼/理疗/预约/手续",
    andTheRest: "所有/一切/什么 … 和/跟/还有 … 活着/活下去/人生/生活/生命/日子/痛苦/疼痛 … 没有意义/没意义/没意思/没什么意思/没有意思/没什么意义/没啥意思",
    ofLife: "人生/活着/活下去/活在世上 … 有什么意义/有什么意思/有何意义/有意义吗 | 生活/生命/日子 … 还有什么意义/还有什么意思/还有意义吗",
    beingHere: "这一切/一切 … 还有什么意义/还有什么意思/有什么意义/有何意义 | 继续下去/存在/我在这里/我在这儿/留在这里/留在这儿/待在这里/待在这儿/留在世上 … 没有意义/没意义/没什么意义/没意思/没有意思/没什么意思/没啥意思/没有任何意义 | 看不到/看不见/看不出/找不到/想不出/感觉不到 … 继续下去/存在/留在这里/在这里/任何/一切/这一切 … 意义/意思",
    hereAt: "早/天/点/排队/等/锻炼/拍片/节食/吃药/手术/理疗/针/药/检查/康复/练习/治疗/住院/过夜/陪",
  },
};
