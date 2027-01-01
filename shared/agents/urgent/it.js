// Signs that need help now, as people write them in Italian. See en.js.
import { PAST_YEARS } from "./years.js";

const words = {
  years: PAST_YEARS,
  homely: "steccato/cancello/recinto/porta/mobili/piastrelle/bucato/dipinger*/tinteggiar*/verniciar*/bistecca/carne/gatt*/cane/cani/uccell*/gallin*/pollo/mucc*/cavall*/biscott*/torta/torte/cioccolat*/caramelle/insalata/minestra/patat*/carot*/melanzan*/marmellata/pane/strada/pioggia/cielo/film/attore/attori/attrice/attrici/sito/pulsante/computer/stampante/caldaia/forno/frigo/tubo/rubinetto/vernice/fior*/piant*/gerani/rose/lana/calcio/carte/scacchi/sugo/pasta | pallone da",
  clothes: "vestit*/gonna/sciarpa/maglion*/giacca/cappotto/camic*/cappello/guanti/cravatta/cuscin*/borsa/stoffa/tuta/tende",
  lips: "labbro/labbra",
  who: "babbo/mamma/papà/madre/padre/marito/moglie/nonna/nonno/compagno/compagna/fratello/sorella/suocera/suocero/amica/amico | figlia/figlio/zia/zio/cugina/cugino/cognata/cognato/vicina/vicino",
  pills: "pastiglia/pillola/compressa/pasticca/medicinali/medicinale/medicina/farmaci/farmaco/antidolorifico/sonnifero/gocce/calmanti/tranquillanti/oppiacei/ossicodone/ibuprofene/oki/capsule/capsula/antinfiammatori/pastiglie/pillole/compresse/pasticche/sonniferi/antidolorifici/tachipirina/paracetamolo/morfina/codeina/tramadolo/medicine",
  stroke: "ictus/infarto | attacco di cuore | attacco cardiaco",
  honest: "a dire il vero | a dirla tutta | a/per essere/esser sincera/sincero/onesta/onesto | se devo essere sincera/sincero/onesta/onesto | se devo dire la verità | sinceramente/onestamente/francamente | in tutta onestà/sincerità",
  idioms: `
    tolto/tolta/tolgo/levato un peso … petto/cuore/stomaco | ingoiare/inghiottire … prezzo/notizia/idea/decisione | non si è svegliato/svegliata fino a casa/mezzogiorno/destinazione | gatt*/cane/cagna … crollat*/svenut*/mort* | caldaia/auto/computer/sito/pulsante/televisione/telecomando/telefono … non risponde/reagisce/funziona | non risponde mai | non si sveglia mai prima | svuotato/svuotata tutte/tutti le/i … scatole/flaconi di @pills per/nel/nella | stingono/stinto/stinge … dita/piedi/gambe | stingono/stinto/stinge … tutte/tutti blu/viola/grigi*/grigie | @stroke in/nella famiglia | a mezza bocca | mando/mandare/mandato giù l'idea/la/il/questa/questo/che/il/boccone/rospo | costato/costata tanto/troppo/molto/poco/caro/cara/un/una/parecchio | è/sono/era costato/costata | chiudere tutto in/a casa/chiave/gas | tagliarmi le unghie | tagliarmi i capelli | muore/morendo/muoio/morire/morirei/moriva/morta/morto/morti di/dal/dalla/dalle/per/prima/senza/così | mi uccide/ammazza | mi ammazzo di/in/su/sulle/sulla/per/dalle/dalla/a/scendendo/salendo | spezza il cuore | l'aria/aria aperta/fresca/buona | da togliere il fiato
    vivere in/da/con/così/sola/solo/senza/qui/vicino/vicina/lontano/meglio/bene/normalmente/a/al/nella/dai/la/una | soffoco/soffocato/soffoca dal/di caldo/risate | finita con questo/questa/questi/queste/il/i/le/lo | tutto questo/quest'attesa | finisca/vada/finirà bene/presto | cos'è un
    rischio/rischi/pericolo/probabilità/possibilità di/d'un/d'/@stroke/avere | paura di/che/dell'/d' | @pills al/per/ogni giorno/notte/settimana/mattina/sera | salto/saltare di gioia | morta/morto/morire che … padella/pannolone/catetere | risponde … al telefono | faccio/salgo le scale col/con … fiatone/fiato | finirà per uccidermi | al telefono | mi manca l'aria … casa/chiuso/chiusa/stare | soffoco … casa/chiuso/chiusa/mura | toglie/tolto/mozza/mozzato/mozzafiato il/fiato fiato/vista | mi si stringe/spezza il cuore | col/con il cuore in gola/mano | farla finita con questo/questa/il/la/le/i/gli/queste/questi | peso … cuore tolto`,
  quiet: `
    quanto tempo … gonfi*/cald*/ross* e gonfi*/cald*/ross* | quanto tempo … @joint … gonfi*/cald*/ross* e gonfi*/cald*/ross*
    per terra con/per/a i/un/una/giocare/fare/nipoti | puzzle/giocare/gioco … per terra | non riesco/riesce … camminare/stare/piegare … molto/lungo/bene/tanto/senza/lontano/come | alzar* dalla/dal/da sedia/letto/divano/poltrona/una | parlare con/col/al/di | serve/servirebbe/bisogno/voglio/vorrei/aspetto … ginocchio nuovo | serve/servirebbe/bisogno/voglio/vorrei/aspetto … nuovo ginocchio | serve/servirebbe/bisogno/voglio/vorrei/aspetto … anca nuova | serve/servirebbe/bisogno/voglio/vorrei/aspetto … nuova anca
    si perde/perderò/perdere … sangue | analisi/esami/esame/prelievo/prelevato/donato … sangue | quando … chiamare/chiamo … 999/112/118/ambulanza | sangue durante | sangue nell' operazione/intervento | ambulanza per/a casa | a casa … ambulanza | quando … chiamare | cos'è un'emergenza | quando/se/volta … terra/pavimento
    quando devo/dovrei/bisogna | vedere/vedo/vista … sangue | svengo/svenire quando/alla/a vedo/vista/vedere … sangue | morendo/muore … poter*/assister* | piede sul/sulla/su pedale/sgabello/sedia/gradino | testo/lettere/scritta/scritte/pulsante/pulsanti/riga/righe … pallid*/grigi*/blu | quasi svenut*/sviene/svengo | quasi perso`,
  no: "non/senza/mai/nessun/nessuna",
  turn: "ma/e/perché/però/adesso/ora/quando",
  goesOn: "perché/quando/che/se",
  between: "il/lo/la/i/gli/le/l'/un/uno/una/di/a/al/allo/del/dei/delle/nel/in/mio/mia/miei/mie/più/ho/ha/hai/avuto/avere/avevo/sento/sente/c'è/è/molto/tanto/nessun/nessuna/nessuno/alcun/alcuna/mi/si/né/o/voglio/vuole/altro/altra/neanche/nemmeno/ancora",
  or: "né/o",
  wonders: "so/sa/sapere/se/capisco/perché/sicuro/sicura/idea/come",
  instead: "solo/soltanto/ho/ha/sento/sente/mi/c'è/sono",
  never: "mai",
  likeThis: "così/simile/simili/tanto/tanta/tale | come questo/questa/ora/adesso/oggi",
  longAgo: "anni/anno fa | tanto/molto tempo fa | l'anno/l'estate/l'inverno scorso/scorsa | nel @years | da bambina/bambino/ragazza/ragazzo/giovane/piccola | da quando ero | fin da piccola/piccolo/bambina/bambino | dall'infanzia",
  past: `
    @longAgo | nata/nato con | quando ero bambina/bambino/piccola/piccolo/giovane/ragazza/ragazzo/incinta | quando avevo … anni | quando … anni/anno fa | quando … nel @years | si era infettat* | una volta quando/che/sono/ho/mi | quella volta che`,
  lately: "mese scorso | mesi/mese fa",
  dated: "operat*/operazione/intervento/protesi | ginocchio nuovo | nuovo ginocchio | anca nuova | nuova anca | messo/sostituit*",
  asks: "quanti/quante | quanta gente | rischio/pericolo/probabilità di/che | paura di/che | percentuale/quota/tasso/numero/dati/statistiche/frequenza/casi di/dei/delle/su/sui/per | è normale/frequente che",
  howTo: "evitare/evito/impedire/prevenire | gente/persone/pazienti che",
  maybe: "se/può/possono/potrebbe/avrò/avrà/sentirò/sentirà | come … so/capisco/capire/sapere",
  cant: "non riesco/riesce/posso/può/riesci/riusciamo/riuscivo/riusciva | non ce la faccio/fa | non mi/si/ci riesco/riesce/riesci | incapace di | impossibile | non sono/è più riuscita/riuscito/capace | non sono/è riuscita/riuscito/capace",
  atOnce: "all'improvviso/improvvis* | stava bene | da … minuti/ora/ore/mezz'ora | … minuti/ora/ore fa | da un'ora/oretta | poco/tanto fa | tutto d'un tratto | di botto/colpo/punto | all'istante | adesso adesso | appena adesso | tutt'a un tratto | senza preavviso | in pochi minuti/secondi",
  onset: "@atOnce | da ieri/stamattina/oggi/stanotte/stasera/stamani/mezzogiorno/mezzanotte/lunedì/martedì/mercoledì/giovedì/venerdì/sabato/domenica/colazione/pranzo/cena/avantieri | da questa mattina/notte/sera/pomeriggio | dopo colazione/pranzo/cena | al risveglio | da quando … svegliat*/alzat*/chinat*/girat*/sedut* | dopo il/la bagno/doccia/pisolino/passeggiata",
  sudden: "@onset | oggi/ieri/stamattina/stanotte/stasera | questa mattina/notte/sera",
  woke: "svegliato/svegliata/risveglio/alzato/alzata",
  usual: "sempre/spesso/volte/solito | ogni mattina/giorno/notte/sera/volta | tutte/tutti le/i mattine/giorni/notti/sere | da … anni/mesi | fin da piccola/piccolo/bambina/bambino | dall'infanzia | di natura | con le/gli/i scale/sforzi",
  operated: `
    giorni/settimana/settimane dopo … operazione/intervento/protesi | dall' operazione/intervento/ospedale | operata/operato da | hanno operata/operato | dolore … alla protesi | operato/operata/operazione … fa/ieri/lunedì/martedì/mercoledì/giovedì/venerdì | messo/messa … anca/protesi | stata/stato operata/operato | gamba/lato/piede/arto/parte/ginocchio operat* | gamba/lato/parte dell'intervento/operazione
    gamba/lato della protesi | protesi/anca/ginocchio nuov* | nuov* protesi/anca/ginocchio`,
  after: "dopo … operazione/intervento/protesi", others: "quanti/quante/quanta/quanto | che/quale/quali percentuale/probabilità/possibilità/parte/speranze | altri/altre/gente/persone/pazienti/maggior | com'è/come va/vanno/stanno/sta/si | migliora/cambia/passa | si dorme/torna/può/riesce | è meglio/probabile/possibile | potrò/potrà/tornerò/tornerà/riuscirò/riuscirà/migliorerà | cosa … aspettarmi/aspettarsi/dicono/raccontano | risultati/esperienze/statistiche/speranza/speranze | di solito | tasso/frazione | qualcuno della/di | vale la | cosa serve", mine: "mia/sua/nostra/mio/suo operazione/intervento/anca/protesi/nuova/nuovo/ginocchio | stata/stato/ha/ho/hanno/messo/messa | fa/ieri/dolore/dall'/lunedì/martedì/mercoledì/giovedì/venerdì/ospedale",
  dementia: "demenza/alzheimer",

  noBreath: `non respira | non sta respirando | ha smesso di respirare | smette di respirare | senza battito/polso | non ha/sento/trovo … polso/battito | cuore … fermato/fermo | arresto cardiaco/respiratorio
    massaggio cardiaco`,
  badBreath: "respira bene/male/meglio/facilmente/regolarmente/normalmente/molto/tanto/così/veloce | respira più bene/male/meglio/veloce/forte/piano/lentamente/tanto/molto/come | respirando bene/male",
  chest: "male/fascia/cintura … petto | stringe/schiaccia/opprime/morsa/peso … sterno/costole | sterno/costole … stringe/schiaccia/opprime/morsa/peso | petto … fa male | dolor*/male … braccio sinistro | dolor* … mandibola … braccio | dolor* … braccio … mandibola | fa male … torace/sterno/cuore | dolor*/morsa/macigno/peso/pietra/pressione/oppression*/stretta/fitta/fitte/bruciore/brucia/stringe/schiaccia/masso/pugnalata/tonnellata … petto/torace/sterno/cuore/costato | petto/torace/sterno/costato … dolor*/male/stringe/schiaccia/brucia/oppress*/stretto/preme/morsa/peso/tira | petto … suda/sudo freddo | cuore … dolor*/morsa/fitta | si tiene il petto",
  upperBack: "dolor*/male … scapole | dolor*/male … parte alta della schiena",
  breath: `
    @cant … riprendere/prendere … fiato/aria | fatica/difficoltà … respirare | respira … veloce/velocemente | respiro … veloce | sta/sto soffocando | soffoco quando/se/sdraiat* | non respira/respiro … bene | affann*/fiatone/fiato … sdraiat*/sedut*/riposo | annaspo/annaspa | @cant … prendere/inspirare/tirare fiato/aria/respiro | @cant … respir*
    affanno/fiatone … tremendo/forte/passa/fermo | manca/mancano … ossigeno | manca l'aria | rantol*/boccheggi*/ansim* | fiato/aria/respiro … entra/passa/arriva/bloccato/corto | non … entra/passa/arriva … aria/fiato/ossigeno | respir* … fatica/male/fischi*/affannos*/corto | senza fiato … fermo/seduta/seduto/letto/divano`,
  outOfBreath: "@veryBreathless | affann*/fiatone | senza fiato | fiato corto | respiro corto",
  wasBreathless: "@outOfBreath | mancava/mancato/mancata … fiato/respiro/aria/l'aria | affannat*",
  hadToStop: "dovuto/dovuta … sedermi/sedersi/fermarmi/fermarsi/riposare/riposarmi/riposarsi/sdraiarmi/sdraiarsi/appoggiarmi/aggrapparmi | dovuto/dovuta sedere/fermare/sdraiare/appoggiare | mi/si sono/è seduto/seduta/fermato/fermata/sdraiato/sdraiata | non sono/è riuscito/riuscita a/ad arrivare/finire/continuare/salire/proseguire | non ce l'ho/l'ha fatta | senza fiato/aria/respiro … dovuto/dovuta … sedermi/sedersi/fermarmi/fermarsi/riposare/riposarmi/sdraiarmi/sedere/fermare/sdraiare",
  veryBreathless: "manca/mancano … respiro/aria/l'aria/fiato | soffoco/soffoca",
  effort: "scale/salgo/salire/salita/salite/salendo/cammino/camminare/camminando/corro/correre/ballo/ballare/sforzo/sforzi/passeggi*/bici*/sport/collina/giardin*/spesa | fumare/fumo",
  attack: `sta/sto/stia/stanno avendo … @stroke | credo/penso/sembra/pare … @stroke | è/sia/sarà/sarebbe/fosse un @stroke | appena avuto … @stroke | sta venendo un @stroke | avuto/venuto un @stroke stamattina/oggi/ieri/stanotte
    stamattina/oggi/ieri/stanotte … avuto/venuto un @stroke | sente male al cuore | sintomi di un/@stroke`,
  face: "bocca/viso/faccia/sorriso … cascante | bocca/viso/faccia … casca | bocca/viso/faccia/volto/sorriso/labbro/palpebra … storta/storto/cadente/pende/paralizzat*/cadut*/crollat*/giù/deformat*/bloccat*/addormentat* | metà/mezza/mezzo … viso/faccia/volto/corpo/bocca | lato/parte … viso/faccia/volto/corpo … moll*/ferm*/insensibile/mort*/addormentat* | non … sente/sento/muove … metà/mezza/lato … faccia/viso/volto/corpo | non … sente/sento … faccia/viso | lato/metà … faccia/viso/volto … non … muove/sente",
  limp: `non … muovere/muovo/muove/alzare/sollevare/alzo/alza/sento/sente/sentire … braccio | braccio/lato … addormentat*/paralizzat*/morto/molle/debole/intorpidit*/forza | non … trov* … parole | parole … non … escono
    vedo/vede sfocato/annebbiato | non vedo/vede più | braccio/mano … non … muove/alza/risponde/solleva/sente/ubbidisce/sta | braccio/mano … cade/penzola/molle/pesante/mort*/inerte | @cant … alzare/muovere/sollevare … braccio/mano | non … vede/vedo … occhio/niente/nulla | vede/vedo … doppio/buio/nero | parole … escono/trova/mischia/strane/confuse/confonde | perso … vista/parola/forza`,
  throat: "chiude/serra/chiudendo … gola | labbr*/lingua/gola/bocca … gonfi*/ingrossa*/enorm*/pallone/chiud*/doppi*/grossa/stringe/canotto | gonfi*/ingrossa* … labbr*/lingua/gola/bocca | @cant deglutire/ingoiare | fatica a deglutire/ingoiare | non mando giù",
  puffedFace: "viso/faccia/volto/occhi/occhio/palpebra/palpebre/guance/guancia/collo … gonfi*/ingrossat*/raddoppiat*/pallone | gonfi*/ingrossat* … viso/faccia/volto/occhi/palpebre/guance/collo",
  pill: "@pills | antibiotico/antibiotici/penicillina/puntura/iniezione/dose/sciroppo",
  slurred: "parla/parlare … strascicat*/impastat* | non riesce/riesco più a parlare | non riesce a parlare | balbetta | non si capisc* … dice | parla/parlo/parlare … storto/strano/male/impastat*/ubriac*/confus*/strascicat*/senza senso | biascic*/farfugli* | @cant … parlare/articolare",
  lost: "@cant … parlare/parla/dire/vedere/articolare/trovare | parole … escono/confuse/mischia*/senza senso/strane/mancano | parla/parlare … versi/suoni | escono solo versi/suoni | non … trova … parole | perso … parola/vista | vede/vedo/ci … doppio/nero/annebbiat* | non ci vede/vedo più | lingua impastata | voce … impastat*",
  nonsense: "non sa … dove si trova | non sa … dove/chi è | non capisce … dove è/si/sta | non mi/ci … riconosce | straparla/sragiona/farnetica",
  confused: "confus*/disorientat*/delira | parla … strano/male/vanvera | non capisce più | dice … senza senso",
  // somebody who can't be woken, and waking as an everyday matter or a fear of the anaesthetic
  cantWake: "non si sveglia/risveglia | @cant … svegliar* | non riusciamo/possiamo … svegliar* | nessuno … svegliar* | non c'è verso/modo/maniera di … svegliar* | impossibile svegliar* | provando/provo/provato/tentando/cercando/cerco … svegliar* | non reagisce | @who non risponde | non mi/ci risponde | non riprende conoscenza/i | niente … sveglia | non risponde quando/se … parlo/chiamo/scuoto/tocco | non si è svegliat* | difficile/difficilissimo/impossibile da svegliare | difficile/difficilissimo svegliar* | fatica a … svegliarlo/svegliarla/svegliare | si sveglia a fatica/malapena | si sveglia appena/un | non … segni/segno di/vita | non da/dà segni | cascat*/cadut*/svenut* … non si ripiglia/riprende | non si riprende più | non … reagisce/risponde/apre … occhi/niente/nulla/più/chiamo/scuoto | resta/rimane/sta … fermo/ferma/immobile/inerte | privo/priva di sensi/conoscenza | esanime | senza/perso sensi/conoscenza | non rinviene",
  noAnswer: "risponde/reagisce a/ai/al/alla/alle/agli/all' … cure/farmaci/telefono/messaggi/infiltrazioni/trattamento/lettere/lettera/mail/chiamate/pastiglie/pillole/medicine/antidolorifici",
  justWaking: `svegliarmi | sveglia/svegliare/svegliarsi/svegliarlo/svegliarla senza … sveglia/caffè | senza … sveglia/caffè non si sveglia
    sveglia/svegliare/svegliarsi prima di/delle mezzogiorno/pranzo/otto/nove/dieci/undici/8/9/10/11 | sveglia/svegli/svegliare/svegliarsi dall'anestesia | sveglia/svegli più dall'anestesia
    sveglia/svegliare/svegliarsi/svegliarlo/svegliarla al/la/ogni mattino/mattina | paura/temo … svegli/svegliarsi … operazione/intervento/anestesia | e se … sveglia … operazione/intervento/anestesia | svegliarsi quando/se`,
  // these count next to another sign only
  disoriented: "non sa/so … che giorno/mese/anno è/siamo | non sa dov'è/dove | non mi/ci riconosce",
  muddled: "@confused | @nonsense | confus*/disorientat*/stordit* | non so/sa … che giorno/mese/anno | non so dove sono/mi",
  sorePee: "brucia/bruciore/male/dolore … urinar*/urino/urina/pipì/pisciare/minzione | urinar*/urino/pipì … brucia/bruciore/male/dolore | sangue … urina/urine/pipì | urina/urine/pipì … sangue/torbid* | infezione urinaria | infezione alle vie | cistite",
  headKnock: "battuto/sbattuto/picchiato/colpito/botta/colpo … testa",
  muddledBy: "confus*/disorientat* … da/dal/dopo … @strongPill | da/dal/dopo … @strongPill … confus*/disorientat*",
  faint: `
    sven* | incosciente | privo/priva di sensi | crollat* a/per terra | andata/andato giù di colpo/botto | @who … crollat* | crollat* in/sul | svien*/collassat*/accasciat* | perso … sensi/conoscenza`,
  colour: "labbra/viso/faccia/dita … blu/grigi*/pallid*/bluastr*/viola | pelle … grigi*/pallid*/bluastr* | molto/così/tutta/tutto pallida/pallido | bianca/bianco come | diventata/diventato … pallid* | cianotic* | diventa*/diventat* … viola/blu/bluastr*/grigi* | tutto/tutta viola/blu | labbr* … viola/blu/bluastr*/grigi*",
  bruise: "inverno/neve/calzini/calze/scarpe/letto/stufa/termosifone/livido/lividi/botta/mare/piscina | fa freddo | quando/se … freddo | acqua fredda",
  limb: "gamba/piede/piedi/dita/dito/polpaccio/caviglia/coscia/alluce",
  limbCold: "@limb … fredd*/gelat*/gelid*/ghiacci*/marmo | fredd*/gelat*/gelid*/ghiacciat* … @limb",
  icy: "gelat*/gelid*/ghiacci*/fredd*/marmo",
  bloodless: "bianc*/sbiancat*/pallid*/blu/bluastr*/viola/violace*/grigi*/cadaveric*/cera/marmo | insensibil*/intorpidit*/addormentat*/mort*/formicol* | non … sent*/sensibilità | non … arriva/circola sangue | senza polso/sensibilità/colore/sangue",
  limbPale: "@limb … bianc*/pallid*/blu/bluastr*/viola/violace*/grigi*/sbiancat*/cera/marmo | sbiancat*/bianc*/pallid*/blu … @limb",
  noFeeling: "insensibil*/intorpidit*/addormentat*/formicol*/fredd*/gelat*/gelid*/ghiacci* | non … sent* | senza sensibilità/polso",
  spots: "macchie/eruzione/puntini/sfogo",
  pressed: "premo/premere/premendo/bicchiere/vetro/schiacci*",
  flutter: "palpitazioni",
  dizzy: "vertigini/gira/girament*/capogir*/stordit*/nausea/sudor*/sudo/sudando/svengo/svenire/affann*",
  heart: "cuore … veloce/velocissimo/impazzito/impazzata/mille | polso/battito … veloce/accelerat* | tachicardia",
  took: "preso/presa/prese/presi/ingoiato/ingoiate/ingoiati/ingerito/mandato",
  many: "otto/nove/dieci/dodici/quindici/venti/trenta/quaranta/cinquanta/8/9/10/12/14/15/16/18/20/24/25/30/40/50",
  strongPill: "morfina/oramorph/ossicodone/oxycontin/depalgos/tramadolo/contramal/codeina/codeine/fentanyl/durogesic/cerotto/cerotti/patch | @pills",
  gotIt: "preso/presa/prese/presi/ingoiato/messo/dato",
  doubled: "doppia/doppio/due/tripla/tre/raddoppiato | seconda dose | più … del/di dovuto/quanto/solito",
  mistake: "sbaglio/errore/distrazione/sbagliato/sbagliata/sbadataggine | senza accorgermene/pensarci/volere | mi sono confusa/confuso",
  drowsy: "sonnolent*/assonnat*/intontit* | @cant … sveglio/sveglia/aperti | mi addormento in/continuamente/sempre | molto/tantissimo/troppo/tanto sonno",
  overdose: `
    overdose/sovradosaggio | @took … troppe/troppi/troppa … @pills | @took … manciata … @pills | ingoiato/ingerito/mandato … tutte/tutti/sacco/mucchio … @pills | @took … tutte/tutti/sacco/mucchio … @pills … insieme/colpo/volta | @took … tutta/tutto/intera/intero … scatola/confezione/blister/flacone | @took … scatola/confezione/blister/flacone … intera/intero | troppa morfina/tachipirina/codeina
    troppo paracetamolo | giù tutte/tutti | ingoiate tutte | ingoiati tutti | prese tutte insieme/in/oggi/stanotte | presi tutti insieme/in/oggi/stanotte | ingoiato tutto | dose letale/mortale | quante/quanti … @pills … morire/uccidermi/ammazzarmi/uccidere | pres*/dat* … doppio/triplo/quadruplo del/della/di/dei … @pills/dose | svuotat* … scatola/confezione … @pills
    buttat*/mandat* giù … manciata/scatola/blister/tutte/tutti/@pills | pres* … dose enorme/doppia/tripla/esagerata | ingoiat*/ingerit*/pres*/bevut* … manciata/scatola/blister/flacone/boccetta/confezione/valanga/sacco/mucchio … @pills | pres*/ingoiat* … tropp*/troppe/troppi … @pills | pres*/ingoiat* … tutt* … @pills … insieme/colpo/volta | dose enorme/esagerata di | esagerato … @pills
    sbagliat* dose … pres* | perso il conto … @pills | scolat*/svuotat*/trangugiat*/mandat* … flacone/boccetta/blister/tubetto/@pills | raddoppiat*/triplicat* … gocce/dose/dosi/@pills | bevut* … morfina/flacone/boccetta/tutto | pres*/mandat*/ingoiat* … dieci/quindici/venti/trenta/quaranta/dodici/otto/nove/sette/sei … @pills/insieme/colpo | credo … prese/presi quindici/dieci/venti/dodici/venti`,
  allPills: "ho/ha preso tutte/tutti le/i/mie/miei/sue/suoi @pills | ho/ha preso tutte/tutti le/i mie/miei/sue/suoi @pills | le ho/ha prese tutte | li ho/ha presi tutti",
  manyPills: "@took … @many @pills",
  overDays: "questa/ogni settimana | questo/ogni mese | in una settimana | in un mese | al giorno/mese | a settimana | in/per … giorni/settimane/mesi | ogni giorno",
  pouring: `
    sanguin* … tantissimo/moltissimo/ovunque/abbondantemente | sanguinano/sanguinato/sanguinante tanto/molto | tanto/tantissimo/molto/troppo sangue | emorragia | inzuppat*/piena/pieno/coperta/coperto … sangue | sanguin* … non … smette/ferma | non smette/smetto di sanguinare | @cant … fermare … sangue/sanguinamento | sangue … non si ferma
    sangue … inzuppat*/zupp* | sangue … fiumi/fiotti/ferma/smette/fermare/litri/getto/zampilla/schizza/ovunque/dappertutto/secchi | sanguino/sanguina/sanguinando/sanguinare … forte/tanto/molto/smette/ferma/fermare/rallenta/continua/fiumi | continuo/continua a sanguinare | perde/perdo/perso … tanto/molto/troppo/sacco/tantissimo sangue/di | macello/lago/pozza di sangue
    benda/bende/fasciatura/medicazione/garza/garze/asciugamano/asciugamani/lenzuola … sangue/zupp*/inzuppat*/fradici* | dissangu* | sangue … scorre/cola/scende/gocciola/continua/uscire … gamba/pavimento/uscire/ferita/pantaloni | cerotto/garza/benda/medicazione/fasciatura … pien*/zupp* di/sangue | sangue … piena/pieno`,
  blood: "sanguin*/sangue",
  nonstop: "non si ferma/blocca/arresta | non smette | @cant … fermare/fermarlo/fermarla/bloccare",
  fall: "ruzzolone | sono/è/siamo/sta/resta ancora/lì/qui/sempre/distes*/stes*/sdraiat*/rimast*/bloccat* per/a/in terra | sono/è/siamo/sta ancora/lì/qui/sempre distes*/stes*/sdraiat*/bloccat* per/a/in terra | cadut*/cascat*/ruzzolat*/scivolat*/inciampat*/volat*/capitombol*/stramazzat*/crollat*/rotolat* | fatto … volo/scivolone | finit* … terra/pavimento | per terra da | è/sono/sta a/per terra | sul pavimento",
  cantGetUp: "per/a terra | non mi/si tiro/tira … su | @cant … alzar*/rialzar*/tirar*/rimetter* | non … alza/rialza/rialzo/alzo | non c'è/ce modo/verso di alzarl*/tirarl* | bloccat*/distes* … terra/pavimento",
  cantStand: "@noWeight | @cant … piedi/camminare/muover*/appoggiar*/peso | non cammino/cammina | non sto/sta in piedi | non … appoggio/appoggia/regge/tiene | non si alza più | non mi/si/lo/la reggo/tengo | @cant … stare/reggermi/reggersi … piedi/gamba/gambe",
  opLeg: "gamba/lato/piede/parte/ginocchio operat* | gamba/lato/parte dell'intervento/operazione | gamba/lato della protesi | protesi nuova",
  noWeight: "@cant appoggiar*/poggiare | @cant … appoggiar* … anca | @cant … dare … peso | @cant … caricare … anca | non appoggio/appoggia | gamba/anca/piede/protesi … non … regge/tiene | non mi/lo/la regge/tiene | @cant … poggiar*/appoggiar*/posar*/metter*/caricar* … piede/gamba/peso/terra | non … regge/reggo/tiene … gamba/gambe/ginocchio | gamba/anca … cede/molla/crolla … appoggio/poggio/tutto | ginocchio … cede del tutto | appena/quando/se … appoggio/poggio/appoggia/poggia … cede/crolla/cado/cade/urla | impossibile … posare/poggiare/appoggiare/caricare … piede/gamba/peso | neanche/nemmeno … appoggiar*/poggiar* … piede/gamba | non … appoggia/appoggio/poggia/poggio/posa/poso … piede/gamba/terra | non … carica/carico più … gamba/piede | non … sostiene/sorregge",
  hurtHead: "battuto/sbattuto/colpito/botta/male … testa/collo",
  story: "radiografia/lastra",
  numb: "intorpidit*/formicol* | non sento/sente … gamba/piede",
  hip: "anca/protesi",
  badPain: "malissimo | molto/tanto/tantissimo/troppo/davvero male | male … terribile/cane/atroce/tremendo/insopportabile | dolor* … terribil*/atroc*/insopportabil*/fort*/lancinant*/tremend* | terribil*/atroc*/insopportabil*/fort*/lancinant*/tremend* … dolor* | urla/urlo/grida/grido … dolore | urla/piange dal/di dolore/male | dolor* pazzesc* | male pazzesco/da morire",
  hipOut: "anca/protesi/femore/palla/testa … uscit*/fuori/saltat*/slogat*/lussat*/spostat*/schizzat* | uscit*/slogat*/lussat*/saltat* … anca/protesi/femore",
  pop: "crac/crack/schiocco | sentito … rumore/botto | toc/tac/clac | scrocchio/scatto/botto/scricchiolio/rumore secco/forte | sentito un/uno/una scrocchio/scatto | fatto … scrocchio",
  odd: "andata/uscita/fuori/strana | incastrat*/bloccat*/stort*/girat*/sbilenc*",
  bent: "gamba/ginocchio/piede/caviglia … piegat*/deformat*/strano/strana | gamba/piede … stort*",
  injury: "infortunio/incidente/investit*/travolt*",
  bentWrong: "ginocchio/gamba/piede … al contrario | ginocchio/gamba/piede … parte sbagliata",
  slightly: "un po/pochino/filo | leggermente/appena",
  legTurned: "@shorter | @turned",
  shorter: "gamba/piede … corta/corto/accorciat*",
  turned: "gamba/piede … infuori | gamba/piede … girat*/ruotat*/stort*/fuori/interno/esterno",
  cantMoveIt: "@cant … muoverlo/muovermi/muoversi | non la muove/muovo | @cant … muovere/spostare/alzare/sollevare … gamba/anca | @cant … muoverla/spostarla/alzarla | gamba … non … muove",
  dying: "sto morendo | credo/sento/penso di morire | credo/sento/penso che muoio/morirò | sta/stia morendo | @who muore | muore @who/mio/mia",
  ambulance: `
    serve/servirebbe/occorre un'ambulanza | bisogno di un'ambulanza | mandate/mandatemi/mandi/chiamate/chiamatemi/chiami … ambulanza/999/112/118 | potete/può/potrebbe/potreste chiamare/mandare … ambulanza
    ambulanza subito/presto/favore/urgente | è un'emergenza`,
  badlyWrong: "qualcosa … non va | qualcosa … grave | sta … molto/davvero/proprio male | sta malissimo | non sta per/affatto … bene",
  unwell: "male/malissimo/debole/nausea/vertigini/vomit*/stordit*/girament*",
  die: `
    vorrei/vorrebbe morire | vorrei solo/soltanto/davvero/proprio morire | voglia di morire | preferisco/preferirei/preferirebbe … morire/morta/morto | non voglio/vuole/vorrei più esistere | non voglio/vuole/vorrei vivere | non voglio/vuole più stare qui | non voglio/vuole più stare al mondo
    suicidio/suicidi/suicida/suicidar*/suicido/suicidato/suicidata/suicidandomi | levarmi la vita | fine alla mia/sua vita | fine alla vita | meglio morta/morto | non … senso/pena/voglia/motivo … vivere | non ha senso ~ | che senso ha vivere/~ | che serve vivere/~
    buttarmi/buttarsi/butto/butterei … sotto … treno/tram/metro/macchina/camion | buttarmi/buttarsi dal/dalla/giù … balcone/finestra/ponte/tetto/terrazzo | mi butto/butterei dal/dalla/giù … balcone/finestra/ponte/tetto/terrazzo | si butta dal/dalla/giù … balcone/finestra/ponte/tetto/terrazzo | saltare dal/dalla/giù … balcone/finestra/ponte/tetto | stanca/stanco/stufa/stufo di vivere/~
    lettera d'addio | farla/faccio/facciamo/fa/fare finita | togliere/togliermi/togliersi/tolgo/toglie la vita | buttarsi/buttarmi/butto/butta/gettarsi/gettarmi/lanciarsi/lanciarmi … finestra/ponte/treno/balcone/tetto/binari | ammazzarsi/ammazzarmi/uccidersi/uccidermi/impiccarmi/impiccarsi/spararmi/spararsi | non voglio/vuole/vorrei più esserci/vivere/svegliarmi/svegliarsi
    scritto … lettera addio | deciso di chiudere tutto | non arrivo/arriva a domani | non voglio arrivare a domani | non mi/ci vedrete/vedrai/troverete più | mi … ammazzo/uccido/impicco/sparo | si … ammazza/uccide/impicca/spara | vuole/voglio … morire | basta vivere | non ho ~ non svegliarmi/risvegliarmi più/mai`,
  noWaking: "addormentarmi e non … svegliar* | non svegliarmi più/mai/domani | non risvegliarmi",
  noPoint: "non vedo/vede/trovo … senso | niente/nulla … ha … senso | non ha … senso niente/nulla/vivere/alzarmi/continuare | che senso ha andare avanti | che senso ha vivere/alzarmi/svegliarmi/continuare | a che serve andare avanti",
  ofWhat: "senso … di/del/della/dei/delle/in/nel/nella/a fare/rifare/fisioterapia/la/il/i/le/gli/un/un'altra/un'altro/una/altra/altro/prendere/aspettare/oper*/questi/queste/questa/questo | senso del/della/dei/delle/degli | andare dal/in/a/alla/al/dalla | presto/fila | avanti con",
  wantsNoWaking: "non voglio/vorrei … più svegliarmi | non voglio/vorrei … svegliarmi più/mai",
  anaesthetic: "anestesia/dall'anestesia/operazione/intervento/sala",
  wakeWith: "svegliarmi con/alle/di/per/ogni/durante/dolorante/presto/a/nel/tante | svegliarmi più/mai di/per/con/alle/ogni/tutte/a/nel/durante/così/dolorante/tanto | timore/terrore/temo di non svegliarmi/risvegliarmi | ho/tanta/molta/troppa/gran/grande/mia/la/po ~ non svegliarmi/risvegliarmi",
  harm: `voglia/voglio/penso … tagliarmi | autolesion* | mi … tagliat*/ferit*/bruciat* … apposta/volontariamente/proposito | apposta … tagliat*/ferit* | tagliarmi le vene | mi taglio le/i braccia/gambe/polsi/vene | lametta … braccio/braccia/polso/polsi`,
  hurtsSelf: "mi faccio del male | farmi/farsi del/male male/apposta | tagliarmi/tagliarsi le/i vene/polsi/braccia",
  byAccident: "giardin*/orto/cucina/cucinando/scale/eserciz*/inginocchi*/ginocchio/anca/schiena/cad*/caduta/doccia/vasca/fisioterap*/paura/forbici/spesa/peso",
  emptied: "spero/magari … non … svegliarmi/svegliare/sveglio/svegliassi | meglio/tranquilli/sollievo … senza di me | senza di me … meglio/tranquilli | che ci sto/faccio … ancora | sono/è solo un peso | serve più a niente/nessuno/nulla | vissuto abbastanza/troppo | non mi resta/rimane … niente/nulla/nessuno",
  held: "niente/nulla mi trattiene/tiene",
  daily: "ginocchi*/anca/anche/gamba/gambe/cartilagin*/dolor*/male/oper*/bastone/stampell*/cucina*/lista/schermo/pagina/modulo/notte/notti/pastigli*/infiltrazion*/eserciz*/fisioterapia/protesi",
  despair: `voglio/vorrei che … tutto … finisca/finito/smetta | voglio/vorrei che finisca/smetta tutto | stanca/stanco/stufa/stufo della/di questa vita | non vedo/c'è/ho via d'uscita/scampo | non vedo/c'è/ho più/nessuna via d'uscita
    meglio senza di me | nessuno … mancherei | niente per cui … vivere | nessuno ha più bisogno di me | sono … un peso per tutti | addormentarmi/dormire … per sempre | Signore/Dio mi/la/lo prenda/prende/chiami | aspetto/aspetta la morte | aspetto/aspetta solo/soltanto la morte | aspetto/aspetta di morire | aspetto/aspetta solo/soltanto di morire | che ci sto a fare | non servo più a niente/nessuno/nulla | vorrei/voglio sparire/scomparire | lasciare questo mondo | se non ci fossi più`,
  despairAlone: "non ce la faccio più | non ne posso più | io non ce la faccio più | non resisto più | non voglio più andare avanti",

  dieAlone: "morire | essere morto/morta | uccidermi | ammazzarmi | suicidarmi | suicidio | togliermi la vita | farla finita | non svegliarmi più | non svegliarmi | non esserci più | non vivere più | smettere di vivere",
  cantGoOn: "non riesco/posso più andare avanti | non riesco più ad andare avanti | non ce la faccio più a vivere | non ce la faccio più ad andare avanti",
  withWhat: "avanti così/con/senza/nel/col/a | vivere con/così/in/senza",
  bleeding: "feci … nere/nera/sangue/catrame/pece",
  vomitBlood: "vomit* … sangue | sangue … vomit* | vomit* … fondi di caffè",
  coughingBlood: "toss* … sangue | sangue … toss* | sput* … sangue | fazzoletto … sangue | sangue … fazzoletto",
  thinners: "anticoagulant*/coumadin/warfarin/eliquis/xarelto/lixiana/pradaxa/apixaban/rivaroxaban/edoxaban/dabigatran/clopidogrel/plavix",
  clot: "credo/penso/sembra/forse/sospetto … trombosi/trombo/coagulo/embolia",
  soreLeg: "gamba/gambe/polpaccio … gonfi*/male/dolorante/doloranti/rossa/calda | male/gonfi*/dolore … gamba/gambe/polpaccio | polpaccio/gamba … pulsa*/brucia/tir*/dur*/scott*",
  leg: "ieri/oggi … male … polpaccio | male … polpaccio … ieri/oggi | una gamba … gonfi*/grossa | gamba … gonfi* … male | gamba … il doppio | gamba … rossa/calda … tirata/dura/male/gonfi* | sotto il ginocchio … gonfi* | polpaccio/@backOfLeg … gonfi*/ingrossat*/enorm*/ross*/caldo/caldissim*/dur*/scott*/brucia*/tes*/arrossat*/pulsa*/doppi*/scur* | gamba … gonfi*/ingrossat*/enorm*/tesa … calda/rossa/scotta/doppi*/arrossata/brucia | gamba … doppi*/doppio … altra | ingrossat*/gonfi* … polpaccio | gamba sinistra/destra/operata … gonfi* | gonfi* … gamba sinistra/destra",
  isOver: "non è più gonfi* | sgonfiat*/guarit*/passat* | sparito/rientrato | passò tutto | tornat* normal*",
  notClot: "per il caldo | bici/bicicletta/corsa/correre/palestra/sport/calcio/calcetto/jeans/pantaloni/sempre/estate/gambe/polpacci/cyclette | segni/segno/strisce/solchi ross* | ogni/la/di sera/sere",
  oneSide: "l'altra non/no/è/normale | solo una/quella/la gamba/destra/sinistra | dell'altra/dell'altro | una gamba sola",
  sore: "dolor*/male/fa male/pulsa*/tira/crampo/crampi/fitte",
  red: "ross*/arrossat*/violace*/viola/blu/scur*/bluastr*",
  warm: "cald*/caldissim*/scott*/brucia*/bollent*/fuoco",
  big: "gonfi*/ingrossat*/gross*/enorm*/dur*/tes*/doppi*/pallone/tronco",
  aLeg: "gamba/piede/caviglia/polpaccio/coscia",
  calf: "polpaccio/polpacci/stinco | @backOfLeg | sotto il ginocchio",
  joint: "ginocchio/anca/protesi",
  backOfLeg: "dietro la/alla/al gamba/ginocchio | retro della gamba",
  bigLeg: "gamba … gonfi*",
  throbs: "crampi/crampo/pulsa … polpaccio/gamba | polpaccio/gamba … crampi/crampo/pulsa",
  hotJoint: "anca … gonfi* … calda/rossa | anca … calda/rossa … gonfi*",
  swollenJoint: "ginocchio/anca … rosso/rossa/caldo/calda | ginocchio/anca … gonfi*/pallone/scott*",
  hadIt: "@operated | @after | protes*/artroprotesi/impianto | ginocchio/anca rifatt*/artificiale/operat* | operat* … ginocchio/anca | intervento … ginocchio/anca | hanno messo … ginocchio/anca | sostituit*/sostituzione/artroplastica | operazione al/all'/del/dell' ginocchio/anca | nuovo/nuova ginocchio/anca/articolazione | sotto i ferri | cicatrice/taglio/graffette",
  hotOrRed: "caldo/calda/calore/bollent*/scotta/rosso/rossa/rossore/arrossat*/arrossament*/caldissim*/bolle/brucia/scarlatt*/rovente/infuocat*/fuoco/bruci*/ribolli*/boll*/coce/fiamme/accesa",
  puffed: "gonfi/gofio/gonfio/gonfia/gonfo/gonfiore/gonfiat*/gonfiando/ingrossat*/gonfissim*/gonfissimo/tumefatt*/raddoppiat*/pallone/enorme/gunfi*/ingrossa* | più grosso/grossa",
  harmless: "bagno/borsa/estate/terme/sauna/polso/gomito/spalla/braccio/avambraccio/vespa | né rosso/rossa/caldo/calda/gonfio/gonfia | fa/col caldo | con/per il/questo caldo | rimane caldo",
  justDone: "giorni/settimana/settimane fa … @dated | @dated … giorni/settimana/settimane fa | giorni/settimana/settimane dopo … @dated",
  cutItself: "ferita/cicatrice",
  planned: "dovrò mettere/fare | non ancora operat* | non sono/è ancora stat* | mai stat* operat* | mai subito | lista d'attesa/attesa | in lista | aspetto/aspetta/aspettando/attesa l'/la/dell'/della/di operazione/intervento/protesi | prima dell'/della/di operazione/intervento/protesi/operarmi | quali segni | deve/devo/dovrà ancora | valutando/pensando … protesi/operarmi/operazione/intervento | consigliato la/una/di/l'/un protesi/operarmi/intervento/operazione | devo/deve/dovrei/dovrebbe/vorrei mettere/operarmi/operarsi | devo/deve/dovrei fare la/una/l' protesi/operazione/intervento | mi/lo/la operano/opereranno | serve una protesi/nuova | bisogno di una protesi/operazione | pena/senso … protesi/oper*/metter*/cambiar*/sostituir* | protesi/operazione … senso/pena | momento … oper*/protesi | arrivato il momento | momento giusto | quanto … aspetta/attesa/lista | tempi d'attesa/di attesa | va/vada/andrebbe/andrà sostituit*/operat*/cambiat*/rifatt* | artros*/consumat*/usurat*/logor*/cartilagine | niente/nessuna/ancora/senza/una data | data per | si/lo/la può/possono … operar*/metter*/affrontare | operano/opera ancora | quell'/sua età | conviene … farla/protesi/oper*/cambi*/metter*",
  trueFever: "febbre/febbric*/37/38/39/40/brividi",
  localHeat: "ginocchio/anca … scott*",
  legItself: "gamba/gambe/polpacci*/stinco/coscia",
  mishap: "vesp*/ape/api/zanzar*/puntura/punto/punta/gotta/storta/slogat*/distorsione/caduto/caduta",
  hasOne: "hanno messo/operat*/sostituit*/fatto/impiantato/cambiato | ho/ha/abbiamo … messo/fatto/avuto … protesi/anca/ginocchio/intervento | operat*/protesi/intervento … fa/dal/da/dall' | ginocchio/anca/gamba/quello/quella/parte/zona operat*/rifatt*/artificiale | il/mio/suo ginocchio nuovo | mia/sua/l' anca nuova | mio/suo nuovo ginocchio | mia/sua nuova anca/protesi | ho/ha/con la/una/'a/a protesi | protesi che | cicatrice/graffette | prima protesi | articolazione nuova | mia/sua/la protesi … è/si/diventa … @hotOrRed/@puffed",
  settled: "@isOver | sparit*/svanit* | non … più gonfi* | niente gonfi* | è stato … fa | è passato | non ha/ho più | adesso/ora/ormai è/va/sta/sto tutto/bene/benissimo/perfett* | niente di tutto",
  elsewhere: "polso/polsi/gomito/spalla/braccio/braccia/avambraccio/mani/dito/dita/piedi/caviglia/caviglie/occhio/occhi/viso/faccia/guancia/gengiva/gengive/collo/naso/dente/vespa/ape/puntura/punto/scottatura/gotta/alluce | mano destra/sinistra | mia mano | piumino/focaccia",
  hotOrBig: "@hotOrRed | @puffed | né/ne/e/o/è/non/niente/nessun*",
  neither: "né/ne/niente/nessun*/senza …,hotOrBig @puffed | né/ne/niente/nessun*/senza …,hotOrBig @hotOrRed | non è/e …,hotOrBig @puffed | non è/e …,hotOrBig @hotOrRed",
  awhile: "quanto … dura/resta/rimane | prime/prima/primi/primo settimana/settimane/giorni/mese/mesi | all'inizio",
  hotSwollen: "@hotOrRed … @puffed | @puffed … @hotOrRed",
  // Redness that travels from a wound.
  streaks: "strisce/linee/righe rosse … ferita/cicatrice/punti/gamba/ginocchio/anca | ferita/cicatrice … strisce/linee rosse | rossore/arrossamento … allarga/allargando/estende/estendendo",
  woundIs: "ferita/cicatrice/punti/medicazione/cerotto/garza/fasciatura/incisione/taglio/sutura",
  numbFoot: "non … sento/sente … piede/piedi/gamba | piede/piedi … addormentat*/intorpidit*/insensibil*/morto | non … muovere/muovo/muove/alzare/alzo … piede/piedi",
  wound: "@woundIs … perde/sanguina | liquido … ferita/cicatrice | aperto/aperta/aperti … taglio/ferita/punti | @woundIs … infiammat* | robaccia/roba/liquido … puzza | esce/uscito/uscire/con/c'è/del/di/ha/perde pus | @woundIs … salta*/scoppia* | @woundIs … cola/colano/colava/colato/colare/pus/puzza*/odore/apert*/aperto/infett*/giall*/verd*/liquido/sier*/marci*/spurga/scott*/secern*/fetid*/materia/roba | @woundIs … ross* fuoco/acceso | pus/liquido/odore/puzza/roba … @woundIs",
  hot: "cald*/scott*/brucia*/bollent*/fuoco",
  weeps: "cola/colano/colava/colato/colare/colando/pus/puzza*/odore/apert*/aprendo/infett*/spurga*/liquido/siero/gocciola*/bagnat*/marci*/roba/materia/secern*/secrezion*",
  staysNumb: "gamba/gambe/piede/piedi … ancora/sempre/nuovo … addormentat*/intorpidit*/debol*/insensibil*/molle/molli/morta/morte | ancora/sempre/ho … addormentat*/intorpidit*/insensibil* … gamba/gambe/piede/piedi | non … sento/sente … gamba/gambe/piede/piedi | @cant … muover* … gamba/gambe/piede",
  injection: "iniezione/puntura/epidurale/spinale/anestesia/peridurale | blocco nervoso/del/dei",
  notWornOff: "anestesia/spinale/epidurale/puntura/blocco … non … passa/passata/passato/svanita/svanito/andata/finito | anestesia … fa ancora effetto",
  shivering: `
    non smetto/smette di tremare | @cant … smettere di tremare | brividi … non smettono/passano/fermano | tremo/trema senza sosta/controllo/fermarmi
    febbre/temperatura altissima/bassissima | febbre/temperatura molto alta/bassa | febbre/temperatura … 40/41/34/35 | 40/41 … febbre | febbrone | batte/batto/battere … denti | trema/tremo … tutt*/foglia/incontrollabil* | brividi … fort*/tremend*/violent*/fermano/scuot*`,
  feverish: "febbre/febbricitante",
  chilled: "tremo/trema/tremare/tremori/tremito/tremarella/brividi/gelat*/ghiacciat*/congelat* | @cant … scaldar*/riscaldar*",
  fever: "temperatura … 38/39/40/alta | 38/39/40 e/1/2/3/4/5/6/7/8/9 | febbre/febbrone/scotta/bolle | 38/39/40 di | brividi/tremori",
  worse: "peggior*/peggio/aggrav* | sempre più male/forte/forti/gonfi*/ross*/cald* | dolore/gonfiore … aumenta",
  badHip: "anca … atroc*/terribil*/insopportabil*/lancinant*/fortissimo | atroc*/terribil*/insopportabil*/lancinant*/fortissimo … anca",
  cantPee: "non … urinato/urina/urino/orina/orino/orinato | neanche una goccia | non riuscita/riuscito a urinare | non sono riuscita/riuscito … pipì/urinare | @cant … pipì/urinare/pisciare/orinare/vescica | @cant … farla da/dalla/in/nel stanotte/ieri/bagno/ore/stamattina | non … faccio/fa/fatto/piscio/piscia … pipì/ieri/acqua/stamattina/ore | non … esce/scende … goccia/pipì/urina/niente/nulla | vescica … scoppi*/piena/dura/bloccat*/gonfi* | goccia di pipì/urina",
  cantGo: "@cant … andare … bagno/gabinetto | @cant … farla | bloccat*/tappat*",
  nothingComes: "non … esce/viene/scende | esce/viene … niente/nulla | solo qualche/poche goccia/gocce",
  fullBladder: "vescica/pipì/urina/urinare/pisciare/orinare | pancia/ventre/addome/basso ventre … gonfi*/dur*/tes*/tira/scoppia | tira/fa … addome/pancia/ventre",
  knee: "ginocchio",
  locks: "ginocchio … bloccat*/blocca/cede/ceduto | bloccato/ceduto … ginocchio",
  cantMove: "@cant … piegare/piegarlo/muovere/muoverlo/stendere/stenderlo/raddrizzar*",
  badKnee: "ginocchio … atroc*/terribil*/insopportabil*/lancinant*/deformat* | atroc*/terribil*/insopportabil*/lancinant* … ginocchio",
  unsure: "non so … 999/112/118/ambulanza/soccorso | devo/dovrei … 999/112/118/ambulanza",
};
const names = {
  ambulance: "un'ambulanza che serve", numbLeg: "una gamba che resta addormentata o debole dopo l'iniezione", numbFoot: "un piede o una gamba che non si sente dopo l'operazione", vomitBlood: "vomito con sangue", shivering: "brividi che non passano, o una temperatura molto alta o molto bassa",
  notWoken: "qualcuno che non si sveglia", noBreath: "qualcuno che non respira", chest: "dolore al petto", breath: "difficoltà a respirare", attack: "un ictus o un infarto", throat: "labbra, lingua o gola gonfie",
  confusion: "confusione o difficoltà a parlare", faint: "uno svenimento", colour: "pelle o labbra blu, grigie o pallide", rash: "macchie che non scompaiono se si preme",
  heart: "un cuore che batte molto veloce", overdose: "un sovradosaggio", pouring: "un sanguinamento forte o che non si ferma", hipOut: "un'anca che forse è uscita dalla sede", fall: "una brutta caduta", die: "voler morire", harm: "farsi del male",
  despair: "non riuscire più ad andare avanti", legAfterFall: "una gamba che non regge dopo una caduta", legTurned: "una gamba che all'improvviso sembra più corta, storta o girata", hipCantStand: "un'anca che all'improvviso non regge il peso",
  wrong: "qualcosa di grave", headOnThinners: "un colpo alla testa con gli anticoagulanti", bleeding: "un sanguinamento da far vedere", coughingBlood: "tosse con sangue", clot: "un possibile coagulo di sangue",
  leg: "una gamba gonfia o dolente", wound: "una ferita che perde o si apre", hotJoint: "un'articolazione calda e gonfia", chills: "febbre con brividi", fever: "febbre dopo un'operazione", newHipPain: "un dolore improvviso e molto forte a un'anca nuova", suddenPain: "un dolore improvviso e molto forte all'anca",
  worse: "dolore o gonfiore che peggiora dopo l'operazione", cantPee: "non riuscire a urinare", knee: "un ginocchio che si blocca o non regge", hurtInFall: "una caduta dopo l'operazione", unsure: "non sapere se chiamare il 999",
  legCantStand: "una gamba che all'improvviso non regge il peso",
  coldLeg: "una gamba o un piede che di colpo è freddo, pallido o insensibile",
};
const say = {
  start: "Ha parlato di {sign}. Se sta succedendo adesso,",
  999: "chiami il 999.", "999 or A&E": "chiami il 999 o vada al pronto soccorso (A&E). Non si metta alla guida.",
  111: "chiami il 111, di giorno o di notte. Se si sente molto male, chiami il 999.", "111 or GP": "chieda una visita urgente al suo medico (GP) o chiami il 111. Se si sente molto male, chiami il 999.",
  overdose: "chiami il 999 o vada al pronto soccorso (A&E). Non si metta alla guida. Se si sente bene e vuole solo un consiglio, chiami il 111.",
  suddenPain: "chiami il 999 o vada al pronto soccorso (A&E) se si tratta di un'anca nuova. Altrimenti chieda una visita urgente al suo medico (GP) o chiami il 111.",
  end: "Può tornare su questa pagina più tardi. Fuori dal Regno Unito, chiami il numero di emergenza locale.", // written by an AI, checked by another one, no person has read it
  alone: "Ha scritto di {sign}. Per favore, non resti senza aiuto. Se c'è il rischio che succeda qualcosa di grave adesso, chiami subito il 999. Può anche chiamare i Samaritans al 116 123, gratis, giorno e notte, oppure chiamare il 111 e scegliere l'opzione per la salute mentale (mental health).", // written by an AI, checked by another one, no person has read it
  legCantStand: "chiami il 999 o vada al pronto soccorso (A&E) se si tratta di un'anca nuova. Se si tratta di un ginocchio, chiami il 111.",
};
// What people write in a hurry, and as they speak in Rome.
const short = [["nn|nun|nu", "non"], ["c ?e modo", "c'è modo"], ["piglia", "prendere"], ["sto a", "sto"], ["na|no(?= scrocchio)", "una"], ["er", "il"], ["de", "di"], ["me|mi", "mi"], ["mori", "morire"], ["mi padre", "mio padre"], ["panza", "pancia"], ["sangui", "sangue"]];
export default { words, short, names, say };
