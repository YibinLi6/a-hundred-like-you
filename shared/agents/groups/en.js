// How people name a group in English. groups.js says what the lines are for, and phrases.js how they are written.
export default {
  // Ways to use the same words for something else. A new knee can be old, and "over 60 minutes" is no age.
  quiet: `disabled parking/toilet/toilets/loo/badge/bay/bays/access/facilities | the elderly care | old/older/new/newer knee/hip/joint | @n seconds/minutes/minute/mins/hours/days/weeks/months/times/yards/metres/meters/miles/steps/stairs/percent/degrees/hospitals/desks/people/of
    1*/2*/3*/4/5/6/7/8/9 years/year | lady/ladies toilet/toilets | how old | how many/of men/women/ladies/gentlemen and/or men/women/ladies/gentlemen`,
  n: "4*/5*/6*/7*/8*/9*/fifty/sixty/seventy/eighty/ninety",
  no: "no/not/without/non/isnt/arent/wasnt/werent/dont/doesnt/didnt/never",
  woman: "woman/women/womens/female/females/lady/ladies",
  man: "man/men/mens/male/males/gentleman/gentlemen",
  disabled: "disabled/handicapped/disability/disabilities/handicap",
  // The next three are only for named-groups.js: facts.js reads them more closely.
  anxious: "anxious/anxiety/depressed/depression/nervous",
  ill: `diabet*/cancer/stroke/strokes/parkinson*/asthma*/copd/angina/illness/illnesses/sick/unwell | heart/kidney/lung/liver/other/medical condition/conditions/disease/failure/problem/problems/trouble
    high blood pressure | rheumatoid | ill people/patients/women/men | are/were/is/was ill`,
  whoCant: "who/that couldnt/cant/cannot/struggled | who/that could/can not | couldnt/cant/cannot … before/beforehand",
  aged: `over/under/above/below/aged/age/past/nearly/almost @n | over/under the age of | @n year/years old/olds | @n and/or over/older/above/under/younger/below | @n plus
    elderly/pensioner/pensioners/octogenarian/octogenarians/seniors/oldies | older/younger/old/young people/person/persons/patients/women/men/ladies/folk/folks/ones/adults | very old/young | my/our/his/her/their/same/similar age
    in my/our/his/her/their early/mid/late/fifties/sixties/seventies/eighties/nineties/50s/60s/70s/80s/90s | fifties/sixties/seventies/eighties/nineties/50s/60s/70s/80s/90s | age/ages group/groups/range | by/for/with/of/about age | i am/im/shes/hes/she/he is/am/aged @n`,
  likeMe: "like me/us/him/her/my/mine/mum/mom/dad | same/similar to/as/position/situation as/to me/us/him/her/mine | in my/our/his/her/their position/situation/shoes/case/state/condition | as bad/disabled/old as me/i/she/he/her/him | my situation/case",
  uncounted: `overweight/obese/obesity/fat/bmi/heavier/slim/thin | too heavy | heavy people/person/women/men/patients | smoker/smokers/smoking/smokes/smoke | athlete/athletes/sporty/fit people | drinkers | black/white/asian/african/caribbean/chinese/indian people/women/men/patients
    ethnic/ethnicity/minorities | poor/poorer/rich/richer/wealthy people/patients/areas | private patients | living/lives/live alone/on | pregnant | revision/revisions | wheelchair/wheelchairs`,
};
