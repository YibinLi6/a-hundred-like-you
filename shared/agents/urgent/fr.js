// How people write in French that something urgent is happening. en.js says how such a file works.
const words = {
  who: "maman/papa/mère/père/mari/femme",
  quiet: `couper les | en finir avec ce/cette/ces | meurs/mourir de/d'envie/d'impatience | grand air | tombé/tombée amoureuse/malade | vivre en/seul/seule/avec/comme/ici/sans/ainsi
    peux/peut plus/pas marcher/rester/plier … longtemps/loin/beaucoup/bien/sans | lever d'un/d'une/de/du ma/mon/lit/canapé/fauteuil/chaise
    essoufflé*/respirer/souffle/étouffe … monte/monter/escalier*/côte`,
  no: "pas/sans/jamais/aucun*/ni",
  turn: "mais/et/car/parce/depuis/maintenant/quand",
  past: "il y a … ans/mois | l'an/l'année/l'été/l'hiver/mois dernier/dernière | en 19*/20* | quand j'étais/j'avais | dans ma jeunesse | c'est loin | née/naissance | né avec",
  asks: "combien/risque/risques/danger | peur de/d'avoir/d'être/que",
  maybe: "si/peut/peuvent/pourrait",
  cant: "peux/peut/arrive/n'arrive/réussit pas/plus | peux/peut même plus/pas | impossible",
  sudden: "soudain*/brusquement/subitement | tout à coup | d'un coup | depuis ce/hier/cette | ce matin/soir | cette nuit | aujourd'hui/hier",
  operated: "depuis … opération/intervention/retour | opéré*/opération … il/hier/lundi/mardi/mercredi/jeudi/vendredi | ma/sa/la nouvelle hanche/prothèse | douleur … dans la prothèse | mon/son nouveau genou | de l'hôpital | été opéré/opérée",
  after: "après … opération/intervention/prothèse",
  chest: "douleur*/oppression/pression/poids/serre … poitrine | mal … poitrine | poitrine … serre/mal/brûle",
  breath: "@cant … respirer | mal/peine à respirer | manque d'air | j'étouffe/s'étouffe | respire … vite/mal | respiration … rapide | essoufflé/essoufflée d'un/soudain",
  attack: "train/impression de faire … AVC/infarctus/crise | crois/dirait/pense … AVC/infarctus/cardiaque",
  throat: "lèvre*/langue/gorge/bouche … gonfl*/enfl*/ferme | gonfl*/enfl* … lèvre*/langue/gorge",
  slurred: "bafouille | articule … mal/plus/pas | trouve plus/pas ses mots | sait plus/pas où elle/il est | me/nous reconnaît plus/pas",
  confused: "confus/confuse/désorienté/désorientée/délire | parle … bizarre*/drôle*/mal | dit/raconte n'importe",
  faint: "évanoui*/syncope/effondré/effondrée | perdu/perd connaissance | inconscient/inconsciente | fait un malaise | se réveille plus | @cant … réveiller | dans les pommes",
  colour: "lèvre*/visage/doigt* … bleu*/gris*/pâle*/violet* | peau … bleu*/gris*/pâle*/marbré* | toute/très/tout pâle/grise/gris/bleue/bleu | blanc/blanche comme",
  spots: "taches/boutons/plaques/éruption | points violets/rouges",
  pressed: "appuie*/presse*/verre",
  heart: "cœur … vite/vitesse/s'emballe",
  overdose: "overdose/surdose | pris/avalé … trop/tous/toute … cachets/comprimés/médicaments/boîte",
  hipOut: "hanche/prothèse … déboîté*/luxé*/démis*/déplacée | déboîté/luxé/démis … hanche",
  fall: "tombé/tombée/chute/glissé/trébuché | @who est par terre",
  cantGetUp: "@cant … relever/lever/debout | par terre",
  cantStand: "@cant … marcher/debout/bouger/appuyer/poser",
  hurtHead: "cogné*/tapé/heurté/mal/blessé* … tête/cou/nuque",
  legTurned: "jambe*/pied … courte/court/tourné*/tordu*/extérieur/intérieur",
  hip: "hanche/prothèse",
  wrong: "quelque chose … va pas | quelque chose … grave | va vraiment/très mal | sent vraiment/très mal | @who est … très mal",
  die: `veux/veut/voudrais/envie/préfère … mourir | veux/veut … plus vivre | plus envie de vivre | envie d'en finir | suicid* | finir avec … vie | mieux morte/mort
    veux/veut/envie/pense … me/se tuer/supprimer | fin à mes/ses jours | plus/pas … peine/raison/sens … vivre`,
  harm: "veux/veut/envie/pense … me/se faire du mal | envie/pense … me couper | automutil*",
  leg: "mollet … gonfl*/enfl*/rouge/chaud | une jambe … gonfl*/enfl*/grosse | jambe … gonfl*/enfl* … mal/rouge/chaude",
  swollenJoint: "genou/hanche … gonfl*/enfl*/rouge/chaud*",
  wound: "plaie/cicatrice/points/pansement … coule/suinte/pus/ouvert*/rouvert*/saigne/mauvais/infecté* | du pus",
  fever: "fièvre/frissons/frissonne/grelotte | température … 38/39 | de la température",
  cantPee: "@cant … uriner/pipi/pisser | pas/plus uriné",
};
const names = {
  chest: "une douleur dans la poitrine", breath: "des difficultés à respirer", attack: "un AVC ou une crise cardiaque", throat: "les lèvres, la langue ou la gorge gonflées",
  confusion: "une confusion ou des troubles de la parole", faint: "un évanouissement", colour: "la peau ou les lèvres bleues, grises ou pâles", rash: "des taches qui ne s'effacent pas quand on appuie",
  heart: "un cœur qui bat très vite", overdose: "une surdose", hipOut: "une hanche peut-être déboîtée", fall: "une mauvaise chute", die: "l'envie de mourir", harm: "l'envie de se faire du mal",
  legAfterFall: "une jambe qui ne porte plus après une chute", legTurned: "une jambe qui semble plus courte ou tournée", hipCantStand: "une hanche qui soudain ne porte plus", wrong: "quelque chose de grave",
  leg: "une jambe gonflée", hotJoint: "une articulation gonflée avec de la fièvre", wound: "une plaie qui coule ou s'ouvre", fever: "de la fièvre après une opération", cantPee: "l'impossibilité d'uriner",
};
const say = {
  start: "Vous avez mentionné {sign}. Si cela se passe maintenant,",
  999: "appelez le 999.", "999 or A&E": "appelez le 999 ou allez aux urgences (A&E).",
  111: "appelez le 111, de jour comme de nuit.", "111 or GP": "demandez un rendez-vous urgent chez votre médecin (GP) ou appelez le 111.",
  end: "Cette page peut attendre. Hors du Royaume-Uni, appelez votre numéro d'urgence.",
  alone: "Vous avez parlé de quelque chose de grave : {sign}. Ne restez pas sans aide. Si quelque chose peut arriver maintenant, appelez tout de suite le 999. Vous pouvez aussi appeler les Samaritans au 116 123, gratuitement, jour et nuit, ou le 111 et choisir l'option santé mentale (mental health).",
};
export default { words, names, say };
