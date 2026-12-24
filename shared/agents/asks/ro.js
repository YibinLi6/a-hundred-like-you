// What people ask in Romanian. asks.js says what the lines are for, and phrases.js how they are written.
export default {
  quiet: "ajută/ajuta/va operația/o/un/proteza/genunchiul/șoldul … ajuta/operație/nou/nouă | operația/proteza/genunchiul/șoldul … ajuta/schimba/rezolva",
  training: "exerciți*/fizioterap*/kinetoterap*/recuperare/antrenament*/gimnastică/lecți*/greutăți/echilibru*",
  n: "0*/1*/2*/3*/4*/5*/6*/7*/8*/9*",
  and: "și/sau",
  bare: `ce/care/cine/când/cum/cât/câtă/câți/câte/unde/ceva/nimic/tot/alt*/lucru/lucruri/mod | ajut*/funcționeaz*/folos*/util*/bine/bun*/face/fac/facem/făcut/posibil/încerc*/încep*/nevoie/trebuie/întâmpl*/ști/știu/pot/poate/putem/aș | primele/timp/repede/devreme/înainte/după/acum/apoi/mai/mult/foarte
    chiar/încă/deja/des/durează/zi/zile/ori/dată | oameni*/persoane/cineva/alții | studii/studiu/cercetar*/dovezi/dovad*/dovedit | viața/viață/zilnic*
    | e/este/sunt/cel/cea/cele/mă/mi/îmi/se/să/ar/fi/recomand*/sfat/sfaturi/sfătui*/idee/idei`,
  no: "nu/nici",
  noAfter: "ridic/așez/întind/aplec/mișc/trezesc/întorc/culc/îngenunchez/doare",
  wish: "vreau/vrea/doresc/dorește/sper/speră/visez/visează/iarăși/iar | aș/ar vrea/dori/plăcea | din nou | dor de/să",

  sheet: "întrebări/întrebare pentru | întrebări de pus | ce … întreb/întrebe/întrebăm/întreba | scrie*/pregăt*/tipăr* … foaia/foaie/întrebări*/lista",
  hospital: "spitalul/spitalului meu/nostru/ei/lui",

  science: "dovedit/dovadă/dovezi/demonstrat/studiu/studii/studiile/cercetare/cercetări*/științific*",
  without: "dacă nu … operez/opereze/operează/operația/operație/operat/operată | fără operație/operația/intervenție | fără să … operez/opereze | evit/evita/evite operația/operație | în loc de/să operație/operez | alternativă/alternative",
  evidence: `ce/ceva/nimic … ajută/ajuta/ajutat/funcționează/merge | @training … ajută/ajuta/merită/folosesc/util*/funcționează/rost | ajută/merită/folosesc/util/utile/rost … @training | @science | @without | e/este adevărat că
    mai bine/bun/bună decât | ce/care e/este mai bun/bine | mai repede | ce pot/putem/poate … face ca/pentru | cum pot/putem/aș … mai/îmbunătăț*/învăț*/antren* | lista/listă/listele/timpul/timp de așteptare | aleg/alege/schimb/schimba … spital* | alt spital | câți/câte … conduc/conduce/volan`,
  onEvidence: "@training",
  may: `când pot/voi/am/aș/va/putem/trebuie/mă/îmi/se/ar/o | de când/după | cât timp/durează/de/va | câte zile/săptămâni/luni/nopți | e/este/ar … periculos/sigur/normal/permis/interzis/recomandat/grav să/dacă/că | am voie | are voie | mă lasă | pot/putem/poate … deja/acum/încă/imediat/după
    pot/poate/putem să | prea devreme | ce se întâmplă dacă/când | pe cine sun/anunț/chem | ar trebui/trebuie să sun/chem/îngrijorez/anunț`,
  howTo: `trebuie/trebui să | ar trebui | este/e nevoie | am/are/voi/va nevoie | cum să/pot/mă/îmi/se/ar/trebuie/fac/urc/cobor/dorm/îngrijesc/ajut/intru | ce trebuie/să/fac/am/îmi/cumpăr/pregătesc/iau | cu ce/care picior | care picior/parte/poziție | în ce poziție | ce pantofi/scaun | cine mă/o/are … ajută/ajuta/grijă
    mă descurc | mă voi/pot descurca | se va/poate descurca`,
  onRecovery: `cusătur*/copci/copcile/rana/rană/cicatrice*/pansament*/ciorapi*/cheag*/tromboz*/anticoagulant*/injecți*/pastil*/calmant*/morfină/codeină/constipa*/laxativ*/umflat*/umflătur*/vânătă*/vânătăi*/gheață/pernă/perna/cârj*/cadru*/baston*/balustrad*/covor*/aspirator*/asigurar*/concediu*/șef*/patron*/externa*
    locuiesc/locuiește/stau/stă/sunt/voi/trăiesc … singur/singură | prima/primul/primele/primii zi/zile/noapte/nopți/săptămână/săptămâni/lună/luni | acasă | pregăt* | duș sau`,

  went: "cum a/au fost/mers/le | cum le a | cum s a/au | ce rezultate | care sunt rezultatele | și cu/pentru",
  worse: "mai rău/prost/bun/bine/slab/slabă/bună | e/este bun/bună/slab",
  compare: "e/este/sunt mult/mulți/puțin/puțini/normal/obișnuit | asta e/este mult/puțin/normal | e/este asta mult/puțin/normal | peste/sub medie",
  meaning: "ce înseamnă/semnifică | ce vrea să zică/spună | nu înțeleg | explică*/explicați*/explica",
  wrong: "ce/ceva … merge/meargă/mers/ieși prost/rău/greșit | complicați* | ce/care/sunt/mari riscuri/riscurile/pericole | e/este riscant*/periculoas* operația | operația … riscantă/periculoasă | cel/ce mai rău",
  safe: "sigur/periculos/riscant/risc pentru mine/ea/el/mama/tata | la vârsta mea/ei/lui",
  safeAlone: "e/este sigur/sigură/periculos/periculoasă | e/este sigur/sigură/periculos/periculoasă aici | e/este sigură/periculoasă/riscantă operația/intervenția | operația/intervenția e/este sigură/periculoasă/riscantă | cât de sigur/sigură/periculos/periculoasă/riscant/riscantă e/este | cât de sigură/periculoasă/riscantă e/este operația/intervenția",
  ill: "inima/inimă/inimii/cardiac/cardiacă/diabet/diabetică/diabetic/tensiune/tensiunea/hipertensiune/astm/bpoc/cancer/rinichi/rinichii/ficat/ficatul/avc/infarct/pacemaker/stimulator/epilepsie/supraponderal*/obezitate/obeză/obez/fumez/fumător/fumătoare/demență/parkinson/osteoporoză/anemie/colesterol",
  doctor: `pot/poate/aș … opera/operez/operată/operat/operația … @ill | @ill … opera/operez/operată/operat/operația/operație | sigură/sigur/periculoasă/periculos/riscantă/riscant … @ill | prea grasă/gras/slăbită/slăbit/bolnavă/bolnav … pentru/ca
    opresc/opri/întrerup/întrerupe/renunț/renunța … pastila/pastilele/medicament/medicamentele/medicamente/aspirina/anticoagulant/anticoagulante/insulina | iau/lua … cu/dacă … @ill/aspirină/anticoagulante`,
  food: "ce/care/când/cum/pot/poate/trebuie/voie/este/sunt/ceva/nimic … mănânc/mănâncă/mânca/mâncare/beau/bea/alimente/alcool/vin/bere/cafea/grepfrut | dietă/dieta/regim/regimul/nemâncat/nemâncată/vitamine/suplimente/alcool/alimentație",
  behind: `doar/numai/abia @n | @n … nu | asta e/este tot/totul | ceilalți/celelalte/restul/alți/alții | cei mai mulți | majoritatea … nu | bine sau rău | rău sau bine | bun sau rău | mult sau puțin | e/este/pare/sunt/mi … puțin/puțini | foarte/atât/așa/prea puțin/puțini | nu e/este/sunt mult/mulți/prea
    speram/credeam/așteptam … mult/mulți/mai/altceva | dezamăg*/descuraj*/deprim*/trist*/speranț* | înainte de operație/operația | decât/ca înainte | de ce așa/atât`,
  alike: `ce vârstă/vârste | câți ani aveau/au | de vârsta mea | aceeași vârstă | bătrâni/tineri/vârstă decât mine | ca mine/și | la fel ca mine | seamănă cu mine | în ce fel/sens | cine sunt/erau acești/aceste/cei/oamenii/ei/ele | bărbați sau femei | femei sau bărbați | cum … ales/aleși/selectat/selectați | în comun`,
  coward: "sunt/e/este/fiu … laș*/fricoas*/fricos/proast*/prost/ridicol*/egoist*/caraghioas* | laș/lașă/lașitate | exagerez",
  afraid: "mi e/este/i … frică/teamă/groază | îmi e/este frică/teamă/groază | frică/teamă de | speriat*/îngrozit*/panicat*/panică | mă sperie/tem/îngrozește",

  owner: `este/e/ești/sunteți/aparține … nhs | cine … făcut/creat/administrează/conduce/spatele asta | cine … pagin*/site* | cine … plătește/finanțează asta/toate | cine plătește pentru asta/pagin*/site* | vindeți/vinde/vândă/vindă/vindeți ceva/mi | vreți/vrei să/să mi … vindeți/vinzi | e/este/asta … gratuit/gratuită/gratis/oficial/oficială/înșelătorie/țeapă/reclamă
    cât costă asta/pagina/să | sunteți/ești de la spital | ce câștigați`,
  source: "de unde … vin/sunt/provin/aveți/ai/știți/știi/iei/luați | care este/e/sunt sursa/sursele | nu poate fi adevărat/așa | e/este adevărat",
  sourceAlone: "nu se poate | asta nu se poate | nu poate fi | asta nu poate fi",
  guide: `ești/sunteți/este/e … persoană/om/umană/robot/mașină/medic/doctor/doctoriță/asistentă/ia/ai/inteligență/calculator | cine ești/sunteți | cu cine vorbesc/scriu/discut | vorbesc/vorbi cu … om/robot/persoană/medic/doctor/cineva | e/este cineva | pot/să … am/avea încredere`,
  guideAlone: "și tu/dumneavoastră",
  page: "ce este/e aceasta/această/acest/pagina pagină/pagina/site/asta | cum funcționează asta/aceasta/pagina/această | la ce folosește/servește | ce pot/putem/se … face aici | ce poți/puteți face pentru mine",
  pageAlone: "ce este/e asta/aceasta/aici | ce/și este/e/ce asta | ce poți/puteți face | ce poți/puteți să faci/faceți",
  privacy: "cine poate/vede/citește/are vedea/citi/ce/asta/acces/răspunsurile | cine vede/citește | confidențial*/privat*/anonim* | păstrați/salvați/vindeți/împărtășiți … date/datele/răspunsurile | unde ajung/ajunge/merg",
  lasts: `ține/țin/rezistă/durează/rezista o/un/noua/noul/proteza proteză/proteza/genunchi/genunchiul/șold/șoldul/implant/articulație/articulația | ține/țin/rezistă/durează proteza/protezele/implantul/implanturile | va ține/rezista/dura o/un/noua/noul/proteza/implantul
    proteza/protezele … ține/țin/rezistă/durează/rezista | durata de viață`,
  elsewhere: `cataract*/umăr/umărul/umărului/umeri/cot/cotul/cotului/gleznă/glezna/gleznei/încheietura/încheieturii/hernie/hernia/hernii/apendicită/apendicit*/amigdal*/prostat*/pacemaker/coloana/coloanei/monturi
    operați*/intervenți* de/la/pe inimă/spate/ochi/picior/mână/gât/creier`,
  helloAlone: "bună/salut/salutare/servus/noroc | bună ziua/dimineața/seara | ce mai faci/faceți | bună ce mai faci/faceți",
  thanksAlone: "mulțumesc/mersi/mulțumim/merci | mulțumesc/mersi/mulțumim mult/frumos | vă/îți mulțumesc/mulțumim | vă/îți mulțumesc/mulțumim mult/frumos | mulțumesc/mersi pentru ajutor/răspuns/răspunsuri/informații/tot | ok/bine/perfect/nu mulțumesc/mersi",
};
