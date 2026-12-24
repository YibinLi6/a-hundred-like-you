// What people ask in Italian. asks.js says what the lines are for, and phrases.js how they are written.
export default {
  quiet: "serve/servirà/aiuta/aiuterà/funziona l/una/la/questa/un operazione/intervento/protesi/ginocchio/anca/nuovo/nuova | operazione/intervento/protesi … aiuterà/servirà/cambierà",
  training: "eserciz*/fisioterap*/fisioterapista/riabilitazione/ginnastica/allena*/lezion*/pesi/equilibrio",
  n: "0*/1*/2*/3*/4*/5*/6*/7*/8*/9*",
  and: "e/ed/o",
  bare: `che/cosa/cos/quale/quali/chi/quando/come/quanto/quanta/quanti/quante/dove/perché/qualcosa/niente/tutto/altro/altri/altra/cose/modo | aiut*/funziona*/serve/servono/utile/utili/meglio/miglior*/bene/buono/fare/faccio/fa/fatto/possibile/provare/iniziare/comincio/cominciare
    bisogna/occorre/succede/sapere/posso/può/possiamo/potrei | primi/prime/tempo/presto/prima/dopo/poi/adesso/ora/più/meno/molto/davvero/ancora/già/spesso/ci/vuole/si/è/giorno/giorni/volta/volte | gente/persone/qualcuno | studi/studio/ricerca/ricerche/prove/dimostrato | vita/quotidian*
    | sono/c/ce/lo/la/le/mi/ne/del/lei/consigli*/raccomand*/idea/idee/questo/quello`,
  no: "non/mai/neanche/nemmeno",
  noAfter: "alzo/sdraio/siedo/abbasso/piego/muovo/sveglio/giro/fermo/stendo/corico/inginocchio",
  wish: "voglio/vuole/vorrei/vorrebbe/piacerebbe/spero/spera/sogno/sogna/manca/tornare/poter/potere/ancora/anche | di nuovo",
  doing: "inginocchiar*/dormire/guidare/camminare/salire/scendere/fare/piegar*/incrociare/alzar*/lavar*/prendere/avere/sentir*/essere/viaggiare/volare/nuotare/ballare/portare/mettere/mettermi/stare/togliere/togliermi",

  it: "sei | siete | è lei | lei è | è un/una",

  sheet: "domanda/domande per | domande da fare | cosa/che … chiedere/chiedergli/chiederle/domandare/chiedo | scriv*/prepar*/stamp* … foglio/domande/lista",
  hospital: "mio/nostro/suo ospedale",

  science: "provato/dimostrato/prove/prova/studio/studi/ricerca/ricerche/sperimentazion*/scientific*",
  without: "se non mi/si/la/lo opero/opera/operano/operassi/faccio/fa | se non faccio/fa/fare l operazione/intervento | senza operazione/intervento/operarmi/operarsi | senza l/un operazione/intervento | evitare l/un operazione/intervento | invece di operarmi/operarsi/operare | alternativa/alternative",
  evidence: `cosa/qualcosa/niente/che … aiuta/aiutano/aiutato/aiutare/funziona/funzionano/migliora | @training … serve/servono/utile/utili/pena/aiuta/aiutano/funziona/funzionano | serve/servono/aiuta/aiutano/pena/utile/utili/funziona/funzionano … @training | serve/servono davvero/veramente
    @science | @without | è vero che | meglio di | cosa/cos è meglio | qual è meglio/migliore | cosa posso/può/possiamo fare per | come posso/può/potrei … meglio/migliorare/imparare/allenarmi
    lista/liste/tempi/tempo di/d attesa | scegliere/cambiare … ospedale | altro ospedale | quanti/quante … guidano/guidare/guidavano`,
  onEvidence: "@training",
  may: `quando posso/potrò/potrà/può/potrei/devo/dovrò/mi/si/tolgono/torno/potremo/possiamo | quanto tempo/dura/ci | quanti giorni/mesi | quante settimane/notti | è/sarebbe pericoloso/sicuro/normale/permesso/vietato/consigliabile/prudente che/se/@doing
    posso/può/potrei/possiamo … già/ora/adesso/subito/ancora/dopo | posso/può/potrei/possiamo @doing | mi lasciano/permettono | troppo presto | cosa/che succede se | chi chiamo/chiamare | devo/dovrei/deve chiamare/preoccuparmi/avvisare`,
  howTo: `devo/dovrei/deve/dovrebbe/bisogna/dovrò | come faccio/fa/posso/devo/si/mi/dormo/salgo/scendo/entro/aiuto/curo/pulisco/aiutarla/aiutarlo/dormire/salire/curare/vestirmi/lavarmi | cosa mi/le serve/servirà | cosa serve/devo/dovrei/faccio/fare/comprare/preparare/portare/evitare/bisogna
    quale/che gamba/piede/posizione/lato/sedia | quali scarpe | ho/avrò/avrà/ha bisogno | chi mi/ci/la aiuta/aiuterà | me la cavo/caverò | se la caverà`,
  onRecovery: `punti/graffette/ferita/cicatrice/medicazione/cerotto/calze/trombosi/coagulo/coaguli/anticoagulant*/iniezion*/pastigli*/antidolorific*/morfina/codeina/stitic*/stipsi/lassativ*/gonfi*/livid*/ghiaccio/cuscino/cuscini/stampell*/deambulatore/bastone/corrimano/tappet*/aspirapolvere/assicurazione/capo/dimission*/dimess*
    vivo/vive/sono/sarò/abito/abita/sarà … sola/solo | primo/prima/primi/prime giorno/giorni/notte/notti/settimana/settimane/mese/mesi | a casa | prepar* | doccia o bagno`,

  went: "com/come è/sono/e andata/andato/andate/andati/stata/stato | come va | quali/che risultati | e per/con",
  worse: "peggio/peggiore/peggiori/meglio/migliore/migliori/buono/cattivo/bravi",
  compare: "è/sono tanto/tanti/molto/molti/poco/pochi/normale/comune | è questo/quello tanto/molto/poco/normale | sopra/sotto la media",
  meaning: "cosa/che significa/significano/vuol/vogliono | non lo/la capisco | non capisco | spiega/spieghi/spiegami/spiegatemi/spiegarmi",
  wrong: "cosa/qualcosa/che … andare/va/vada/andato storto/male | complicazion*/complicanz* | quali/i/ci/che/tanti rischi/rischio/pericoli | è rischios*/pericolos* l/la/questa/operarsi | il peggio",
  safe: "sicuro/pericoloso/rischioso/rischio per me/lei/lui/mia/mio/uno/una | alla mia/sua età",
  safeAlone: "è sicuro/sicura/pericoloso/pericolosa | è sicuro/sicura/pericoloso/pericolosa qui | è sicura/pericolosa/rischiosa l/la/questa operazione/chirurgia | è sicuro/pericoloso/rischioso l/questo intervento | è sicuro operarsi | l/questa operazione è sicura/pericolosa/rischiosa | l/questo intervento è sicuro/pericoloso/rischioso | quanto è sicuro/sicura/pericoloso/pericolosa/rischioso/rischiosa",
  ill: "cuore/cardiaca/cardiaco/diabete/diabetica/diabetico/pressione/ipertensione/asma/bpco/cancro/tumore/rene/reni/fegato/ictus/infarto/pacemaker/epilessia/sovrappeso/obesità/obesa/obeso/fumo/fumatore/fumatrice/demenza/parkinson/osteoporosi/anemia/angina/colesterolo",
  doctor: `posso/può/potrei/possono operarmi/operarsi/operarla/operarlo/operare/fare … @ill | @ill … operarmi/operarsi/operare/operazione/intervento | sicura/sicuro/pericolosa/pericoloso/rischiosa/rischioso … @ill | troppo grassa/grasso/pesante/debole/fragile … per
    smettere/sospendere/interrompere/sospendo/smetto … pastiglia/pastiglie/pillola/pillole/medicina/medicine/farmaco/farmaci/aspirina/anticoagulante/anticoagulanti/insulina | prendere/prendo … con/se … @ill/aspirina/anticoagulante/anticoagulanti`,
  food: "che/cosa/quale/quali/quando/come/posso/può/devo/deve/dovrei/è/sono/qualcosa/niente … mangiare/mangio/mangi/bere/bevo/cibo/cibi/alimenti/alcol/alcool/vino/birra/caffè/pompelmo | dieta/diete/digiuno/digiuna/vitamine/vitamina/alcol/alcolici/integratori/alimentazione",
  behind: `solo/soltanto/appena @n | @n … non | tutto qui | gli/le/i altri/altre/restanti/rimanenti | il resto | altri/altre/restanti @n | la maggior parte/maggioranza non/… | bene o male | buono o cattivo | cattivo o buono | tanto o poco | tanti o pochi | è/sono/sembra/sembrano/mi … poco/pochi/pochissimo/pochissimi
    così/molto/troppo/davvero/proprio poco/pochi | non è/sono molto/molti/tanto/tanti | speravo/pensavo/credevo … più/meglio/di | delus*/deludente/scoraggia*/deprim*/triste/speranza/speranze | prima dell/di operazione/intervento/operarsi | di/che prima | perché così`,
  alike: `quanti anni avevano/hanno/avevo/aveva | che/quale età | mia/stessa/loro età | vecchi/anziani/giovani di me | come/simili/uguali me/a | somigliano/assomigliano | in che/cosa modo/senso | in cosa | chi sono/erano queste/quelle/questi/quelli/le/loro/i | uomini o donne | donne o uomini
    come … scelti/scelte/selezionati/selezionate/scelto | in comune | erano/sono … uomini/donne/anziani/giovani | quanto me`,
  coward: "sono/sia/è/essere/faccio … vigliacc*/codard*/stupid*/ridicol*/sciocc*/egoist*/fifon*/esagerat* | vigliacc*/codard* | sto esagerando",
  afraid: "ho/ha/abbiamo/fa/fanno/avere/tanta/molta … paura/terrore/panico | paura di/dell/della | spaventat*/terrorizzat*/atterrit* | mi spaventa/terrorizza",

  owner: `è/siete/sei/fa … nhs | chi … fatto/creato/gestisce/dietro/fa a/questo/questa | chi … il/la/questo/questa sito/pagina | chi … paga/finanzia questo/questa/tutto | vendete/vende/vendere/vendermi qualcosa/cosa/mi | mi vuole/volete vendere | è/questo … gratis/gratuito/gratuita/ufficiale/affidabile/truffa/pubblicità
    una truffa | quanto costa questo/questa/usare | siete/è dell/di/un ospedale | cosa ci guadagnate`,
  source: "da dove … vengono/viene/arrivano/provengono/prendete/prendi/prende | come lo sa/sai/sapete | come fate/fa a sapere/saperlo | qual/quali è/sono la/le fonte/fonti | non è possibile/può | è vero | è sicuro/attendibile questo/quel | sicuro/sicuri che",
  guide: `@it … persona/umano/umana/robot/macchina/medico/dottore/dottoressa/infermiere/infermiera/ia/intelligenza/computer | chi sei | chi è lei | sto parlando/scrivendo con | con chi parlo/sto | parlare con … persona/medico/umano/qualcuno | c è qualcuno/una | posso fidarmi | mi posso fidare`,
  guideAlone: "chi è | e lei/tu",
  page: "cos/cosa è questa pagina/questo/cosa | come funziona questo/questa/tutto | a cosa serve | cosa posso/può/possiamo/si … fare qui | cosa puoi/può fare per me",
  pageAlone: "cos è | che cos è | cos/cosa è questo/questa | che cos è questo/questa | cosa puoi/può fare | e/ma cos è questo/questa",
  privacy: "chi può/vede/legge/leggerà vedere/leggere/quello/le/questo/i/la | chi vede/legge | privacy/riservatezza | è/sono riservato/riservati/privato/privati/anonimo/anonimi/confidenziale | conservate/salvate/condividete/vendete i/le/questi | dove vanno/va/finiscono",
  lasts: `dura/durano/durerà/dureranno una/la/le/il/l/un/mia/queste protesi/ginocchio/ginocchia/anca/articolazione/impianto | dura/durano/durerà una/la/il/un/l nuova/nuovo/mia protesi/ginocchio/anca/articolazione
    protesi … dura/durano/durerà | durata della/delle/di/d/dell protesi/anca/impianto`,
  elsewhere: `cataratta/spalla/spalle/gomito/caviglia/caviglie/polso/ernia/cistifellea/colecisti/appendice/tonsille/prostata/pacemaker/alluce
    operazione/intervento/chirurgia al/alla/del/della/agli/dell cuore/schiena/collo/piede/mano/occhi/occhio/cervello`,
  helloAlone: "ciao/salve/buongiorno/buonasera/buondì | buon giorno/pomeriggio | buona sera | ciao a tutti | come va/stai/sta | ciao come va/stai/sta",
  thanksAlone: "grazie | grazie mille/tante/davvero/infinite/tanto | mille/molte/tante grazie | grazie per l/la/il/le/tutto/questa aiuto/risposta/informazioni/informazione | grazie mille per l/la/il/le/tutto/questa aiuto/risposta/informazioni/informazione | grazie di tutto/cuore | ok/perfetto/bene/bello/no grazie | va bene grazie",
};
