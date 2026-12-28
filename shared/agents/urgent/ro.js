// Signs that need help now, as people write them in Romanian. See en.js.
const words = {
  who: "mama/tata/mami/tati/soțul/soția/bunica/bunicul/fratele/sora/vecina/vecinul/partenerul/partenera/soacra/socrul/ea/el | fiica/fiul/mătușa/unchiul/verișoara/vărul/cumnata/cumnatul/prietena/prietenul/nora/ginerele/colega/colegul",
  pills: "pastile/pastilele/medicamente/medicamentele/calmante/calmantele/somnifere/somniferele/paracetamol/morfină/tramadol/algocalmin",
  stroke: "infarct/infarctul/AVC | accident vascular | atac cerebral/cardiac | atac de inimă/cord",
  honest: "ca să fiu sincer/sinceră | să fiu sincer/sinceră | sincer/sinceră să fiu | dacă e să fiu sincer/sinceră | sincer vorbind | sincer/sinceră | drept să spun/zic | drept să vă/îți spun | să spun drept | la drept vorbind | cinstit vorbind",
  idioms: `
    mor/moare/moară/muri/murit/muream de/pentru/fără/după | mă omoară | rupe/frânge inima | inima … rupe/frânge | din/la inimă | aer liber/curat/condiționat/proaspăt | taie/tăiat respirația/răsuflarea | mă/se sufoc/sufocă de
    trăiesc/trăi/trăiască în/cu/singur*/așa/fără/aproape/departe/lângă/pe/la/normal/bine/iar/ca/din/acasă/liniștit*/aici | trăiesc/trăi/trăiască mai bine/aproape/departe/ușor
    risc/riscul/pericol/pericolul/șanse/șansele de/să | teamă/frică/tem de/să/că … un/o | teamă/frică/tem de/să/că mor/moară/@stroke | @pills pe zi/noapte/săptămână/lună | @pills în fiecare | @pills zilnic | sar/sară în sus | sar/sară de bucurie | mor/moartă/mort decât … ploscă/plosca/scutec*/sondă`,
  quiet: `
    vorbi cu/despre | nu … merg/stau/umblu/îndoi … mult/departe/bine/fără/prea | ridic*/scol*/scoal* … scaun/pat/fotoliu/canapea | se pierde … sânge | analize/analiza/recoltat/luat/donat/donez sânge | când … sun/chem … 999/112/ambulanța/salvarea
    sânge la/în operație | sânge în timpul | luat … sânge | sânge … analize | o să sânger* | voi/va/pot/poate sânger* | ambulanță acasă/până | acasă … ambulanță | când … chem/sun/sunat/chemat | ce este o urgență/ambulanță | când/dacă … pe jos/podea | când trebuie/să
    văd/vedea/vederea … sânge/sângelui | leșin* … văd/vedea/vederea … sânge/sângelui | pot face | trezesc noaptea/de/la/cu/din | trezesc în timpul/mijlocul/toiul | teamă/frică … trezesc | moare/moarte … îngrij* | textul/literele/scrisul/butonul/butoanele/linia/liniile … palid*/gri/albastr* | aproape am/a leșin* | era să leșin*`,
  no: "nu/fără/nici/niciodată",
  turn: "dar/și/fiindcă/când",
  goesOn: "fiindcă/când/că/dacă/să",
  between: "am/are/aveam/avea/a/mai/nici/o/un/de/în/la/pe/cu/din/mă/îmi/își/se/i/simt/simte/avut/deloc/durere/dureri/durerea/niciun/nicio/mare/mari/multe/mult/meu/mea/lui/ei/este/e/sunt/acum/încă/vreau/vrea/să/fiu/l/probleme/și/sau/ori",
  or: "sau/ori/nici",
  wonders: "știu/știe/dacă/ce/oare/înțeleg/sigur/sigură/habar/cum",
  longAgo: "acum … ani/an | anul/vara/iarna/primăvara/toamna trecut/trecută | în 19*/20* | în copilărie/tinerețe | ani/an în urmă | demult/cândva/odinioară",
  past: `
    @longAgo | când eram/era mic/mică/tânăr/tânără/copil/fată/gravidă/însărcinată/studentă | când aveam … ani | născut/născută/naștere | când … acum … ani/an | când … în 19*/20*`,
  lately: "luna trecută | acum … luni/lună | luni/lună în urmă",
  dated: "operat*/operația/operație/operației/intervenți*/proteza/proteză | genunchi/șold nou | genunchiul/șoldul nou",
  asks: "câți/câte/cât de | risc/riscul/pericolul | frică/teamă/tem să/că/de",
  howTo: "evit*/împiedic/previn/preveni | oameni/oamenii/persoane/persoanele/pacienți/pacienții care",
  maybe: "dacă/ar/oare/poate | cum … știu/seama",
  cant: "nu pot/poate/reușesc/reușește | nu mai pot/poate | nu mi/și/îmi/își pot/poate | nu mi/și/îmi/își mai pot/poate | nu se/mă/îl/o poate/pot | nu am/a putut/reușit | nu mă/se/îl/o/te mai pot/poate",
  atOnce: "brusc/deodată/subit/adineauri | dintr-odată/dintr-o | de adineauri | era bine | acum o oră",
  onset: "@atOnce | de azi/ieri/aseară/dimineață",
  sudden: "@onset | azi/astăzi/ieri/aseară | în dimineața/seara/noaptea asta/aceasta",
  woke: "trezit/trezită/trezesc/sculat/sculată",
  usual: "mereu/întotdeauna/deseori/uneori/adesea/obicei | în fiecare zi/dimineață/noapte/seară | de ani de zile | de mulți/câțiva/atâția ani | de câteva/multe luni | de multă vreme | des",
  operated: `de la operație | operat/operată/operația/operație … zile/săptămâni/săptămână/ieri/luni/marți/miercuri/joi/vineri | șoldul/genunchiul meu/ei/lui nou | șoldul/genunchiul/noul/noua nou/șold/genunchi/proteză
    din spital | fost operat/operată | pus/schimbat/înlocuit … șold/șoldul/genunchi/genunchiul/proteză`,
  after: "după … operație/operația/intervenție/proteză/proteza", others: "câți/câte/câtă | cât de | ce … șanse/procent/procentaj/parte/probabilitate/speranțe/spun/povestesc/aștept | la ce … aștept | alții/altora/altele/alte/ceilalți/celorlalți/celor/oameni/oamenii/oamenilor/lumea/pacienții/majoritatea | cum e/este/le/se/merge | se îmbunătățește/ameliorează/schimbă/doarme/poate/mai | e/este mai bine | e/este probabil/posibil | o să mai/pot/poată/fie/treacă | voi/va putea/merge/dansa/fi | rezultate/experiențe/statistici/șanse/speranțe | de obicei | rata/fracțiune/merită | cineva de | ce ajută", mine: "operația/șoldul/proteza mea/lui/ei | meu/nou | fost/pus/schimbat/înlocuit/am/zile/săptămâni/săptămână/ieri/spital | de la",
  dementia: "demență/demența/alzheimer",

  noBreath: `nu respiră | nu mai respiră | încetat/oprit să mai respire | încetat/oprit … respire/respirația/respirat | nu are puls | fără puls | nu … simt/găsesc … puls/pulsul | inima … oprit | oprit inima | stop cardiac/respirator/cardiorespirator
    masaj cardiac`,
  badBreath: "respiră bine/normal/greu/ușor/adânc/liber/cum/prea/așa/repede/regulat/tare/foarte",
  chest: `
    durer*/apăsare/apasă/presiune/junghi/junghiuri/înțepătur*/înțeapă/doare/strânge/bandă/greutate/arsură/arsuri … piept/pieptul/pieptului | pieptul … doare/strâns/strânge/arde | strânge/apasă/presiune … coaste/stern | coaste/stern … strânge/apasă/presiune
    durer*/doare … brațul/mâna/umărul stâng/stângă | durer* … braț*/mâna … maxilar*/falcă/falca | durer* … maxilar*/falcă/falca … braț*/mâna`,
  upperBack: "durer*/doare … omoplat*/omoplați | durer*/doare … partea de sus a spatelui",
  breath: `
    @cant … respir*/sufletul/suflarea/răsuflarea | respir* … greu/repede | greu … respir* | nu respiră/respir bine/normal | trag/trage de aer | mă/se sufoc/sufocă când/dacă/noaptea/întins*/culcat*`,
  outOfBreath: "@veryBreathless | gâfâi*/gâfâie | fără suflu",
  wasBreathless: "@outOfBreath | nu mai aveam/avea aer | n am mai avut aer | sufocam/sufoca",
  hadToStop: "trebuit să … așez/așeze/opresc/oprească/odihnesc/odihnească/întind/întindă/țin/țină | m-am/s-a așezat/oprit/întins | n-am/n-a putut ajunge/continua/urca/merge/termina | nu am/a mai putut ajunge/continua/urca/merge | fără aer/suflu … trebuit să … așez/așeze/opresc/oprească/odihnesc/odihnească/întind/întindă | nu mai aveam/avea aer … trebuit să … așez/așeze/opresc/oprească/odihnesc",
  veryBreathless: "nu am/mai aer | nu mai am aer | n am aer | nu am suficient/destul aer | lipsă/lipsa de aer | mă/se sufoc/sufocă | fără aer",
  effort: "scări/scările/scara/urc*/deal/dealul/merg/mers/mersul/alerg*/dansez/dansat/efort*/biciclet*/sport/gimnastic*/plimb*/grădin*/cumpărături/căldur* | fumat/fumez",
  attack: `
    face/fac un @stroke | cred/pare … @stroke | are un @stroke | tocmai … @stroke | făcut/avut un @stroke azi/ieri/aseară | azi/ieri/aseară … făcut/avut un @stroke | e/este/fi/fie un @stroke | simptom*/semne/semnele de @stroke | rău cu inima`,
  face: "gura/fața/zâmbetul/colțul … strâmb*/căzut*/paralizat*/lăsat* | strâmb* … gura/fața | amorț*/paraliz* … jumătate de corp/față/trup | jumătate de corp/față/trup … amorț*/paraliz* | căzut/lăsat/strâmbat … fața/gura",
  limp: `nu … simt/simte/ridica/ridic/ridică/mișca/mișc/mișcă/miște … mâna/brațul/partea | mâna/brațul/partea … amorțit*/paralizat*/moale/grea/moartă/slăbit* | amorțit* … mâna/brațul/partea | nu … găsesc/găsește/ies … cuvintele/cuvinte
    văd/vede dublu/încețoșat/neclar | nu mai văd/vede | nu văd/vede nimic | nu mai văd/vede cu un | nu văd/vede cu un`,
  throat: "buzele/limba/gâtul/gura … umfl*/închide | umfl* … buzele/limba/gâtul | închide/strânge … gâtul",
  slurred: "vorbește … neclar/împleticit | vorbirea … neclar* | limba … împletic* | nu mai poate vorbi | nu mai poate să vorbească | nu poate vorbi | nu poate să vorbească",
  nonsense: "nu știe unde este/e/se află | nu mai știe unde/cine | nu mă/ne … recunoaște | vorbește/spune … prostii/aiurea/aiureli/sens | bate câmpii",
  confused: "confuz*/dezorientat*/delirează | vorbește … ciudat/greu",
  // somebody who can't be woken, and waking as an everyday matter or a fear of the anaesthetic
  cantWake: "nu se trezește | nu se mai trezește | @cant … trezi/trezesc/trezim/trezească | nu reușim/putem … trezim/trezi | nimeni nu … trezi/trezească | imposibil … trezim/trezesc/trezi | încerc/încercăm/încercat … trezesc/trezim/trezească | nu reacționează | @who … nu … răspunde | nu mi/îmi/ne răspunde | nu mi/îmi/ne mai răspunde | nu mai răspunde | nu răspunde la nimic | nu deschide ochii | nu își/și revine | nu mai reacționează | nimic nu/n … trezește | nu răspunde/reacționează când/dacă … vorbesc/strig/scutur/ating | nu s-a … trezit | se trezește … greu | cu … greutate … trezim/trezesc | trezim/trezesc cu … greutate | abia se trezește | greu … să-l/s-o trezesc/trezim | greu de trezit | se trezește o secundă/clipă",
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
  faint: "leșin* | pierdut cunoștința | inconștient* | fără cunoștință | prăbușit/prăbușită | prelins | căzut lat/lată",
  colour: "buzele/gura/fața/degetele … albastr*/vinet*/vineți/învinețit*/gri/cenuși*/palid* | pielea … gri/cenuși*/palid* | foarte/tare/așa palid/palidă | alb/albă ca | făcut cenuși*/albastr*/vânăt* la față | pământiu/pământie | cu gura/buzele albastră/albastre/vinete",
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
    supradoz* | @took … toată/tot … cutia/flaconul | @took … prea multe/mult … @pills | @took … pumn … @pills | înghițit/băut … toate … @pills | @took … toate … @pills … odată | @took … cutie/folie întreagă | @took … cutie/flacon … @pills | înghițit … toate/tot
    doză letală/mortală | câte … @pills … mori/moară/muri/mor/omor/moare`,
  allPills: "am/a luat toate @pills | am/a luat toate @pills mele/lui/ei | le am/a luat pe toate",
  manyPills: "@took … @many @pills | @took … @many de @pills",
  overDays: "săptămâna/luna asta/aceasta | pe zi/săptămână/lună | într o săptămână/lună | în … zile/săptămâni/luni | în fiecare zi",
  pouring: `sânger* … abundent/puternic | sânger* tare/mult/foarte/rău | sânge peste tot | mult/multă sânge | foarte mult sânge | sânge … țâșn*/șiroi* | curge sânge | curge … sânge … mult/șiroaie | hemoragie | baltă de sânge
    plin/plină de sânge | îmbibat* … sânge | pierde/pierd/pierdut … mult sânge | sânger*/sângele/sânge … nu … oprește/opri | nu … oprește … sânger*/sângele | @cant … opri/opresc/oprim … sânger*/sângele/hemoragia | nu mai oprește din sângerat | plin/leoarcă … sânge | sânge … îmbibat*`,
  blood: "sânger*/sânge/sângele",
  nonstop: "nu … oprește/oprește | @cant … opri/oprim/opresc/oprească | fără oprire",
  fall: "căzut/căzută/cădere/căzătură/alunecat/împiedicat | @who e/este pe jos | trântă/bușitură | sunt/e/este/zac/zace/stau … pe jos/podea",
  cantGetUp: "@cant … ridic*/scol*/scoal* | pe podea | e/este pe jos | @cant … aduna",
  cantStand: "@noWeight | @cant … merg*/meargă/picioare/picior/mișc*/calc*/sprijin* | nu … țin/ține",
  noWeight: "@cant … calc*/sprijin* pe/în … picior*/el | @cant sprijin* | nu mă/îl/o … ține piciorul | nu … țin/ține pe picior | piciorul … nu mă/îl/o … ține | @cant … pun/pune … picior* jos/pe … podea/pământ | @cant … pun/pune … picior* jos",
  hurtHead: "lovit/lovită/rănit/doare … cap/capul/gâtul",
  story: "radiografi*",
  numb: "amorțit*/furnic* | nu … simt/simte … piciorul/laba",
  hip: "șold/șoldul/șoldului/proteza",
  badPain: "doare/dor/durea … tare/rău/îngrozitor/cumplit/groaznic/insuportabil/teribil | tare/rău/îngrozitor/cumplit/groaznic … doare/dor | durere/dureri/durerea … îngrozitoare/cumplită/groaznică/insuportabilă/teribilă/mare/mari/puternică/puternice/cumplite",
  hipOut: "șoldul/șold/proteza … luxat*/dislocat* | șoldul/proteza … ieșit/sărit … loc/articulație | ieșit/sărit/luxat/dislocat șoldul/proteza",
  pop: "pocnit/pocnet/pocnitură/trosnit/trosnet/trosnitură",
  odd: "ieșit/sărit/fugit/ciudat",
  bent: "piciorul/genunchiul/laba/glezna … îndoit*/deformat*/strâmb*/ciudat",
  injury: "accident/accidentare/accidentat*/lovitură",
  bentWrong: "genunchiul/piciorul/laba … partea greșită | genunchiul/piciorul/laba … invers",
  slightly: "un pic | puțin/nițel/ușor",
  legTurned: "@shorter | @turned",
  shorter: "piciorul/picior … scurt/scurtat | scurtat … picior*",
  turned: "piciorul/picior/laba … răsucit*/strâmb*/întors*/afară/înăuntru",
  cantMoveIt: "@cant … mișca/mișc/miște/mișcă",
  dying: "cred/simt că mor | mor acum/aici | cred că moare | tatăl/mama/mamă/tată … moare | @who moare | @who mea/meu moare | @who/mea/meu e/este pe moarte | e/este pe moarte | moare @who | trage să moară",
  ambulance: `
    nevoie de o ambulanță/salvare | trimiteți/trimite/chemați/cheamă … ambulanță/ambulanța/salvare/salvarea | puteți/poate … chema/trimite … ambulanță/ambulanța/salvare/salvarea
    ambulanță/ambulanța/salvarea repede/urgent/acum/rog | este/e o urgență`,
  badlyWrong: "ceva … nu … regulă | ceva … grav | simte foarte rău | este/e foarte rău | mama/tata/soțul/soția nu este/e … bine",
  unwell: "rău/amețit*/ameț*/greață/vomit*/vărsat/slăbit*",
  die: `
    vreau/vrea/prefer/prefera/vrut să mor/moară | vreau/vrea doar/numai să mor/moară | vrea/prefera/prefer/vreau să fiu moartă/mort | nu mai vreau/vrea să trăiesc/trăiască | nu mai vreau/vrea trăi | nu vreau/vrea să mai trăiesc/trăiască | nu vreau/vrea să trăiesc/trăiască | sinucid*/sinucis*
    vreau/vrea/gândesc/gândește/vine … omor/omoare | mă omor/spânzur | nu mai … rost/sens … trăi/trăiesc/viața/~ | ce bun/rost … trăiesc/trăi/~ | iau/ia viața/zilele | mai bine … mort/moartă/muream | capăt … vieții/zilelor | sătul/sătulă/săturat/obosit/obosită de viață | sătul/sătulă/săturat/obosit/obosită să mai trăiesc
    arunc/aruncă/arunca/sar/sară … balcon/fereastră/geam/pod/bloc/acoperiș/etaj | arunc/aruncă/arunca/sar … sub/fața/înaintea … tren/trenul/trenului/mașină/metrou/metroului/camion | termin/termina cu tot/toate/viața | nu mai vreau să fiu/stau aici | scrisoare de adio`,
  noWaking: "să nu mă mai trezesc | adorm și să nu … trezesc | nu mă mai trezesc niciodată/deloc",
  noPoint: "nu … văd/vede/găsesc … rostul/rost/sensul/sens | nimic nu mai are … rost/sens | nimic nu are … rost/sens | nu mai are rost/sens nimic | nu mai are rost/sens să … trăiesc/continui/ridic/trezesc | nu … rostul să … trăiesc/continui/ridic/trezesc/merg | la ce bun să … trăiesc/ridic/trezesc",
  ofWhat: "rostul/sensul *lor/*ului/*iei/altei/altui/unei/unui/la/în/acestor/acestei | rostul/rost/sensul/sens să … fac/iau/aștept/operez/țin | devreme/coadă | merg la/în/pe",
  wantsNoWaking: "nu mai vreau … să mă trezesc | nu vreau … să mă mai trezesc",
  anaesthetic: "anestezi*/operați*/intervenți*",
  wakeWith: "trezesc noaptea/de/la/cu/din/în",
  harm: `
    să mă tai | automutil* | tăiat/tăiată/rănit/rănită … intenționat/special/dinadins | intenționat/dinadins … tăiat/tăiată/rănit | tai/tăiat venele | mă tai pe mâini/brațe/picioare | lama/lamă/lame … mână/mâini/braț*/încheiet*`,
  hurtsSelf: "vreau/vrea/gândesc/gândește/vine … fac/facă … rău | mi/îmi/își/și fac/face rău | mă/se rănesc/rănește singur*",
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
  soreLeg: "piciorul/picioarele/picior/gamba/pulpa … doare/dor/umflat*/roșu/roșie/fierbinte | doare/dor/umflat* … piciorul/picioarele/picior/gamba/pulpa",
  leg: "gamba/pulpa … umflat*/roșie/fierbinte/tare | umflat gamba/pulpa | ieri … doare … gamba | doare … gamba … ieri | un picior … umflat*/gros | piciorul … umflat* … doare/roșu/fierbinte/cald | piciorul … roșu/fierbinte … tare/doare/umflat | piciorul … butucul/balon | sub genunchi … umflat*",
  throbs: "crampe/crampă/cârcel/cârcei/pulsează/zvâcn* … gamba/gambă/pulpa/pulpă/piciorul/picior | gamba/pulpa/piciorul … crampe/cârcel/cârcei/pulsează/zvâcn*",
  hotJoint: "șoldul … umflat … fierbinte/cald/roșu | șoldul … fierbinte/cald/roșu … umflat",
  swollenJoint: "genunchiul/șoldul … umflat/roșu/fierbinte/cald",
  woundIs: "rana/rană/plaga/cicatricea/cicatrice/copcile/pansamentul/pansament/tăietura/incizia/incizie/cusătura",
  numbFoot: "nu … simt/simte … laba/labele/piciorul/piciorului/picioarele/degetele | laba/labele/talpa/piciorul … amorțit*/insensibil* | degetele de la picior … amorțit* | nu … mișc/mișcă/mișca/ridic/ridica … laba/labele",
  wound: "lichid … rană/cicatrice | @woundIs … curge/supur*/puroi/deschis*/desfăcut*/sângerează/miroase/infectat*/lichid | curge … rană | desfăcut/deschis … tăietura/rana/copcile | puroi | lichid … incizie/incizia/tăietură | @woundIs … plesni*/crăpat* | curge … incizie/cicatrice",
  staysNumb: "piciorul/picioarele/laba … încă/tot/iar/iarăși/rămas … amorțit*/slab*/moale/moi/insensibil* | încă/tot … amorțit*/insensibil* … piciorul/picioarele | nu … simt/simte … piciorul/picioarele/laba | @cant … mișc*/mișca … piciorul/picioarele",
  injection: "injecți*/anestezi*/epidural*/rahidian*/rahianestezi*/spinal*/înțepătura | bloc/blocul nervos",
  notWornOff: "anestezi*/injecți*/epidurala/rahianestezia … nu … trecut/trece/dispărut/ieșit",
  shivering: `
    nu … opri/opresc/oprește din tremurat | nu … încetez/încetează să tremur/tremure | frisoane/frisoanele … nu se opresc/trec | tremur/tremură încontinuu/necontrolat/fără
    febră/temperatură/temperatura foarte mare/mică/ridicată/scăzută | febră/temperatură/temperatura … 40/41/34/35 | 40/41 … febră`,
  feverish: "febră/febril*",
  chilled: "tremur*/frison*/dârdâi*/clănțăn*/înghețat* | @cant … încălz*",
  fever: "febră/frisoane | temperatura … 38/39/40 | are/am temperatură | 38/39/40 grade/1/2/3/4/5/6/7/8/9",
  worse: "agrav*/înrăutăț* | tot mai rău/tare/mare/umflat*/roșu/roșie/cald* | din ce în ce mai",
  badHip: "șold* … îngrozitor*/groaznic*/cumplit*/insuportabil* | îngrozitor*/groaznic*/cumplit*/insuportabil* … șold*",
  cantPee: "@cant … urin*/pipi | nu/n-a/n-am … urinat/pipi",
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
  despair: "senzația că nu mai puteți continua", legAfterFall: "un picior care nu mai ține după o căzătură", legTurned: "un picior care pare brusc mai scurt, strâmb sau răsucit", hipCantStand: "un șold care brusc nu mai ține greutatea",
  wrong: "ceva grav", headOnThinners: "o lovitură la cap sub anticoagulante", bleeding: "o sângerare care trebuie văzută de cineva", coughingBlood: "tuse cu sânge", clot: "un posibil cheag de sânge",
  leg: "un picior umflat sau dureros", wound: "o rană care curge sau se deschide", hotJoint: "o articulație fierbinte și umflată", chills: "febră cu frisoane", fever: "febră după o operație", newHipPain: "o durere bruscă și foarte puternică într-un șold nou", suddenPain: "o durere bruscă și foarte puternică în șold",
  worse: "durere sau umflătură care se agravează după operație", cantPee: "imposibilitatea de a urina", knee: "un genunchi care se blochează sau nu ține", hurtInFall: "o căzătură după operație",
  unsure: "faptul că nu știți dacă să sunați la 999",
  legCantStand: "un picior care brusc nu mai ține greutatea", // not read yet
};
const say = {
  start: "Ați menționat {sign}. Dacă se întâmplă acum,",
  999: "sunați la 999.", "999 or A&E": "sunați la 999 sau mergeți la urgențe (A&E). Nu vă urcați la volan.",
  111: "sunați la 111, ziua sau noaptea. Dacă vă simțiți foarte rău, sunați la 999.", "111 or GP": "cereți o programare urgentă la medicul dumneavoastră (GP) sau sunați la 111. Dacă vă simțiți foarte rău, sunați la 999.",
  overdose: "sunați la 999 sau mergeți la urgențe (A&E). Nu vă urcați la volan. Dacă vă simțiți bine și vreți doar un sfat, sunați la 111.",
  suddenPain: "sunați la 999 sau mergeți la urgențe (A&E) dacă este un șold nou. Dacă nu, cereți o programare urgentă la medicul dumneavoastră (GP) sau sunați la 111.",
  end: "Această pagină poate aștepta. În afara Regatului Unit, sunați la numărul dumneavoastră de urgență.",
  alone: "Ați scris despre {sign}. Vă rugăm să nu rămâneți fără ajutor. Dacă s-ar putea întâmpla ceva acum, sunați imediat la 999. Puteți suna și la Samaritans, 116 123, gratuit, ziua și noaptea, sau la 111 și să alegeți opțiunea pentru sănătate mintală (mental health).",
  legCantStand: "sunați la 999 sau mergeți la urgențe (A&E) dacă este un șold nou. Dacă este un genunchi, sunați la 111.", // not read yet
};
export default { words, names, say };
