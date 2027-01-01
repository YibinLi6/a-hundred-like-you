// Signs that need help now, as people write them in French. See en.js.
import { PAST_YEARS } from "./years.js";

const words = {
  years: PAST_YEARS,
  homely: "clôture/portail/porte/meubles/carrelage/linge/argenterie/peindre/repeindre/steak/viande/gigot/chat/chats/chien*/oiseau*/poule*/poulet*/vache*/cheval/gâteau*/biscuit*/chocolat/bonbons/salade/soupe/patate*/carotte*/aubergine*/confiture/pain/route/temps/pluie/ciel/film*/acteur*/site/bouton/ordinateur/imprimante/chaudière/four/frigo/tuyau*/robinet/peinture/fleur*/plante*/rosier*/laine/tricot/foot/ballon/cartes/échecs/ménag*/nappe/vaisselle/tarte",
  clothes: "robe*/jupe/écharpe/pull/gilet/veste/manteau/chemise*/chapeau/gants/cravate/coussin*/sac/tissu/rideau*/tricot*/vêtement*",
  lips: "lèvre/lèvres",
  who: "grand-mère/grand-père/beau-père/belle-mère/mémère/pépère/tonton/tata/neveu/nièce/blonde/chum/époux/épouse/maman/papa/mère/père/mari/femme/mamie/papi/mémé/pépé/voisin/voisine/compagnon/compagne/conjoint/conjointe/frère/sœur | soeur/fils/fille/tante/oncle/ami/amie/cousin/cousine/collègue",
  pills: "cachet/comprimé/pilules/pilule/médocs/médoc/médicament/calmants/antalgiques/gélules/cachetons/oxycodone/ibuprofène/lexomil/xanax/valium/cachets/comprimés/médicaments/somnifères/antidouleurs/doliprane/paracétamol/morphine/codéine/tramadol",
  stroke: "AVC/infarctus | crise cardiaque | attaque cérébrale",
  honest: "pour être/etre honnête/franc/franche/sincère | à vrai dire | à dire vrai | franchement/honnêtement/sincèrement | en toute honnêteté/franchise | si je suis honnête | pour tout vous/te dire | pour ne rien vous/te cacher | je vous/t'/t avoue que | je vous/t'/t avoue | j'avoue que | j'avoue",
  idioms: `
    enlev*/ôt*/retir* un poids … poitrine/cœur | avaler … prix/nouvelle/pilule/idée/décision | pas réveillé/réveillée avant la/l'/d'arriver/midi/chez | chat/chatte/chien/chienne … effondré*/écroulé*/mort* | chaudière/voiture/ordinateur/site/bouton/télé/téléphone/télécommande … répond/réagit plus/pas | vidé … boîte/boîtes … médicaments pour/dans | déteign* … orteils/doigts/pieds/jambes | déteign* … tout*/bleu*/gris*/violet* bleu*/gris*/violet* | bloc opératoire/note/notes | de tout/bon/grand cœur | le cœur sur/net/gros/léger/lourd | par cœur | meurt/meurs/mourir/mourrais/morte/mort de/d'/pour/avant/sans | grand air | tombé* amoureuse/amoureux/malade | vivre en/seul/seule/avec/comme/ici/sans/ainsi/chez/près/loin/normalement/longtemps/mieux/ma/mon | à couper le souffle | coupe le souffle/les jambes | étouffe/suffoque de chaleur/rire | étouffe sous | ça manque d'air
    en finir avec ce/cette/ces/mon/mes/le/les | en finir une bonne fois | tuer/tue/tué à/au/dans/en/sur/avec/ma/mon | couper les ongles/cheveux/pieds | fend/brise le cœur | qu'est-ce qu'un/qu'une/que | risque/risques/danger/danger/probabilité d'un/d'une/de/d'AVC/d'infarctus | peur d'un/d'une/d'avoir/de/que
    finisse/termine/passe bien/vite | @pills par/chaque/tous/toutes jour/nuit/semaine/les | saute/sauter de joie | bout de souffle après | morte/mort/mourir que … bassin/couche/couches/sonde | étouffe/étouffais/suffoque de/à/entre rester/être/vivre/ces/quatre/la/cette | étouffe/suffoque chez/dans moi/cette/cet/ces/ma/mon | étouffe/suffoque … enfermé*/routine/murs | coupe/coupait/couper le/la souffle/respiration | en finir avec ces/cette/ce/les/l'attente | dans les pommes une fois`,
  quiet: `
    combien de temps … gonflé*/chaud*/rouge* et gonflé*/chaud*/rouge* | combien de temps … @joint … gonflé*/chaud*/rouge* et gonflé*/chaud*/rouge*
    par terre avec/pour/à les/un/une/jouer/jardiner/des | puzzle/jouer/joue … par terre | peux/peut plus/pas marcher/rester/plier … longtemps/loin/beaucoup/bien/sans | lever d'un/d'une/de/du ma/mon/lit/canapé/fauteuil/chaise | relever quand | perd-on/perdre … sang
    quand/quels/si … appeler le 999/15/secours/ambulance | sang pendant/durant/lors | sang à l'opération | pris/prélevé … sang | quand … appeler | qu'est-ce qu'une urgence | ambulance … maison | quand/si/fois … par terre | quand/si/fois … au sol | quand faut-il/dois-je/doit-on | voir/vois/vue … sang | évanoui* … vue/vois/voir … sang | mourir/meurt … pouvoir/m'occuper | sur l'embrayage/l'accélérateur | sur le/la frein/pédale | pied/jambe sur un/une/le/la/mon pédale/tabouret/chaise/marche/étrier/marchepied | texte/lettres/écriture/bouton/boutons/ligne/lignes … pâle*/gris*/bleu* | failli/presque … évanoui*/évanouir/tomber/perdre`,
  no: "pas/sans/jamais/aucun*/ni | n'ai/n'a plus",
  turn: "mais/et/car/parce/depuis/maintenant/quand",
  goesOn: "car/parce/depuis/quand/que/si/lorsque",
  between: "à/a/au/aux/de/du/d'/des/le/la/les/un/une/en/dans/mon/ma/mes/son/sa/ses/ai/j'ai/eu/avoir/ressens/sens/fait/fais/très/trop/beaucoup/aucune/aucun/autre/envie/veux/est/c'est/me/se/pas/plus/non/ni/ou/y",
  or: "ni/ou",
  wonders: "sais/sait/savoir/si/pourquoi/comprends/sûr/sûre/idée",
  instead: "juste/seulement/j'ai/je/il/elle/c'est/sens/ressens/ressent",
  never: "jamais",
  likeThis: "comme ça/cela/maintenant/aujourd'hui | aussi/autant/tellement/pareil/pareille/tel/telle/telles/tels",
  longAgo: "il y a … ans/années | il y a longtemps | l'an/l'année/l'été/l'hiver dernier/dernière | en @years | dans ma/sa jeunesse | depuis l'enfance/toujours/petite/petit/tout",
  past: `
    @longAgo | quand j'étais petite/petit/jeune/enfant/enceinte/gamine/gamin/ado/étudiante/étudiant | quand j'avais … ans
    c'est loin | née/naissance | né avec | quand … il y a … ans/années | quand … en @years | une fois en/quand/que/où | un jour où/en/quand | une seule fois`,
  lately: "mois dernier | il y a … mois",
  dated: "opéré*/opération/intervention/prothèse/posé | nouveau genou | nouvelle hanche | remplacé/remplacée",
  asks: "combien/risque/risques/danger | peur de/d'avoir/d'être/que | pourcentage/proportion/taux/part/nombre/chiffres/fréquence/statistiques/cas/données de/d'/des/du/sur | est-ce/est-il normal/fréquent que/d'",
  howTo: "éviter/empêcher/prévenir | gens/personnes/patients qui",
  maybe: "si/peut/peuvent/pourrait/aurai/aura/sentirai/sentira | vais/va avoir/sentir | comment … sais/savoir/reconnaître",
  cant: "peux/peut/arrive/n'arrive/réussit/réussis/parviens/parvient/sais/sait pas/plus | peux/peut/arrive/sais/sait absolument/vraiment/toujours/carrément pas/plus | pas/plus réussi à | pas/plus/pu capable de | incapable de | peux/peut même plus/pas | impossible | pas/plus pu | arrivais/pouvais pas/plus",
  atOnce: "soudain*/brusquement/subit* | à/d'un coup | à l'instant | allait bien | il y a … minutes/heure/heures | depuis … minutes/heure/heures/quart | tout à l'heure | d'un seul coup | sans prévenir | vient/viens/viennent de | en quelques minutes/secondes | tantôt",
  onset: "@atOnce | depuis … penché/penchée/levé/levée/tourné/tournée/assis/assise | depuis ce/hier/cette/avant-hier/aujourd'hui | depuis midi/minuit/lundi/mardi/mercredi/jeudi/vendredi/samedi/dimanche | depuis le/mon/son/que matin/déjeuner/petit/réveil/lever/dîner/repas/soir | ce matin/soir | au réveil/lever | après le/la/ma/mon bain/douche/sieste/promenade",
  sudden: "@onset | ce matin/soir | cette nuit | aujourd'hui/hier",
  woke: "réveillé*/réveil",
  usual: "toujours/souvent/parfois/d'habitude | tous/toutes les jours/nuits/matins/soirs | chaque jour/nuit/matin/soir/fois | depuis … ans/mois/années | depuis l'enfance/toujours/petite/petit | de nature",
  operated: "jour/jours/semaine/semaines après … opération/op/intervention/prothèse | depuis … opération/intervention/retour | opéré*/opération … il/hier/*di | ma/sa/la nouvelle hanche/prothèse | hanche/genou opéré* | douleur … dans la prothèse | mon/son nouveau genou | de l'hôpital | été opéré* | a posé/mis … prothèse/hanche/genou | prothèse/hanche … *di | hanche/prothèse neuve | a/ai eu … prothèse/hanche/genou | jambe/côté/pied/membre opéré* | jambe/côté de la/ma/sa prothèse/opération | post op/opératoire",
  after: "après … prothèse | après … opération/op/intervention | post op/opératoire", others: "combien/pourcentage/proportion/probabilité*/probable/statistiques/résultats/expériences/espoir | quel/quelle/quels/quelles/les … chances/part/proportion | autres/gens/patients/personnes/plupart/majorité | comment ça/c'est/est-ce | c'est comment/mieux | est-ce que ça/je/il/elle/on/les/mes | est-ce mieux/possible/réaliste/probable | ça va/passe/change/s'améliore | va mieux | dort-on/peut-on/remarche-t-on | on refait/peut/remarche/redort | pourrai/pourra/pourrais/remarcherai/remarchera/redanserai | attendre/m'attendre | en général | taux/fraction/partie/généralement/apporte | quelqu'un de | vaut le", mine: "mon/ma/son/sa/notre opération/intervention/prothèse/hanche/genou/nouvelle/nouveau | j'ai/a/ai eu/été | été/hier/*di/douleur/depuis/hôpital/dernière",
  dementia: "démence/alzheimer",

  noBreath: `
    respire plus/pas | respirait plus/pas | a arrêté/cessé de respirer | s'est arrêté/arrêtée de respirer | pas/plus de pouls | cœur … arrêté | arrêt cardiaque/respiratoire | massage cardiaque`,
  badBreath: "respire bien/mal/mieux/vite/facilement/librement/calmement/profondément/correctement/normalement/lentement/difficilement/fort/très/trop | respire plus/pas bien/mal/mieux/vite/facilement/librement/calmement/profondément/correctement/normalement/lentement/difficilement/fort/très/trop/aussi/comme/vraiment",
  chest: "serr*/étau/oppress*/écras* … côtes/sternum | côtes … serr*/étau/oppress*/écras* | point dans la poitrine | douleur* … bras gauche | douleur* … mâchoire … bras | douleur* … bras … mâchoire | poitrine … pince/lance | mal/douleur*/oppression/pression/poids/serre*/étau/ceinture/écrase*/brûl*/pique/pincement/poignard/lance/élance/pierre/enclume/tonnes/bloc/brique … poitrine/thorax/sternum/buste/torse/cœur | poitrine/thorax/sternum/buste/torse … serr*/mal/brûl*/oppress*/écras*/pique/douleur*/étau/poignard/comprim*/bloqué* | cœur … mal/pinc*/douleur*",
  upperBack: "mal/douleur* … haut du dos | mal/douleur* … omoplates",
  breath: `
    essoufflé* … assis*/allongé*/couché*/repos | j'étouffe quand/dès/la/allongé* | respire … vite/mal/difficilement | respire pas/plus … bien/correctement/normalement | respiration … rapide | essoufflé/essoufflée d'un/soudain | @cant … reprendre … souffle | il/elle/@who suffoque | et depuis je suffoque | et depuis j'étouffe
    @cant … inspirer/respirer/souffler/souffle/air | cherche/cherchent … son/mon/leur air/souffle | halèt*/suffoquer | poumons … remplissent/bloqués/brûlent/serrés/plus | bout de souffle … assis*/bouger/rien/repos/chaise/lit | plus/pas d'air | air … rentre/passe/entre plus/pas | respir* … siffl*/râle*/saccad*/bruit/peine/difficulté/difficultés | mal/peine/difficulté/difficultés … respirer
    manque d'air/d'oxygène | étouffe depuis/même/au | s'étouffe/m'étouffe`,
  outOfBreath: "@veryBreathless | essoufflé* | bout de souffle | souffle court",
  wasBreathless: "@outOfBreath | manquais/manquait/manqué d'air | étouffais/étouffait/suffoquais/suffoquait | n'ai/n'avais/n'avait/n'a plus de souffle",
  hadToStop: "dû m'asseoir/s'asseoir/m'arrêter/s'arrêter/m'allonger/s'allonger/m'appuyer/m'accrocher | dû me/se reposer/poser/tenir/coucher | dû faire une/des/plusieurs/trois/deux | me suis/s'est assis*/arrêté*/allongé*/couché* | pas pu finir/continuer/monter/arriver/aller",
  veryBreathless: "manque d'air | j'étouffe | je suffoque",
  effort: "monter/monte/montant/montée/escalier*/marche/marches/marcher/marchant/côte/côtes/pente/courir/cours/danse/danser/jardin*/effort*/porter/vélo/sport/promen*/bricol* | fumer/fume/cigarette*",
  attack: `
    train/impression de faire … @stroke | crois/dirait/pense … @stroke | je/@who/elle/il fais/fait un/une @stroke | c'est/est/serait/être un/une @stroke | vient de … @stroke | fait/eu un/une @stroke hier/aujourd'hui/ce/cette | hier/aujourd'hui … fait/eu un/une @stroke | signes/symptômes d'AVC/d'infarctus | signes/symptômes d'un/d'une @stroke`,
  face: "bouche/visage/sourire … déformé* | moitié du visage | engourdi*/paralysé* … moitié du corps | bouche/visage/face/sourire/joue/paupière … pend/pendant*/tordu*/croche/figé*/affaiss*/tombant*/tombe/travers/décroch*/paralys*/bizarre | côté/moitié … visage/face/bouche/corps … figé*/engourdi*/paralys*/mort*/pend/endormi*/tombe/mou/molle | plus … moitié/côté … corps/visage | sent/sens plus/pas … moitié/côté … visage/figure/corps | côté/moitié … visage/figure … bouge plus/pas",
  limp: `
    @cant … sentir … bras | sens/sent plus/pas … bras/côté | bras/côté … engourdi*/paralysé*/mort/lourd/mou | plus de force … bras/main/côté | trouve plus/pas … mots | vois/voit plus rien | vois/voit double/flou/trouble | bras/main/jambe … répond/obéit/bouge/réagit plus/pas | @cant … lever/bouger/soulever … bras/main | bras/main … pend/ballant*/lourd*/inerte*
    perdu/perd … vue/parole/vision/usage | voit/vois plus d'un/de l'œil/rien | voit/vois/voir … plus/rien … œil | mots … bizarre*/mélang*/sortent/viennent/confus | parle … tout croche/travers`,
  throat: "lèvre*/langue/gorge/bouche/lèvres … gonfl*/enfl*/épais*/resserr*/énorme*/doublé/ferm*/gratte | gonfl*/enfl* … lèvre*/langue/gorge/bouche | gorge … serre/serrent/bloqu* | @cant avaler",
  puffedFace: "visage/figure/joue/joues/paupière/paupières/yeux/œil/cou/face … gonfl*/enfl*/doublé/bouffi*/volume | gonfl*/enfl* … visage/figure/joues/paupières/yeux/cou",
  pill: "@pills | antibiotique/antibiotiques/pénicilline/médicament/injection/piqûre/dose/sirop",
  slurred: "articule … mal/plus/pas | trouve plus/pas ses mots | arrive plus/pas à parler | charabia/baragouine | comprend plus/pas ce qu'il/qu'elle | mal à articuler | parle* … croche/travers/bizarre*/pâteu*/ivre/saoul*/incompréhensible* | @cant … articuler/parler/prononcer | mots … mélang*/bizarre*/incompréhensibles/sens/croche | langue … pâteuse/lourde | bredouille/marmonne/bafouille",
  lost: "@cant … parler/dire/articuler/voir | mots … mélang*/sens/sortent/incompréhensibles/bizarre*/viennent/croche | trouve/trouver plus/pas … mots | voit/vois double/flou/trouble | voit/vois plus/pas … œil/rien | perdu … parole/vue/usage | dit/raconte … aucun/sans/pas sens | que des sons/bruits | voix … pâteuse",
  nonsense: "sait plus/pas … où elle/il est | sait plus/pas … quel jour | me/nous reconnaît plus/pas",
  confused: "confus*/désorient*/délire | parle … bizarre*/drôle*/mal | dit/raconte … n'importe",
  // somebody who can't be woken, and waking as an everyday matter or a fear of the anaesthetic
  cantWake: "se réveillent plus/pas | personne … réveiller | essaie/essaye/essayons/essayé/tente … réveiller | ouvre plus/pas les yeux | arrivons/pouvons/réussissons/parvenons pas/plus … réveiller | rien … réveille | s'est pas/toujours réveillé* | n'est … pas … réveillé* | difficile*/dur*/impossible à réveiller | mal/peine à le/la/l' réveiller | mal/peine à réveiller | se réveille à peine | se réveille difficilement | se réveille une seconde/minute/un | répond/réagit/réveille plus/pas/pu | il/elle/@who bouge/remue plus | répond/réagit … plus/pas du tout | pas/plus … reprend/reprendre/revient/repris … esprits/connaissance/conscience/lui/elle | reprend/revient plus/pas | reprend/revient toujours pas | garde … yeux fermés | reste/étendu/allongé/couché … immobile | inanimé*/inerte* | aucune/pas/sans réaction/réponse | @cant … ranimer/réanimer/réveiller",
  noAnswer: "réagit/répond pas/plus au/aux … comprimés/cachets/médicaments/traitement/antidouleurs/infiltrations/courrier/courriers/messages | réagit/répond pas/plus à … lettres/lettre/mails/messages/appels/infiltration | répond pas/plus … téléphone/mail*/lettre*",
  justWaking: `me réveiller | réveille/réveillent/réveiller pas/plus sans … réveil/café/alarme/réveille-matin | sans … réveil/café/alarme il/elle ne se réveille
    réveille/réveillent pas/plus avant midi/neuf/dix/onze/9/10/11/9h/10h/11h | réveille/réveiller/réveillera pas/plus de l'anesthésie | réveiller/réveillé/réveillée de l'anesthésie
    réveille/réveiller … le matin | peur/crains que/qu'il/qu'elle … réveille … opération/intervention/anesthésie/bloc | si … réveille plus/pas … opération/intervention/anesthésie/bloc | de se réveiller | ~ … réveille … opération/intervention/anesthésie/bloc`,
  // these count next to another sign only
  disoriented: "sait/sais plus/pas quel jour/mois on/nous | sait/sais plus/pas en quelle année | sait plus/pas où il/elle | me/nous reconnaît plus/pas",
  muddled: "@confused | @nonsense | confus*/désorient* | sais/sait plus/pas … quel jour/mois | sais plus/pas où je",
  sorePee: "brûl*/mal/douleur*/pique/douloureux … urin*/pipi/pisse* | urin*/pipi/pisser … brûl*/mal/douleur*/pique/douloureux | sang … urines/urine/pipi | urines/pipi … sang/troubles | infection urinaire | cystite",
  headKnock: "cogné*/tapé*/heurté*/frappé* … tête | coup/choc … tête",
  muddledBy: "confus*/désorient* … depuis/après … @strongPill | depuis/après … @strongPill … confus*/désorient* | confus*/désorient* … depuis qu'on/qu'il/qu'elle/que … @strongPill",
  faint: `
    évanoui*/syncope/défaill* | inconscient* | fait/a/eu un malaise | tourné/tourne de l'œil | dans les vapes | dans les pommes | tombé* raide | perd*/perdu … connaissance/conscience | s'écroul*/écroul*/effondr*`,
  colour: "lèvre*/visage/doigt* … bleu*/gris*/pâle*/violet* | peau … bleu*/gris*/pâle*/marbré* | tout*/très pâle/gris*/bleu* | blanc/blanche comme | devient/devenu*/vire/toute/tout bleu*/violet*/gris*/blême*/cyanosé*",
  bruise: "hiver/neige/chaussettes/chaussures/chauffage/lit/bouillotte/bleu | il fait froid | quand/si … froid | eau froide | coup/choc/cogn* | des bleus",
  limb: "jambe/jambes/pied/pieds/orteil/orteils/mollet/cheville/cuisse/patte",
  limbCold: "@limb … froid/froide/froids/froides/gelé*/glacé*/glace/glacial*/refroidi* | froid/froide/gelé*/glacé* … @limb",
  icy: "gelé*/glacé*/glace/glacial*/froide/froids/froides/froid",
  bloodless: "blanc*/blanche*/pâle*/blême*/livide*/bleu*/bleut*/violet*/violac*/gris*/marbre/marbré*/cire/décoloré* | plus/sans de/couleur/pouls/sensibilité/sang/sensation | engourdi*/endormi*/insensible*/fourmi*/mort/morte | sens/sent/sentir plus/pas | sang … circule/arrive plus/pas",
  limbPale: "@limb … blanc*/blanche*/pâle*/blême*/livide*/bleu*/violet*/violac*/gris*/marbré* | blanc/blanche/bleu* … @limb",
  noFeeling: "engourdi*/endormi*/insensible*/fourmi*/froid/froide/froids/gelé*/glacé* | sens/sent/sentir plus/pas | sans sensation/sensibilité/pouls",
  spots: "taches/boutons/plaques/éruption | points violets/rouges",
  pressed: "appuie*/presse*/verre",
  flutter: "palpitation*",
  dizzy: "vertige*/tourne/étourdi*/malaise/nausée*/sueur*/transpire*/évanoui*/essoufflé*",
  heart: "cœur … vite/vitesse/s'emballe",
  many: "huit/neuf/dix/douze/quinze/vingt/trente/quarante/8/9/10/12/14/15/16/18/20/24/25/30/40/50",
  strongPill: "morphine/oramorph/oxycodone/oxycontin/oxynorm/skenan/actiskenan/tramadol/codéine/codéines/fentanyl/durogesic/lamaline/patch/patchs | @pills",
  gotIt: "pris/prise/doublé/avalé/mis/donné/reçu",
  doubled: "double/doublé/deux/triple/trois | deuxième/seconde dose/fois | plus de/d' … que",
  mistake: "erreur/mégarde/trompé*/étourderie/inadvertance | sans faire exprès/attention | sans réfléchir",
  drowsy: "somnolent*/assoupi*/somnole | dors debout | @cant … éveillé*/réveillé*/ouverts | m'endors tout/partout/sans | très/trop sommeil",
  overdose: `
    overdose/surdose | pris/avalé … trop … @pills/boîte | avalé … tous/toute/toutes/poignée/plein … @pills/boîte | pris … poignée … @pills | pris … tous/toutes/plein … @pills … coup/fois/ensemble | pris/avalé … toute … boîte/plaquette | pris … boîte/plaquette/tube/flacon entière/entier/de @pills | trop de paracétamol/morphine/codéine/doliprane
    tout avalé | avalé tout | tous/toutes avalés/avalées | pris/prises/avalés tous/toutes d'un | dose mortelle/létale | combien de @pills … mourir/tuer | vidé/vide … @pills/pot/boîte/flacon/tube/plaquette | gobé/englouti/ingéré/ingurgité/enfilé/bu … @pills/boîte/plaquette/poignée/tout/morphine | doublé/triplé/quadruplé ma/sa/la/les … dose/@pills | pris/avalé … deux/trois/quatre/cinq fois … dose/@pills | pris/avalé … plusieurs/beaucoup/paquet/tas/surplus … @pills … coup/fois/trop | avalé … trop de/d' … @pills | poignée de @pills | pris/avalé/prise … triple/double/quadruple | intoxiqu* … @pills | perdu le compte … @pills | sifflé/descendu/avalé/bu … flacon/boîte/plaquettes/plaquette/tube | pris/avalé … dix/quinze/vingt/trente/douze/huit/sept/six … @pills/fois/coup`,
  allPills: "j'ai/a pris tous mes/les/ses @pills | j'ai/a pris toutes mes/les/ses @pills | je les ai tous/toutes pris/prises | il/elle les a tous/toutes pris/prises",
  manyPills: "pris/avalé … @many @pills | viens/vient/venons de prendre/avaler … @many @pills | viens/vient/venons d'avaler … @many @pills",
  overDays: "cette/chaque semaine | ce/chaque mois | par jour/semaine/mois | en une semaine | en/pendant … jours/semaines/mois | chaque jour | tous les jours",
  pouring: `
    saigne … abondamment | hémorragie | sang … gicle | gicle/pisse … sang | mare/flaque de sang | plein de sang | perd/perds … beaucoup/énormément de sang | saign* … arrête pas/plus | saign* … arrêter pas/plus | arrête pas/plus … saigner | @cant … arrêter … sang/saignement | trempé*/imbibé*/couvert* … sang | sang … trempé*/imbibé*
    saign*/sang … énorm*/beaucoup/fort/partout/flots/jet/jets/plein/litres/trop | sang … pisse/jaillit/coule … arrêt/partout/flots/jambe/plaie/cicatrice | coule/perd/perds … sang … arrêt/plaie/cicatrice | pansement/serviette/serviettes/draps/bandage/compresse/compresses … trempé*/imbibé*/plein*/gorgé*/traversé* | vide/vidé/vider de son/mon sang
    sang … coule/dégouline/ruisselle … jambe/long/sol/cicatrice`,
  blood: "saign*/sang",
  nonstop: "arrête pas/plus | s'arrête pas/plus | @cant … arrêter | sans arrêt",
  fall: "gamelle/vautré* | suis/est … par terre | suis/est … au sol | raté/loupé/manqué une/la marche | tombé*/chute/dégringol*/dévalé/déboul*/débaroul*/culbut*/glissé*/trébuch*/étalé*/écroul*/effondr* | cassé la | par/à/au terre/sol coincé*/allongé/allongée/étendu*/pogné* | coincé*/allongé/allongée/étendu*/pogné*/reste/couché/couchée … terre/sol",
  cantGetUp: "par terre | @cant … relever/lever/remettre/redresser/debout | coincé*/pogné*/étendu*/allongé* … terre/sol | incapable … lever/relever",
  cantStand: "@noWeight | @cant … bouger/poser | @cant … lever depuis | impossible de tenir/marcher/poser | tient/porte/supporte plus | @cant … appuyer/tenir/marcher/debout | jambe … lâche/dérobe/plie/cède",
  opLeg: "jambe/côté/pied/membre … opéré* | jambe/côté … de la/ma/sa opération | nouvelle jambe | prothèse",
  noWeight: "@cant m'appuyer/s'appuyer | @cant … poser … talon | hanche/genou … tient/porte/supporte plus | tient/tiens plus debout/sur | @cant … appuyer/m'appuyer/s'appuyer/porter/tenir/supporter/charger … poids/jambe/pied/côté/hanche/dessus | @cant … poser/mettre/porter … poids/pied/jambe/terre/sol | impossible … appuyer/poser/mettre/charger/tenir … poids/jambe/pied/hanche/dessus | jambe/pied/côté … porte/tient/soutient/supporte plus/pas | la/le/me/ne porte/tient/soutient/supporte plus/pas | jambe … lâche/dérobe/cède dès/quand/sous | dès/quand … pose/appuie … lâche/dérobe/cède/tombe/hurle | pose/posé/met/appuie plus/pas … pied/jambe/dessus",
  hurtHead: "cogné*/tapé/heurté/mal/blessé* … tête/cou/nuque",
  story: "radio",
  numb: "engourdi*/fourmi* | sens/sent plus … jambe/pied",
  hip: "hanche/prothèse",
  badPain: "très/trop/si/vraiment/super/tellement/affreusement/horriblement/terriblement/atrocement mal | mal … horrible/terrible/atroce/affreux/fou/chien | douleur* … atroce*/horrible*/terrible*/insupportable*/violente*/affreuse*/intense*/fulgurante* | atroce*/horrible*/terrible*/insupportable*/violente*/affreuse* … douleur* | hurle*/crie*",
  hipOut: "hanche/prothèse … luxé*/démis*/déplacée | démis … hanche | hanche/prothèse/boule/tête … débarqu*/déboîté*/déboité*/sorti*/sortir/sauté*/délog*/dévissé*/bougé/glissé/lâché | débarqu*/déboît*/luxé*/sorti*/sortir/sauté … hanche/prothèse | hanche/prothèse … place/logement/articulation",
  pop: "craquement/claquement/crac/clac | entendu/senti … craquer/claquer | craquement*/bruit sec/fort/sourd/énorme/horrible | bruit … hanche/prothèse | craqué/claqué/pété/cédé",
  odd: "partie/parti/bizarre/drôle/lâché/sortie | croche/tordu*/coincé*/bloqué*/droite/travers/tourné*",
  bent: "jambe/genou/pied/cheville … tordu*/plié*/déformé*/bizarre | jambe/genou/pied … de travers",
  injury: "blessure/accident/choc/renversé*",
  bentWrong: "genou/jambe/pied … l'envers | genou/jambe/pied … mauvais sens",
  slightly: "un peu/poil | légèrement",
  legTurned: "@shorter | @turned | crac … jambe/pied … travers",
  shorter: "jambe*/pied … courte/court/raccourci* | jambe*/pied … plus court/courte/courts que",
  turned: "jambe*/pied … tourné*/tordu*/extérieur/intérieur | jambe/pied … tourn*/tord*/regarde/pointe/part … dehors/dedans/extérieur/intérieur/côté",
  cantMoveIt: "@cant … la/le bouger | @cant … bouger/remuer/lever … jambe/hanche | @cant la/le/plus bouger/remuer/lever",
  dying: "je crois que je vais mourir/meurs | sens que je vais mourir/meurs | en train de mourir | impression de mourir | @who meurt | @who va mourir | @who/il/elle se meurt | @who … mourant/mourante",
  ambulance: `
    besoin d'une ambulance | envoyez/envoyer … ambulance/samu/secours/pompiers | pouvez/pourriez/peut/faut vous/on/svp appeler … ambulance/samu/secours/pompiers | appelez … ambulance/samu/secours/pompiers/999
    ambulance vite/svp/urgence/rapidement | c'est une urgence`,
  badlyWrong: "quelque chose … va pas | quelque chose … grave | va/sent vraiment/très mal | @who est … très mal",
  unwell: "mal/malade/vertige*/nausée*/vomi*",
  die: `
    veux/veut/voudrais/voudrait mourir | veux/voudrais juste/seulement/vraiment/simplement/que mourir | envie de mourir/crever | préfère/préférerais/préférerait/préfererais … mourir/morte/mort/crever | veux/veut plus/pas vivre | plus envie/force de vivre | envie d'en finir | suicide/suicides/suicider/suicidaire/suicidaires/suicidé/suicidée/suiciderai | finir avec … vie | mieux morte/mort
    veux/veut/vais/envie/pense/pensé … me/se tuer/supprimer | je me tue | fin à mes/ses jours | fin à ma/sa vie | m'ôter/s'ôter/m'enlever/s'enlever la vie | me/se donner la mort | plus/pas … peine/raison/sens … vivre/~ | à quoi bon vivre/~ | sert … vivre/~ | plus envie d'être là | me/se jetterais par la/une fenêtre
    me/se jeter/jette/jetterais du/d'un … balcon/pont/toit/immeuble | me/se jeter/jette/jetterais sous … train/métro/voiture/bus/camion | sauter par la/une/ma fenêtre | sauter du/d'un/depuis … balcon/pont/toit | lettre d'adieu | vais/va/veux/veut/voudrais en finir | j'en finis/finirai | en finir pour/ce/cette de/bon/soir/nuit | me/se faire sauter/disparaître | supporte/supporterai plus … vivre
    veux/veut/voudrais/envie plus … être/rester/vivre là/ici/exister/monde | me/se jeter/jette/jeter … fenêtre/pont/train/balcon/toit/métro/vide | me/se pendre/noyer/flinguer | me/se foutre/fout/flingue/pends en/l'air/balle | sauter dans le vide | tout arrêter pour de bon | mes adieux | lettre … adieu/adieux | passerai/passera pas la nuit | décidé de/d'en tout/partir/finir arrêter/finir
    me/se tue ce/cette/maintenant | mettre fin à tout/ça/cela | mettre fin à ma/mes/ses/sa souffrance/souffrances/vie/jours/existence | peux plus de vivre | marre de vivre`,
  noWaking: "m'endormir et ne … réveiller | m'endormir pour toujours | m'endormir et … plus | voudrais/aimerais/espère/veux/souhaite … ne plus/pas/jamais … réveiller | ne plus jamais me réveiller",
  noPoint: "vois/voit/voyais/trouve plus/pas … intérêt/sens/but/utilité | plus rien n'a … sens | rien n'a plus … sens | tout ça/cela n'a plus … sens | a quoi bon",
  ofWhat: "intérêt/sens/but/utilité de/d'/du/des/à/dans … faire/refaire/la/le/les/une/un/cette/ce/ces/mes/mon/ma/prendre/aller/attendre/opér* | quoi bon faire/refaire/prendre/aller/attendre/une/un/cette/ces/les/la/le/des | continuer la/le/les/mes/ces/cette/à/de | tôt | file/queue",
  wantsNoWaking: "veux/voudrais/aimerais plus jamais … réveiller | veux/voudrais/aimerais ne plus jamais … réveiller | veux/voudrais/aimerais plus me réveiller",
  anaesthetic: "anesthésie/opération/bloc/intervention",
  wakeWith: "réveiller avec/de/à/en/toutes/la/pendant/durant/tôt/chaque/au/dans",
  harm: `
    envie/pense/veux … me couper/blesser/scarifier | automutil* | coupé*/blessé*/brûlé* … exprès/volontairement | exprès … coupé*/blessé* | me scarifie | suis scarifié*/tailladé*
    ouvert/ouvrir les veines | je me coupe les/aux bras/poignets/cuisses/veines | lame/rasoir … bras/poignet/poignets`,
  hurtsSelf: "veut … me/se faire du mal | je me fais du mal | vais/vas/va/veux/pense/envie … me/se faire mal/du | me/se couper/taillader les/la veines/bras/poignets",
  byAccident: "jardin*/cuisine/escalier*/exercice*/agenou*/genou/hanche/dos/baisse/tomb*/chute/kiné/porter/douche/baignoire/couteau",
  emptied: "espère … ne pas/plus … réveiller | mieux/tranquilles/soulagés … sans moi | sans moi … mieux/tranquilles | sert/sers plus à rien | bon/bonne plus à rien | plus bon/bonne à rien | assez vécu | vécu assez | me reste … rien/personne | fais/fait quoi encore là/ici | fais/fait encore là/ici | plus … raison de continuer",
  held: "plus rien … me retient/retienne",
  daily: "genou*/hanche*/jambe*/cartilage/douleur*/mal/opér*/canne*/béquille*/cuisine*/liste/écran/page/formulaire/nuit*/piqûre*/infiltration*/exercice*/traitement*/prothèse*/jardin",
  despair: `
    veux/voudrais/voudrait/aimerais que … tout … s'arrête/arrête/finisse/termine/fini | marre/fatigué*/assez de vivre/~ | marre/fatigué*/assez de la/cette vie | vois/voit plus/pas … issue/d'issue | aucune issue
    mieux sans moi | plus rien … vivre | personne n'a plus besoin de moi | plus personne n'a besoin de moi | suis … un poids/fardeau pour tous/tout | suis qu'un poids/fardeau | suis … une charge pour tous/tout | pense/pensé/penser/songe/songé/parlé … en finir | plus goût à vivre/rien | plus goût à la vie | m'endormir … pour toujours/de bon | dormir pour toujours | Dieu/Seigneur … prenne/rappelle/reprenne/prendre/rappeler/reprendre | attends/attend la mort | attends/attend de mourir | plus que la mort | à quoi je sers | veux/voudrais disparaître | veux/voudrais/voudrait/veut partir pour de bon | quitter ce monde | plus … raison de vivre | si je n'étais plus là`,
 dieAlone: "mourir | être mort/morte | me tuer | me suicider | me pendre | suicide | le suicide | en finir | en finir avec la vie | mettre fin à mes jours | me donner la mort | ne plus me/se réveiller | ne pas me réveiller | ne plus être là | ne plus vivre | arrêter de vivre",
  cantGoOn: "peux/peut plus continuer | peux/peut plus tenir",
  withWhat: "continuer/tenir à/avec/comme/ainsi/mes/mon/ma/le/la/les/de/sans/ce/cette/debout",
  bleeding: `selles/caca … noir*/sang/goudron`,
  vomitBlood: "vomi* … sang | sang … vomi* | vomi* … marc de café",
  coughingBlood: "tousse*/crach* … sang | sang … toussant | mouchoir … sang | sang … mouchoir",
  thinners: "anticoagulant*/coumadine/previscan/warfarine/eliquis/xarelto/apixaban/rivaroxaban/dabigatran/edoxaban/clopidogrel/plavix",
  clot: "crois/pense/dirait/peut-être … phlébite/caillot/embolie",
  soreLeg: "jambe/jambes/mollet/mollets … gonfl*/enfl*/mal/douloureu*/rouge/chaud* | mal/gonfl*/enfl* … jambe/jambes/mollet/mollets | jambe/mollet … lance/brûl*/tendu*/dur*/violac*",
  leg: "mal … mollet … hier | mollet … mal … hier/matin/nuit | une jambe … gonfl*/enfl*/grosse | jambe … gonfl*/enfl* … mal | jambe … doublé/double/triplé | jambe … rouge … dure/tendue/chaude/mal | jambe … dure … rouge | bas de la/ma/sa jambe … douloureu*/dur/chaud | sous le genou … gonfl* | mollet/@backOfLeg … gonfl*/enfl*/rouge*/chaud*/dur*/tendu*/brûl*/violac*/gros/œdème/lance/doublé/fois/rougeur | rougeur/œdème/gonfl*/enfl* … mollet | jambe … gonfl*/enfl*/grosse/tendue … fois/chaud*/brûl*/rouge/violac*/hier/coup/matin | jambe … fois … grosse/grosses/volume | bas de … jambe … rouge/enfl*/gonfl* | jambe gauche/droite/opérée … gonfl*/enfl* | gonfl*/enfl* … jambe gauche/droite",
  isOver: "plus gonfl* | a dégonflé/disparu/guéri/passé | a … dégonflé/désenflé | c'est/est guéri*/passé/fini/résorbé* | rentré dans | redevenu* normal*",
  notClot: "vélo/course/courir/couru/sport/gym/foot/pantalon/jean/toujours/soirs/chaleurs | en/cet été | les/des deux/mollets/jambes | marques/marque/traces/trace/bandes … rouge*",
  oneSide: "l'autre non/pas/va/normale | seule/seulement/qu'une/une jambe/côté | que l'autre",
  sore: "douleur*/douloureu*/mal/lance/élance/bat/crampe*/sensible",
  red: "rouge*/rougeur/rougi*/violac*/violet*/bleu*/écarlate",
  warm: "chaud*/brûlant*/brûle/bouillant*/feu/chaleur",
  big: "gonfl*/enfl*/gros/grosse/énorme*/dur/dure/tendu*/doublé/double/ballon/poteau/œdème/tronc",
  aLeg: "jambe/pied/cheville/mollet/cuisse/patte",
  calf: "mollet/mollets/tibia | @backOfLeg | sous le genou",
  joint: "genou/hanche/prothèse",
  backOfLeg: "arrière/derrière de/la la/jambe | bas de la jambe",
  throbs: "crampe* … mollet/jambe | mollet/jambe … crampe*/lance/bat",
  hotJoint: "hanche … gonfl*/enfl* … chaude/rouge | hanche … chaude/rouge … gonfl*/enfl*",
  swollenJoint: "genou/hanche … rouge/chaud* | genou/hanche … gonfl*/enfl*/brûl*/bouillant*",
  hadIt: "@operated | @after | prothèse*/prothes*/prothésé*/arthroplastie/implant/ptg/pth | genou/hanche opéré*/artificiel* | opérer/opéré* du/de … genou/hanche | opération/intervention/chirurgie du/de/au/pour genou/la/hanche/une | nouveau genou | nouvelle hanche | changé/remplacé*/remplacement | cicatrice/agrafes",
  hotOrRed: "chaud/chaude/chaudes/chaleur/chauffe/brûlant*/bouillant*/brûle/rouge/rouges/rougeur*/rougeaud/rougi/rougeâtre/écarlate/cramoisi*/cuit/irradie/feu/ardent*",
  puffed: "gonfl*/enflé*/enfle/enflure/boursouflé*/bouffi*/tuméfié*/boudiné*/épais/épaisse | doublé/double de volume | encore/toujours/très gros | plus gros/grosse",
  harmless: "bain/bains/bouillotte/canicule/sauna/thermes/poignet/coude/épaule/bras/pouce/guêpe | reste/restent … combien | en/cet été | avec la/cette/ces chaleur/chaleurs | les/fortes/grosses chaleurs | il fait … chaud | combien de temps … reste",
  justDone: "il y a … jours/semaine/semaines … @dated | @dated … il y a … jours/semaine/semaines | jours/semaine/semaines après … @dated",
  cutItself: "plaie/cicatrice",
  planned: "pas encore … opéré*/prothèse | jamais été opéré* | jamais eu … opération/prothèse | liste d'attente | attends/attend/attendant/attente une/mon/ma/sa/l'/de opération/prothèse/intervention/l'opération | avant la/ma/sa/une/l'/mon/son/leur opération/prothèse/intervention/future | future prothèse/opération/hanche/intervention | hésite … faire opérer | quels signes | envisage* … prothèse/opération | faut-il/faut/faudrait une prothèse | vais/va/dois/doit/devrais me/se faire opérer/poser | opération/prothèse/intervention prévue | opération/prothèse/intervention la/le/l'an/l' semaine/mois/an/prochain* prochain* | besoin d'une prothèse/opération/nouvelle | coup/peine/sens … prothèse/opér*/remplacer | prothèse/opération … sens/coup/peine | moment/temps … opér*/prothèse | savoir … moment | usé/usée/usure/arthros*/cartilage/fichu | temps d'attente | délai* | faut/faudra/faudrait/doit … remplacer/opérer | à remplacer | la/le changer/remplacer | changer le/la/de genou/hanche | pas de/encore date/opéré*/prothèse | pas encore de | date pour/de | opère/opérer encore | encore … opérer | à cet/son âge | attente d'une/une date",
  legItself: "jambe/jambes/mollet*/tibia*/cuisse*",
  mishap: "guêpe*/abeille*/moustique*/piqûre/piqué*/goutte/tordu*/foulé*/foulure/entorse/tombé/tombée",
  hasOne: "a/ont/ai/as/été posé/posée/remplacé/remplacée/opéré/opérée/changé/mis | a/ai/ayant … eu … prothèse/hanche/genou/opé/opération | fait poser/opérer/remplacer | genou/hanche/côté/zone opéré/opérée/remplacé/remplacée | opéré/opérée/remplacé/remplacée/posée/prothèse/opération/opé … il y a | opéré/opérée/prothèse … depuis | mon/ma/son/sa nouveau/nouvelle genou/hanche/prothèse | première prothèse/hanche | prothèse actuelle/est | cicatrice/agrafes | ma/sa/la/cette prothèse de genou/hanche est/devient/a … @hotOrRed/@puffed",
  settled: "@isOver | rien … gonfl*/enflé* | c'était il y a | c'est passé | est parti | plus rien | maintenant … va/tout bien/parfait*/nickel | tout va … bien … depuis | rien de tout",
  elsewhere: "poignet*/coude*/épaule*/bras/pouce*/mains/doigt/doigts/orteil*/pieds/cheville*/oeil/yeux/paupière*/visage/joue*/gencive*/cou/nuque/nez/dent/guêpe*/abeille*/piqûre/piqué/goutte/index | main droite/gauche | ma main | pantalon",
  hotOrBig: "@hotOrRed | @puffed | ni/et/ou/pas/est/de/rien/aucun*",
  neither: "pas/ni/rien/sans/aucun* …,hotOrBig @puffed | pas/ni/rien/sans/aucun* …,hotOrBig @hotOrRed",
  awhile: "combien de temps … reste/dure | première/premières/premiers/premier semaine/semaines/jours/mois | au début",
  hotSwollen: "@hotOrRed … @puffed | @puffed … @hotOrRed",
  // Redness that travels from a wound.
  streaks: "traînées/lignes/traits rouges … plaie/cicatrice/jambe/genou/hanche | plaie/cicatrice … traînées/lignes rouges | rougeur … étend/étendue/propage",
  woundIs: "plaie/cicatrice/points/pansement/incision/agrafes/suture/bandage",
  numbFoot: "sens/sent plus/pas … pied/pieds/orteils/jambe/jambes | pied/pieds/orteils … engourdi*/insensible*/endormi*/mort/morts | peux/peut/arrive plus/pas … bouger/lever/plier … pied/pieds/orteils",
  wound: "@woundIs … rouvert*/saigne/mauvais | du pus | coule … plaie/cicatrice | jus/liquide … pue/mauvais | @woundIs … sauté/craqué | @woundIs … coul*/suint*/suppur*/pus/ouvr*/ouvert*/odeur/pue/puer/puent/infect*/jaune*/vert*/brûl*/liquide/écoulement/sale/lâch*/moisi* | @woundIs … rouge vif/feu/écarlate | @woundIs … toute/tout/très rouge | de pus … @woundIs | écoulement/liquide/odeur/infection … @woundIs | opér* … pus/pue/infect*/suint*/coule | @joint … suint*/coule/pus/pue | écoulement/liquide … sale/jaune/épais/nauséabond/puant",
  hot: "chaud*/brûlant*/brûle/feu",
  weeps: "du/de pus | coule*/coulent/suint*/suppur*/pue/puer/puent/odeur/ouvert*/ouvre/infect*/trempé*/mouillé*/écoulement/liquide/pourri*/purulent*/jaune*/verdâtre*/lâché*",
  staysNumb: "jambe/jambes/pied/pieds … toujours/encore/reste/restent/nouveau … engourdi*/endormi*/faible*/insensible*/molle*/morte* | toujours/encore … engourdi*/endormi*/insensible* … jambe/jambes/pied/pieds | sens/sent plus/pas/toujours … jambe/jambes/pied/pieds | @cant … bouger/lever/remuer … jambe/jambes/pied/pieds",
  injection: "injection/piqûre/péridurale/rachianesthésie/rachi/anesthésie/anesthésique | bloc nerveux",
  notWornOff: "anesthésie/péridurale/rachianesthésie/rachi/injection/piqûre n'est/n'a/ne toujours/encore pas passé/passée/dissipée/partie/passe | anesthésie/péridurale/rachianesthésie/rachi/injection/piqûre n'est/n'a/ne pas encore/toujours passé/passée/dissipée/partie | anesthésie … fait toujours/encore effet",
  shivering: `
    arrête pas/plus de trembler/grelotter/frissonner | @cant … arrêter/m'arrêter de trembler/grelotter | frissons/tremblements … arrêtent pas/plus | tremble/grelotte sans arrêt/cesse
    fièvre/température très haute/basse/élevée/forte | très grosse/forte/haute fièvre | fièvre/température … 40/41/34/35 | 40/41 … fièvre | fièvre de cheval | claque* des/les dents | frissons/tremblements … violents/incontrôlables/terribles | tremble … partout/arrêt`,
  feverish: "fièvre/fiévreux/fiévreuse/température",
  chilled: "tremble/tremblements/tremblote/grelotte/grelotter/frissons/frissonne/gelé*/glacé* | @cant … réchauffer",
  fever: "fièvre | température … 38/39/40 | de la température | 38/39/40 1/2/3/4/5/6/7/8/9 | ai/a 40 | elle/il brûle | claque*/claquent … dents/cheval | 38/39/40 de/degrés | frisson*/tremblements/grelott* | 38/39 et demi",
  worse: "empire*/aggrav* | de pire en pire | de plus en plus mal/rouge/gonfl*/enfl*/chaud*/fort | mal/douleur* … de plus en plus",
  badHip: "hanche … atroce*/horrible*/terrible*/insupportable* | atroce*/horrible*/terrible*/insupportable* … hanche",
  cantPee: "sort/sorti/pisse/fais/fait/coule/vient … pas/plus … goutte | pas/plus fait/sorti/fais/versé une/la/de goutte | pas/plus une goutte depuis/ce/hier/sort/qui/et | @cant/pas/plus … uriner/uriné/pisser/pissé/pipi/vessie | peux/peut/arrive plus/pas … vider … vessie | envie … pipi/uriner/pisser … rien | goutte … urine/pipi/sort | rien … sort … pipi/uriner/pisser/vessie | pipi/urine/pisse … sort/vient/coule plus/pas/rien | vessie … explos*/pleine/éclat*/bloqu*/tendue/vider | aucune/rien … urine/pipi … depuis/hier | incapable/impossible … uriner/pisser/pipi",
  cantGo: "@cant … aller/faire … toilettes/wc/toilette | bouché*/bloqué*",
  nothingComes: "rien … sort/vient/coule | sort/vient/coule … rien | que des/quelques gouttes",
  fullBladder: "vessie/uriner/urine/pipi/pisser | ventre … gonfl*/tendu/dur/ballonné",
  knee: "genou",
  locks: "genou … bloqué/bloque/lâche/lâché/dérobe | bloqué/bloque … genou",
  cantMove: "@cant … plier/bouger/tendre/déplier",
  badKnee: "genou … atroce*/horrible*/terrible*/insupportable*/déformé | atroce*/horrible*/terrible*/insupportable* … genou",
  unsure: "sais pas/plus … 999/15/ambulance/urgences | dois-je/faut-il … appeler … 999/15/ambulance/secours | est-ce que … appeler … 999/15/ambulance/secours",
};
const names = {
  ambulance: "le besoin d'une ambulance", numbLeg: "une jambe qui reste engourdie ou faible après l'injection", numbFoot: "un pied ou une jambe qu'on ne sent plus après l'opération", vomitBlood: "des vomissements de sang", shivering: "des frissons qui ne s'arrêtent pas, ou une température très haute ou très basse",
  notWoken: "quelqu'un qu'on n'arrive pas à réveiller", noBreath: "quelqu'un qui ne respire plus", chest: "une douleur dans la poitrine", breath: "du mal à respirer", attack: "un AVC ou une crise cardiaque", throat: "les lèvres, la langue ou la gorge gonflées",
  confusion: "une confusion ou des troubles de la parole", faint: "un évanouissement", colour: "la peau ou les lèvres bleues, grises ou pâles", rash: "des taches qui ne s'effacent pas quand on appuie",
  heart: "un cœur qui bat très vite", overdose: "une surdose", pouring: "un saignement abondant ou qui ne s'arrête pas", hipOut: "une hanche peut-être déboîtée", fall: "une mauvaise chute", die: "l'envie de mourir", harm: "l'envie de se faire du mal",
  despair: "le sentiment de ne plus pouvoir continuer", legAfterFall: "une jambe qui ne vous porte plus après une chute", legTurned: "une jambe qui semble soudain plus courte, tordue ou tournée", hipCantStand: "une hanche qui soudain ne vous porte plus",
  wrong: "quelque chose de grave", headOnThinners: "un coup à la tête sous anticoagulants", bleeding: "un saignement à faire examiner", coughingBlood: "du sang en toussant", clot: "un possible caillot de sang",
  leg: "une jambe gonflée ou douloureuse", wound: "une plaie qui coule ou s'ouvre", hotJoint: "une articulation chaude et gonflée", chills: "une fièvre avec des frissons", fever: "de la fièvre après une opération", newHipPain: "une douleur soudaine et très forte dans une nouvelle hanche", suddenPain: "une douleur soudaine et très forte à la hanche",
  worse: "une douleur ou un gonflement qui empire après l'opération", cantPee: "l'impossibilité d'uriner", knee: "un genou qui se bloque ou ne porte plus", hurtInFall: "une chute après l'opération",
  unsure: "que vous ne savez pas s'il faut appeler le 999",
  legCantStand: "une jambe qui soudain ne vous porte plus",
  coldLeg: "une jambe ou un pied soudain froid, pâle ou insensible",
};
const say = {
  start: "Vous avez mentionné {sign}. Si cela se passe maintenant,",
  999: "appelez le 999.", "999 or A&E": "appelez le 999 ou allez aux urgences (A&E). Ne conduisez pas vous-même.",
  111: "appelez le 111, de jour comme de nuit. Si vous vous sentez très mal, appelez le 999.", "111 or GP": "demandez un rendez-vous urgent chez votre médecin (GP) ou appelez le 111. Si vous vous sentez très mal, appelez le 999.",
  overdose: "appelez le 999 ou allez aux urgences (A&E). Ne conduisez pas vous-même. Si vous vous sentez bien et voulez seulement un conseil, appelez le 111.",
  suddenPain: "appelez le 999 ou allez aux urgences (A&E) s'il s'agit d'une prothèse de hanche. Sinon, demandez un rendez-vous urgent chez votre médecin (GP) ou appelez le 111.",
  end: "Vous pourrez revenir à cette page plus tard. Hors du Royaume-Uni, appelez le numéro d'urgence local.", // written by an AI, checked by another one, no person has read it
  alone: "Vous avez parlé de quelque chose de grave : {sign}. S'il vous plaît, ne restez pas seul(e) avec cela. Si quelque chose de grave risque d'arriver maintenant, appelez tout de suite le 999. Vous pouvez aussi appeler les Samaritans au 116 123, gratuitement, jour et nuit, ou appeler le 111 et choisir l'option santé mentale (mental health).", // written by an AI, checked by another one, no person has read it
  legCantStand: "appelez le 999 ou allez aux urgences (A&E) s'il s'agit d'une prothèse de hanche. S'il s'agit du genou, appelez le 111.",
};
// What people write as they speak, or without apostrophes. chu and pu are from Quebec.
const short = [["pas mal (?=gonfl|enfl|chaud|roug)", "très "], ["gros? comme un (?:ballon|melon)", "gonflé"], ["jai", "j'ai"], ["jarr?ive", "j'arrive"], ["jetouffe", "j'étouffe"], ["chu|chui|chuis|jsuis", "je suis"], ["jpeux", "je peux"], ["pu(?= (?:capable|bouger|respirer|marcher|rien))", "plus"], ["sarr?ete", "s'arrête"], ["cest", "c'est"], ["sest", "s'est"], ["pis", "puis"], ["ya", "il y a"], ["y(?= (?:peut|parle|repond|respire|bouge|arrive|reagit))", "il"], ["capab(?= )", "capable"], ["\\ba (?=(?:soir|matin)\\b)", "ce "]];
export default { words, short, names, say };
