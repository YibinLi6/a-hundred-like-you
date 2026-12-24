// Signs that need help now, as people write them in French. See en.js.
const words = {
  who: "maman/papa/mère/père/mari/femme/mamie/papi/mémé/pépé/voisin/voisine/compagnon/compagne/conjoint/conjointe/frère/sœur",
  pills: "cachets/comprimés/médicaments/somnifères/antidouleurs/doliprane/paracétamol/morphine/codéine/tramadol",
  quiet: `
    couper les ongles/cheveux | en finir avec ce/cette/ces | meurs/mourir de/d'envie/d'impatience | grand air | tombé* amoureuse/malade | vivre en/seul/seule/avec/comme/ici/sans/ainsi
    peux/peut plus/pas marcher/rester/plier … longtemps/loin/beaucoup/bien/sans | lever d'un/d'une/de/du ma/mon/lit/canapé/fauteuil/chaise | essoufflé*/respirer/souffle/étouffe … mont*/escalier*/côte
    réagit/répond pas/plus au/aux | répond pas/plus … téléphone/mail*/lettre* | peux/peut plus continuer à/avec/comme/ainsi/mes/mon/de | perd-on/perdre … sang
    quand/quels/si … appeler le 999/15/secours/ambulance | plutôt mourir/crever que | préfère/préférerais mourir que/plutôt | mieux morte/mort que | mieux mourir que | sang pendant/durant/lors | sang à l'opération | pris/prélevé … sang`,
  no: "pas/sans/jamais/aucun*/ni",
  turn: "mais/et/car/parce/depuis/maintenant/quand",
  past: `
    il y a … ans/mois | l'an/l'année/l'été/l'hiver/mois dernier/dernière | en 19*/20* | quand j'étais petite/petit/jeune/enfant/enceinte/gamine/gamin/ado/étudiante/étudiant | quand j'avais … ans
    dans ma jeunesse | c'est loin | née/naissance | né avec | quand … il y a … ans/années/mois | quand … en 19*/20* | il y a … années`,
  asks: "combien/risque/risques/danger | peur de/d'avoir/d'être/que | éviter/empêcher/prévenir | gens/personnes/patients qui",
  maybe: "si/peut/peuvent/pourrait | comment … sais/savoir/reconnaître",
  cant: "peux/peut/arrive/n'arrive/réussit pas/plus | peux/peut même plus/pas | impossible | pas/plus pu | arrivais/pouvais pas/plus",
  atOnce: "soudain*/brusquement/subit* | à/d'un coup | à l'instant | allait bien",
  sudden: "@atOnce | depuis ce/hier/cette | ce matin/soir | cette nuit | aujourd'hui/hier",
  woke: "réveillé*/réveil",
  usual: "toujours/souvent/parfois/d'habitude | tous/toutes les jours/nuits/matins/soirs | chaque jour/nuit/matin/soir/fois | depuis … ans/mois/années",
  operated: "depuis … opération/intervention/retour | opéré*/opération … il/hier/*di | ma/sa/la nouvelle hanche/prothèse | hanche/genou opéré* | douleur … dans la prothèse | mon/son nouveau genou | de l'hôpital | été opéré*",
  after: "après … opération/intervention/prothèse",
  dementia: "démence/alzheimer",

  noBreath: `
    respire plus/pas | respirait plus/pas | a arrêté/cessé de respirer | s'est arrêté/arrêtée de respirer | pas/plus de pouls | cœur … arrêté | arrêt cardiaque/respiratoire | massage cardiaque`,
  badBreath: "respire bien/mal/mieux/vite/facilement/librement/calmement/profondément/correctement/normalement/lentement/difficilement/fort/très/trop | respire plus/pas bien/mal/mieux/vite/facilement/librement/calmement/profondément/correctement/normalement/lentement/difficilement/fort/très/trop/aussi/comme/vraiment",
  chest: "douleur*/oppression/pression/poids/serre/mal/étau/ceinture … poitrine | poitrine … serr*/mal/brûle/oppress* | mal/douleur* au cœur et bras | serr*/étau/oppress*/écras* … côtes/sternum | côtes/sternum … serr*/étau/oppress*/écras*",
  upperBack: "mal/douleur* … haut du dos | mal/douleur* … omoplates",
  breath: `
    @cant … respirer/souffle | essoufflé* … assis*/allongé*/couché*/repos | mal/peine à respirer | manque d'air | j'étouffe/s'étouffe | respire … vite/mal/difficilement | respire pas/plus … bien/correctement/normalement
    respiration … rapide | essoufflé/essoufflée d'un/soudain | suffoque*`,
  outOfBreath: "essoufflé*",
  attack: `
    train/impression de faire … AVC/infarctus/crise | crois/dirait/pense … AVC/infarctus/cardiaque | je fais un AVC/infarctus | je fais une crise cardiaque | @who/elle/il fait un AVC/infarctus | @who/elle/il fait une crise cardiaque | vient de … AVC/infarctus/cardiaque | fait/eu un AVC/infarctus hier/aujourd'hui/ce/cette | hier/aujourd'hui … fait/eu un AVC/infarctus`,
  face: "bouche/visage/sourire … travers/tordu*/déformé*/affaissé*/pendante/paralysé* | moitié du visage",
  limp: `
    @cant … lever/bouger/sentir … bras | sens/sent plus/pas … bras/côté | bras/côté … engourdi*/paralysé*/mort/lourd/mou | plus de force … bras/main/côté | trouve plus/pas … mots | vois/voit plus rien
    vois/voit double/flou/trouble`,
  throat: "lèvre*/langue/gorge/bouche … gonfl*/enfl*/ferme | gonfl*/enfl* … lèvre*/langue/gorge",
  slurred: "bafouille | articule … mal/plus/pas | trouve plus/pas ses mots | arrive plus/pas à parler | charabia/baragouine | comprend plus/pas ce qu'il/qu'elle",
  nonsense: "sait plus/pas … où elle/il est | sait plus/pas … quel jour | me/nous reconnaît plus/pas",
  confused: "confus*/désorient*/délire | parle … bizarre*/drôle*/mal | dit/raconte … n'importe",
  faint: `
    évanoui*/syncope/effondré*/défaill* | perdu/perd connaissance | inconscient* | fait/a/eu un malaise | tourné/tourne de l'œil | dans les vapes | se réveille plus/pas | @cant … réveiller | dans les pommes
    réagit plus/pas | @who/elle/il … répond plus/pas | tombé* raide`,
  colour: "lèvre*/visage/doigt* … bleu*/gris*/pâle*/violet* | peau … bleu*/gris*/pâle*/marbré* | tout*/très pâle/gris*/bleu* | blanc/blanche comme",
  spots: "taches/boutons/plaques/éruption | points violets/rouges",
  pressed: "appuie*/presse*/verre",
  heart: "cœur … vite/vitesse/s'emballe",
  overdose: `
    overdose/surdose | pris/avalé … trop/tous/toute/poignée/plein … @pills/boîte | pris/avalé … boîte/plaquette/tube/flacon entière/entier/de @pills | pris/avalé la/une boîte | trop de paracétamol/morphine/codéine/doliprane
    pris/avalé … dix/douze/quinze/vingt/trente/10/12/15/20/30/40 @pills | tout avalé | avalé tout | tous/toutes avalés/avalées | les ai tous/toutes pris/prises | les a tous/toutes pris/prises`,
  pouring: `
    saigne … énormément/abondamment/partout/flots | sang partout | hémorragie | sang … gicle/flots | sang … coule partout | gicle/pisse … sang | mare/flaque de sang | trempé … sang | plein de sang | perd/perds … beaucoup/énormément/plein de sang`,
  blood: "saign*/sang",
  nonstop: "arrête pas/plus | s'arrête pas/plus | @cant … arrêter | sans arrêt",
  heavily: "beaucoup/énormément/fort/tellement/abondamment/partout/trempé",
  fall: "tombé*/chute/glissé/trébuché | @who est par terre | cassé la figure/gueule | gamelle/vautré*",
  cantGetUp: "@cant … relever/lever/debout | par terre",
  cantStand: "@cant … marcher/debout/bouger/appuyer/poser",
  hurtHead: "cogné*/tapé/heurté/mal/blessé* … tête/cou/nuque",
  story: "cassé*/fractur*/radio/arthrose",
  numb: "engourdi*/fourmi* | sens/sent plus … jambe/pied",
  hip: "hanche/prothèse",
  hipOut: "hanche/prothèse … déboîté*/luxé*/démis*/déplacée | déboîté/luxé/démis … hanche | hanche/prothèse est/soit/a sorti*/sauté",
  pop: "craquement/claquement/crac/clac | entendu/senti … craquer/craqué/claquer/claqué",
  odd: "partie/parti/bizarre/drôle/lâché/sortie",
  bentWrong: "genou/jambe/pied … l'envers | genou/jambe/pied … mauvais sens",
  legTurned: "@shorter | @turned",
  shorter: "jambe*/pied … courte/court/raccourci*",
  turned: "jambe*/pied … tourné*/tordu*/extérieur/intérieur",
  cantMoveIt: "@cant … la/le bouger | @cant bouger … jambe",
  wrong: "quelque chose … va pas | quelque chose … grave | va/sent vraiment/très mal | @who est … très mal",
  unwell: "mal/malade/vertige*/nausée*/vomi*",
  die: `
    veux/veut/voudrais/envie/préfère … mourir | veux/veut … plus vivre | plus envie/force de vivre | envie d'en finir | suicid* | finir avec … vie | mieux morte/mort
    veux/veut/vais/envie/pense … me/se tuer/supprimer/pendre/noyer | fin à mes/ses jours | plus/pas … peine/raison/sens … vivre | me jeter sous/par/du | me foutre en l'air | me/se jeter/jette … fenêtre/balcon/pont/train/toit | sauter … fenêtre/balcon/pont/toit | ~ vivre/continuer | ~ ~`,
  harm: `
    veux/veut/envie/pense … me/se faire du mal | envie/pense/veux … me couper/blesser/scarifier | automutil* | coupé*/blessé*/brûlé* … exprès/volontairement | exprès … coupé*/blessé* | me scarifie | suis scarifié*/tailladé*
    ouvert/ouvrir les veines | me coupe les/aux bras/poignets/cuisses/veines`,
  despair: `
    veux/voudrais/voudrait/aimerais que … tout … s'arrête/arrête/finisse/termine/fini | marre/fatigué*/assez de vivre | marre/fatigué*/assez de la/cette vie | vois/voit plus … issue/d'issue | aucune issue
    mieux sans moi | plus rien … vivre | peux plus continuer`,

  bleeding: `
    saign* … arrête pas/plus | saign* … arrêter pas/plus | arrête pas/plus … saigner | @cant … arrêter … sang/saignement/hémorragie | selles/caca … noir*/sang | vomi* … sang`,
  coughingBlood: "tousse*/crach* … sang | sang … toussant",
  thinners: "anticoagulant*/coumadine/previscan/warfarine/eliquis/xarelto/apixaban/rivaroxaban/dabigatran/edoxaban/clopidogrel/plavix",
  clot: "crois/pense/dirait/peut-être … phlébite/caillot/embolie",
  leg: "mollet … gonfl*/enfl*/rouge/chaud/dur | mal … mollet … hier | mollet … mal … hier/matin/nuit | une jambe … gonfl*/enfl*/grosse | jambe … gonfl*/enfl* … mal/rouge/chaude | jambe … doublé/double/triplé | jambe … rouge … dure/tendue/chaude/mal | jambe … dure … rouge",
  throbs: "crampe* … mollet/jambe | mollet/jambe … crampe*/lance/bat",
  hotJoint: "hanche … gonfl*/enfl* … chaude/rouge | hanche … chaude/rouge … gonfl*/enfl*",
  swollenJoint: "genou/hanche … gonfl*/enfl*/rouge/chaud*",
  woundIs: "plaie/cicatrice/points/pansement",
  wound: "@woundIs … coule/suinte/suppure/pus/ouvert*/rouvert*/saigne/mauvais/infecté*/pue/jaune | du pus | coule … plaie/cicatrice | @woundIs … brûlant*/pue | jus/liquide … pue/mauvais",
  fever: "fièvre/frissons/frissonne/grelotte | température … 38/39/40 | de la température | 38/39/40 1/2/3/4/5/6/7/8/9 | ai/a 40",
  worse: "empire*/aggrav* | de pire en pire | de plus en plus mal/rouge/gonfl*/enfl*/chaud*/fort | mal/douleur* … de plus en plus",
  badHip: "hanche … atroce*/horrible*/terrible*/insupportable* | atroce*/horrible*/terrible*/insupportable* … hanche",
  cantPee: "@cant … uriner/pipi/pisser | pas/plus uriné | pas/plus … goutte | pas/plus pissé",
  knee: "genou",
  locks: "genou … bloqué/bloque/lâche/lâché/dérobe | bloqué/bloque … genou",
  cantMove: "@cant … plier/bouger/tendre/déplier",
  badKnee: "genou … atroce*/horrible*/terrible*/insupportable*/déformé | atroce*/horrible*/terrible*/insupportable* … genou",
  unsure: "sais pas/plus … 999/15/ambulance/urgences | dois-je/faut-il … appeler … 999/15/ambulance/secours | est-ce que … appeler … 999/15/ambulance/secours",
};
const names = {
  noBreath: "quelqu'un qui ne respire plus", chest: "une douleur dans la poitrine", breath: "du mal à respirer", attack: "un AVC ou une crise cardiaque", throat: "les lèvres, la langue ou la gorge gonflées",
  confusion: "une confusion ou des troubles de la parole", faint: "un évanouissement", colour: "la peau ou les lèvres bleues, grises ou pâles", rash: "des taches qui ne s'effacent pas quand on appuie",
  heart: "un cœur qui bat très vite", overdose: "une surdose", pouring: "un saignement abondant", hipOut: "une hanche peut-être déboîtée", fall: "une mauvaise chute", die: "l'envie de mourir", harm: "l'envie de se faire du mal",
  despair: "le sentiment de ne plus pouvoir continuer", legAfterFall: "une jambe qui ne porte plus après une chute", legTurned: "une jambe qui semble plus courte ou tournée", hipCantStand: "une hanche qui soudain ne porte plus",
  wrong: "quelque chose de grave", headOnThinners: "un coup à la tête sous anticoagulants", bleeding: "un saignement à faire examiner", coughingBlood: "du sang en toussant", clot: "un possible caillot de sang",
  leg: "une jambe gonflée ou douloureuse", wound: "une plaie qui coule ou s'ouvre", hotJoint: "une articulation chaude et gonflée", fever: "de la fièvre après une opération", suddenPain: "une douleur soudaine et très forte à la hanche",
  worse: "une douleur ou un gonflement qui empire après l'opération", cantPee: "l'impossibilité d'uriner", knee: "un genou qui se bloque ou ne porte plus", hurtInFall: "une chute après l'opération",
  unsure: "que vous ne savez pas s'il faut appeler le 999",
};
const say = {
  start: "Vous avez mentionné {sign}. Si cela se passe maintenant,",
  999: "appelez le 999.", "999 or A&E": "appelez le 999 ou allez aux urgences (A&E). Ne conduisez pas vous-même.",
  111: "appelez le 111, de jour comme de nuit. Si vous vous sentez très mal, appelez le 999.", "111 or GP": "demandez un rendez-vous urgent chez votre médecin (GP) ou appelez le 111. Si vous vous sentez très mal, appelez le 999.",
  "111 or A&E": "appelez le 111 ou allez aux urgences (A&E). Si vous vous sentez très mal, appelez le 999.",
  end: "Cette page peut attendre. Hors du Royaume-Uni, appelez votre numéro d'urgence.",
  alone: "Vous avez parlé de quelque chose de grave : {sign}. Ne restez pas sans aide. Si quelque chose peut arriver maintenant, appelez tout de suite le 999. Vous pouvez aussi appeler les Samaritans au 116 123, gratuitement, jour et nuit, ou le 111 et choisir l'option santé mentale (mental health).",
};
export default { words, names, say };
