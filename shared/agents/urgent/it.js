// Signs that need help now, as people write them in Italian. See en.js.
const words = {
  who: "mamma/papà/madre/padre/marito/moglie/nonna/nonno/compagno/compagna/fratello/sorella/suocera/suocero/amica/amico",
  pills: "pastiglie/pillole/compresse/pasticche/sonniferi/antidolorifici/tachipirina/paracetamolo/morfina/codeina/tramadolo/medicine",
  quiet: `tagliarmi le unghie | tagliarmi i capelli | muoio/morire/morirei di/dal/dalla | mi uccide/ammazza | spezza il cuore | l'aria/aria aperta/fresca/buona | vivere in/da/con/così/sola/solo/senza/qui
    non riesco/riesce … camminare/stare/piegare … molto/lungo/bene/tanto/senza/lontano/come | alzar* dalla/dal/da sedia/letto/divano/poltrona/una | parlare con/col/al/di | andare avanti così/con
    respirare/fiato/respiro … scale/salgo/salita | scale/salgo/salita … respir*/fiato | tutto questo/quest'attesa | risponde/reagisce … cure/farmaci/telefono/messaggi/infiltrazioni/trattamento
    si perde/perderò/perdere … sangue | analisi/esami/esame/prelievo/prelevato/donato … sangue | quando … chiamare/chiamo … 999/112/118/ambulanza | meglio morta/morto che | preferisco/preferirei morire che | piuttosto morta/morto che | sangue durante | sangue nell' operazione/intervento`,
  no: "non/senza/mai/nessun/nessuna",
  turn: "ma/e/perché/però/adesso/ora/quando",
  past: `anni/mesi/anno fa | l'anno/mese/l'estate/l'inverno scorso/scorsa | nel 19*/20* | da bambina/bambino/ragazza/ragazzo/giovane/piccola | nata/nato con
    quando ero bambina/bambino/piccola/piccolo/giovane/ragazza/ragazzo/incinta | quando avevo … anni | quando … anni/mesi/anno fa | quando … nel 19*/20*`,
  asks: "quanti/quante | rischio/pericolo/probabilità di/che | paura di/che | evitare/impedire/prevenire | gente/persone/pazienti che",
  maybe: "se/può/possono/potrebbe | come … so/capisco/capire/sapere",
  cant: "non riesco/riesce/posso/può",
  atOnce: "all'improvviso/improvvis* | di colpo | stava bene | poco fa",
  sudden: "@atOnce | da ieri/stamattina/oggi/stanotte | oggi/ieri/stamattina/stanotte/stasera | questa mattina/notte/sera",
  woke: "svegliato/svegliata/risveglio/alzato/alzata",
  usual: "sempre/spesso/volte/solito | ogni mattina/giorno/notte/sera/volta | tutte/tutti le/i mattine/giorni/notti/sere | da … anni/mesi",
  operated: `dall' operazione/intervento/ospedale | operata/operato da | dolore … alla protesi | operato/operata/operazione … fa/ieri/lunedì/martedì/mercoledì/giovedì/venerdì | mia/sua/la nuova anca/protesi | l'anca nuova
    mio/suo nuovo ginocchio | ginocchio nuovo | stata/stato operata/operato`,
  after: "dopo … operazione/intervento/protesi",
  dementia: "demenza/alzheimer",

  noBreath: `non respira | non sta respirando | ha smesso di respirare | smette di respirare | senza battito/polso | non ha/sento/trovo … polso/battito | cuore … fermato/fermo | arresto cardiaco/respiratorio
    massaggio cardiaco`,
  badBreath: "respira bene/male/meglio/facilmente/regolarmente/normalmente/molto/tanto/così/veloce | respira più bene/male/meglio/veloce/forte/piano/lentamente/tanto/molto/come | respirando bene/male",
  chest: "dolor*/male/oppressione/pressione/peso/fitta/fitte/morsa/fascia/stringe/cintura … petto | petto … male/stretto/brucia/oppresso/stringe | stringe/schiaccia/opprime/morsa/peso … sterno/costole | sterno/costole … stringe/schiaccia/opprime/morsa/peso",
  upperBack: "dolor*/male … scapole | dolor*/male … parte alta della schiena",
  breath: `@cant … respirare/fiato | manca … respiro/aria/l'aria/fiato | fatica/difficoltà … respirare | respira … veloce/velocemente/fatica | respiro … veloce/affannoso | soffoc* | non respira/respiro … bene | respira/respiro male
    affann*/fiatone/fiato … sdraiat*/sedut*/riposo | boccheggi*/annaspo/annaspa`,
  outOfBreath: "affann*/fiatone | senza fiato",
  attack: `sta/sto/stia/stanno avendo … ictus/infarto | credo/penso/sembra/sa … ictus/infarto | è un ictus/infarto | appena avuto … ictus/infarto | avuto/venuto un ictus/infarto stamattina/oggi/ieri/stanotte
    stamattina/oggi/ieri/stanotte … avuto/venuto un ictus/infarto | sente male al cuore`,
  face: "bocca/viso/faccia/sorriso … storta/storto/cadente/paralizzat*/cascante | bocca/viso/faccia … pende/casca",
  limp: `non … muovere/muovo/muove/alzare/sollevare/alzo/alza/sento/sente/sentire … braccio | braccio/lato … addormentat*/paralizzat*/morto/molle/debole/intorpidit*/forza | non … trov* … parole | parole … non … escono
    vedo/vede doppio/sfocato/annebbiato | non vedo/vede più/niente/nulla`,
  throat: "labbra/labbro/lingua/gola/bocca … gonfi*/chiude/chiudendo | gonfi* … labbra/lingua/gola | chiude/serra/chiudendo … gola",
  slurred: "biascica | parla/parlare … strascicat*/impastat* | non riesce/riesco più a parlare | non riesce a parlare | farfugli*/balbetta | non si capisc* … dice",
  nonsense: "non sa … dove si trova | non sa … dove/chi è | non capisce … dove è/si/sta | non mi/ci … riconosce | straparla/sragiona/farnetica",
  confused: "confus*/disorientat*/delira | parla … strano/male/vanvera | non capisce più | dice … senza senso",
  faint: `sven*/sviene | perso i sensi | perso conoscenza | incosciente | privo/priva di sensi | non si sveglia/risveglia | @cant … svegliar* | non apre gli occhi | collassat* | crollat* a/per terra
    @who non risponde/reagisce | non risponde/reagisce più | non mi risponde | andata/andato giù di colpo/botto | accasciat*`,
  colour: "labbra/viso/faccia/dita … blu/grigi*/pallid*/bluastr*/viola | pelle … grigi*/pallid*/bluastr* | molto/così/tutta/tutto pallida/pallido | bianca/bianco come | diventata/diventato … grigi*/pallid*/blu/bluastr* | cianotic*",
  spots: "macchie/eruzione/puntini/sfogo",
  pressed: "premo/premere/premendo/bicchiere/vetro/schiacci*",
  heart: "cuore … veloce/velocissimo/impazzito/mille | polso/battito … veloce/accelerat* | tachicardia",
  overdose: `overdose/sovradosaggio | preso/presa/prese/ingoiato/ingerito/mandato … troppe/tutte/manciata/sacco/mucchio … @pills | preso/ingoiato/ingerito … troppi/tutti … sonniferi/antidolorifici
    preso/ingoiato/ingerito … scatola/confezione/blister/flacone … intera/intero/@pills | troppa morfina/tachipirina | troppo paracetamolo | preso/ingoiato … dieci/dodici/quindici/venti/trenta/10/12/15/20/30/40 @pills | giù tutte/tutti | ingoiate/prese tutte | ingoiati/presi tutti | ingoiato tutto`,
  pouring: `sanguin* … tantissimo/moltissimo/ovunque/abbondantemente | sanguin* tanto/molto | sangue dappertutto/ovunque | tanto/tantissimo/molto/troppo sangue | sangue … fiotti/schizza/zampilla | emorragia
    pozza/lago di sangue | inzuppat*/piena/pieno/coperta/coperto … sangue`,
  blood: "sanguin*/sangue",
  nonstop: "non si ferma/blocca/arresta | non smette | @cant … fermare/fermarlo/fermarla/bloccare",
  heavily: "molto/tanto/tantissimo/parecchio/ovunque",
  fall: "caduta/caduto/cascata/cascato/scivolata/scivolato/inciampata/inciampato | @who è per/a terra | capitombolo/ruzzolone/ruzzolat*",
  cantGetUp: "@cant … alzar*/rialzar* | non si alza | per/a terra | non mi/si tiro/tira … su | @cant … tirarmi su",
  cantStand: "@cant … piedi/camminare/appoggiar*/muover*/peso | non cammino/cammina | non sto/sta in piedi | non … appoggio/appoggia | non … regge/tiene",
  hurtHead: "battuto/sbattuto/colpito/botta/male … testa/collo",
  story: "rotto/rotta/frattura*/radiografia/lastra/artrosi",
  numb: "intorpidit*/formicol* | non sento/sente … gamba/piede",
  hip: "anca/protesi",
  hipOut: "anca/protesi … lussat*/slogat* | anca/protesi … uscita/fuori … sede/posto/articolazione | uscita/lussata/slogata la/l' anca/protesi | anca/protesi è uscita/saltata/schizzata",
  pop: "crac/crack/schiocco | sentito … rumore/botto | toc/tac/clac",
  odd: "andata/uscita/fuori/strana",
  bentWrong: "ginocchio/gamba/piede … al contrario | ginocchio/gamba/piede … parte sbagliata",
  legTurned: "@shorter | @turned",
  shorter: "gamba/piede … corta/corto/accorciat*",
  turned: "gamba/piede … girata/girato/storta/storto/ruotat*/fuori/infuori",
  cantMoveIt: "@cant … muoverla/muoverlo/muovermi/muoversi | @cant muovere … gamba/anca | non la muove/muovo",
  wrong: "qualcosa … non va | qualcosa … grave | sta … molto/davvero/proprio male | sta malissimo | non sta per/affatto … bene",
  unwell: "male/malissimo/debole/nausea/vertigini/vomit*/stordit*/girament*",
  die: `voglio/vuole/vorrei … morire | farla/fare finita | non voglio/vuole più vivere/svegliarmi/svegliarsi | suicid* | togliermi/togliersi la vita | meglio morta/morto | non … senso/pena/voglia/motivo … vivere
    voglio/vuole/vorrei/penso/pensando/pensato … ammazzarmi/uccidermi/ammazzarsi/uccidersi | buttarmi giù/sotto/dal/dalla | impiccarmi | stanca/stanco/stufa/stufo di vivere | butta/buttare/buttarsi/butto … balcone/finestra/ponte/tetto/treno | ~ vivere/continuare | ~ ~`,
  harm: `farmi/farsi del male | voglia/voglio/penso … tagliarmi | autolesion* | tagliat*/ferit*/bruciat* … apposta/volontariamente/proposito | apposta … tagliat*/ferit* | mi faccio del male | tagliarmi le vene
    mi taglio le/i braccia/gambe/polsi/vene`,
  despair: `voglio/vorrei che … tutto … finisca/finito/smetta | voglio/vorrei che finisca/smetta tutto | stanca/stanco/stufa/stufo della/di questa vita | non vedo/c'è/ho … via d'uscita | non vedo/c'è/ho … uscita/scampo
    meglio senza di me | nessuno … mancherei | niente per cui … vivere | non riesco più … andare avanti | non ce la faccio più … vivere/andare`,
  despairAlone: "non ce la faccio più | non ne posso più | io non ce la faccio più | non resisto più | non voglio più andare avanti",

  bleeding: "feci … nere/nera/sangue | sanguin* … non … smette/ferma | non smette/smetto di sanguinare | @cant … fermare … sangue/emorragia/sanguinamento | sangue … non si ferma | vomit* … sangue | sangue … vomit*",
  coughingBlood: "toss* … sangue | sangue … toss* | sput* … sangue",
  thinners: "anticoagulant*/coumadin/warfarin/eliquis/xarelto/lixiana/pradaxa/apixaban/rivaroxaban/edoxaban/dabigatran/clopidogrel/plavix",
  clot: "credo/penso/sembra/forse/sospetto … trombosi/trombo/coagulo/embolia",
  leg: "polpaccio … gonfi*/rosso/caldo/duro | ieri/oggi … male … polpaccio | male … polpaccio … ieri/oggi | una gamba … gonfi*/grossa | gamba … gonfi* … male/rossa/calda | gamba … il doppio | gamba … rossa/calda … tirata/dura/male/gonfi*",
  throbs: "crampi/crampo/pulsa … polpaccio/gamba | polpaccio/gamba … crampi/crampo/pulsa",
  hotJoint: "anca … gonfi* … calda/rossa | anca … calda/rossa … gonfi*",
  swollenJoint: "ginocchio/anca … gonfi*/rosso/rossa/caldo/calda",
  woundIs: "ferita/cicatrice/punti/medicazione/cerotto/garza/fasciatura",
  wound: "@woundIs … perde/spurga/pus/apert*/sanguina/puzza/infett*/liquido/gialla | liquido … ferita/cicatrice | aperto/aperta/aperti … taglio/ferita/punti | esce pus | @woundIs … infiammat*/scotta | robaccia/roba/liquido … puzza",
  fever: "febbre/brividi | temperatura … 38/39/40/alta | 38/39/40 e/1/2/3/4/5/6/7/8/9",
  worse: "peggior*/peggio/aggrav* | sempre più male/forte/forti/gonfi*/ross*/cald* | dolore/gonfiore … aumenta",
  badHip: "anca … atroc*/terribil*/insopportabil*/lancinant*/fortissimo | atroc*/terribil*/insopportabil*/lancinant*/fortissimo … anca",
  cantPee: "@cant … urinare/pipì/pisciare | non … urinato/urina/urino/orina/orino/orinato | neanche una goccia | non riuscita/riuscito a urinare | non sono riuscita/riuscito … pipì/urinare",
  knee: "ginocchio",
  locks: "ginocchio … bloccat*/blocca/cede/ceduto | bloccato/ceduto … ginocchio",
  cantMove: "@cant … piegare/piegarlo/muovere/muoverlo/stendere/stenderlo/raddrizzar*",
  badKnee: "ginocchio … atroc*/terribil*/insopportabil*/lancinant*/deformat* | atroc*/terribil*/insopportabil*/lancinant* … ginocchio",
  unsure: "non so … 999/112/118/ambulanza/soccorso | devo/dovrei … 999/112/118/ambulanza",
};
const names = {
  noBreath: "qualcuno che non respira", chest: "dolore al petto", breath: "difficoltà a respirare", attack: "un ictus o un infarto", throat: "labbra, lingua o gola gonfie",
  confusion: "confusione o difficoltà a parlare", faint: "uno svenimento", colour: "pelle o labbra blu, grigie o pallide", rash: "macchie che non scompaiono se si preme",
  heart: "un cuore che batte molto veloce", overdose: "un sovradosaggio", pouring: "una forte perdita di sangue", hipOut: "un'anca che forse è uscita dalla sede", fall: "una brutta caduta", die: "voler morire", harm: "farsi del male",
  despair: "non riuscire più ad andare avanti", legAfterFall: "una gamba che non regge dopo una caduta", legTurned: "una gamba che sembra più corta o girata", hipCantStand: "un'anca che all'improvviso non regge il peso",
  wrong: "qualcosa di grave", headOnThinners: "un colpo alla testa con gli anticoagulanti", bleeding: "un sanguinamento da far vedere", coughingBlood: "tosse con sangue", clot: "un possibile coagulo di sangue",
  leg: "una gamba gonfia o dolente", wound: "una ferita che perde o si apre", hotJoint: "un'articolazione calda e gonfia", fever: "febbre dopo un'operazione", suddenPain: "un dolore improvviso e molto forte all'anca",
  worse: "dolore o gonfiore che peggiora dopo l'operazione", cantPee: "non riuscire a urinare", knee: "un ginocchio che si blocca o non regge", hurtInFall: "una caduta dopo l'operazione", unsure: "non sapere se chiamare il 999",
};
const say = {
  start: "Ha parlato di {sign}. Se sta succedendo adesso,",
  999: "chiami il 999.", "999 or A&E": "chiami il 999 o vada al pronto soccorso (A&E). Non si metta alla guida.",
  111: "chiami il 111, di giorno o di notte. Se si sente molto male, chiami il 999.", "111 or GP": "chieda una visita urgente al suo medico (GP) o chiami il 111. Se si sente molto male, chiami il 999.",
  "111 or A&E": "chiami il 111 o vada al pronto soccorso (A&E). Se si sente molto male, chiami il 999.",
  end: "Questa pagina può aspettare. Fuori dal Regno Unito, chiami il suo numero di emergenza.",
  alone: "Ha scritto di {sign}. Per favore, non resti senza aiuto. Se può succedere qualcosa adesso, chiami subito il 999. Può anche chiamare i Samaritans al 116 123, gratis, giorno e notte, oppure il 111 e scegliere l'opzione per la salute mentale (mental health).",
};
export default { words, names, say };
