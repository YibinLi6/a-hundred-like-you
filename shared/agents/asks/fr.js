// What people ask in French. asks.js says what the lines are for, and phrases.js how they are written.
// "J'ai" is read as "j ai", and "est-ce" as "est ce".
export default {
  quiet: "aide/aidera/aiderait/marche/marchera une/un/l/la/le/cette opération/prothèse/genou/hanche/nouveau/nouvelle | opération/prothèse/genou/hanche … aidera/aiderait/changera",
  training: "exercice*/kiné*/rééducation/entraîn*/cours/séance*/musculation/équilibre/gymnastique/gym",
  n: "0*/1*/2*/3*/4*/5*/6*/7*/8*/9*",
  and: "et/ou",
  bare: `quoi/que/quel/quelle/quels/quelles/qui/quand/comment/combien/où/pourquoi/chose/choses/autre/autres/rien/tout/façon/manière | aid*/marche*/fonctionne*/sert/servir/utile/utiles/mieux/meilleur*/bien/bon/bonne/faire/fait/fais/possible/essayer/commencer/commence
    faut/passe/passer/savoir/sait/peut/peux/pourrait | premiers/premières/temps/tôt/vite/avant/après/ensuite/maintenant/plus/moins/très/beaucoup/vraiment/encore/déjà/souvent/jour/jours/fois | gens/personnes/personne/quelqu | étude*/recherche*/preuve*/prouvé | vie/quotidien*
    | est/sont/ce/c/il/y/a/ai/avez/qu/on/en/se/ça/cela/vous/nous/moi/conseill*/conseil/conseils/recommand*/idée/idées`,
  no: "ne/n",
  noAfter: "pas/plus | marche/monte/descends/bouge/plie/dors/suis/reste/fais/tourne/force | me/m lève/couche/assieds/baisse/penche/agenouille/réveille/retourne",
  wish: "veux/veut/voudrais/voudrait/aimerais/aimerait/adorerais/adorerait/rêve/espère/souhaite/retrouver/pouvoir/manque/aussi | à/de nouveau",
  doing: "agenouiller/dormir/conduire/marcher/monter/descendre/faire/plier/croiser/lever/pencher/laver/doucher/prendre/avoir/sentir/être/voyager/nager/danser/porter/mettre/appuyer/m/me/s/se",

  it: "est ce | c est | est ce que c est | es tu | tu es | êtes vous | vous êtes",

  sheet: "question/questions pour | question/questions à poser | que … demander | qu est ce que je … demander | écri*/prépar*/imprim* … feuille/questions/liste",
  hospital: "mon/notre/son hôpital",

  science: "preuve/preuves/prouvé*/étude/études/recherche/recherches/essai/essais/scientifique*/démontré*",
  without: "si … ne/n me/se/le/la … fais/fait/opère/opérer pas | si … pas … opération/opérer | sans opération/chirurgie | sans l/cette/une opération | sans me/se/être faire/opérer/opéré/opérée | éviter l/une/cette opération | au lieu de me/se/l opérer/opération/faire | alternative/alternatives",
  evidence: `qui/quoi/ce/quelque/rien … aide/aident/aidé/aider/aiderait/fonctionne/fonctionnent/améliore/efficace | m aide/aiderait … quoi | @training … utile/utiles/efficace/efficaces/sert/servent/aide/aident/peine/coup/marchent | utile/utiles/sert/servent/efficace/efficaces/peine … @training
    @science | @without | est ce/il vrai que | mieux que | meilleur que | que puis je faire pour | que peut on faire pour | que je peux/pourrais faire pour | comment … mieux/améliorer/apprendre/progresser/entraîner
    liste/temps/délai/délais d attente | choisir/changer … hôpital | autre hôpital | combien … conduisent/conduire/conduisaient`,
  onEvidence: "@training",
  may: `quand puis/pourrai/pourra/pourrais/pourrait/peut/peux/pourrons/dois/doit/est/faut/je/on/a/aura/vais | à partir de quand | combien de temps/jours/semaines/nuits/mois | est/serait ce/il … dangereux/sûr/risqué/prudent/normal/autorisé/permis/interdit/grave de/que/si
    dangereux/sûr/prudent/normal/grave/permis/interdit/autorisé de @doing | le droit de/d | puis je @doing | puis/peut/peux/peuvent … déjà/maintenant/encore/après/dès | trop tôt | que se passe t il si | qui … appeler/prévenir/appelle | dois/devrais je/elle/il appeler/m`,
  howTo: `puis je | je/on/il/elle peux/peut/pourrai/pourra/pourrais/pourrait | dois/devrais/devrait/doit/faut/faudra/faudrait je/il/on/elle | est ce qu il faut | comment je/puis/dois/on/faire/me/m/se/s/monter/descendre/dormir/soigner/entrer/aider/l/la/le/nettoyer | que dois/faut/devrais/faire/acheter/préparer/emporter/prévoir/éviter
    qu est ce que je dois/devrais/peux/fais | quoi faire/acheter/prévoir/préparer/emporter | de quoi … besoin | quelle/quel jambe/position/pied/côté/chaise | quelles chaussures | dans quelle position | qui va/peut/pourra/viendra … aider/occuper/s | ai/aurai/aura/avons je/t/nous … besoin | m en sortir | me débrouiller`,
  onRecovery: `points/agrafe*/plaie/cicatrice/pansement*/bas/caillot*/phlébite/anticoagulant*/piqûre*/comprimé*/cachet*/antidouleur*/codéine/morphine/constip*/laxatif*/gonfl*/enflé*/bleus/ecchymose*/glace/oreiller*/béquille*/déambulateur/canne/rampe/tapis/aspirateur/assurance/employeur/patron
    vis/vit/suis/serai/est/sera seul/seule | premiers/premières jours/nuits/semaines/mois | à la maison | chez moi/elle/lui | rentre/rentrer/rentrant/retour/sortir/sortie | prépar* | arrêt de travail/maladie`,

  went: "comment ça/cela s/c/est/a/se | comment s est/sont | comment ont/a | quels/quel résultats/résultat | quels sont les résultats | et pour/avec",
  worse: "pire/pires/mieux/meilleur*/bon/bonne/mauvais/mauvaise | moins bien/bon/bonne",
  compare: "c est beaucoup/peu/normal/courant/fréquent | est ce beaucoup/peu/normal/courant/fréquent | est ce que c est beaucoup/peu/normal | dans/au dessus/dessous la/de moyenne",
  meaning: "veut/veulent dire | ça/cela/que signifie/signifient | ne comprends/comprend pas | comprends/comprend pas | expliquez/explique/expliquer",
  wrong: "quoi/qu/ce/peut/quelque … mal tourner/passer/se | ça/cela … tourne/passe/passer/tourner mal | complication* | quels/les/des/il/y/a risque/risques/dangers | c est risqué/dangereux | opération risquée/dangereuse | est ce risqué/dangereux | le pire",
  safe: "dangereux/sûr/risqué/risque pour moi/elle/lui/quelqu/mon/ma | à mon/son âge",
  safeAlone: `est ce/il sûr/sans | est ce sans danger/risque | c est sûr/dangereux/risqué | est ce que c est sûr/dangereux/risqué/sans | est ce que c est sans danger/risque
    l/cette opération est elle sûre/dangereuse/risquée | est ce que l/cette opération est sûre/dangereuse/risquée | l/cette opération est sûre/dangereuse/risquée`,
  ill: "cœur/cardiaque/diabète/diabétique/tension/hypertension/asthme/bpco/cancer/rein/reins/foie/avc/infarctus/pacemaker/épilepsie/surpoids/obésité/obèse/fume/fumeur/fumeuse/démence/parkinson/ostéoporose/anémie/angine/cholestérol",
  doctor: `peux/puis/peut/peuvent/pourrais … opérer/opérée/opéré/opération … @ill | @ill … opérer/opérée/opéré/opération | sûr/sûre/dangereux/dangereuse/risqué/risquée … @ill | trop grosse/gros/faible/fragile … pour/opér*
    arrêter/arrête/suspendre/sauter … médicament/médicaments/cachet/cachets/comprimé/comprimés/traitement/aspirine/anticoagulant/anticoagulants/insuline | prendre/prends … avec … @ill/médicament/médicaments/aspirine/anticoagulants`,
  food: "que/quoi/quel/quels/quelle/quelles/quand/comment/puis/peux/peut/dois/doit/faut/est/sont/rien … manger/mange/boire/boive/aliment/aliments/alcool/vin/bière/café/pamplemousse/déjeuner | manger/boire … puis/peux/dois | régime/régimes/jeun/jeûne/jeûner/vitamine/vitamines/alcool/alimentation",
  behind: `seulement/juste @n | @n seulement/seulement | que @n | c est tout | les/et autres | et/le reste | @n autres | peuvent/pouvaient/ont/pu pas/plus | la plupart … pas | bien ou mal | bon ou mauvais | mauvais ou bon | beaucoup ou peu | c est vraiment/très/trop/bien/si peu | si/très/trop/vraiment peu
    pas beaucoup/terrible/énorme/énormément | espérais/pensais/croyais/attendais … plus/mieux/davantage | déçu*/décevant/décourag*/déprim*/triste/désespér*/espoir | avant l opération | qu avant | pourquoi si`,
  alike: `quel âge/âges | quels âges | mon/même/leur âge | vieux/âgés/jeunes que moi | comme moi | me ressemblent/ressemblaient | en quoi | qui sont/étaient ces/ils/les/ce/elles | hommes ou femmes | femmes ou hommes
    comment … choisi/choisis/choisies/sélectionné/sélectionnés/choisissez | en commun | étaient ils/elles`,
  coward: "je/j/il/elle/suis/est/me/c/d … lâche/ridicule/bête/idiot/idiote/stupide/égoïste/peureux/peureuse/froussard/trouillard | poule mouillée | j exagère",
  afraid: "ai/a/avons/avoir/très … peur | me fait/font peur | terrifi*/effray*/angoiss*/paniqu*/redout*",

  owner: `@it … nhs | fait/appartient … nhs | qui … fait/créé/gère/derrière ça/cela/cette/ce | qui … le/la/ce/cette site/page | qui … paie/paye/finance ça/cela/ce/tout | vendez/vendre/vend quelque/me/moi | me/nous vendre | @it gratuit/payant/officiel/fiable/sérieux
    une arnaque | de la pub/publicité | combien coûte ce/cette/ça/cela | @it de/d/dans/avec … hôpital/clinique | qu y gagnez`,
  source: "d où … viennent/vient/proviennent/sortent/tenez/tirez | comment savez/sais | comment le/pouvez savez/sais/vous | quelle/quelles est/sont la/les/vos/votre source/sources | pas possible/vrai | @it vrai/sûr/fiable/exact | sûr/sûrs de",
  guide: `@it … personne/humain/humaine/robot/bot/machine/médecin/docteur/infirmier/infirmière/ia/intelligence/ordinateur/réel/réelle | qui es tu | qui êtes vous | à/avec qui je/est/ai/parle/parlé/écris | parle/parler/discute à/avec … personne/humain/robot/machine/médecin/ia/quelqu
    y a t il quelqu/une | il y a quelqu | vous/te faire confiance | vous croire`,
  guideAlone: "et vous/toi",
  page: "à quoi ça/cela/sert sert/cette/ce | comment ça/cela marche/fonctionne | comment fonctionne ce/cette/ça | que puis je faire ici | que peut on faire ici | que je peux faire ici | que pouvez vous faire | que peux tu faire | c est quoi ce/cette/ça site/page",
  pageAlone: "qu est ce que c est | c est quoi | c est quoi ça | qu est ce que c est que ça/cette/ce | qu est ce que c est que cette/ce page/site | qu est ce que c est ici",
  privacy: "qui peut/voit/lit/verra/a voir/lire/ce/mes/ça/cela/accès | qui voit/lit | confidentialité | confidentiel/confidentiels/anonyme/privé/privés | gardez/conservez/enregistrez/partagez/vendez vous | où vont/va mes/ce/ça",
  lasts: `dure/durent/durera/dureront/tient/tiennent/tiendra une/la/les/ma/un/le/l/des/cette/mon prothèse/prothèses/genou/genoux/hanche/hanches/articulation/implant | dure/durent/durera/dureront/tient/tiennent/tiendra une/la/ma/un/le/mon nouvelle/nouveau prothèse/genou/hanche/articulation
    prothèse … dure/durera/tient/tiendra t | durée de vie`,
  elsewhere: `cataracte/épaule/épaules/coude/coudes/cheville/chevilles/poignet/poignets/hernie/vésicule/appendicite/amygdales/prostate/pacemaker/colonne/hallux
    opération/chirurgie du/des cœur/dos/cou/pied/pieds/yeux/cerveau | opération/chirurgie de la/l main/œil`,
  helloAlone: "bonjour/bonsoir/salut/coucou | bonjour/bonsoir à tous | bonjour/bonsoir madame/monsieur | ça va | bonjour ça va | comment allez vous | bonjour comment allez vous",
  thanksAlone: "merci | merci beaucoup/bien/infiniment/énormément | un grand merci | mille mercis | merci à vous/toi | merci pour votre/ton/cette/tout/l/la aide/réponse/ça/information | merci beaucoup pour votre/ton/cette/tout/l/la aide/réponse/ça/information | ok/parfait/super/bien/génial/non merci",
};
