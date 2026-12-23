// How people name a group in Italian. groups.js says what the lines are for, and phrases.js how they are written.
export default {
  quiet: `parcheggio/parcheggi/posto/bagno … disabil* | @n minuti/giorni/settimane/mesi/metri/gradini/per/ospedali | 1*/2*/3*/4/5/6/7/8/9 anni/anno | quanti anni | che età | quanti/quante uomini/donne e/o uomini/donne`,
  n: "4*/5*/6*/7*/8*/9*/cinquanta/sessanta/settanta/ottanta/novanta",
  no: "non/senza/nessuna/nessun/mai/né",
  howMany: "quanti/quante/quanto/percentuale",
  before: "prima",
  woman: "donna/donne/femminile/femmine",
  man: "uomo/uomini/maschile/maschi",
  disabled: "disabile/disabili/disabilità/invalid*/handicap/handicappat*",
  anxious: "ansios*/ansia/depress*",
  ill: `diabet*
    cuore/cardiac*/cardiopatic*
    ipertes*/ipertens* | pressione alta
    asma/asmatic*
    cancro/tumore
    parkinson
    ictus`,
  aged: `più/meno di @n | oltre/sopra/sotto i/gli @n | oltre/sopra/sotto @n | @n anni | anzian*/pensionat*/ottantenni/settantenni/sessantenni/novantenni/cinquantenni | persone/gente/pazienti/donne/uomini giovani/vecchi/vecchie
    terza età | mia/sua/nostra/stessa/loro età | per età`,
  likeMe: "come me/noi/mia/mio | persone/gente/pazienti/altri/altre/qualcuno/donne/uomini … come lei/lui | simil* a me/lei/lui | nella/nel mia/mio/sua/suo/nostra/stessa situazione/caso/condizione/condizioni/stato | nelle mie condizioni",
  uncounted: "sovrappeso/obes*/grass*/fumator*/fumatrici/fumo/fuma/fumano | vivono/vive/vivo sol* | sedia a rotelle",
  cant: "non posso/può/possono/potevo/poteva/potevano/riesco/riesce/riescono/riuscivo/riusciva/riuscivano | non ci/mi/si riesco/riesce/posso/può",
  whoCant: "che @cant",
  after: "dopo",
};
