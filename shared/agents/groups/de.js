// How people name a group in German. groups.js says what the lines are for, and phrases.js how they are written.
export default {
  quiet: `behindertenpark*/behindertentoilette*/behindertenausweis* | @n minuten/tage/tagen/wochen/monate/monaten/meter/stufen/von/prozent/krankenhäuser | 1*/2*/3*/4/5/6/7/8/9 jahre/jahren/jahr | wie alt | viele/von frauen/männer/männern und/oder frauen/männer/männern | alte/alten/neue/neuen hüfte/knie/gelenk`,
  n: "4*/5*/6*/7*/8*/9*/fünfzig/sechzig/siebzig/achtzig/neunzig",
  no: "nicht/ohne/kein/keine/keinen/keiner/keinerlei/nie",
  noAfter: "nicht",
  howMany: "wie viele/viel | wieviele/wieviel/prozent/anteil",
  before: "vorher/davor/zuvor/früher | vor der/dem/ihrer/meiner/einer op/operation/eingriff",
  woman: "frau/frauen/weiblich*/patientinnen/damen",
  man: "mann/männer/männern/männlich*/herren",
  disabled: "behindert*/behinderung*/schwerbehindert*/gehbehindert*/handicap",
  anxious: "ängstlich*/depression*/depressiv*/niedergeschlagen*/angststörung*",
  ill: `diabet*/zuckerkrank*
    herz*
    bluthochdruck/hypertonie | hohem/hoher/hohen blutdruck
    asthma/copd
    krebs
    parkinson
    schlaganfall`,
  aged: `über/unter/ab/bis/mit/ist/bin/wird/fast/schon @n | @n jahre/jahren/jährige*/jähriger/jährigen | @n und älter/jünger | ältere/älteren/alte/alten/junge/jungen/jüngere/jüngeren leute/leuten/menschen/personen/patienten/frauen/männer | senioren/seniorinnen/rentner*
    hochbetagte*/achtzigjährige*/siebzigjährige* | in meinem/ihrem/seinem/unserem/dem alter | mein/meinem/ihr/sein alter | nach alter`,
  likeMe: `leute/leuten/menschen/personen/patienten/andere/anderen/jemand/jemanden/jemandem/frauen/männer/männern/so/einer/eine … wie ich/mir/mich/wir/uns/ihr/ihm/meiner/meinem/meine
    in/bei meiner/ihrer/seiner/unserer/meinem/ihrem/seinem/ähnlicher/derselben/gleicher lage/situation/fall/zustand | meinesgleichen | mir/uns ähnlich/ähnliche/ähneln | wie bei mir`,
  uncounted: "übergewicht*/adipositas/adipös*/fettleibig*/raucher/rauchern/raucherin*/rauchen/rauche | dicke/dicken/schwere/schweren leute/menschen/personen/frauen/männer | zu dick/schwer | allein leben/lebe/lebende* | rollstuhl*",
  cant: "kann/konnte/konnten/können nicht | kann/konnte/konnten/können … nicht | nicht … kann/konnte/konnten/können | nicht mehr/länger",
  whoCant: "@before … nicht | nicht … @before",
  after: "danach/hinterher/nachher/später | nach der/dem/einer/meiner/ihrer/seiner op/operation/eingriff | nach einem/dem neuen",
};
