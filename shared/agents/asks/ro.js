// What people ask in Romanian. asks.js says what the lines are for, and phrases.js how they are written.
export default {
  quiet: "ajută/ajuta/va operația/o/un/proteza/genunchiul/șoldul … ajuta/operație/nou/nouă | operația/proteza/genunchiul/șoldul … ajuta/schimba/rezolva",
  training: "exerciți*/fizioterap*/kinetoterap*/recuperare/antrenament*/gimnastică/lecți*/greutăți/echilibru*",
  n: "0*/1*/2*/3*/4*/5*/6*/7*/8*/9*",
  fillers: "și/ok/bine/deci/păi/dar/ah/da/nu/bună/acum/atunci/scuze/exact | vă/te rog",
  and: "și/sau",
  wish: "vreau/vrea/doresc/dorește/sper/speră/visez/visează/iarăși/iar | aș/ar vrea/dori/plăcea | din nou | dor de/să",

  sheet: "întrebări/întrebare pentru | întrebări de pus | ce … întreb/întrebe/întrebăm/întreba | scrie*/pregăt*/tipăr* … foaia/foaie/întrebări*/lista | ce … spun/spune/spună/zic/zică … medic*/doctor*/chirurg*",
  hospital: "spitalul/spitalului meu/nostru/ei/lui",

  evidence: `ce/ceva/nimic … ajută/ajuta/ajutat/funcționează/merge | @training … ajută/ajuta/merită/folosesc/util*/funcționează/rost | ajută/merită/folosesc/util/utile/rost … @training | dovedit/dovadă/dovezi/demonstrat/studiu/studii/studiile/cercetare/cercetări*/științific* | e/este adevărat că
    mai bine/bun/bună decât | ce/care e/este mai bun/bine | mai repede | ce pot/putem/poate … face ca/pentru | cum pot/putem/aș … mai/îmbunătăț*/învăț*/antren* | lista/listă/listele/timpul/timp de așteptare | aleg/alege/schimb/schimba … spital* | alt spital | câți/câte … conduc/conduce/volan | accelera/accelerez/grăbi/grăbesc | nu fac nimic | fără operație/operația/intervenție | amân/amâna/amânat/amâne | fac/făcut … altfel/diferit | altfel/diferit … fac/făcut | cum … învăț*/învat*/reușit | las/lăsa/rămân/continui/continua așa/cum | dacă … aștept/așteaptă/așteptăm | aștept/aștepta mai | truc/trucuri/metodă/sfat pentru/ca/să | în formă înainte`,
  onEvidence: "@training",
  may: `când pot/voi/am/aș/va/putem/trebuie/mă/îmi/se/ar/o | de când/după | cât timp/durează/de/va | câte zile/săptămâni/luni/nopți | e/este/ar … periculos/sigur/normal/permis/interzis/recomandat/grav să/dacă/că | am voie | are voie | mă lasă | pot/putem/poate … deja/acum/încă/imediat/după
    pot/poate/putem să | prea devreme | ce se întâmplă dacă/când | pe cine sun/anunț/chem | ar trebui/trebuie să sun/chem/îngrijorez/anunț | strică/strica/dăunează/dăuna/afectează/afecta/distruge … proteza/genunchi*/șold*/articulați* | proteza/genunchi*/șold*/articulați* … strică/strica/dăunează/dăuna/distruge | rău pentru genunchi*/proteza/proteză/șold* | nu am mers/fost la toaletă/baie | nu pot merge/ieși la/afară toaletă/baie`,
  howTo: `trebuie/trebui să | ar trebui | este/e nevoie | am/are/voi/va nevoie | cum să/pot/mă/îmi/se/ar/trebuie/fac/urc/cobor/dorm/îngrijesc/ajut/intru | ce trebuie/să/fac/am/îmi/cumpăr/pregătesc/iau | cu ce/care picior | care picior/parte/poziție | în ce poziție | ce pantofi/scaun | cine mă/o/are … ajută/ajuta/grijă
    mă descurc | mă voi/pot descurca | se va/poate descurca`,
  onRecovery: `cusătur*/copci/copcile/rana/rană/cicatrice*/pansament*/ciorapi*/cheag*/tromboz*/anticoagulant*/injecți*/pastil*/calmant*/morfină/codeină/constipa*/laxativ*/umflat*/umflătur*/vânătă*/vânătăi*/gheață/pernă/perna/cârj*/cadru*/baston*/balustrad*/covor*/aspirator*/concediu*/șef*/patron*/externa*
    locuiesc/locuiește/stau/stă/sunt/voi/trăiesc … singur/singură | prima/primul/primele/primii zi/zile/noapte/nopți/săptămână/săptămâni/lună/luni | acasă | pregăt* | duș sau | asigurar* … mașin*/conduc* | mașin*/conduc* … asigurar* | durere/durerea/dureri/durerile/doare/durea … imediat/chiar după | imediat/chiar după … durere/durerea/dureri/durerile/doare/durea | dormi/dorm/doarmă/sta/întind … parte/burtă/spate/rână`,

  went: "cum a/au fost/mers/le | cum le a | cum s a/au | ce rezultate | care sunt rezultatele | și cu/pentru",
  worse: "mai rău/prost/bun/bine/slab/slabă/bună | e/este bun/bună/slab",
  compare: "e/este/sunt mult/mulți/puțin/puțini/normal/obișnuit | asta e/este mult/puțin/normal | e/este asta mult/puțin/normal | peste/sub medie",
  meaning: "ce înseamnă/semnifică | ce vrea să zică/spună | nu înțeleg | explică*/explicați*/explica",
  wrong: "ce/ceva … merge/meargă/mers/ieși prost/rău/greșit | complicați* | ce/care/sunt/mari riscuri/riscurile/pericole | e/este riscant*/periculoas* operația | operația … riscantă/periculoasă | cel/ce mai rău",
  wrongAlone: "și/dar dacă merge/iese prost/rău | și/dar dacă ceva merge/iese prost/rău/greșit | ce se întâmplă dacă merge/iese prost/rău | ce se întâmplă dacă ceva merge/iese prost/rău/greșit",
  safe: "sigur/periculos/riscant/risc pentru mine/ea/el/mama/tata | la vârsta mea/ei/lui",
  safeAlone: "e/este sigur/sigură/periculos/periculoasă | e/este sigur/sigură/periculos/periculoasă aici | e/este sigură/periculoasă/riscantă operația/intervenția | operația/intervenția e/este sigură/periculoasă/riscantă | cât de sigur/sigură/periculos/periculoasă/riscant/riscantă e/este | cât de sigură/periculoasă/riscantă e/este operația/intervenția",
  behind: `doar/numai/abia @n | @n … nu | asta e/este tot/totul | ceilalți/celelalte/restul/alți/alții | cei mai mulți | majoritatea … nu | bine sau rău | rău sau bine | bun sau rău | mult sau puțin | e/este/pare/sunt/mi … puțin/puțini | foarte/atât/așa/prea puțin/puțini | nu e/este/sunt mult/mulți/prea
    speram/credeam/așteptam … mult/mulți/mai/altceva | dezamăg*/descuraj*/deprim*/trist*/speranț* | înainte de operație/operația | decât/ca înainte | de ce așa/atât`,
  alike: `ce vârstă/vârste | câți ani aveau/au | de vârsta mea | aceeași vârstă | bătrâni/tineri/vârstă decât mine | ca mine/și | la fel ca mine | seamănă cu mine | în ce fel/sens | cine sunt/erau acești/aceste/cei/oamenii/ei/ele | bărbați sau femei | femei sau bărbați | cum … ales/aleși/selectat/selectați | în comun`,
  coward: "sunt/e/este/fiu … laș*/fricoas*/fricos/proast*/prost/ridicol*/egoist*/caraghioas* | laș/lașă/lașitate | exagerez",
  afraid: "mi e/este/i … frică/teamă/groază | îmi e/este frică/teamă/groază | frică/teamă de | speriat*/îngrozit*/panicat*/panică | mă sperie/tem/îngrozește",

  owner: `este/e/ești/sunteți/aparține … nhs | cine … făcut/creat/administrează/conduce/spatele asta | cine … pagin*/site* | cine … plătește/finanțează asta/toate | cine plătește pentru asta/pagin*/site* | vindeți/vinde/vândă/vindă/vindeți ceva/mi | vreți/vrei să/să mi … vindeți/vinzi | e/este/asta … gratuit/gratuită/gratis/oficial/oficială/înșelătorie/țeapă/reclamă
    cât costă asta/pagina/să | sunteți/ești de la spital | ce câștigați`,
  source: "de unde … vin/sunt/provin/aveți/ai/știți/știi/iei/luați | care este/e/sunt sursa/sursele | nu se poate | nu poate fi | e/este adevărat asta | asta e/este adevărat | e/este adevărat | cine … calculat/numărat/adunat",
  sourceAlone: "sursa/surse/sursele | care e/este sursa | care sunt sursele | cine spune | cine spune asta | cine a spus asta | dovezi/dovada | ce dovezi",
  guide: `ești/sunteți/este/e … persoană/om/umană/robot/mașină/medic/doctor/doctoriță/asistentă/ia/ai/inteligență/calculator | cine ești/sunteți | cu cine vorbesc/scriu/discut | vorbesc/vorbi cu … om/robot/persoană/medic/doctor/cineva | e/este cineva | pot/să … am/avea încredere`,
  guideAlone: "și tu/dumneavoastră",
  page: "ce este/e aceasta/această/acest/pagina pagină/pagina/site/asta | cum funcționează asta/aceasta/pagina/această | la ce folosește/servește | ce pot/putem/se … face aici | ce poți/puteți face pentru mine",
  pageAlone: "ce este/e asta/aceasta/aici | ce/și este/e/ce asta | ce poți/puteți face | ce poți/puteți să faci/faceți | ce pot să întreb/întreba | ce te/vă pot întreba | ce pot întreba aici | ce pot să te/vă întreb",
  privacy: "cine poate/vede/citește/are vedea/citi/ce/asta/acces/răspunsurile | cine vede/citește | confidențial*/privat*/anonim* | păstrați/salvați/vindeți/împărtășiți … date/datele/răspunsurile | unde ajung/ajunge/merg | medicul/doctorul/chirurgul/spitalul/familia/șeful … vede/vadă/vedea/citește/citi/citească/afla/află … asta/ce/că/tot/mea/meu | îi/le/i spuneți/transmiteți … medicului/doctorului/spitalului/familiei | se păstrează/salvează/înregistrează | păstrat/salvat/înregistrat undeva/aici/asta | unde … păstrați/salvați/păstrat*/salvat* | păstrați/salvați | altcineva … citește/citi/citească/vede/vadă/vedea",
  lasts: `ține/țin/rezistă/durează/rezista o/un/noua/noul/proteza proteză/proteza/genunchi/genunchiul/șold/șoldul/implant/articulație/articulația | ține/țin/rezistă/durează proteza/protezele/implantul/implanturile | va ține/rezista/dura o/un/noua/noul/proteza/implantul
    proteza/protezele … ține/țin/rezistă/durează/rezista | durata de viață | pe viață | toată viața | pentru totdeauna | schimb*/înlocui*/refac* … peste/după … ani | peste/după … ani … schimb*/înlocui*/refac*`,
  elsewhere: `cataract*/umăr/umărul/umărului/umeri/cot/cotul/cotului/gleznă/glezna/gleznei/încheietura/încheieturii/hernie/hernia/hernii/apendicită/apendicit*/amigdal*/prostat*/pacemaker/coloana/coloanei/monturi
    operați*/intervenți* de/la/pe inimă/spate/ochi/picior/mână/gât/creier`,
  works: "operația/intervenția/proteza nu ajută/funcționează/folosește/merge | operația/intervenția/proteza … inutilă/degeaba/eșec | nu folosește/ajută/servește la nimic | pierdere/pierderea de vreme/timp/bani | rata de succes | toată/toți … bine/ajută/ajutat | cât de des … eșuează/reușește/funcționează | eșuează/eșec/eșecuri/eșuat | dacă nu ajută/funcționează/merge/reușește | dacă nu mă/îl/o ajută",
  worksAlone: "funcționează/ajută/merge | chiar funcționează/ajută/merge | funcționează/ajută/merge cu adevărat | asta funcționează/ajută/merge | e/este inutil/degeaba",
  ranking: "cel/cea/cele/cei mai bun/bună/bune/buni/slab/prost spital/spitale/chirurg/chirurgi/clinică/medic/doctor | spital*/chirurg* … cel/cele mai bun/bune | care/ce spital/chirurg/clinică … bun/recomandați/recomanzi | la ce/care spital merg/să/ar | recomand*/recomanzi … spital*/chirurg*/clinic* | clasament* | ce/care … spital/chirurg/clinică … alege/alegi/aleg/alegeți",
  tooOld: "prea bătrân/bătrână/tânăr/tânără/vârstnic/vârstnică/târziu | prea în vârstă | limită/limita/limite de vârstă | vârsta maximă | @n de/ani … târziu/mult/nebunie",
  desks: "ce/cine sunt/fac … punctele/desks/desk | ce e/este … punct/desk | de ce … atâtea puncte/desks | câte puncte/desks",
  lostAlone: "… nu știu ce să fac | … nu mai știu ce să fac | … nu știu ce ar trebui să fac | ce să fac | ce ar trebui să fac | ce trebuie să fac | … nu mă pot hotărî/decide | … nu mă hotărăsc/decid | sunt nehotărât/nehotărâtă/confuz/confuză/pierdut/pierdută | sunt foarte/atât/tare nehotărât/nehotărâtă/confuz/confuză | ajutați/ajută mă să decid/aleg/hotărăsc | mă ajutați/ajuți să decid/aleg | spuneți/spune mi ce să fac | de unde încep/începem | de unde să încep | … nu știu de unde să încep | … habar nu am | … habar n am",
  nextAlone: "și acum | și acum ce | acum ce | ce fac acum | și acum ce fac | ce urmează | și ce urmează | și apoi | și | ce altceva pot întreba/face | ce mai pot întreba/face | mai departe | ce să fac acum | și | altceva | mai e/este ceva | mai există ceva | ce altceva",
  helpAlone: "ajutor | ajutor vă rog | vă rog ajutor | ajutați/ajută mă | ajutați mă vă rog | am nevoie de ajutor | mă puteți/poți ajuta | mă ajută cineva | mă poate ajuta cineva",
  worseOff: "mai rău ca/decât înainte/acum | dacă rămân/rămâne/rămână/ajung/ajunge/ies/iese … mai rău | rămân/rămas/rămâne/ajung/ajuns/ajunge … mai rău | operația/intervenția/proteza … mai rău/înrăutăț* | câți/câte/cineva … mai rău | pot/poate/putea să rămân/rămână/ajung/ajungă … mai rău",
  helloAlone: "bună/salut/salutare/servus/noroc | bună ziua/dimineața/seara | ce mai faci/faceți | bună ce mai faci/faceți",
  thanksAlone: "mulțumesc/mersi/mulțumim/merci | mulțumesc/mersi/mulțumim mult/frumos | vă/îți mulțumesc/mulțumim | vă/îți mulțumesc/mulțumim mult/frumos | mulțumesc/mersi pentru ajutor/răspuns/răspunsuri/informații/tot | ok/bine/perfect/nu mulțumesc/mersi",
};
