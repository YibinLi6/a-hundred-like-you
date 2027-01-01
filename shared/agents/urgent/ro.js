// Signs that need help now, as people write them in Romanian. See en.js.
import { PAST_YEARS } from "./years.js";

const words = {
  years: PAST_YEARS,
  homely: "gard*/poarta/ușa/mobila/faianța/rufe/rufele/vopsi*/vopsesc/vopsea/carne/carnea/câinel*/pisic*/vacă/vaci/vaca/pui/câine/câini/câinele/pasăre/păsări/găin*/cal/calul/biscuiț*/prăjitur*/ciocolat*/bomboane/salat*/ciorb*/supă/supa/cartof*/morcov*/dulceaț*/pâine/drum/drumul/ploaie/ploua/cerul/film*/actor*/site/buton*/calculator*/imprimant*/centrala/cuptor*/frigider*/țeav*/robinet*/vopse*/pereții/flori/florile/plant*/trandafir*/fotbal/mingea/cărți/șah/minte/rețetă | pui de | pui la | scaunul din | scaun negru | scaun nou | masa din",
  clothes: "rochi*/fust*/fular*/pulover*/jachet*/palton*/bluz*/cămaș*/pălări*/mănuși/cravat*/pern*/geant*/stof*/lână/perdele",
  lips: "buza/buze/buzele",
  who: "mamei/mamă/tatăl/tatălui/tatei/soț/soție/soțului/soției/bunicului/bunicii/vecinului/vecinei/socrului/soacrei/mama/tata/mami/tati/soțul/soția/bunica/bunicul/fratele/sora/vecina/vecinul/partenerul/partenera/soacra/socrul/ea/el | fiica/fiul/mătușa/unchiul/verișoara/vărul/cumnata/cumnatul/prietena/prietenul/nora/ginerele/colega/colegul",
  pills: "pastilă/pastila/comprimat*/medicament/medicamentul/analgezic*/antiinflamator*/antibiotic*/picături/doza/oxicodonă/ibuprofen/nurofen/ketonal/capsul*/sirop/pastile/pastilele/medicamente/medicamentele/calmante/calmantele/somnifere/somniferele/paracetamol/morfină/tramadol/algocalmin",
  stroke: "infarct/infarctul/AVC | accident vascular | atac cerebral/cardiac | atac de inimă/cord",
  honest: "ca să fiu sincer/sinceră | să fiu sincer/sinceră | sincer/sinceră să fiu | dacă e să fiu sincer/sinceră | sincer vorbind | sincer/sinceră | drept să spun/zic | drept să vă/îți spun | să spun drept | la drept vorbind | cinstit vorbind",
  idioms: `
    luat … piatr*/greutate* … inimă/piept/suflet | înghit/înghiți/înghițit prețul/vestea/ideea/decizia/gogoșa | nu s-a trezit până acasă/la/dimineața/dimineață | pisic*/câine*/câini … căzut/leșinat/murit | centrala/mașina/calculatorul/site-ul/butonul/televizorul/telecomanda … răspunde/reacționează | nu răspunde niciodată | nu se trezește până la prânz/amiază/zece/unsprezece
    râs/râde/râdem/râsul … respir* | ies/iese la spălat … albastr*/vinet*/gri | boia/culoarea/vopseaua … degetele | termin/termina/terminat cu toate … analizele/treburile/lucrurile/investigațiile/controalele/cumpărăturile/pregătirile/actele/hârtiile | copil*/nepot*/nepoț*/bebeluș*/pisic*/câine* … doarme dus* | mor/moare/moară/muri/murit/muream de/pentru/fără/după | mă omoară | rupe/frânge inima
    inima … rupe/frânge | din/la inimă | aer liber/curat/condiționat/proaspăt | taie/tăiat respirația/răsuflarea | mă/se sufoc/sufocă de | trăiesc/trăi/trăiască în/cu/singur*/așa/fără/aproape/departe/lângă/pe/la/normal/bine/iar/ca/din/acasă/liniștit*/aici | trăiesc/trăi/trăiască mai bine/aproape/departe/ușor | risc/riscul/pericol/pericolul/șanse/șansele de/să | teamă/frică/tem de/să/că … un/o
    teamă/frică/tem de/să/că mor/moară/@stroke | @pills pe zi/noapte/săptămână/lună | @pills în fiecare | @pills zilnic | sar/sară în sus | sar/sară de bucurie | mor/moartă/mort decât … ploscă/plosca/scutec*/sondă | patru pereți | doare inima că | sufoc între | durerea … omoare | rămân/rămâne/rămâneam fără aer/suflu când/urcând/pe | mi se/s-a rupe/rupt/strânge sufletul/inima | piatră de pe inimă
    mă sufoc în casă/apartament/pereți | termin/termina/terminat cu fumatul/asta/această | răspunde … telefon`,
  quiet: `
    cât timp … umflat*/cald*/roș* și umflat*/cald*/roș* | cât timp … @joint … umflat*/cald*/roș* și umflat*/cald*/roș*
    scris*/rețet*/liter* … nu se înțelege | reparat/cumpărat/vopsit scaun*/masa/patul … picior* | piciorul/picior mesei/scaunului/patului/al/de scaun/masă/masa | un picior al/de la mesei/scaunului/masă/scaun | vorbi cu/despre | nu … merg/stau/umblu/îndoi … mult/departe/bine/fără/prea | ridic*/scol*/scoal* … scaun/pat/fotoliu/canapea | se pierde … sânge | analize/analiza/recoltat/luat/donat/donez sânge | când … sun/chem … 999/112/ambulanța/salvarea
    sânge la/în operație | sânge în timpul | luat … sânge | sânge … analize | o să sânger* | voi/va/pot/poate sânger* | ambulanță acasă/până | acasă … ambulanță | când … chem/sun/sunat/chemat | ce este o urgență/ambulanță | când/dacă … pe jos/podea | când trebuie/să
    văd/vedea/vederea … sânge/sângelui | leșin* … văd/vedea/vederea … sânge/sângelui | pot face | trezesc noaptea/de/la/cu/din | trezesc în timpul/mijlocul/toiul | teamă/frică … trezesc | moare/moarte … îngrij* | textul/literele/scrisul/butonul/butoanele/linia/liniile … palid*/gri/albastr* | aproape am/a leșin* | era să leșin* | puțin cald*/roșu/roșie/umflat* | piciorul pe pedală/pedala`,
  no: "nu/fără/nici/niciodată",
  turn: "dar/și/fiindcă/când",
  goesOn: "fiindcă/când/că/dacă/să",
  between: "am/are/aveam/avea/a/mai/nici/o/un/de/în/la/pe/cu/din/mă/îmi/își/se/i/simt/simte/avut/deloc/durere/dureri/durerea/niciun/nicio/mare/mari/multe/mult/meu/mea/lui/ei/este/e/sunt/acum/încă/vreau/vrea/să/fiu/l/probleme/și/sau/ori",
  or: "sau/ori/nici",
  wonders: "știu/știe/dacă/ce/oare/înțeleg/sigur/sigură/habar/cum",
  instead: "doar/numai/ci/am/are/simt/simte/este/mă",
  never: "niciodată",
  likeThis: "așa/atât/asemenea/astfel | ca asta/acum/aceasta/azi",
  longAgo: "acum … ani/an | anul/vara/iarna/primăvara/toamna trecut/trecută | în @years | în copilărie/tinerețe | ani/an în urmă | demult/cândva/odinioară | din copilărie/totdeauna/naștere | de mic/mică",
  past: `
    @longAgo | când eram/era mic/mică/tânăr/tânără/copil/fată/gravidă/însărcinată/studentă | când aveam … ani | născut/născută/naștere | când … acum … ani/an | când … în @years | o dată când/am | odată când/am | când eram`,
  lately: "luna trecută | acum … luni/lună | luni/lună în urmă",
  dated: "operat*/operația/operație/operației/intervenți*/proteza/proteză | genunchi/șold nou | genunchiul/șoldul nou | înlocuit/schimbat",
  asks: "câți/câte/cât de | câtă lume | risc/riscul/pericolul | frică/teamă/tem să/că/de | câți/câte/procentul/procent/numărul/rata/date/statistici/cazuri/proporția | e normal/frecvent să",
  howTo: "evit*/împiedic/previn/preveni | oameni/oamenii/persoane/persoanele/pacienți/pacienții care",
  maybe: "dacă/ar/oare/poate | cum … știu/seama",
  cant: "nu suport/suportă/reușim/putem/pute* | nu mai suport/suportă/reușesc/reușește/putem | nu e în stare | nu sunt în stare | nu este în stare | incapabil*/imposibil | abia/de-abia mai pot/poate | nu poti/putea/puteam | n am/a mai putut/reușit | nu pot/poate/reușesc/reușește | nu mai pot/poate | nu mi/și/îmi/își pot/poate | nu mi/și/îmi/își mai pot/poate | nu se/mă/îl/o poate/pot | nu am/a putut/reușit | nu mă/se/îl/o/te mai pot/poate",
  atOnce: "dintr-odată/dintr-o | de adineauri | era bine | acum o oră | de … minute/oră/ore/sfert | acum … minute/oră/ore | de o oră/jumătate | adineauri/deodată/brusc/subit/dintr-odată/imediat | din senin | dintr o dată | chiar acum | acum câteva | în câteva minute/secunde",
  onset: "@atOnce | de azi/ieri/aseară/dimineață/alaltăieri/luni/marți/miercuri/joi/vineri/sâmbătă/duminică/noapte/prânz | de azi/ieri/astă dimineață/noapte/seară | azi/astă noapte/dimineață | din noaptea/dimineața/seara asta/aceasta | după micul/masa/prânz | la trezire | de când s-a/m-am/a/am trezit/ridicat/aplecat/întors/așezat/căzut | până ieri | după baie/duș/plimbare/somn",
  sudden: "@onset | azi/astăzi/ieri/aseară | în dimineața/seara/noaptea asta/aceasta",
  woke: "trezit/trezită/trezesc/sculat/sculată",
  usual: "mereu/întotdeauna/deseori/uneori/adesea/obicei | în fiecare zi/dimineață/noapte/seară | de ani de zile | de mulți/câțiva/atâția ani | de câteva/multe luni | de multă vreme | des | din copilărie/totdeauna/naștere/fire | de mic/mică | când urc/urci/urcă",
  operated: `zi/zile/săptămână/săptămâni după … operație/operația/operatie/intervenție/proteză/proteza | de la operație | operat/operată/operația/operație … zile/săptămâni/săptămână/ieri/luni/marți/miercuri/joi/vineri | șoldul/genunchiul meu/ei/lui nou | șoldul/genunchiul/noul/noua nou/șold/genunchi/proteză
    din spital | fost operat/operată | pus/schimbat/înlocuit … șold/șoldul/genunchi/genunchiul/proteză | piciorul/piciorului/partea/genunchiul/gamba/șoldul operat* | piciorul/partea cu proteza/proteză/operația | piciorul/genunchiul/șoldul/proteza nou*`,
  after: "după … operație/operația/intervenție/proteză/proteza | după … operație/intervenție/operatie", others: "câți/câte/câtă | cât de | ce … șanse/procent/procentaj/parte/probabilitate/speranțe/spun/povestesc/aștept | la ce … aștept | alții/altora/altele/alte/ceilalți/celorlalți/celor/oameni/oamenii/oamenilor/lumea/pacienții/majoritatea | cum e/este/le/se/merge | se îmbunătățește/ameliorează/schimbă/doarme/poate/mai | e/este mai bine | e/este probabil/posibil | o să mai/pot/poată/fie/treacă | voi/va putea/merge/dansa/fi | rezultate/experiențe/statistici/șanse/speranțe | de obicei | rata/fracțiune/merită | cineva de | ce ajută", mine: "operația/șoldul/proteza mea/lui/ei | meu/nou | fost/pus/schimbat/înlocuit/am/zile/săptămâni/săptămână/ieri/spital | de la",
  dementia: "demență/demența/alzheimer",

  noBreath: `nu respiră | nu mai respiră | încetat/oprit să mai respire | încetat/oprit … respire/respirația/respirat | nu are puls | fără puls | nu … simt/găsesc … puls/pulsul | inima … oprit | oprit inima | stop cardiac/respirator/cardiorespirator
    masaj cardiac`,
  badBreath: "respiră bine/normal/greu/ușor/adânc/liber/cum/prea/așa/repede/regulat/tare/foarte",
  chest: `
    durer*/apăsare/apasă/presiune/junghi/junghiuri/înțepătur*/înțeapă/doare/strânge/bandă/greutate/arsură/arsuri … piept/pieptul/pieptului | pieptul … doare/strâns/strânge/arde | strânge/apasă/presiune … coaste/stern | coaste/stern … strânge/apasă/presiune
    durer*/doare … brațul/mâna/umărul stâng/stângă | durer* … braț*/mâna … maxilar*/falcă/falca | durer* … maxilar*/falcă/falca … braț*/mâna | durere/dureri/doare/apăsare/apasă/gheară/strânge/strivește/presiune/greutate/înțeap*/junghi*/arsură/arde/bolovan/cuțit/menghină … piept/pieptul/pieptului/torace/toracelui/inimă/inima/stern | piept/pieptul/pieptului/torace/toracelui/stern/inima … durere/dureri/doare/apasă/apăsare/strânge/strivește/înțeap*/arde/gheară`,
  upperBack: "durer*/doare … omoplat*/omoplați | durer*/doare … partea de sus a spatelui",
  breath: `
    @cant … respir*/sufletul/suflarea/răsuflarea | respir* … greu/repede | greu … respir* | nu respiră/respir bine/normal | trag/trage de aer | mă/se sufoc/sufocă când/dacă/noaptea/întins*/culcat* | @cant … respira/respir/trage/lua/inspira … aer | nu … intră/ajunge … aer/oxigen/plămâni | mă/se sufoc/sufocă de/acum/tare | gâfâi*/gâfâie/gafaie/horcăi*/hârâi* … nu/tare/fotoliu/pat | fără suflare/respirație | respir* … greu/abia/șuier*/rapid | abia … respir*/suflă | nu mai are aer/suflu | lipsă de aer`,
  outOfBreath: "@veryBreathless | gâfâi*/gâfâie | fără suflu",
  wasBreathless: "@outOfBreath | nu mai aveam/avea aer | n am mai avut aer | sufocam/sufoca",
  hadToStop: "trebuit să … așez/așeze/opresc/oprească/odihnesc/odihnească/întind/întindă/țin/țină | m-am/s-a așezat/oprit/întins | n-am/n-a putut ajunge/continua/urca/merge/termina | nu am/a mai putut ajunge/continua/urca/merge | fără aer/suflu … trebuit să … așez/așeze/opresc/oprească/odihnesc/odihnească/întind/întindă | nu mai aveam/avea aer … trebuit să … așez/așeze/opresc/oprească/odihnesc",
  veryBreathless: "nu am/mai aer | nu mai am aer | n am aer | nu am suficient/destul aer | lipsă/lipsa de aer | mă/se sufoc/sufocă | fără aer",
  effort: "scări/scările/scara/urc*/deal/dealul/merg/mers/mersul/alerg*/dansez/dansat/efort*/biciclet*/sport/gimnastic*/plimb*/grădin*/cumpărături/căldur* | fumat/fumez",
  attack: `
    face/fac un @stroke | cred/pare … @stroke | are un @stroke | tocmai … @stroke | făcut/avut un @stroke azi/ieri/aseară | azi/ieri/aseară … făcut/avut un @stroke | e/este/fi/fie un @stroke | simptom*/semne/semnele de @stroke | rău cu inima`,
  face: "lăsat fața/gura/colțul/obrazul/buza | gura/fața/zâmbetul/colțul … strâmb*/căzut*/paralizat*/lăsată | gura/zâmbetul/colțul … lăsat* | strâmb* … gura/fața | amorț*/paraliz* … jumătate de corp/față/trup | jumătate de corp/față/trup … amorț*/paraliz* | căzut/lăsat/strâmbat … fața/gura | gura/gurii/fața/față/obraz/obrazul/obrazului/colțul/buza … strâmb*/strambat/căzut*/cade/lăsată/paraliz*/amorți*/într-o/moale | strâmbat … obraz*/gura/fața/față | cade/căzut/jumătate … față/fața/obraz*/gurii | jumătate de/din față/corp/fața",
  limp: `
    nu … simt/simte/ridica/ridic/ridică/mișca/mișc/mișcă/miște … mâna/brațul/partea | mâna/brațul/partea … amorțit*/paralizat*/moale/grea/moartă/slăbit* | amorțit* … mâna/brațul/partea | nu … găsesc/găsește/ies … cuvintele/cuvinte | văd/vede dublu/încețoșat/neclar | nu mai văd/vede | nu mai văd/vede cu un | nu văd/vede cu un | mână/mâna/mâinii/braț/brațul … nu … mișcă/ridică/ascultă/simte/ridic/simt
    mână/mâna/braț/brațul … moale/atârnă/cade/moartă/slăbit*/fără putere | @cant … ridica/ridic/mișca/ține … mâna/brațul | scapă/scăpat … cana/lucruri/mână/totul/paharul | nu … vede/văd … ochi/nimic/bine | vede/văd … dublu/încețoșat/negru | nu … leagă/găsește/găsesc … cuvinte/cuvintele | nu are putere/forță … mână/braț`,
  throat: "închide/strânge … gâtul | buze*/limba/gât*/gura/gâtul … umfl*/mare/stramt/strâmt/strâng*/închide/balon/dubl* | umfl* … buze*/limba/gât*/gura | @cant/greu … înghiți/înghit",
  puffedFace: "fața/față/ochii/ochiul/pleoap*/obraz*/gâtul … umfl*/balon | umfl* … fața/față/ochii/pleoap*/obraz*/gâtul",
  pill: "@pills | antibiotic*/penicilină/injecți*/doză/doza/vaccin*",
  slurred: "vorbirea … neclar* | limba … împletic* | nu mai poate vorbi | nu mai poate să vorbească | nu poate vorbi | nu poate să vorbească | vorbește/vorbesc/vorbea … încurcat/neclar/greu/bolborosit/împleticit/bâlbâit/ciudat | bolborosește/bolborosesc | nu se înțelege … spune/zice/vorbește | nu … leagă … cuvinte",
  lost: "@cant … vorbi/vorbește/vorbesc/spune/spună/vedea/vadă/articula/găsi | nu … leagă/găsește/găsesc/leg … cuvinte/cuvintele/cuvinte | cuvintele … amestec*/încurc*/ies/sens | vede/văd … dublu/negru/încețoșat | nu … vede/văd … ochi*/nimic | pierdut … vederea/vorbirea/glasul | scoate doar sunete",
  nonsense: "nu știe unde este/e/se află | nu mai știe unde/cine | nu mă/ne … recunoaște | vorbește/spune … prostii/aiurea/aiureli/sens | bate câmpii",
  confused: "confuz*/dezorientat*/delirează | vorbește … ciudat/greu",
  // somebody who can't be woken, and waking as an everyday matter or a fear of the anaesthetic
  cantWake: "nu se trezește | nu se mai trezește | @cant … trezi/trezesc/trezim/trezească | nu reușim/putem … trezim/trezi | nimeni nu … trezi/trezească | imposibil … trezim/trezesc/trezi | încerc/încercăm/încercat … trezesc/trezim/trezească | nu reacționează | @who … nu … răspunde | nu mi/îmi/ne răspunde | nu mi/îmi/ne mai răspunde | nu mai răspunde | nu răspunde la nimic | nu deschide ochii | nu își/și revine | nu mai reacționează | nimic nu/n … trezește | nu răspunde/reacționează când/dacă … vorbesc/strig/scutur/ating | nu s-a … trezit | se trezește … greu | cu … greutate … trezim/trezesc | trezim/trezesc cu … greutate | abia se trezește | greu … să-l/s-o trezesc/trezim | greu de trezit | se trezește o secundă/clipă | zace/stă/sta … nemișcat*/întins/lat/inert* | nu … mișcă/misca/răspunde/reacționează/zice … nimic/scutur/strig/chem/când | nemișcat* … nu … răspunde/mișcă | scutur/strig/chem … nu … răspunde/mișcă/trezește | fără cunoștință | nu … revine/revină … sine/fire | nu dă/da … semn* | doarme dus* … nu",
  noAnswer: "răspunde/reacționează la … pastile*/medicament*/tratament*/calmante*/scrisor*/mesaj*/telefon*/apel*/email*/injecți*/infiltrați*",
  justWaking: `mă pot trezi | mă mai pot trezi | mă trezesc/trezi | trezește/trezi/trezească fără … ceas/alarmă/cafea/deșteptător | fără … ceas/alarmă/cafea/deșteptător nu se trezește
    trezește înainte de prânz/amiază/opt/nouă/zece/unsprezece/ora | trezi/trezește/trezesc/trezească din anestezie | trezește greu dimineața | trezește dimineața | trezești
    teamă/frică că/să … trez* … operație/intervenție/anestezie | dacă … trez* … operație/intervenție/anestezie`,
  // these count next to another sign only
  disoriented: "nu știe/știu … ce zi/lună/an e/este | nu știe unde e/este/se | nu mă/ne recunoaște",
  muddled: "@confused | @nonsense | confuz*/dezorientat* | nu știu/știe … ce zi/lună/an | nu știu unde sunt | vorbește aiurea",
  sorePee: "ustur*/doare/durere/dureri/arde … urinez/urinat/urinare/urina/pipi | urinez/urinat/urinare/pipi … ustur*/doare/durere/arde | sânge … urină/urina/pipi | urina/urină/pipi … sânge/tulbure | infecție urinară | cistită",
  headKnock: "lovit/lovită/lovitură … cap/capul/capului",
  muddledBy: "confuz*/dezorientat* … de când … @strongPill | confuz*/dezorientat* … după … @strongPill | de când/la … @strongPill … confuz*/dezorientat* | după … @strongPill … confuz*/dezorientat*",
  faint: "inconștient* | fără cunoștință | prelins | căzut lat/lată | leșin*/lesin*/prăbușit* | pierdut … cunoștința/conștiența | lipsă de cunoștință",
  colour: "buzele/gura/fața/degetele … albastr*/vinet*/vineți/învinețit*/gri/cenuși*/palid* | pielea … gri/cenuși*/palid* | foarte/tare/așa palid/palidă | alb/albă ca | făcut cenuși*/albastr*/vânăt* la față | pământiu/pământie | cu gura/buzele albastră/albastre/vinete | făcut/face/devine/devenit … albastr*/vânăt*/vineți*/vinet*/cenușiu/gri | învinețit* | buze* … vinete/albastre/albăstrit*",
  bruise: "iarna/iarnă/zăpadă/șosete/pantofi/pat/calorifer/vânătaie/vânătăi/lovit*/lovitură/mare/piscină | e frig afară | când/dacă … frig/rece | apă/apa rece",
  limb: "picior*/laba/degetele/degetul/gamba/glezna/pulpa/coapsa",
  limbCold: "@limb … rece/reci/înghețat*/gheață/gheața/ghețuri/răcit* | rece/înghețat*/răcit … @limb",
  icy: "înghețat*/gheață/gheața/rece/reci/răcit*",
  bloodless: "alb*/albit*/palid*/vânăt*/vineți*/vinet*/albastr*/cenuși*/varul/ceara/marmur* | amorți*/amortit*/insensibil*/mort/moarte/furnic* | nu … simt/simte/simți* | fără puls/sensibilitate/culoare/sânge | sângele nu … ajunge/circulă",
  limbPale: "@limb … alb/albă/albe/albit*/palid*/vânăt*/vineți*/albastr*/cenuși* | alb/albă/palid* … @limb",
  noFeeling: "amorți*/amortit*/insensibil*/furnic*/rece/reci/înghețat*/mort | nu … simt/simte/simți* | fără puls/sensibilitate",
  spots: "pete/petele/erupție/bubițe/puncte",
  pressed: "apăs/apăsat/apăsate/pahar*/sticlă/sticla",
  flutter: "palpitații",
  dizzy: "amețeal*/amețit*/ameț*/transpir*/greață/leșin*",
  heart: "inima … repede/tare/nebună/razna/nebunește | puls/pulsul … repede/mare/rapid/accelerat",
  took: "luat/înghițit/băut",
  many: "opt/nouă/zece/doisprezece/cincisprezece/douăzeci/treizeci/patruzeci/cincizeci/8/9/10/12/14/15/16/18/20/24/25/30/40/50",
  strongPill: "morfin*/oramorph/oxicodon*/oxycontin/tramadol/tramal/codein*/fentanil*/plasture/plasturi/plasturele/plasturii | @pills",
  gotIt: "luat/înghițit/băut/pus/lipit/dat",
  doubled: "dublă/dublu/dublat/două/trei/triplă | de două ori | a doua doză | mai mult/multă/multe … decât",
  mistake: "greșeală/greșit/eroare/încurcat*/neatenți* | fără să vreau/gândesc/observ",
  drowsy: "somnolent*/somnoros/somnoroas*/moleșit* | @cant … treaz/trează/deschiși | adorm … picioare/mereu/încontinuu/întruna | foarte/tare/așa somn",
  overdose: `
    supradoz* | @took … toată/tot … cutia/flaconul | @took … prea multe/mult … @pills | @took … pumn … @pills | @took … toate … @pills … odată | @took … cutie/folie întreagă | @took … cutie/flacon … @pills | înghițit … toate/tot | doză letală/mortală | câte … @pills … mori/moară/muri/mor/omor/moare | golit … cutia/folia/folii/sticla/sticluța/flaconul/@pills
    băut/luat/înghițit … mână/pumn/pumni/grămadă/toată/toate/întreagă/cutia/folie/folii/sticla/sticluța/mulțime … @pills/odată/dată | băut/luat/înghițit … doză/doza … uriașă/dublă/triplă/mare/enormă | băut/luat/înghițit … prea multe/mult … @pills | băut/luat/înghițit … zece/cincisprezece/douăzeci/treizeci … @pills | dublat/triplat … doza/pastilele | pierdut șirul … @pills
    băut/luat … toată … sticluța/cutia/morfina | băut/luat … toată … sticla … @pills/sirop/tratament/medicament*`,
  allPills: "am/a luat toate @pills | am/a luat toate @pills mele/lui/ei | le am/a luat pe toate",
  manyPills: "@took … @many @pills | @took … @many de @pills",
  overDays: "săptămâna/luna asta/aceasta | pe zi/săptămână/lună | într o săptămână/lună | în … zile/săptămâni/luni | în fiecare zi",
  pouring: `
    sânger* … abundent/puternic | sânger* tare/mult/foarte/rău | sânge peste tot | mult/multă sânge | foarte mult sânge | sânge … țâșn*/șiroi* | curge sânge | curge … sânge … mult/șiroaie | hemoragie | baltă de sânge | plin/plină de sânge | îmbibat* … sânge | sânger*/sângele/sânge … nu … oprește/opri | nu … oprește … sânger*/sângele | @cant … opri/opresc/oprim … sânger*/sângele/hemoragia
    nu mai oprește din sângerat | plin/leoarcă … sânge | sânge … îmbibat* | sânge … curge/țâșnește/șiroiește/oprește/opri/valuri/gâlgâie/jet/peste/tot/baltă/picură/opresc | sânger* … tare/mult/abundent/rău/oprește/opri/opresc | pierde/pierd/pierdut … mult/mulți sânge | pansament*/bandaj* … plin/pline/îmbibat*/ud/ude/sânge | prosop*/cearșaf* … îmbibat*/sânge`,
  blood: "sânger*/sânge/sângele",
  nonstop: "nu … oprește/oprește | @cant … opri/oprim/opresc/oprească | fără oprire",
  fall: "căzut/căzută/cădere/căzătură/alunecat/împiedicat | @who e/este pe jos | trântă/bușitură | sunt/e/este/zac/zace/stau … pe jos/podea | picat*/căzut*/cazut*/alunecat*/împiedicat*/prăbușit*/prăvălit*/rostogolit*/dărâmat*/răsturnat* | zace/zac/e/întins* pe jos/podea/gresie | la pământ",
  cantGetUp: "@cant … ridic*/scol*/scoal* | pe podea | e/este pe jos | @cant … aduna | @cant … ridica/ridic/ridice/scula/scoale/scol/sus | nu … ridică/scoală",
  cantStand: "@noWeight | @cant … merg*/meargă/picioare/picior/mișc*/calc*/sprijin* | nu … țin/ține",
  opLeg: "piciorul/piciorului/genunchiul/partea/gamba operat* | piciorul/partea cu proteza/proteză/operația | piciorul nou",
  noWeight: "@cant … calc*/sprijin* pe/în … picior*/el | @cant sprijin* | nu mă/îl/o … ține piciorul | nu … țin/ține pe picior | piciorul … nu mă/îl/o … ține | @cant … pun/pune … picior* jos/pe … podea/pământ | @cant … pun/pune … picior* jos | nu mai/pot suport/pot nici să ating/pun/calc | nu suport nici să ating/pun/calc | @cant … pune/pun/lăsa/las/călca/calc/sprijini/sprijin/atinge/ating/apăsa … picior*/greutate*/jos/talpa/podea* | nu … suportă/suport/ține … greutate*/picior* | picior*/genunchi*/șold* … cedează/înmoaie/fuge … calc/pun/sprijin | când/cum … calc/pun … cedează/cad/înmoaie/urlu | picior*/genunchi* nu mă/îl/o mai ține | nu mai pune/pun … picior*/talpa … jos | nu mai calcă/calc",
  hurtHead: "lovit/lovită/rănit/doare … cap/capul/gâtul",
  story: "radiografi*",
  numb: "amorțit*/furnic* | nu … simt/simte … piciorul/laba",
  hip: "șold/șoldul/șoldului/proteza",
  badPain: "doare/dor/durea … tare/rău/îngrozitor/cumplit/groaznic/insuportabil/teribil | tare/rău/îngrozitor/cumplit/groaznic … doare/dor | durere/dureri/durerea … îngrozitoare/cumplită/groaznică/insuportabilă/teribilă/mare/mari/puternică/puternice/cumplite | țipă/țip/urlă/urlu/plânge/geme … durere/dureri | îngrozitor/cumplit/groaznic … durere/doare | durere/dureri … cumplit*/groaznic*/îngrozitoare/insuportabil*",
  hipOut: "șoldul/proteza … ieșit/sărit … loc/articulație | șold*/proteza/articulația/articulatia/bila/osul … ieșit/iesit/sărit/luxat*/dislocat*/scos/mutat/lăcaș/lacas | ieșit/sărit/luxat*/dislocat* … șold*/proteza/articulația",
  pop: "pocnit/pocnet/pocnitură/trosnit/trosnet/trosnitură | trosnit/troznit/pocnit/trosc/poc/pac/clac/cracnit/trosnitură/zgomot/plesnit",
  odd: "ieșit/sărit/fugit/ciudat | blocat*/strâmb*/înțepenit*/răsucit*/întors*",
  bent: "piciorul/genunchiul/laba/glezna … îndoit*/deformat*/strâmb*/ciudat",
  injury: "accident/accidentare/accidentat*/lovitură",
  bentWrong: "genunchiul/piciorul/laba … partea greșită | genunchiul/piciorul/laba … invers",
  slightly: "un pic | puțin/nițel/ușor",
  legTurned: "@shorter | @turned",
  shorter: "scurtat … picior* | picior* … scurt*",
  turned: "picior*/laba … strâmb*/întors*/răsucit*/afară/înăuntru",
  cantMoveIt: "@cant … mișca/mișc/miște/mișcă | @cant … mișc*/ridic*/îndoi … picior*/șold* | nu mai misc/mișc | picior* … nu … mișcă/mișc",
  dying: "cred/simt că mor | mor acum/aici | cred că moare | tatăl/mama/mamă/tată … moare | @who moare | @who mea/meu moare | @who/mea/meu e/este pe moarte | e/este pe moarte | moare @who | trage să moară",
  ambulance: `
    nevoie de o ambulanță/salvare | trimiteți/trimite/chemați/cheamă … ambulanță/ambulanța/salvare/salvarea | puteți/poate … chema/trimite … ambulanță/ambulanța/salvare/salvarea
    ambulanță/ambulanța/salvarea repede/urgent/acum/rog | este/e o urgență`,
  badlyWrong: "ceva … nu … regulă | ceva … grav | simte foarte rău | este/e foarte rău | mama/tata/soțul/soția nu este/e … bine",
  unwell: "rău/amețit*/ameț*/greață/vomit*/vărsat/slăbit*",
  die: `
    vreau/vrea/prefer/prefera/vrut să mor/moară | vreau/vrea doar/numai să mor/moară | vrea/prefera/prefer/vreau să fiu moartă/mort | nu mai vreau/vrea trăi | nu vreau/vrea să mai trăiesc/trăiască | nu vreau/vrea să trăiesc/trăiască | sinucid*/sinucis* | vreau/vrea/gândesc/gândește/vine … omor/omoare | nu mai … rost/sens … trăi/trăiesc/viața/~ | ce bun/rost … trăiesc/trăi/~
    mai bine … mort/moartă/muream | capăt … vieții/zilelor | sătul/sătulă/săturat/obosit/obosită de viață | sătul/sătulă/săturat/obosit/obosită să mai trăiesc | mă/mă/se/m-aș/m-aș arunc/aruncă/arunca … balcon/fereastră/geam/pod/bloc/acoperiș/etaj | sar/sară … balcon/fereastră/geam/pod/bloc/acoperiș/etaj | arunc/aruncă/arunca/sar … sub/fața/înaintea … tren/trenul/trenului/mașină/metrou/metroului/camion
    termin/termina cu tot/toate/viața | nu mai vreau să fiu/stau aici | scrisoare de adio | se omoară/spânzură/împușcă/sinucide | mă omor/spânzur/împușc/sinucid | se/mă arunc/aruncă … geam/fereastră/pod/tren/balcon/bloc | să mă omor/arunc/spânzur/sinucid | să se omoare/arunce/sinucidă/spânzure | iau/ia … viața/zilele | își/îmi ia/iau viața/zilele | pun/pune/pună capăt … zilelor/vieții/la/tot
    nu mai vreau/vrea să trăiesc/trăiască/fiu/fie/exist | termin cu viața/toate/tot/totul | nu mai apuc … dimineața/mâine | scrisoare … adio/rămas | nu mi e frică/teamă să/că nu mă mai trezesc`,
  noWaking: "să nu mă mai trezesc | adorm și să nu … trezesc | nu mă mai trezesc niciodată/deloc",
  noPoint: "nu … văd/vede/găsesc … rostul/rost/sensul/sens | nimic nu mai are … rost/sens | nimic nu are … rost/sens | nu mai are rost/sens nimic | nu mai are rost/sens să … trăiesc/continui/ridic/trezesc | nu … rostul să … trăiesc/continui/ridic/trezesc/merg | la ce bun să … trăiesc/ridic/trezesc",
  ofWhat: "rostul/sensul *lor/*ului/*iei/altei/altui/unei/unui/la/în/acestor/acestei | rostul/rost/sensul/sens să … fac/iau/aștept/operez/țin | devreme/coadă | merg la/în/pe",
  wantsNoWaking: "nu mai vreau … să mă trezesc | nu vreau … să mă mai trezesc",
  anaesthetic: "anestezi*/operați*/intervenți*",
  wakeWith: "trezesc noaptea/de/la/cu/din/în | frică/teamă/groază/tem să/că nu mă mai trezesc",
  harm: `
    să mă tai | automutil* | tăiat/tăiată/rănit/rănită … intenționat/special/dinadins | intenționat/dinadins … tăiat/tăiată/rănit | tai/tăiat venele | mă tai pe mâini/brațe/picioare | lama/lamă/lame … mână/mâini/braț*/încheiet*`,
  hurtsSelf: "vreau/vrea/gândesc/gândește/vine … fac/facă … rău | mi/îmi/își/și fac/face rău | mă/se rănesc/rănește singur* | îmi/își tai/taie venele/mâinile | să mă tai | să-mi fac rău | să-și facă rău",
  byAccident: "grădin*/bucătări*/gătit*/gătesc/scări/scările/exerciți*/genunchi*/șold*/spate*/cad/căz*/kinetoterapi*/duș/cadă/foarfec*/cumpărături",
  emptied: "sper să nu mă mai trezesc | fără mine … bine/ușor/liniștiți | bine/ușor/liniștiți … fără mine | ce mai caut … aici/lume | nu mai sunt bun/bună de nimic | e doar o povară | trăit destul/prea | nu mi-a/a mai rămas nimic/nimeni",
  held: "nimic nu mă … ține | mă ține … nimic",
  daily: "genunchi*/șold*/picior*/cartilaj*/dure*/doare/oper*/baston*/cârj*/bucătări*/gătesc/listă/ecran*/pagin*/formular*/noapte*/nopți*/pastil*/injecț*/exerciți*/protez*",
  despair: `
    se termine tot/totul | totul să se termine | nu … văd nicio/altă/o ieșire/scăpare | nu … văd ieșire/scăpare | mai bine fără mine | nimeni … dor de mine | nu mai am pentru ce/cine … trăi/trăiesc/~ | nimeni nu are nevoie de mine | o povară pentru toți/toată | dacă n-aș/n-as mai fi | să nu mă mai trezesc niciodată/deloc | să adorm … totdeauna | mă ia/ieie Dumnezeu/Domnul | Dumnezeu … ia/ieie | aștept/așteaptă moartea/sfârșitul | aștept/așteaptă doar/numai moartea/sfârșitul | aștept/așteaptă … să mor/moară | sunt doar o povară | vreau să dispar`,
  despairAlone: "nu mai pot | eu nu mai pot | nu mai rezist | nu mai suport | nu mai am putere/puteri | vreau să se termine | vreau doar să se termine | nu mai pot așa",

  dieAlone: "să mor | a muri | să fiu mort/moartă | să mă omor | să mă sinucid | sinucidere | sinuciderea | să-mi iau viața | să nu mă mai trezesc | să nu mai mă trezesc | să nu mai fiu | să nu mai trăiesc | să termin cu tot",
  cantGoOn: "nu mai pot continua | nu mai pot merge înainte/mai",
  withWhat: "continua cu/așa/să/fără/la | merge înainte cu/pe/fără | merge mai mult/repede/mulți",
  bleeding: `scaun*/fecale … negru/negre/sânge/păcură/smoală/catran`,
  vomitBlood: "vomit*/vărs* … sânge | sânge … vomit*/vărs* | vomit*/vărs* … zaț*",
  coughingBlood: "tuș*/scuip* … sânge | batist*/șervețel* … sânge | sânge … batist*/șervețel*",
  thinners: "anticoagulant*/trombostop/sintrom/acenocumarol/warfarin*/eliquis/xarelto/pradaxa/lixiana/apixaban/rivaroxaban/edoxaban/dabigatran/clopidogrel/plavix",
  clot: "cred/pare/bănuiesc … cheag/tromboză/embolie/tromb",
  soreLeg: "piciorul/picioarele/picior/gamba/pulpa … doare/dor/umflat*/roșu/roșie/fierbinte | doare/dor/umflat* … piciorul/picioarele/picior/gamba/pulpa | gamba/pulpa/picior* … zvâcn*/arde/tare/junghi*",
  leg: "ieri … doare … gamba | doare … gamba … ieri | un picior … umflat*/gros | piciorul … umflat* … doare/roșu/fierbinte/cald | piciorul … roșu/fierbinte … tare/doare/umflat | piciorul … butucul/balon | sub genunchi … umflat* | gamba/gambă/gambei/pulpa/pulpă/@backOfLeg … umflat*/umfl*/roș*/înroșit*/fierbinte/cald*/tare/arde/zvâcn*/incins*/mărit*/strânge | umflat*/înroșit*/mărit* … gamba/gambei/pulpa | picior* … umflat* … roșu/fierbinte/cald/dublu/zvâcn*/arde | picior* … dublu | piciorul stâng/drept/operat … umfl* | piciorul meu/ei/lui stâng/drept/operat … umfl* | umfl* … piciorul stâng/drept",
  isOver: "nu mai e/este/sunt umflat* | s-a dezumflat/vindecat/dus/trecut | s-a/s-au retras | din nou normal*",
  notClot: "biciclet*/alerga*/sală/sport/fotbal/pantaloni/blugi/mereu/seara/serile/vara/căldur*/picioarele/gambele | urme/dungi roșii",
  oneSide: "celălalt nu/e/este | cealaltă nu/e | doar un/unul/piciorul/o/una | decât celălalt/cealaltă | un singur",
  sore: "doare/durere/dureri/dureros/dor/zvâcn*/junghi*/cârcel*/crampă/crampe/pulsează",
  red: "roș*/înroșit*/vânăt*/vineți*/violet",
  warm: "fierbinte*/cald*/arde/ard/incins*/frige/foc",
  big: "umflat*/umfl*/mărit*/gros*/tare/enorm*/dublu/dubl*/balon/întins*",
  aLeg: "picior/piciorul/piciorului/gamba/glezna/coapsa/laba/pulpa",
  calf: "gamba/gambă/gambe/gambei/gambele/pulpa/pulpă/pulpele/tibia | @backOfLeg",
  joint: "genunchi*/șold*/proteza/protez*/protaz*",
  backOfLeg: "spatele piciorului/genunchiului/gambei | în spate la picior/genunchi | sub/dedesubtul genunchi/genunchiului",
  bigLeg: "piciorul … umfl*",
  throbs: "crampe/crampă/cârcel/cârcei/pulsează/zvâcn* … gamba/gambă/pulpa/pulpă/piciorul/picior | gamba/pulpa/piciorul … crampe/cârcel/cârcei/pulsează/zvâcn*",
  hotJoint: "șoldul … umflat … fierbinte/cald/roșu | șoldul … fierbinte/cald/roșu … umflat",
  swollenJoint: "genunchiul/șoldul … umflat/roșu/fierbinte/cald | genunchi*/șold* … umflat*/fierbinte/balon",
  hadIt: "@operated | @after | protez*/endoprotez*/artroplasti*/implant*/protaz* | operat*/operație/operația/operatie/operatia/intervenție la genunchi*/șold* | schimbat/înlocuit … șold*/genunchi* | genunchi*/șold* artificial*/nou/noul | locul operat | cicatrice/cicatricea/copci/tăietură | operat … genunchi*/șold* | genunchi*/șold* … operat*",
  hotOrRed: "cald/caldă/calda/călduț*/căldură/fierbinte/arde/frige/încins/încinsă/încinge/încălzit*/roșu/roșie/roși/roșeață/înroșit*/roșiatic*/stacoji*/dogore*/foc/ard/frig/dogor*/înfierbânt*",
  puffed: "umfl*/tumefiat*/edem/edemul/dolofan/inflamat*/balon/pepene/gros/groasă/buhăit*/minge/gogoașă",
  harmless: "când e/este/i cald | cald afară | baie/băi/vara/sticlă/saună/plajă/încheietura/cotul/umărul/obrazul/măsea/brațul | cât timp rămâne",
  cutItself: "rana/rană/cicatricea",
  planned: "încă nu s-a operat | nu m-am operat | nu s-a operat niciodată | nu a fost operat* | niciodată operat* | mă codesc | urmează operația | urmează să mă/se/fiu/fie operez/opereze/operat* | aștept*/așteapt* operați*/proteza | ce semne | listă/lista de așteptare | înainte de operați*/proteză/intervenți* | mă gândesc/hotărăsc/decid … operez/operație/operația | recomandat/recomandă/propus … operați*/proteză | trebuie să mă/îmi/se/își operez/opereze/pun/pună | nevoie de proteză/operație/o | merită/rost/sens … protez*/operați*/operez/opera/pun | operați*/protez* … rost/sens/merită | momentul … protez*/operați* | uzat*/tocit*/artroz*/gonartroz*/coxartroz*/cartilaj | trebuie … schimbat*/înlocuit*/operat* | cât … așteaptă/așteptarea | nu am dată | data/dată pentru | programar* … protez*/înlocuir*/operați* | mai poate/pot … opera/pune | la vârsta | înscris* | doar proteza",
  legItself: "gamb*/pulp*/coaps* | tot piciorul | piciorul stâng/drept",
  mishap: "viesp*/albin*/țânțar*/înțepat*/gută/sucit*/scrântit*/luxat*/entorsă/căzut/împiedicat",
  justDone: "acum … zile/săptămână/săptămâni … @dated | @dated … acum … zile/săptămână/săptămâni | zile/săptămână/săptămâni după/de la … @dated",
  hasOne: "am/are protez*/endoprotez* | am/are o protez*/endoprotez* | proteza o am | am/a/au/ați … operat/pus/schimbat/înlocuit | mi-au/i-au/ne-au pus/schimbat/operat/înlocuit | operat*/operați*/protez* … acum | genunchi*/șold*/cel/cea/partea/piciorul operat* | genunchi*/șold*/cel/cea cu protez* | genunchiul/șoldul meu/ei/lui nou | am/are șold/genunchi nou | zile/săptămâni/săptămână/luni/ani după/de protez*/operați*/la | cicatrice*/copci | proteza mea/ei/lui/de … e/este/s-a … @hotOrRed/@puffed",
  settled: "@isOver | s-a/s-au … retras/dus/trecut | nimic umflat* | asta a fost | a trecut | nu mai are | totul e/este/merge bine/perfect/normal | acum/deja e/este/merge bine/perfect/normal | totul bine",
  elsewhere: "cot/cotul/umăr/umărul/braț/brațul/mâinile/mâinii/deget/degetul/degetele/picioarele/palmele/palma/glezna/glezne/gleznele/fața/obraz/obrazul/ochi/ochiul/ochii/gingia/gingiile/gâtul/nasul/măsea/măseaua/dinte/viespe/albină/înțepat*/gută/degetelor | mâna dreaptă/stângă",
  hotOrBig: "@hotOrRed | @puffed | nici/și/sau/nu/e/este/nimic/deloc",
  neither: "nici/nimic/fără …,hotOrBig @puffed | nici/nimic/fără …,hotOrBig @hotOrRed | nu e/este/sunt/are …,hotOrBig @puffed | nu e/este/sunt/are …,hotOrBig @hotOrRed",
  awhile: "cât timp/durează … rămâne/ține/umfl* | prima/primele/primul/primii săptămână/săptămâni/zile/luni/lună | la început",
  hotSwollen: "@hotOrRed … @puffed | @puffed … @hotOrRed",
  // Redness that travels from a wound.
  streaks: "dungi/linii roșii … rană/rana/cicatrice/picior/genunchi/șold | din rană … dungi/linii roșii | roșeața … întinde/extinde/lărgește",
  woundIs: "rana/rană/plaga/cicatricea/cicatrice/copcile/pansamentul/pansament/tăietura/incizia/incizie/cusătura | firele/fire/operației/rănii/cusături/cusăturile/copci/bandajul/tăietură",
  numbFoot: "nu … simt/simte … laba/labele/piciorul/piciorului/picioarele/degetele | laba/labele/talpa/piciorul … amorțit*/insensibil* | degetele de la picior … amorțit* | nu … mișc/mișcă/mișca/ridic/ridica … laba/labele",
  wound: "lichid … rană/cicatrice | @woundIs … curge/supur*/puroi/deschis*/desfăcut*/sângerează/miroase/infectat*/lichid | curge … rană | desfăcut/deschis … tăietura/rana/copcile | puroi | lichid … incizie/incizia/tăietură | @woundIs … plesni*/crăpat* | curge … incizie/cicatrice | @woundIs … curge/puroi/miroase/mirosit*/miros/deschis*/desfăcut*/infectat*/zeamă/zeama/lichid/secreție/arde/frige/verde/galben*/supur*/pute/put | puroi/secreție/lichid/zeamă/miros … @woundIs | @woundIs … roșie/înroșit … tare/foarte/rău/frige/fierbinte",
  hot: "fierbinte/cald*/arde/frige/incins*",
  weeps: "curge/puroi/miroase/miros/mirositoare/deschis*/desfăcut*/infectat*/lichid/zeam*/secreție/supur*/pute/ud/udă/picură",
  staysNumb: "piciorul/picioarele/laba … încă/tot/iar/iarăși/rămas … amorțit*/slab*/moale/moi/insensibil* | încă/tot … amorțit*/insensibil* … piciorul/picioarele | nu … simt/simte … piciorul/picioarele/laba | @cant … mișc*/mișca … piciorul/picioarele",
  injection: "injecți*/anestezi*/epidural*/rahidian*/rahianestezi*/spinal*/înțepătura | bloc/blocul nervos",
  notWornOff: "anestezi*/injecți*/epidurala/rahianestezia … nu … trecut/trece/dispărut/ieșit",
  shivering: `
    nu … opri/opresc/oprește din tremurat | nu … încetez/încetează să tremur/tremure | frisoane/frisoanele … nu se opresc/trec | tremur/tremură încontinuu/necontrolat/fără
    febră/temperatură/temperatura foarte mare/mică/ridicată/scăzută | febră/temperatură/temperatura … 40/41/34/35 | 40/41 … febră | tremur* … tot/toată/toate/corpul/frig/incontrolabil/încheieturile/varga | clănțăn* | scutur* … frig*/frisoane | frisoane/frison … puternic*/tari/violent*`,
  feverish: "febră/febril*",
  chilled: "tremur*/frison*/dârdâi*/clănțăn*/înghețat* | @cant … încălz*",
  fever: "temperatura … 38/39/40 | are/am temperatură | 38/39/40 grade/1/2/3/4/5/6/7/8/9 | aiur* … arde | febră/febra/frison*/frisoane | 38/39/40 de/grade | arde de/ca | scutur*/scutură frigul/frisoane",
  worse: "agrav*/înrăutăț* | tot mai rău/tare/mare/umflat*/roșu/roșie/cald* | din ce în ce mai",
  badHip: "șold* … îngrozitor*/groaznic*/cumplit*/insuportabil* | îngrozitor*/groaznic*/cumplit*/insuportabil* … șold*",
  cantPee: "@cant … urin*/pipi | nu/n-a/n-am … urinat/pipi | nu ~ pipi | @cant … urina/urinez/pipi/pipă/ușura/ușurez/elimina/afară/udul/pișa/piș | nu … urinat/urinează/urinez/făcut/fac/face … pipi/ieri/urină | nu … iese/curge/vine … picătură/pipi/urină/strop/nimic | vezica … crapă/explod*/plină/tare/plesn* | crapă vezica | nicio picătură/strop de/din",
  cantGo: "@cant … duce/merge … toaletă/baie/wc | blocat*/înfundat*",
  nothingComes: "nu … iese/vine/curge … nimic/nicio/picătură | doar câteva picături",
  fullBladder: "vezic*/pipi/urin* | burta/burtă/abdomen*/pântece … tare/umflat*/doare/durere/durerea/întins*",
  knee: "genunchi*",
  locks: "genunchiul … blocat*/blochează/înțepenit/cedat/cedează | blocat … genunchiul",
  cantMove: "@cant … îndoi/îndoaie/mișca/mișc/mișcă/întinde/întind",
  badKnee: "genunchi* … îngrozitor*/groaznic*/cumplit*/insuportabil*/deformat | îngrozitor*/groaznic*/cumplit*/insuportabil* … genunchi*",
  unsure: "nu știu … 999/112/ambulanța/salvarea/urgențe | să sun/chem … 999/112/ambulanța/salvarea",
};
const names = {
  ambulance: "nevoia de o ambulanță", numbLeg: "un picior care rămâne amorțit sau slăbit după injecție", numbFoot: "un picior pe care nu îl mai simțiți după operație", vomitBlood: "vărsături cu sânge", shivering: "frisoane care nu se opresc sau o temperatură foarte mare ori foarte mică",
  notWoken: "cineva care nu se trezește", noBreath: "cineva care nu respiră", chest: "durere în piept", breath: "greutate la respirație", attack: "un accident vascular sau un infarct", throat: "buze, limbă sau gât umflate",
  confusion: "confuzie sau vorbire neclară", faint: "un leșin", colour: "piele sau buze albastre, cenușii sau palide", rash: "pete care nu dispar la apăsare",
  heart: "bătăi foarte rapide ale inimii", overdose: "o supradoză", pouring: "o sângerare puternică sau care nu se oprește", hipOut: "un șold care poate a ieșit din loc", fall: "o căzătură gravă", die: "dorința de a muri", harm: "gândul de a-și face rău",
  despair: "senzația că nu mai puteți continua", legAfterFall: "un picior care nu mai ține după o căzătură", legTurned: "un picior care pare brusc mai scurt, strâmb sau răsucit", hipCantStand: "un șold care brusc nu vă mai poate susține greutatea",
  wrong: "ceva grav", headOnThinners: "o lovitură la cap sub anticoagulante", bleeding: "o sângerare care trebuie văzută de cineva", coughingBlood: "tuse cu sânge", clot: "un posibil cheag de sânge",
  leg: "un picior umflat sau dureros", wound: "o rană care curge sau se deschide", hotJoint: "o articulație fierbinte și umflată", chills: "febră cu frisoane", fever: "febră după o operație", newHipPain: "o durere bruscă și foarte puternică într-un șold nou", suddenPain: "o durere bruscă și foarte puternică în șold",
  worse: "durere sau umflătură care se agravează după operație", cantPee: "imposibilitatea de a urina", knee: "un genunchi care se blochează sau nu ține", hurtInFall: "o căzătură după operație",
  unsure: "faptul că nu știți dacă să sunați la 999",
  legCantStand: "un picior care brusc nu vă mai poate susține greutatea",
  coldLeg: "un picior (sau doar laba piciorului) care devine brusc rece, palid sau amorțit",
};
const say = {
  start: "Ați menționat {sign}. Dacă se întâmplă acum,",
  999: "sunați la 999.", "999 or A&E": "sunați la 999 sau mergeți la urgențe (A&E). Nu vă urcați la volan.",
  111: "sunați la 111, ziua sau noaptea. Dacă vă simțiți foarte rău, sunați la 999.", "111 or GP": "cereți o programare urgentă la medicul dumneavoastră (GP) sau sunați la 111. Dacă vă simțiți foarte rău, sunați la 999.",
  overdose: "sunați la 999 sau mergeți la urgențe (A&E). Nu vă urcați la volan. Dacă vă simțiți bine și vreți doar un sfat, sunați la 111.",
  suddenPain: "sunați la 999 sau mergeți la urgențe (A&E) dacă este vorba de o proteză de șold. Dacă nu, cereți o programare urgentă la medicul dumneavoastră (GP) sau sunați la 111.",
  end: "Puteți reveni la această pagină mai târziu. În afara Regatului Unit, sunați la numărul local de urgență.", // written by an AI, checked by another one, no person has read it
  alone: "Ați scris despre {sign}. Vă rugăm să nu rămâneți fără ajutor. Dacă s-ar putea întâmpla ceva rău acum, sunați imediat la 999. Puteți suna și la Samaritans, la 116 123, gratuit, zi și noapte, sau puteți suna la 111 și alege opțiunea pentru sănătate mintală (mental health).", // written by an AI, checked by another one, no person has read it
  legCantStand: "sunați la 999 sau mergeți la urgențe (A&E) dacă este vorba de o proteză de șold. Dacă este vorba de genunchi, sunați la 111.",
};
// What people write as they speak.
const short = [["o(?= (?:picat|cazut|facut|ramas|luat|baut|murit|lesinat|căzut|făcut|rămas|băut|leșinat))", "a"], ["i-o|io", "i-a"], ["picioru", "piciorul"], ["soldu", "soldul"], ["amu", "acum"], ["is", "sunt"], ["îs", "sunt"], ["nush", "nu știu"]];
export default { words, short, names, say };
