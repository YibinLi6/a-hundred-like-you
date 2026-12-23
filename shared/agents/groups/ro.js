// How people name a group in Romanian. groups.js says what the lines are for, and phrases.js how they are written.
export default {
  quiet: `loc/locuri/parcare/toaletă … dizabil* | @n minute/zile/săptămâni/luni/metri/trepte/spitale | @n de minute/zile/săptămâni/luni/metri/trepte/spitale | 1*/2*/3*/4/5/6/7/8/9 ani/an | ce vârstă | câți ani | câți/câte bărbați/femei și/sau bărbați/femei`,
  n: "4*/5*/6*/7*/8*/9*/cincizeci/șaizeci/șaptezeci/optzeci/nouăzeci",
  no: "nu/fără/nicio/niciun/niciodată",
  howMany: "câți/câte/cât/procent/procentul",
  before: "înainte/înaintea",
  woman: "femeie/femei/femeia/femeile/femeilor/doamne/doamnele",
  man: "bărbat/bărbați/bărbatul/bărbații/bărbaților/domnii",
  disabled: "dizabilit*/handicap/handicapat*/invalid*/invaliditate",
  anxious: "anxio*/anxietate/depres*/deprimat*",
  ill: `diabet*
    inimă/inima/cardiac*
    hipertens* | tensiune/tensiunea mare
    astm*
    cancer
    parkinson
    avc`,
  aged: `peste/sub @n | trecut/trecuți/trecute de @n | @n ani | @n de ani | vârstnic*/bătrân*/pensionar*/octogenar* | tineri/tinerii/tinere | oameni/persoane/oamenii/persoanele/femei/bărbați în vârstă | în vârstă
    vârsta mea/ei/lui/noastră/lor | aceeași vârstă | pe/după vârste/vârstă`,
  likeMe: "ca mine/noi/ea/el/mama/tata | asemănător/asemănători/asemănătoare cu mine/mie | asemenea mie | în situația/cazul/locul/starea mea/ei/lui/noastră/meu/său | în aceeași situație",
  uncounted: "supraponderal*/obez*/obezitate/gras/grasă/grase/grași/fumător*/fumez/fumează | trăiesc/trăiește/locuiesc/locuiește singur* | scaun/scaunul cu rotile | scaun/scaunul rulant",
  cant: "nu pot/poate/puteam/putea/puteau/reușesc/reușește/reușeau | nu mai pot/poate/puteam/putea/puteau/reușesc | nu mă/se/îmi/își/le/pot/poate mai pot/poate/puteam/puteau",
  whoCant: "care @cant",
  after: "după/apoi",
};
