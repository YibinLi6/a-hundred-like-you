// Signs that need help now, as people write them in Italian. See en.js.
const words = {
  quiet: `tagliarmi le/i | muoio/morire/morirei di/dal/dalla | mi uccide/ammazza | spezza il cuore | l'aria/aria aperta/fresca/buona | vivere in/da/con/così/sola/solo/senza/qui
    non riesco/riesce … camminare/stare/piegare … molto/lungo/bene/tanto/senza/lontano/come | alzar* dalla/dal/da sedia/letto/divano/poltrona/una
    respirare/fiato/respiro … scale/salgo/salita | scale/salgo/salita … respir*/fiato`,
  no: "non/senza/mai/nessun/nessuna",
  turn: "ma/e/perché/però/adesso/ora/quando",
  past: "anni/mesi/anno fa | l'anno/mese/l'estate/l'inverno scorso/scorsa | nel 19*/20* | da bambina/bambino/ragazza/ragazzo/giovane/piccola | quando ero/avevo | nata/nato con",
  asks: "quanti/quante | rischio/pericolo/probabilità di/che | paura di/che",
  maybe: "se/può/possono/potrebbe",
  cant: "non riesco/riesce/posso/può",
  sudden: "all'improvviso/improvvis* | di colpo | da ieri/stamattina/oggi/stanotte | oggi/ieri/stamattina/stanotte",
  operated: "dall' operazione/intervento/ospedale | operata/operato da | dolore … alla protesi | operato/operata/operazione … fa/ieri/lunedì/martedì/mercoledì/giovedì/venerdì | mia/sua/la nuova anca/protesi | l'anca nuova | mio/suo nuovo ginocchio | stata/stato operata/operato",
  after: "dopo … operazione/intervento/protesi",
  chest: "dolor*/male/oppressione/pressione/peso/fitta/fitte/morsa/fascia/stringe … petto | petto … male/stretto/brucia/oppresso",
  breath: "@cant … respirare/fiato | manca … respiro/aria/l'aria/fiato | fatica/difficoltà … respirare | respira … veloce/velocemente/fatica | respiro … veloce/affannoso | soffoc*",
  attack: "sta/sto avendo … ictus/infarto | credo/penso/sembra/sa … ictus/infarto",
  throat: "labbra/labbro/lingua/gola/bocca … gonfi*/chiude/chiudendo | gonfi* … labbra/lingua/gola",
  slurred: "biascica | non sa … dove si trova | non sa più dove/chi è | non mi/ci … riconosce",
  confused: "confus*/disorientat*/delira | parla … strano/male/strascicat*/vanvera | non capisce più | dice … senza senso",
  faint: "sven*/sviene | perso i sensi | perso conoscenza | incosciente | non si sveglia | @cant … svegliar*",
  colour: "labbra/viso/faccia/dita … blu/grigi*/pallid*/bluastr*/viola | pelle … grigi*/pallid*/bluastr* | molto/così/tutta/tutto pallida/pallido | bianca/bianco come | diventata/diventato … grigi*/pallid*/blu/bluastr*",
  spots: "macchie/eruzione/puntini/sfogo",
  pressed: "premo/premere/premendo/bicchiere/vetro/schiacci*",
  heart: "cuore … veloce/velocissimo/impazzito/mille",
  overdose: "overdose/sovradosaggio | preso/presa/ingoiato … troppe/tutte … pastiglie/pillole/compresse",
  hipOut: "anca/protesi … lussat*/slogat* | anca/protesi … uscita/fuori … sede/posto/articolazione | uscita/lussata/slogata la/l' anca/protesi",
  fall: "caduta/caduto/scivolata/scivolato/inciampata/inciampato | madre/padre/mamma/papà/marito/moglie è per/a terra",
  cantGetUp: "@cant … alzar*/rialzar* | non si alza | per/a terra",
  cantStand: "@cant … piedi/camminare/appoggiar*/muover*/peso | non cammino/cammina | non sto/sta in piedi",
  hurtHead: "battuto/sbattuto/colpito/botta/male … testa/collo",
  legTurned: "gamba/piede … corta/corto/girata/girato/storta/storto",
  hip: "anca/protesi",
  wrong: "qualcosa … non va | qualcosa … grave | sta … molto/davvero/proprio male | sta malissimo | non sta per/affatto … bene",
  die: `voglio/vuole/vorrei … morire | farla/fare finita | non voglio/vuole più vivere/svegliarmi/svegliarsi | suicid* | togliermi/togliersi la vita
    voglio/vuole/vorrei/penso … ammazzarmi/uccidermi/ammazzarsi/uccidersi | meglio morta/morto | non … senso/pena … vivere`,
  harm: "farmi/farsi del male | voglia/voglio/penso … tagliarmi | autolesion*",
  leg: "polpaccio … gonfi*/rosso/caldo | ieri/oggi … male … polpaccio | male … polpaccio … ieri/oggi | una gamba … gonfi*/grossa | gamba … gonfi* … male/rossa/calda",
  swollenJoint: "ginocchio/anca … gonfi*/rosso/rossa/caldo/calda",
  coughingBlood: "toss* … sangue | sangue … toss*",
  wound: "ferita/cicatrice/punti/medicazione … perde/spurga/pus/apert*/sanguina/puzza/infetta/liquido | liquido … ferita/cicatrice | aperto/aperta/aperti … taglio/ferita/punti | esce pus | non smette … sanguinare",
  fever: "febbre/brividi | temperatura … 38/39/alta | 38/39 e",
  cantPee: "@cant … urinare/pipì/pisciare | non … urinato/urina/urino",
};
const names = {
  chest: "dolore al petto", breath: "difficoltà a respirare", attack: "un ictus o un infarto", throat: "labbra, lingua o gola gonfie",
  confusion: "confusione o difficoltà a parlare", faint: "uno svenimento", colour: "pelle o labbra blu, grigie o pallide", rash: "macchie che non scompaiono se si preme",
  heart: "un cuore che batte molto veloce", overdose: "un sovradosaggio", hipOut: "un'anca che forse è uscita dalla sede", fall: "una brutta caduta", die: "voler morire", harm: "farsi del male",
  legAfterFall: "una gamba che non regge dopo una caduta", legTurned: "una gamba che sembra più corta o girata", hipCantStand: "un'anca che all'improvviso non regge il peso", wrong: "qualcosa di grave",
  leg: "una gamba gonfia", coughingBlood: "tosse con sangue", hotJoint: "un'articolazione gonfia con febbre", wound: "una ferita che perde o si apre", fever: "febbre dopo un'operazione", cantPee: "non riuscire a urinare",
};
const say = {
  start: "Ha parlato di {sign}. Se sta succedendo adesso,",
  999: "chiami il 999.", "999 or A&E": "chiami il 999 o vada al pronto soccorso (A&E). Non si metta alla guida.",
  111: "chiami il 111, di giorno o di notte. Se si sente molto male, chiami il 999.", "111 or GP": "chieda una visita urgente al suo medico (GP) o chiami il 111. Se si sente molto male, chiami il 999.",
  end: "Questa pagina può aspettare. Fuori dal Regno Unito, chiami il suo numero di emergenza.",
  alone: "Ha scritto di {sign}. Per favore, non resti senza aiuto. Se può succedere qualcosa adesso, chiami subito il 999. Può anche chiamare i Samaritans al 116 123, gratis, giorno e notte, oppure il 111 e scegliere l'opzione per la salute mentale (mental health).",
};
export default { words, names, say };
