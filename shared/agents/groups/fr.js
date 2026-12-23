// How people name a group in French. groups.js says what the lines are for, and phrases.js how they are written.
export default {
  quiet: `place/places/parking/stationnement/toilettes/carte … handicapé* | @n minutes/jours/semaines/mois/mètres/marches/pour/hôpitaux | 1*/2*/3*/4/5/6/7/8/9 ans/an | quel âge | combien d/de hommes/femmes et/ou de/d hommes/femmes | combien d/de hommes/femmes et/ou hommes/femmes`,
  n: "4*/5*/6*/7*/8*/9*/cinquante/soixante/septante/quatre",
  no: "pas/sans/aucun/aucune/ni/jamais/non",
  howMany: "combien/pourcentage",
  before: "avant/auparavant",
  woman: "femme/femmes/dames/féminin/féminine",
  man: "homme/hommes/messieurs/masculin",
  disabled: "handicap/handicaps/handicapé*/invalide/invalides/invalidité",
  anxious: "anxieu*/anxiété/angoiss*/déprimé*/dépression/dépressi*",
  ill: `diabèt*/diabét*
    cœur/cardiaque/cardiaques
    hypertens* | tension élevée
    asthm*
    cancer
    parkinson
    avc`,
  aged: `plus/moins de @n | @n ans | @n et plus/moins | au dessus/dessous de @n | âgé/âgée/âgés/âgées | personnes/gens/patients/femmes/hommes jeunes/vieux/vieilles | jeunes/vieux/vieilles gens/personnes/patients
    retraité*/octogénaire*/septuagénaire*/seniors | troisième âge | mon/son/leur/notre/même/cet âge | par âge/âges`,
  likeMe: "comme moi/nous/lui/elle/vous/ma/mon | semblable/semblables à moi | dans ma/sa/mon/son/notre/même/la situation/cas/état | dans la même situation | mon/ma cas/situation",
  uncounted: "surpoids/obèse/obèses/obésité/fumeur*/fumeuse*/fume/fument | gros/grosses personnes | vivent/vit/vis seul* | fauteuil/fauteuils roulant/roulants",
  cant: "ne/n peux/peut/peuvent/pouvais/pouvait/pouvaient/arrive/arrivent/arrivais/arrivait/arrivaient pas/plus | peux/peut/arrive/arrivait pas/plus",
  whoCant: "qui @cant",
  after: "après",
};
