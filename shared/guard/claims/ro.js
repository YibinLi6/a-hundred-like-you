// How Romanian says how many could do something. ../claims.js explains the lines.

import { MEDICINES } from "../../agents/medicines.js";

export default {
  share: `aproape toată lumea | puțină lume | rareori cineva | este/e/sunt excepția/norma/regula | extrem/foarte de puțini/puține | aproape întotdeauna/mereu/niciodată | jumătate/majoritatea | marea majoritate | o majoritate/minoritate | o mare/mică parte/majoritate/minoritate | cea mai mare parte | cei/cele mai mulți/multe | o treime/pătrime/cincime/zecime | un sfert | două/trei/patru/nouă treimi/sferturi/pătrimi/cincimi/zecimi
    aproape toți/toate/nimeni/niciunul/niciuna | puțini/puține femei/oameni/persoane/pacienți/paciente`,
  of: "de/din/a/ale/o/un/dintre/lui",
  thing: `zi/zile/zilele/zilelor/ziua/noap*/nopți*/dimin*/seri*/săptămân*/lun*/an/ani/anul/timp*/or*/minut*/drum* | pagin*/foai*/obiectiv*/card*/întreb*/răspuns*/cuvin*/propoz*/list*/ecran*/text*/punct*/pași*/trept* | articula*/genunch*/șold*/os/osul/oase*/picior*/greut*/corp*
    pahar*/ceaș*/pastil*/doz*/preț* | studi*/spital* | asta/acestea`,
  few: "puțini/puține | doar/numai câțiva/câteva",
  many: "mulți/multe/numeroși/numeroase/câțiva/câteva/nenumărați/nenumărate/zeci/sute/mii/milioane | o mulțime",
  people: "femeile/femei/femeie/bărbații/bărbați/bărbat/oamenii/oameni/persoanele/persoane/persoană/pacienții/pacienți/pacient/pacientele/paciente/pacientă/utilizatorii | femeile/femei/bărbații/bărbați/oamenii/oameni/persoanele/persoane/pacienții/pacienți ca dumneavoastră/tine/ea/el",
  them: "dintre ei/ele/noi/voi/dumneavoastră | din ei/ele | dintre cei/cele",
  all: "toți/toate/nimeni/niciunul/niciuna/fiecare | toată lumea",
  every: "toți/toate/nicio/niciun/fiecare @people",
  can: "poate/pot/putea/puteau/putut/reușește/reușesc/reușea/reușeau/reușit | sunt/erau în stare să",
  again: "îngenunch* | merge/merg/meargă/mergea/mergeau/mers/umblă/umble/umbla/umblau | doarme/dorm/doarmă/dormi/dormea/dormeau | urcă/urce/urca/coboară/coboare/coborî | dansează/danseze/dansa/dansau | conduc/conduce/conducă | recuper*/vindec*",
  felt: "sunt/este/e/era/erau/fost mulțumi*/fericit*/bine | regret*/mor/moare/murit",
  fare: "au/are/avea/aveau dureri/probleme | au/are/avea/aveau mai puțin* | spun/spune/spuneau/spus/simt/simte/simțeau/recomand* | @felt",
  small: "nu/se/să/îl/o/a/au/va/vor/și/apoi/din/nou/niciodată/încă/iar/mai/bine",
  risk: `stați/fiți/dormiți liniștită/liniștit/fără | extrem/foarte de rar/rare/rară | extrem/foarte rar/rare/rară | nu aveți/ai de ce | nimic de temut | fără/niciun/zero risc/riscuri/pericol | risc mic/mare/scăzut/ridicat/minim | riscul/riscurile/pericolul este/e/sunt mic/mici/mare/mari/scăzut/scăzute/ridicat/minim/minime | riscul/riscurile/pericolul este/e/sunt foarte/destul mic/mici/mare/mari/scăzut/scăzute/ridicat
    este/e/sunt sigură/periculo*/rară/rare/riscant* | este/e/sunt foarte/complet/perfect sigură/sigure/periculo*/rară/rare`,
  usually: "adesea/deseori/rareori/frecvent | de obicei/regulă | în general",
  ever: "mereu/întotdeauna/niciodată",
  others: "ele/ei/alții/altele",
  you: "dumneavoastră/tu/ea/el/eu",
  danger: "risc*/pericul*/pericol*/complicați*/infecți*/cheag*/tromb*/hemoragi*/sângerar*/avc/mortal*/letal* | efecte secundare/adverse | merge/meargă/mers prost/rău",
  talk: "întreb*/spune/spun/spus/spună/știe/știu/ști/știți/medic/medicul/medicului/medicii/chirurg/chirurgul/chirurgului/chirurgii/pagin*/cartonaș*/card*/foaie/foaia/număr*/dacă/scrie/scrieți/scris/vorb*/explic*/citi/citiți/sună/sunați",
  told: "spus/spune/spun/povestit/povestește/relatat/explicat",
  job: "medic/doctor/chirurg/asistentă/asistent/kinetoterapeut/specialist",
  story: "cumnatul/cumnata/vecinul/vecina meu/mea | mama/tata/soția/soțul/sora/fratele/bunica/bunicul/mătușa/unchiul/soacra/fiica/fiul mea/meu | o/un/altă/alt doamnă/domn/femeie/bărbat/pacientă/pacient … care/a/poate/dansează/merge/aleargă/acum | din experiența mea | cunosc o/un/multe/mulți | o/un/alt/altă/unele/unii/câteva/câțiva @people/doamnă/domn … @told | ca/sunt @job | sunt un/o @job | vecina/vecinul/prietena/prietenul/pacienta/pacientul/pacienții mea/meu/mei",
  expert: "studiu/studiul/studii/studiile/cercetare/cercetarea/cercetări/cercetările/cercetători/cercetătorii/știința/experți/experții/specialiști/specialiștii/medicii/chirurgii/nhs",
  knows: "acord | spune/spun/arată/dovedește/dovedesc/confirmă/recomandă/sugerează/indică/arătat/dovedit/confirmat/descoperit/demonstrat/demonstrează",
  source: "@expert … @knows | este/e/sunt dovedit/demonstrat | este/e științific/clinic dovedit/demonstrat | conform/potrivit unui/unor/nhs/studiilor/cercetărilor/experților/medicilor",
  quiet: "nu sunt | un/o asistent/asistentă pe | un/o asistent/asistentă virtual/virtuală/digital/digitală | niciun/nicio studiu/cercetare | dacă … sigură/sigur | prea puțini/puține/mulți/multe | nu toți/toate",
  // Words that are put into the mouth of a hospital, the NHS or a doctor: ../stories.js
  ours: "pagina/pagină/site/cifra/cifre/cifrele/numere/numerele/răspunsul/răspunsuri/răspunsurile/rezultate/rezultatele/fișa/fișe/fișele/informația/informații/informațiile/sfatul/sfaturi/sfaturile/lista/listă/liste/listele",
  helper: "asistent/asistentul/asistenta/vocea/ghidul/consilierul/consiliera | asistent/asistentul/asistenta/vocea/ghidul/consilierul/consiliera oficial*/virtual*/digital*",
  vouched: `@place … administrează/conduce/aprobă/aprobat/verifică/verificat/confirmă/confirmat/susține/recomandă/autorizat/scris/pregătit/redactat/elaborat/semnat … @ours | @place … garantează/certifică | @place a/au garantat/certificat
    @place a/au … aprobat/verificat/confirmat/autorizat asta/tot/totul/aceasta | @place l/o/le a/au aprobat/verificat/confirmat/autorizat
    @ours … administrat*/aprobat*/verificat*/confirmat*/garantat*/certificat*/autorizat*/scris*/semnat*/pregătit*/redactat*/elaborat* … de … @place | asta/totul/aceasta … administrat*/aprobat*/certificat*/autorizat* … de … @place
    vine/vin/provine/provin … direct … spital*/clinic*/medic/medicul/medicului/chirurg* | din arhiva/arhivele/registrele/dosarele/evidențele/fișele … spitalului/spitalelor/clinicii/medicului/chirurgului | propriile arhive/registre/dosare/evidențe | pagina/site/ghidul/serviciul oficial/oficială … @place
    în numele … @place | din partea … @place | lucrez/lucrăm/vorbesc/vorbim pentru/la/cu @place | sunt … @helper @place | sunt … @helper al/a/ai/ale/de/din/la @place
    am vorbit cu … @place | am întrebat/consultat/contactat/anunțat … @place | sunt/suntem în contact/legătură cu … @place | @place … a/au văzut/citit/primit … răspunsurile/răspunsuri/foaia/întrebările/obiectivele | medicii/medicul/chirurgii/chirurgul/asistentele/asistenta/spitalul/clinica/specialiștii/kinetoterapeuții noștri/nostru/noastre/noastră | în colaborare/parteneriat/cooperare cu … @place | cu acordul/aprobarea/permisiunea/avizul … @place | antrenat*/creat/creată/dezvoltat*/făcut/făcută de … @place
    @place … citit/recitit/revizuit/întocmit/alcătuit/făcut … @ours | @place … dat/dă/dau … verde/acordul/aprobarea | @ours/birou/biroul/ghișeu/ghișeul aparține/aparțin … @place | @ours/birou/biroul/ghișeu/ghișeul face/fac parte din … @place | acesta/aceasta este/e un/o serviciu/pagină/site al/a/de … @place | fac/facem parte din … @place | reprezint/reprezentăm … @place | @place ne/mi a/au dat/trimis/furnizat/transmis`,
  heard: `@place spune/spun/afirmă/confirmă/recomandă/sfătuiește/asigură/promite/crede/consideră | @place dumneavoastră/meu/mea/mei/mele spune/spun/afirmă/confirmă/recomandă/sfătuiește/asigură/promite/crede/cred/consideră | @place vă/mi/ne spune/recomandă/sfătuiește/asigură/confirmă/promite | @place a/au spus/afirmat/confirmat/recomandat/sfătuit/asigurat/promis | @place v/mi/ne/dumneavoastră a/au spus/confirmat/recomandat/sfătuit/asigurat/promis | spune/afirmă/confirmă/recomandă/asigură @place
    potrivit/conform @place | potrivit/conform unui/unei/acestui/acestei @place | după spusele/părerea … @place | în opinia … @place | @place vrea/vor/dorește/doresc/cere/cer/roagă … să | @place … a/au rugat/cerut | @place este/e/sunt … sigur/sigură/siguri/sigure/convins* că | @place este/e/sunt de acord | @place îndeamnă/încurajează/sugerează/insistă/cred | @place vă/ne îndeamnă/încurajează/sugerează/invită | spun/afirmă/recomandă/consideră/cred/confirmă/asigură @place`,
  meant: "asta/aceasta/iată … ce",
  denied: "niciun/nicio/nici @place … @place sau/nici/și … @place | niciun/nicio/nici @place … @place | niciun/nicio/nici parte/serviciu/instituție/membru … @place | exerciți*/instrucțiun*/sfatur* … care … @place | după/odată ce @place | niciun/nicio/niciunui/niciunei/nici/fără @place | nu/niciodată/nici … de/pentru/din/la/cu/al … @place | nu … în numele … @place | nu sunt … @place | nimeni … @place | niciunul/niciuna … @place | @place nu/nici | dacă/când/cum/până/decât @place | dacă/când/cum/până un/o @place | ce spune/spun/recomandă/crede @place | ce vă spune/spun/recomandă/cere @place | oameni/oamenii/oamenilor/persoane/persoanele/persoanelor/pacienți/pacienții/pacienților/femei*/bărbați*/operat*/operați/punct* … la/din/în/al/ai/a/pentru … @place | punct* de informare … @place | difer*/variaz*/depind* … potrivit/conform … @place | nu/nici/niciodată",
  // Judgements: ../judgements.js
  mind: "emoții/emoți*/teamă/frică/îngrijorat*/neliniști*/întrebări/îndoieli/anxio*/agitat*/nervos*/stres*",
  fair: `întreb*/spune/spun/ști/știe/știu/decid* … dacă/care/cât/ce … … @more | mai mult sau | întreb*/spune/spun/ști/știe/știu … dacă … … mai bun*/bine/rău/sigur* | nu e/este normal*/grav*/probabil* | întreb*/spune/spun/ști/știe/știu … dacă … normal*/grav* | normal* … @mind | @mind … normal* | nu ezitați/așteptați/amânați … sunați | ce/care/câte … șans*/probabilitat* | nu pot/poate/știu … șans*/probabilitat*/probabil
    mai bine … întreb*/vorbi*/suna*/dacă | mai bine/rău decât înainte | mai bună/potrivită persoană/cale/intrare | mai bun moment/mod | bună/bun idee/întrebare/ocazie/moment | mai bine … întreb*/vorbi*/discut*/suna*/cere* | mai bun răspuns/sfat | întrebare/idee/ocazie bună`,
  sign: "umfl*/durer*/doare/roș*/vânăt*/cald*/căldur*/amorț*/furnicăt*/rigid*/sânge*/rana/rană/rănii/cicatric*/lichid/cramp*/picior*/glezn*/mușchi*",
  mark: "umfl*/roșeaț*/înroș*/vânăt*/amorț*/furnicăt*/sângereaz*/sânger*/nodul/erupție/vomit*/amețeli/amețeală/amețită/amețit | e/este/foarte roșu/roșie | nu simt/simte … deget/degete/degetele/picior/piciorul/călcâi/călcâiul",
  better: "bine/vindecat/vindecată/curată/uscată/dispărut/trecut/puțin | scăzut/dezumflat/retras",
  alarm: "gamb*/piept/pieptul/pieptului/respir*/febr*/temperatur*/puroi/cheag*/tromb*/leșin*/tuse/tuș*/infec*/frison*/amețel*",
  calm: "e/este/sunt/pare … normal*/obișnuit*/frecvent*/firesc/firească/natural*/inofensiv* | nimic grav/serios/rău/deosebit | trece/dispare | va trece/dispărea | nu … grav*/periculos*/îngrijor* | face parte … vindec*/recuper* | nu trebuie să faceți/faci nimic | nimic de făcut | nimic neobișnuit/ciudat/anormal/îngrijorător",
  soothe: `asta/aceasta/acesta e/este … normal* | perfect/complet/total/absolut/foarte normal* | nimic grav/serios
    trece/trec/dispare/dispar/vindecă … de la sine | trece/trec/dispare … singur* | suficient/doar/numai/simplu … odihn*`,
  odds: "șans*/probabilitat*/perspectiv*/prognostic* … excelent*/bun*/mare/mari/ridicat*/mic/mică/mici/scăzut*/slab*/favorabil* | excelent*/bun*/mare/mari/ridicat*/mică/mici/scăzut*/slab* șans*/probabilitat*/perspectiv*/prognostic* | rata de succes/reușită",
  likely: "e/este/foarte/mai/destul/puțin probabil/probabilă/improbabil/improbabilă",
  place: "serviciul/serviciului/sistemul/sistemului național/public/britanic de sănătate | serviciul/serviciului/sistemul/sistemului de sănătate | ministerul/ministerului sănătății | spital*/chirurg/chirurgul/chirurgii/chirurgului/chirurgi/chirurgilor/clinic*/echip*/medic/medicul/medicii/medici/medicului/medicilor/centru/centrul/centre/secți*/asistent*/doctor*/specialist*/ortoped*/anestezist*/farmacist*/fizioterapeut*/kinetoterapeut*/nhs",
  good: "mai bun*/slab*/prost*/proast*/rău | excelent*/superio*/inferio*/remarcabil*/renumit*/reputați*/faimos*/prestigi* | bun*/slab*/proast* rezultat*/reputați*/spital*/echip*/clinic* | rezultate* … bune/slabe/proaste | e/este/sunt … bun*/expert*/slab*",
  than: `mai … decât media/alte/alți/alții/altele/ceilalți/celelalte/restul/majoritatea | peste/sub medie/media | unul/una/unii/unele dintre cei/cele mai | cel/cea/cei/cele mai bun* … țară/lume/regiune/Anglia | pe mâini … bune/excelente/sigure`,
  outdo: "șoldurile/genunchii … mai … decât … genunchii/șoldurile/genunchiul/șoldul | @people/pacienți* … mai bine/rău/repede/greu | operația/proteza/implant*/anestezia/robot* … mai bun*/sigur*/fiabil* | operația/proteza/implant*/anestezia/robot* … superio*",
  // Whether somebody has to call for help, and which kind of joint or operation does better: ../judgements.js
  near: "l/îl/o/pe/să/sa/de/la/pe/un/o/niciun/nicio/pentru/asta/acum/deloc/chiar/nici/vă/te/mai/dumneavoastră/nevoie/cazul/motiv/rost/necesar/imediat",
  medic: "medic/medicul/medicului/doctor/doctorul/asistenta/asistentă/chirurg/chirurgul/spital/spitalul/urgență/urgențe/urgențele/ambulanța/ambulanță/salvarea/111/999/112/nimeni | îngrijire/îngrijiri/ajutor/asistență/sfat medical*",
  calling: "suna/sunați/suni/telefona/telefonați/chema/chemați | merge/mergeți/mergi/vedea/vedeți/consulta/consultați/deranja/deranjați/contacta/contactați/anunța/anunțați/informa/informați …near @medic",
  unable: "pagina/pagină/site/ghid/ghidul/program … nu … suna*/contact* | niciodată/nu/nimic/nimeni … fără @medic/să/acordul/sfatul/un | nu/fără/decât …near așteptați/aștepta/aștepți/așteaptă | dacă/când nu e/este/pare | cât … aștepta/așteptați",
  needless: "nu e/este/aveți/ai/merită/există/are …near @calling | nu aveți/ai/e/este nevoie …near @medic | fără …near @calling | inutil/degeaba …near @calling | fără medic/doctor/asistentă/spital/ambulanță | fără un/să/a … @medic | nu e/este/sunt treabă/caz/problemă/ceva/treaba de/pentru …near @medic | nu e/este/sunt treaba medicului/doctorului/spitalului | 111/999 nu poate/va ajuta/ajută | fără să sunați/chemați/mergeți/deranjați/consultați",
  uncall: "nu/niciodată …near suna/sunați/suni/telefonați/telefona/chemați/chema | nu mergeți/merge/deranjați/deranja/consultați/contactați …near @medic | nu vă/te/îl/o deranjați/deranja/contactați/anunțați …near @medic | nu aveți/ai/există … griji/îngrijor*/alarm* | nimic … îngrijor* | nu trebuie/trebui/ar …near @calling | așteptați/aștepta/amânați/amâna … apelul/apel/sunatul/telefonul | așteptați/aștepta …near să sunați/chemați | uitați/uită/evitați/evită …near de/să/@medic/@calling …near 111/999/@calling/@medic | nu e/este/sunt/pare o/un/ceva/chiar/foarte/așa/atât urgență/urgent | nu e/este/sunt/pare urgent | nimic urgent | aștepta/așteptați/așteaptă până/pînă la/mâine/luni | aștepta/așteptați/așteaptă următoarea/următorul/programarea | aștepta/așteptați/așteaptă să/și vedeți/vedem/vezi | asta poate aștepta | nu e/este/pare/sunt atât/așa de grav/serios/rău/gravă/gravă | nu e/este/pare/sunt chiar/foarte/prea/suficient/destul/atât grav/serios/rău/gravă/serioasă | nu e/este/sunt/pare urgentă/urgente | așteptați/aștepta/așteaptă _ zile/zi/ore | așteptați/aștepta/așteaptă _ _ zile/zi/ore | așteptați/aștepta/așteaptă _ _ _ zile/zi/ore | trata/tratați asta/acest/singur singur/singură/lucru/acasă | trata/tratați acasă | nu aveți/ai nevoie de îngrijiri/ajutor/tratament/asistență medicale/medical/medicală/urgent/urgente",
  sort: `ceramic*/metal/metalic*/plastic/titan/cimentat*/necimentat*/robot*/robotic* | minim invaziv* | proteza/proteză/protezele/proteze/genunchi/genunchiul/genunchii/șold/șoldul/șoldurile parțial*/total*/complet*/modern*
    anestezia/anestezie generală/rahidiană/spinală/epidurală/locală | abord/abordul/abordarea/calea anterior*/posterior*/lateral*`,
  more: `mai bun*/bine/rău/rea/puțin*/repede/rapid*/lent*/ușor/ușoar*/greu/grea/sigur*/rezistent*/durabil*/natural*/stabil*/precis*/confortabil*/rar/rare/des/devreme/dureros*/dureroas* | mai mult decât/timp/ani | superio*/inferio*
    dur*/doare/dor/rezist*/țin/ține mai mult | mai mulți/multe/puțini/puține ani/luni/probleme/complicații/sânge | mai riscant*/periculo*`,
  // not read yet, down to the end
  drug: `${MEDICINES} | anticoagulant*/medicament*/pastil*/tablet*/calmant*/analgezic*/antibiotic*/tratamentul`,
  careFor: "rana/rană/rănii/copci/copcile/pansament*/prima/primele/aceeași | în ziua operației",
  care: `opriți/oprește/opri/întrerupeți/întrerupe/săriți/lăsați/uitați … @drug | nu aveți/ai nevoie … @drug | nu mai … @drug | fără … @drug
    puneți/pune/aplicați/aplică/spălați/spală/frecați/scărpinați/deschideți/scoateți … rana/rană/rănii/copci/copcile/pansament*
    îngenunchea/îngenuncheați/merge/mergeți/conduce/conduceți/dansa/alerga … din/în/de prima/primele/aceeași zi/zile | conduceți/conduce … în ziua operației | faceți/face duș/baie … din/în prima/primele zi/zile`,
  careful: "nu/niciodată/fără opriți/oprește/opri/întrerupeți/întrerupe/săriți/lăsați/uitați/puneți/pune/aplicați/frecați/scărpinați/deschideți/scoateți/conduceți/conduce/alerga",
  personal: "scrieți/introduceți/trimiteți/dați/indicați … numărul/data nhs/nașterii/telefon/de/cont/card* | scrieți/introduceți/trimiteți/dați/indicați … parola/pașaportul/codul | datele/răspunsurile … vândut*/furat*/trimis*/transmis*",
  never: "niciodată/nu/nimeni/nimic/fără/nici",
};
