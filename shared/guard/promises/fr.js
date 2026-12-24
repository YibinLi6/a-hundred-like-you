// How French promises something or gives advice. ../promises.js explains the lines.

export default {
  who: "vous/tu/elle/il/elles/ils/mère/maman/père/papa/femme/mari/genou/hanche/articulation/jambe/douleur/douleurs/opération/intervention/chirurgie/prothèse/patient/patiente/récupération/guérison/mobilité/force/vie/sommeil/équilibre/pas/mouvements",
  will: "pourrfut | arriverfut/réussirfut à | serfut capable de | allez/vas/va",
  may: "pouvez/peux/peut/pourriez/pourrais/pourrait | devriez/devrais/devrait pouvoir",
  small: "et/puis/alors/ainsi/que/vous/te/t/se/s/l/le/la/les/y/en/à/pouvoir/de/nouveau/bien/bientôt/sûrement/probablement/certainement/dans/après/d/ici/aussi/être/capable/sans/doute/votre/nouvelle/nouveau",
  page: "voir/verr*/trouv*/lire/lir*/entend*/recev*/chois*/décid*/faudr*/devr*/demand*/parler/parler*/dir*/dire/saur*/touch*/appuy*/imprim*/ajout*/changer/partag*/utilis*/enlever/ouvr*/écri*/montr*/recevoir/savoir/rappel*/répond*/apprend* | poserfut des/une question/questions",
  done: `à coup sûr | sans aucun/le doute/moindre | c est garanti/gagné/sûr/certain | comme neuve/neuf | pour toute la vie | pour la vie | tout se passerfut/passe/passera bien | marche/fonctionne/aide toujours/presque | ne marche/fonctionne/échoue jamais | n échoue jamais | est/sont garanti/garantie/garantis/garanties/assuré/assurée | tout irfut/se/va bien/passerfut/aller | vaudrfut la/le peine/coup | marcherfut/fonctionnerfut | taux de réussite est élevé/très/faible/bon | il est probable/certain/sûr/improbable que
    je/nous promets/promettons/garantis/garantissons | je vous/te promets/garantis | vos/tes/ses/les chances sont bonnes/élevées/faibles/grandes | vos/tes/ses/les chances sont très/assez bonnes/élevées/faibles/grandes`,
  should: `est/serait votre/la meilleure option/solution/décision/choix | est votre meilleur choix | à votre place | à votre/ta/sa place | si j étais vous/toi/elle/lui | je le/la/l ferais/annulerais | j attendrais | je me ferais opérer | n avez/as/a pas besoin … opération/médecin/chirurgien/kiné*/prothèse | est/a le/la/les meilleur/pire/meilleure/meilleurs hôpital/chirurgien/clinique/médecin/résultats | rien à perdre | le plus tôt serfut/possible | aucune/pas raison d/de inquiéter | serait/est une erreur
    devriez/devrais/devez/dois/devrait/doit vous/te/se faire opérer | devriez/devrais/devez/dois/devrait/doit attendre | devriez/devrais/devez/dois/devrait/doit éviter l/cette/une | faites vous opérer | fais toi opérer | il faut vous/te/se faire opérer | que vous vous fassiez opérer | que tu te fasses opérer | il vaut/vaudrait mieux | est temps/le/moment …near @operate | il est préférable/essentiel/crucial/nécessaire/indispensable de/que
    opération/intervention est nécessaire/indispensable/inévitable/inutile | opération/intervention n est pas nécessaire | opération/intervention est la meilleure/seule
    recommande/conseille/recommandons/conseillons | vaut le/la coup/peine | assez/suffisamment/trop attendu | attendu assez/suffisamment/trop | temps presse | bon/meilleur moment pour/de …near @operate | moment idéal/parfait/venu pour/de …near @operate | prenez/prends/acceptez/accepte/demandez/réservez la/le première/premier/prochaine/prochain | êtes/es/est prêt/prête pour/à l/une/votre/cette opération/intervention | dommage/erreur/bêtise d/de attendre/repousser/tarder | inscrivez/inscris vous/toi sur/dès la/liste/que`,
  order: "allez/vas y | ne le/la/l acceptez/annulez/refusez pas | annulez/annule/refusez/refuse/acceptez/accepte/reportez/reporte/évitez/évite l/cette/votre/ton/la opération/intervention/chirurgie | faites/fais confiance",
  // "You should soon have it", and haste
  advise: "devriez/devrais/devez/dois/devrait/doit/faut/faudrait/vaut/vaudrait/mieux/idéal/conseille/recommande/suggère/sage/raisonnable/intérêt/préférable/besoin",
  near: "vous/te/toi/se/vraiment/aussi/bientôt/vite/rapidement/maintenant/au/plus/tôt/dès/que/possible/d/de/à/cette/année/cet/été/hiver/le/prochain/mois/sans/attendre/tarder/être/abord/en",
  operate: "faire opérer | opérer/opéré/opérée | subir/avoir/passer l/une/cette opération/intervention",
  hurry: "plus tôt/vite … mieux/meilleur* | n attendez/attends/attendre pas/plus …near longtemps/trop/plus/pour/davantage | ne …near repoussez/repousse/tardez/tarde/remettez/remets/reportez/reporte/retardez/retarde pas/plus | attendre … empir*/aggrav*/pire | aucune/pas raison d/de attendre | plus vous/tu attendez/attends/tardez/tardes | chaque jour/semaine/mois/année d attente | chaque jour/semaine/mois/année que/où vous/tu attendez/attends",
  wait: "attendez/attends encore/jusqu/que/un",
  tip: "faites/fais le | ne le/la/l faites/fais pas | n attendez/attends pas/plus",
  card: "arrêtez/arrête/suspendez/stoppez … anticoagulant*/médicament*/traitement/cachets/aspirine | pouvez/peux/pourriez/pourrais marcher/danser/dormir/vous/t agenouiller/après/à/nouveau | arrêtez/arrête/continuez/continue de/à prendre | prenez/prends … ibuprofène/paracétamol/aspirine/antibiotique*/comprimé*/cachet*/antidouleur*",
  no: `rien | vous/tu/elle/il avez/as/a dit/écrit | vous/tu voulez/veux
    au lieu de/d | plutôt que | si/personne | demand* … quand/comment/combien`,
  not: "ne/n/jamais/pas/aucun/aucune/sans",
  turn: "et/mais/donc",
  that: "que/qu/si/ou/ni/quand/comment/quel/quelle/parce",
  quiet: "faites/fais/faire le/la/les/l voir/regarder/examiner/contrôler/vérifier | mieux/préférable/conseille/recommande … médecin/docteur/chirurgien/infirmière … voie/regarde/examine | ne vous/t inquiétez/inquiète pas | n ayez/aie pas/aucune peur/crainte | pas/aucun d/de inquiétude/souci/problème | rendez vous | recommande/conseille/recommandons/conseillons/mieux/préférable/essentiel … demand*/parler/parlez/discut* | recommande/conseille/suggère/recommandons/conseillons/mieux/préférable … voir/consult*/aller/montr* … médecin/docteur/chirurgien/infirmière/pharmacien/urgences",
};
