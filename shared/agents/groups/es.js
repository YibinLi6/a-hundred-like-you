// How people name a group in Spanish. groups.js says what the lines are for, and phrases.js how they are written.
export default {
  quiet: `aparcamiento/plaza/plazas/baño/tarjeta … discapacitad* | @n minutos/días/semanas/meses/metros/escalones/peldaños/por/hospitales | 1*/2*/3*/4/5/6/7/8/9 años/año | qué edad | cuántos/cuántas/de hombres/mujeres y/o hombres/mujeres`,
  n: "4*/5*/6*/7*/8*/9*/cincuenta/sesenta/setenta/ochenta/noventa",
  no: "no/sin/ninguna/ningún/nunca/ni/tampoco",
  howMany: "cuántos/cuántas/cuánta/cuánto/porcentaje",
  before: "antes",
  woman: "mujer/mujeres/señoras/femenino/femenina",
  man: "hombre/hombres/varón/varones/caballeros/masculino",
  disabled: "discapacidad/discapacidades/discapacitad*/minusvalía/minusválid*/invalidez/inválid*",
  anxious: "ansios*/ansiedad/deprimid*/depresión",
  ill: `diabet*
    corazón/cardíac*
    hipertens* | tensión/presión alta
    asma/asmátic*/epoc
    cáncer
    parkinson
    ictus`,
  // not read yet
  denied: "sin/ni @ill | no tengo/tiene/tenía/padezco/padece/hay @ill | nunca he/ha tenido @ill | nunca tuve/tuvo @ill",
  ofOthers: `trabajo/trabaja/trabajaba/colaboro/colabora con/para @people | trabajo/trabaja/trabajaba en/como … @people | cuido/cuida/cuidaba/atiendo/atiende/atendía/ayudo/ayuda/ayudaba/enseño/enseña a/de @people | enfermero/enfermera/cuidador/cuidadora/voluntario/voluntaria/profesor/profesora/médico/médica/terapeuta de/para/con @people
    en mi/su/nuestra/la familia | de familia | antecedentes/historia/historial familiar/familiares | @kin murió/falleció/murieron/fallecieron | murió/falleció/murieron de`,
  remembered: "@kin tenía/tenían/padecía/padecían/tuvo/tuvieron/sufría @lasting | @kin también/ya/siempre tenía/tenían/tuvo @lasting | @kin sufría/sufrían/padecía de/del @lasting",
  getsJoint: "necesita/necesitaba/operan/operarán/operaron/operarse/opera",
  people: `personas/gente/pacientes/niños/niñas/adultos/adultas/mayores/ancianos/ancianas/alumnos/alumnas/residentes/usuarios/discapacitados/minusválidos/diabéticos/enfermos | hombres/mujeres con | otras/muchas/estas/esas personas | muchos/otros pacientes/niños/adultos`,
  kin: "madre/padre/padres/abuelos/hermanos/hermanas/mamá/papá/abuela/abuelo/tía/tío/hermana/hermano/suegra/suegro/marido/esposo/esposa/hijo/hija/prima/primo/amiga/amigo/vecina/vecino",
  lasting: "diabet*/corazón/cardíac*/hipertens*/asma/asmátic*/epoc/parkinson | tensión/presión alta | del corazón",
  turn: "pero/aunque/mientras/porque | y/e mi/mis/en/trabajo/trabaja/cuido/cuida/atiendo/atiende/ayudo/ayuda/enseño/enseña/yo/tengo/tiene/padezco/padece/sufro/sufre/soy/estoy/necesito/necesita",
  goesOn: "@ill",
  aged: `más/menos/mayores/menores/mayor/menor de @n | @n años | @n o más/menos | por encima/debajo de @n | personas/gente/pacientes/mujeres/hombres mayor/mayores/anciana/anciano/ancianas/ancianos/joven/jóvenes/viejas/viejos
    ancian*/jubilad*/octogenari*/pensionistas | tercera edad | mi/su/nuestra/esa/misma edad | por edad/edades`,
  likeMe: "como yo/nosotros/nosotras/él/ella/mi/mí/usted | parecid* a mí/mi/ella/él | en mi/su/nuestra/misma situación/caso/estado/lugar | igual/igualmente que yo | mi caso/situación",
  uncounted: "sobrepeso/obes*/gord*/fumador*/fumo/fuma/fuman | exceso de peso | viven/vive/vivo solas/solos/sola/solo | silla/sillas de ruedas",
  cant: "no puedo/puede/pueden/podía/podían/podíamos/consigo/consigue/consiguen/lograba/lograban/conseguían | no me/se/le puedo/puede",
  whoCant: "que @cant",
  after: "después/luego/tras",
};
