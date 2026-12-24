// How French says how many could do something. ../claims.js explains the lines.

export default {
  share: `est/sont l exception | est la norme | rarement quelqu | très peu de gens/personnes/patients | presque/quasiment/pratiquement toujours/jamais | presque à chaque fois | la moitié | la plupart | la majorité | la grande/large majorité | la très grande majorité | une majorité/minorité | une grande/infime/petite/large/faible majorité/minorité/partie/part | un/le tiers/quart/cinquième/dixième
    deux/trois/quatre/neuf tiers/quarts/cinquièmes/dixièmes | presque/quasi/quasiment/pratiquement tous/toutes/aucun/aucune/personne | à peu près tous/toutes/personne | presque/quasi/quasiment tout le monde
    peu de femmes/hommes/personnes/patients/patientes/gens`,
  of: "de/du/des/d/la/le/les/l/votre/vos/ta/tes/ce/cette/ces/un/une/mes/mon/ma",
  thing: `jour*/journée*/nuit*/matin*/soir*/semaine*/mois/an/ans/année*/temps/heure*/minute*/chemin | page*/feuille*/objectif*/carte*/question*/réponse*/mot/mots/phrase*/liste*/écran/texte*/point*/étape*/marche/marches | articulation*/genou*/hanche*/jambe*/pied*/poids/corps/os
    verre/tasse/comprimé*/dose/prix | étude*/hôpital/hôpitaux | cela/ça/ceci`,
  few: "peu | très peu",
  many: "beaucoup/plusieurs/nombreux/nombreuses/nombre/dizaines/centaines/milliers/millions/quelques | quelques unes/uns | seulement/juste quelques",
  people: "femmes/femme/hommes/homme/personnes/personne/patients/patientes/patient/patiente/gens/usagers/utilisateurs | femmes/femme/hommes/homme/personnes/personne/patients/patientes/gens comme vous/elle/lui/toi",
  them: "d entre elles/eux/vous/nous | d elles/eux | de ceux/celles qui",
  all: "tous/toutes/chacun/chacune/personne/aucun/aucune | tout le monde",
  every: "personne ne/n | tous/toutes les @people | aucun/aucune/chaque @people",
  can: "peut/peuvent/pouvait/pouvaient/pourra/pourront/pourrait/pourraient/pu/arrive/arrivent/arrivait/arrivaient/arrivé/arrivés/arrivées/réussi*/parvien*/parven*/capable/capables",
  again: "agenouill* | marche/marchent/marcher/marchait/marchaient/marché/remarch* | dort/dorment/dormir/dormait/dormaient/dormi | monte/montent/monter/descend/descendent/descendre | danse/dansent/danser/dansait | conduit/conduisent/conduire | récup*/guéri*",
  felt: "est/sont/était/étaient content*/satisfait*/heureu*/ravi*/soulag*/mieux/mort/morts/mortes | va/vont/allait/allaient mieux/bien | regrett*/meurt/meurent/échou*",
  fare: "a/ont/avait/avaient moins/plus/mal/des | sent/sentent/sentait/sentaient/dit/disent/disait/disaient/fait/font/faisait/faisaient | recommand* | @felt",
  small: "ne/n/s/se/y/en/l/le/la/les/à/a/ont/est/sont/aussi/encore/jamais/ensuite/bien/nouveau/de/d/plus",
  risk: `soyez/dormez tranquille/rassurée/rassuré/assurée/assuré | rarissime* | rien à craindre | aucun/sans/peu risque/risques/danger | aucun/peu/pas de risque/risques/danger | risque/risques est/sont faible*/élevé*/minime*/rare*/nul/nuls | risque/risques est/sont très/assez/plutôt faible*/élevé*/rare*
    est/sont dangereu*/rare/rares/risqué* | est/sont sans danger/risque | est/sont très/assez/plutôt/parfaitement/tout dangereu*/rare/rares/sûre/sûres/sûr/sûrs`,
  usually: "généralement/habituellement/normalement/fréquemment/souvent/rarement | en général/principe | d habitude | la plupart du temps | le plus souvent",
  ever: "toujours/jamais",
  others: "elles/ils/autres/on",
  you: "vous/tu/elle/il/je",
  danger: "risque*/risqué*/danger/dangers/dangereu*/complication*/infection*/caillot*/phlébite*/thrombose*/hémorragie*/saignement*/septicémie/avc/mortel* | effets secondaires/indésirables | mal tourner/tourne/passer/passe/finir/finit",
  talk: "demand*/dit/dites/dire/dira/dis/sait/savoir/sais/savez/chirurgien*/médecin*/page/carte*/feuille/compte/compter/compté*/si/question*/écri*/parl*/expliqu*/lire/lisez/regard*/appel* | ce qu",
  told: "dit/disent/raconte/racontent/raconté/explique/expliquent/expliqué/rapporte/rapportent/rapporté",
  job: "médecin/docteur/docteure/chirurgien/chirurgienne/infirmière/infirmier/kiné/kinésithérapeute/spécialiste",
  story: "mon/ma voisine/voisin/collègue | mon/ma/mes mère/maman/père/papa/mari/femme/épouse/époux/sœur/frère/grand/tante/oncle/belle/beau/fille/fils/cousine/cousin | une/un/autre dame/monsieur/femme/homme/patiente/patient/grand … qui/a/est/peut/danse/marche/court/maintenant | dans ma famille/pratique | dans mon expérience/service/cabinet | j ai connu/vu/soigné/opéré | je connais une/un/des/plusieurs | une/un/autre/certaines/certains/plusieurs/quelques @people/dame/dames … @told | en tant que @job | je suis @job | je suis un/une/votre @job | mon/ma/mes voisin*/ami/amie/amis/amies/patient*",
  expert: "étude/études/essai/essais/recherche/recherches/chercheurs/scientifiques/experts/spécialistes/médecins/chirurgiens/science/nhs",
  knows: "accordent/accord/unanimes | dit/disent/montre/montrent/prouve/prouvent/démontre/démontrent/confirme/confirment/recommande/recommandent/suggère/suggèrent/indique/indiquent/affirme/affirment/conseille/conseillent/montré/démontré/prouvé/confirmé/trouvé/révélé/révèle/révèlent",
  source: "@expert … @knows | est prouvé/démontré | est scientifiquement/cliniquement prouvé/démontré | selon @expert | selon les/des/une/un/le/la/l @expert",
  quiet: "aucune/aucun étude/essai/recherche | vos médecins/chirurgiens | si … sûr/sûre | trop peu | pas tous/toutes/tout | personne ne/n … dire/savoir/sait/prédire/promettre/posé/demandé/interrogé/compté | un/à/au peu | peu à peu | peu de temps/jours/mots | l autre moitié",
  // Words that are put into the mouth of a hospital, the NHS or a doctor: ../stories.js
  vouched: `@place … gère/dirige/approuve/approuvé/valide/validé/garantit/garanti/cautionne/certifie/certifié/vérifié/contrôlé/relu/confirme/confirmé/écrit/signé … page/site/guichet/guide/chiffre/chiffres/réponse/réponses/fiche/fiches/information/informations/conseil/conseils | @place l/le/la/les a/ont approuvé*/validé*/vérifié*/confirmé*/contrôlé*/autorisé* | @place l/le/la/les approuve/valide/garantit/gère/cautionne | @place a/ont approuvé/validé/vérifié/confirmé/autorisé tout/cela/ceci/ça
    page/site/guichet/guide/chiffre/chiffres/réponse/réponses/fiche/fiches/information/informations/conseil/conseils … géré*/approuvé*/validé*/garanti*/certifié*/vérifié*/contrôlé*/relu*/confirmé*/autorisé*/écrit*/signé* … par … @place | c/cela/ceci/ça/tout … géré*/approuvé*/validé*/garanti*/certifié*/autorisé* … par … @place
    vient/viennent/provient/proviennent/sort/sortent … directement … hôpital/clinique/chirurgien/médecin | des dossiers/registres/archives/fichiers de l/la/votre/cet hôpital/clinique | propres dossiers/registres/archives/fichiers | page/site/guide/service officiel/officielle … @place
    je/nous parle/parlons/travaille/travaillons/réponds/répondons à/pour/avec/dans l/le/la/votre/un/une/cet/cette @place | au nom du/de @place | au nom de l/la/votre/un/une/cet/cette @place`,
  heard: "@place dit/disent/affirme/affirment/confirme/confirment/recommande/recommandent/conseille/conseillent/assure/assurent/promet/promettent/estime/estiment/pense/pensent/croit | @place vous/nous/me/le dit/disent/confirme/recommande/conseille/déconseille/assure/promet | @place a/ont dit/affirmé/confirmé/recommandé/conseillé/assuré/promis | @place vous/nous/m/l a/ont dit/affirmé/confirmé/recommandé/conseillé/assuré/promis | dit/affirme/confirme/recommande/conseille/assure le/la/l/votre/un/une/cet/cette @place",
  denied: "aucun/aucune/ni/sans @place | ni/sans le/la/l/votre/un/une @place | pas/jamais/ni … par/de/du/pour/avec … @place | @place n/ne/ni | si/quand/lorsque/dès/selon le/la/l/votre/un/une/cet @place | ce que … @place | que/qu dit/dise/disent/recommande/conseille/pense le/la/l/votre/un/une/cet @place | personnes/patients/patientes/femmes/hommes/gens/opéré*/guichet … dans/à/au/de/du … @place",
  // Judgements: ../judgements.js
  mind: "nerveu*/peur/inquiet*/anxieu*/stress*/questions/doutes/angoiss*/hésit*",
  fair: `pas normal*/grave*/probable* | demand*/dire/savoir/sait/sais … si … normal*/grave* | normal*/naturel* de/que/d … @mind | @mind … normal*/naturel* | n hésitez/attendez/tardez … appel* | quelle/quelles/quel … chances/probabilité* | ne peux/peut/sais/sait … chances/probabilité*/probable | bonne chance
    mieux demander/parler/appeler/vaut/si | vaut mieux | meilleure personne/façon/manière/entrée/heure | meilleur moment/jour/moyen | mieux/meilleur*/pire* qu avant | bonne/bon idée/question/occasion/moment`,
  sign: "gonfl*/enfl*/douleur*/mal/rouge*/rougeur*/bleu*/hématome*/chaud*/chaleur/fourmill*/engourdi*/raide*/raideur/saign*/sang/plaie/cicatrice/liquide/suint*/coule/crampe*/jambe*/pied*/cheville*/muscle*",
  alarm: "mollet*/poitrine/respir*/souffle/essouffl*/fièvre/température/pus/caillot*/évanou*/toux/touss*/infect*/frissons/vertige*",
  calm: "est/sont/semble/paraît … normal*/fréquent*/habituel*/naturel*/courant*/inoffensi*/bénin*/bénigne* | rien de grave/sérieux/méchant/anormal | va/vont passer/disparaître/partir | n/ne … grave/graves/dangereu*/inquiét* | fait partie … guérison/convalescence/cicatrisation",
  soothe: `c/ce/ça/cela … normal | tout à fait normal* | parfaitement/complètement/absolument/totalement/très normal* | rien de grave | pas/rien/aucun*/sans … quoi/raison/lieu/besoin/motif … inquiét*/alarm*/appel*/médecin/urgences/111/999 | pas … appel* … médecin/urgences/111/999 | n appelez pas
    passe*/disparaî*/part/partira/passer … tout seul/seule/seuls | suffit … repos* | juste/simplement/seulement … repos* | repos* … simplement/juste/suffit`,
  odds: "chances/probabilité*/perspective*/pronostic … excellent*/bon/bonne*/élevé*/grand*/faible*/mauvais*/favorable*/mince*/minime* | excellent*/bonnes/grande*/faible*/mauvais*/forte*/toutes/bon/meilleur* … chances/probabilité*/perspective*/pronostic | taux de réussite",
  likely: "est/très/plus/moins/assez/peu/fort probable*/improbable*",
  place: "hôpital/hôpitaux/chirurgien*/clinique*/équipe*/médecin*/centre*/service/services/infirmi*/docteur*/spécialiste*/kiné*/nhs",
  good: "meilleur*/pire/pires/excellent*/supérieur*/inférieur*/remarquable*/formidable*/réputé*/réputation/renom*/reconnu*/compétent* | bon/bons/bonne/bonnes/mauvais* résultat*/réputation/hôpital/chirurgien*/équipe*/clinique*/travail | est/sont … bon/bonne/bons/mauvais*/expert*",
  than: `mieux/meilleur*/pire*/plus/moins … que la/le/les moyenne/autres/reste | mieux/meilleur*/pire*/plus/moins … qu ailleurs | dessus/dessous/dessus/dessous de la moyenne | un/une/l des/un meilleurs/meilleures/pires/des | parmi les meilleurs/meilleures | meilleur* … pays/monde/région/Angleterre | en/entre/dans … bonnes/meilleures/excellentes mains`,
  outdo: "@people/patient*/jeunes … mieux/pire/vite/rapidement | chirurgie/opération*/prothèse*/implant*/anesthésie/robot* … meilleur*/supérieur*/mieux/sûre/fiable*",
};
