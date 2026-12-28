// How people ask in Spanish to have the figure on the page counted again for others. ../asks.js says what the lines are
// for, and shared/agents/phrases.js how they are written.

const DIFFERS =
  "distint*/diferen*/mejor/mejores/peor/peores/más/menos/mayor/menor/alto/alta/altas/altos/bajo/baja/bajas/bajos/inferior/superior/igual/iguales/mismo/misma/fácil/difícil/bien/mal/cambia/cambiaba/cambian/cambiaría/varía";
const TENS = ["cuarenta", "cincuenta", "sesenta", "setenta", "ochenta", "noventa"],
  ONES = ["", "un", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve"];
const THEM =
  "personas/persona/gente/pacientes/otros/otras/los/las/aquellos/aquellas/quienes/quien/hombres/mujeres/hombre/mujer/alguien/todos/todas/demás/unos/unas";
const ILLNESS =
  "diabetes/diabético/diabética/diabéticos/diabéticas/enfermedad/enfermedades/asma/asmático/asmática/asmáticos/asmáticas/epoc/cáncer/parkinson/angina/artritis/hipertensión/dolencia/dolencias";
const AID = "bastón/bastones/andador/andadores/muleta/muletas";
const DISABLED =
  "discapacitado/discapacitada/discapacitados/discapacitadas/minusválido/minusválida/minusválidos/minusválidas";
const LOW =
  "ansioso/ansiosa/ansiosos/ansiosas/ansiedad/deprimido/deprimida/deprimidos/deprimidas/depresión/nervioso/nerviosa/nerviosos/nerviosas/nervios/desánimo/desanimado/desanimada/desanimados/desanimadas/triste/tristes/decaído/decaída/preocupado/preocupada/preocupados/preocupadas";

// not read yet
export default {
  code: "es",
  fillers: `y/e/pero/entonces/pues/bueno/bien/vale/ok/ah/oh/ay/hola/por/favor/gracias/ahora/eso/esto/es/que/a/ver/dígame/dime/oiga/oye/ya/también/solo/me/puede/puedes/podría/decir/decirme/la/el/lo | me gustaría saber | quiero saber | quisiera saber`,
  around: `y/e/o/pero/entonces/pues/bueno/vale/ok/ah/oh/por/favor/gracias/ahora/también/solo/qué/cómo/es/era/fue/les/le/va/iba/tal/para/con/sin/en/entre/de/del/a/al/el/la/los/las/lo/un/una/unos/unas/mi/mis/su/sus/tu/nuestro/nuestra/otro/otra/otros/otras/mismo/misma/hay/pasa/cuántos/cuántas/cuente/cuenta/cuéntame/muestre/muéstreme/muéstrame/otra/vez/personas/gente/caso | y si es | en el caso de`,
  opens: `es/son/era/eran/fue/fueron/sería/serían/será/serán/hay/había/tiene/tienen/tenía/tenían/puede/pueden/podría/podrían/podían/depende/dependen/importa/importan/influye/influyen/influía/afecta/afectan/cuenta/cambia/cambian/cambiaría/cómo/qué/que/cuál/cuáles/cuánto/cuánta/cuántos/cuántas/quién/quiénes/por/porque/xq/pq/y/e/pero/entonces/pues/o/para/entre/de/con/sin/a/si/se/no/solo/quizá/quizás/acaso/ni/tal/compare/compara/compárame/compáreme/comparar/comparado/muestre/muéstreme/muéstrame/dígame/dime/cuente/cuéntame/explique/explíqueme/explícame/tuvo/tuvieron/les/le/lo/hombres/mujeres
    me gustaría/pregunto/interesa/puede/podría | quiero/quisiera/querría/necesito … saber/ver/comparar/entender | no entiendo/veo/comprendo/sé/me por/cómo/si/qué/explico | la/el/esa/ese cifra/número/diferencia | tengo/soy … importa/influye/afecta/cuenta/cambia`,
  idioms: `una mujer/persona como ella/yo/mi/él | un hombre como él/yo/mi | personas como ella/él/usted | más o menos | por lo menos | al menos | a lo mejor | tal vez | cada vez | de una vez | otra vez | mucho tiempo antes | lo antes posible | cuanto antes | antes de que | además de | sin duda | el otro día | mayor parte/dificultad/problema/riesgo | mi viejo amigo | de vez en cuando
    después de la/una/mi/su operación/cirugía/prótesis | tras la/una operación | después/luego no puedo/pueda/pudiera`,
  others: `riesgo/riesgos/peligro/peligros/peligroso/peligrosa/seguro/segura/seguridad/morir/murió/muere/mueren/muerto/muertos/muerte/infección/infecciones/coágulo/coágulos/trombo/trombos/trombosis/infarto/ictus
    cuánto tiempo dura/duran/tarda/tardan/tardaré/tardaría/falta/hasta/debo/tengo/tendré/necesito/necesitaré/estaré/voy/pasa/pasará/hay/se/para/puede/después/tras/sin | cuándo podré/puedo/podría/podrá/podremos/podrían/vuelvo/volveré/volverá/debo/es/será/me/tengo/empiezo | hasta cuándo
    cuántos/cuántas/cuánta … día/días/semana/semanas/mes/meses/hora/horas/minuto/minutos/vez/veces/paso/pasos/pastilla/pastillas/kilómetros/metros | cuántos años dura/duran/durará/aguanta/me/va
    cómo puedo/hago/debo/podemos/podría/debería/uso/usar/subo/subir/bajo/bajar/ando/camino/preparo/preparar | cómo se usa/usan/hace/hacen/sube/anda | cómo me/nos … | puedo/puede/podría/podré/pueden/podemos … operarme/operarse/operarnos/operar | me/le puedo/puede/pueden operar | qué puedo/debo/hago/hacer/podría/tengo/necesito/me/tenemos … hacer/comprar/llevar/ayuda/ayudaría/recomienda/aconseja/hago | qué ayuda/ayudaría/debo/hago/hacer/necesito | ayuda/ayudan/ayudaría contra/con/a/para/en/el/la | sirve/sirven … el/la/los/las/para | debo/debería/deberíamos/debemos/conviene | recomienda/recomiendan/aconseja | hay algo … hacer/ayude/pueda
    prepararme/preparar/prepararse/preparación/preparado/ejercicio/ejercicios/fisioterapia/fisio/pastilla/pastillas/medicina/medicinas/medicamento/medicamentos/analgésico/analgésicos/dosis/conducir/volar/avión/anestesia/implante/implantes/cemento/cementada/robot/robótica/cuidador/cuidadora/cuidadores/subsidio/subsidios
    datos/archivo/archivos/página/web/aplicación/aparcamiento/hospital/hospitales/cirujano/cirujana/cirujanos/médico/médica/médicos/doctor/doctora/enfermera/enfermero/clínica/planta | relaciones sexuales/con | tener/tenga/hacer sexo/relaciones | sexo después/con/otra
    podré/puedo/podría/podremos/podrá/voy/volveré/volver/podrán/puede/pueden/pudieron/podían … andar/andan/caminar/caminan/ir/salir/subir/bajar/moverme/moverse/manejarme/valerme/valerse … sin/con … ${AID} | andar/caminar/ir/salir/subir … sin/con … ${AID} | baja laboral/médica | ayuda en casa | lista de espera | segunda opinión | otro hospital | preguntaron/preguntan/preguntó/incluyen/incluye/contaron también`,

  why: `por/xq/pq qué estoy/estamos/quedo/salgo/quedamos/salimos … debajo/peor/lejos/menos/bajo/baja/mal | por/xq/pq qué … mío/mía/cifra/número/resultado/probabilidad/probabilidades/porcentaje/números/cifras/tasa/diferencia | por qué es/son/era/eran/fue/fueron/está/están/sale/salen/sería/tengo … tan/más/menos/solo/solamente/inferior/superior/peor/mejor/distint*/diferen*/bajo/baja/bajos/bajas/alta/alto/poco/poca/pocos/pocas
      por qué tan/tanta/tanto/tantas/tantos/apenas … | por qué solo/solamente/no @number/a/una/uno/unos/todos/todas/más/tantos/el/la/los/las | por qué … @number y/pero no/en/solo … @number | por qué @number | por qué … @number de cada | por qué … en vez/lugar de @number | por qué hay tan/solo/esa/esta/tanta/menos/más
      por qué … para/a mí/nosotros/nosotras/ella/él/mi | por qué yo/nosotros/nosotras/ella/él … menos/peor/más/mejor/debajo/inferior/lejos | por qué … personas/gente/los/las/mujeres/hombres como yo/él/ella/nosotros/nosotras | por qué los/las/a/otros/otras/todos/todas/el … demás/otros/otras/todos/todas/resto/mayoría … mejor/más/menos/peor/pueden/podían/pudieron/logran/consiguen/fue/va
      porque/xq/pq tan/solo @number/baja/bajo/pocos/pocas/poco | xq/pq es/son/sale … tan/menos/más/baja | a qué se debe/deben/debía/deberá/debería … | de dónde viene/sale … diferencia/número/cifra/eso/esto/@number | cuál/cuáles es/son/sería/será … razón/razones/causa/causas/motivo/motivos | qué razón/motivo/causa hay/tiene/tienen/explica … | por qué razón/motivo
      qué … me/nos/le hace … diferente/distint*/especial/peor
      cómo es que … solo/tan/menos/más/@number/baja/pocos/pocas | cómo puede/es ser/posible … tan/solo/menos/@number/baja/bajo/diferencia/poco/pocos/pocas | qué explica/causa/provoca/hace/marca/determina … diferencia/cifra/número/baja/bajo/menor/peor/menos/tan | explique/explíqueme/explícame/explica/explicar/entiendo/comprendo por qué … | no entiendo … tan/baja/diferencia/@number
      qué tengo/hay yo/de/en/tenemos … malo/distinto/especial/diferente | qué he/hemos hecho … mal | qué hice mal | qué … en mi/nuestra contra | qué baja/reduce/hace/empeora … cifra/número/probabilidad/bajar/baja | qué hay detrás de … cifra/número/diferencia/eso/esto/@number`,
  aboutIt:
    "eso/esto/es/son … poco/pocos/pocas/baja/bajo/mal/horrible/terrible/menos/fatal/poquísimo | solo/tan … | que todos/todas/los/las/el/la demás/otros/otras/resto/mayoría",
  whyAlone: `es/fue/será culpa mía/nuestra/suya | es/fue/será mi/nuestra/su culpa | tengo/tiene la culpa | he/hemos/ha hecho algo mal | hice/hicimos/hizo algo mal | qué he/hemos/ha hecho mal | qué hice/hicimos/hizo mal
      por/xq/pq qué | xq/pq | por qué yo/nosotros/nosotras | por qué a mí/nosotros | por qué es/será eso/así/esto/ello | por qué eso/esto/así/ocurre/pasa | por qué ocurre/pasa/sucede eso/esto | a qué se debe/deberá/debería | a qué se debe/debería/deberá eso/esto | cuál es la razón/causa | cuál es el motivo | cuál será la razón/causa | qué razón/motivo hay | qué lo explica/causa | qué explica eso/esto
      por qué tan/tanta poco/poca/pocos/pocas/baja/bajo/mal/diferencia | por qué la/esa/esta/tanta/hay diferencia | por qué hay tanta/esa/esta diferencia | cómo es eso/posible/así | cómo es posible eso/esto | cómo puede ser | cómo puede ser eso/esto | y eso | explíquemelo/explícamelo | explíqueme/explícame/explique eso/esto | de dónde sale/viene eso/esto | no lo entiendo`,
  number: "0/1/2/3/4/5/6/7/8/9/10/11/12/13/14/15/16/17/18/19/2*/3*/4*/5*/6*/7*/8*/9*/doce/treinta/mitad",
  few: `solo/solamente/apenas/únicamente … @number | solo/solamente/apenas/únicamente un/una/unos/unas/ese/eso/tan | tan/tanto poco/poca/pocos/pocas/bajo/baja/bajos/bajas/mal/malo/mala/menos | muy poco/poca/pocos/pocas/bajo/baja/mal/malo | qué poco/poca/pocos/pocas/baja/bajo/mal | poquísimo/poquísimos/poquísimas/bajísima/bajísimo | no son/es muchos/muchas/mucho`,
  compare: `estoy/estamos/está/voy/salgo/quedo/soy … peor/mejor/debajo/bajo/baja/menos/diferente … que/de … demás/otros/otras/todos/todas/resto/mayoría/media/promedio
      comparado/comparada/comparados/comparadas/comparación con … todos/todas/demás/resto/media/promedio/otros/otras … cómo/qué … estoy/estamos/voy/quedo/salgo/está/están/van/quedan
      personas/gente/los/las como yo/él/ella/nosotros/nosotras … comparación/comparado/comparada/comparadas/comparados/comparan/compara/frente/respecto/contra … todos/todas/demás/resto/media/promedio/otros/otras/conjunto
      compáreme/compárame/compárenos con/a/frente … todos/todas/demás/resto/media/promedio/otros/otras/conjunto | compare/compara/comparar/comparo … yo/mí/me/nosotros/conmigo/mío/mía/mi/personas/gente … con/a/frente … todos/todas/demás/resto/media/promedio/otros/otras
      cómo … estoy/quedo/salgo/estamos/comparo/está/queda … comparación/comparado/comparada/frente/respecto/con … todos/todas/demás/resto/media/promedio/otros/otras`,

  hopeless: `es/está/parece/todo/caso/esto/eso … inútil/desesperado/perdido/imposible para mí/nosotros/él/ella | es/está/parece/soy un/una caso/causa perdido/perdida/desesperado | es/parece inútil | no tiene/tengo/hay/habrá/queda/tendrá/tendría/tenemos … sentido/esperanza/esperanzas/remedio | no tengo/hay/tiene/tenemos ninguna posibilidad/opción/oportunidad/esperanza
      no merece/vale/me la/merece/vale … pena … operarme/operarse/para/intentarlo/hacerlo/entonces | para qué … operarme/operarse/operarnos/intentarlo/molestarme/hacerlo/tomarme | qué sentido tiene … operarme/operarse/intentarlo/hacerlo/entonces/seguir | de qué me/nos/le sirve/serviría … | no hay nada que hacer
      ya no/nunca podré/volveré/podrá/volverá/podremos … | nunca/jamás podré/volveré/podrá/volverá/podremos/voy … | nunca más podré/volveré/voy … | no podré/volveré/voy … nunca/jamás | me rindo | mejor/entonces lo dejo | más vale dejarlo | mejor no me opero | entonces no me opero | entonces mejor no`,
  hopelessAlone: `no podré/podrá/podremos | no podré/podrá/podremos hacerlo | no sirve de/para nada | para/de qué sirve | hay … esperanza para mí/nosotros/ella/él
      para qué | para qué entonces | qué sentido tiene | tiene/tendría … sentido | hay … esperanza | queda … esperanza | no hay esperanza | sin esperanza | imposible | es imposible | inútil | es inútil | demasiado tarde | es demasiado tarde | ya es … tarde | es demasiado tarde para mí/él/ella | no es para mí | esto no es para mí | no vale/merece la pena | vale/merece … la pena
      olvídelo/olvídalo/olvidémoslo | se acabó | nada que hacer | entonces no puedo`,
  notHopeless:
    "miedo/asustado/asustada/preocupado/preocupada/ejercicio/ejercicios/fisioterapia/fisio/despertar/despertaré/despertarme/anestesia/vivir/vivo/viva/médico/médica/llamar/llame/pastillas/dieta/corazón",

  frames: `porque/debido/culpa/causa/motivo/razón/gracias … @self | es/era/será/sería/fue/son/serán/quizá/quizás/vez por … @self | tiene/tenga/tendrá/tienen/tenía … ver … @self | depende/dependen/dependía/dependerá … @self
      importa/importan/importaba/influye/influyen/influía/influirá/afecta/afectan/afectaba/afectará/cuenta/cuentan/contaba/cambia/cambian/cambiaría/perjudica/perjudicará/empeora/pesa/pesan/juega/marca/hace … @self
      @self … importa/importan/importaba/influye/influyen/influía/influirá/afecta/afectan/afectaba/afectará/cuenta/cuentan/cambia/cambian/cambiaría/perjudica/perjudicará/empeora/pesa/juega/marca/hace/diferencia/problema/desventaja/motivo/razón/causa/culpa/peor/mejor/menos/menor/bajo/baja/ver
      si/aunque/como/siendo/teniendo/tener/ser/sin/con … @self | y para/con/sin/si … @self | es/era/será/sería/fue/son/soy … la/el/mi/mis/su/todo/solo/simplemente/acaso … @self | ${DIFFERS} … para/con/en/si/cuando/entre/porque/sin … @self | compare/compáreme/compárame/comparado/comparada/frente … @self`,
  because:
    "porque/debido/culpa/causa/causas/motivo/razón/debe/deberá | es/será/sería/era/fue/son por | tiene/tenga … que ver | es/era/será/sería/fue mi/mis | es/era/será/fue … el/la/los/las bastón/andador/muleta/muletas/edad/años/peso/discapacidad/minusvalía/diabetes/corazón/nervios/ánimo/tabaco/alcohol/enfermedad/enfermedades/salud/tensión/asma/sexo | qué hace",
  whatIf:
    "si todavía/aún/ya/yo/fuera/fuese/no/me/tuviera/tuviese/hubiera/hubiese/dejara/dejase/dejo/adelgazo/adelgazara/adelgazase/estuviera/estuviese/pudiera/pudiese/perdiera/pierdo/soltara/supiera/llevara | sería/serían/cambiaría/ayudaría/mejoraría/iría … si/sin | supongamos/imagine/imagina/suponiendo | de no/haber",
  matterAlone: `importa/influye/afecta/cuenta/cambia/cambiaría/perjudica … eso/esto/algo/mucho/ello | eso/esto importa/influye/afecta/cuenta/cambia/cambiaría/perjudica … | importa/influye/afecta/cuenta | tiene … importancia/que ver/algo que ver | hace/marca/hay … diferencia | es malo | eso es malo | es por eso/esto/ello | es eso … razón/causa/motivo/problema/malo/importante/la/el | es … desventaja/problema/inconveniente | y eso | cambia algo | es distinto/diferente/peor/mejor entonces/para mí | sería distinto/diferente/peor/mejor | qué pasa con eso`,

  facts: {
    sex: {
      they: `hombres/varones/varón/señores/caballeros/mujeres/señoras/sexos/géneros | por sexo/género/sexos | el otro sexo | según … sexo`,
      self: "mujer/hombre/señora/señor/chica/chico | mi/el sexo/género",
      alone: "@partner | hombre/mujer | un hombre | una mujer | sexo",
      partner: "marido/esposo/esposa/madre/padre/mamá/papá/hermano/hermana/suegro/suegra | mi mujer",
      man: "hombre/hombres/varón/varones/señor/señores/caballero/caballeros/marido/esposo/padre/papá/hermano/suegro/chico/chicos",
      woman: "mujer/mujeres/señora/señoras/esposa/madre/mamá/hermana/suegra/chica/chicas",
    },
    disability: {
      they: `${THEM} con/sin/en … discapacidad/discapacidades/minusvalía/ruedas/${AID} | ${THEM} ${DISABLED} | ${THEM} … que … usan/usaban/usa/llevan/llevaban/necesitan/necesitaban/tienen/tenían/tiene/son/eran/es … discapacidad/discapacidades/minusvalía/${DISABLED}/${AID} | con/sin/ninguna/alguna discapacidad/minusvalía | sin … una/ninguna/alguna discapacidad | con una discapacidad | ${DISABLED} o no`,
      self: `discapacidad/discapacidades/minusvalía/${DISABLED} | mi/el/un/las/unas/mis/la/una ${AID} | silla de ruedas | uso/usar/usaba/usara/llevo/llevar/necesito/necesitar/necesitara/tengo/tuviera/dejo/dejara/dejase/dejar/deje/soltar/soltara/quitarme/quitara/tirar/tirara/perdiera/perder/sin/con … ${AID}`,
      alone: `discapacidad/discapacidades/${DISABLED} | ${AID}`,
      no: `sin … discapacidad/discapacidades/minusvalía/${AID} | no … discapacidad/discapacidades/minusvalía/${DISABLED}/${AID} | dejo/dejara/dejase/dejar/deje/soltar/soltara/quitarme/quitara/tirar/tirara/perdiera/perder/librarme … ${AID}`,
      yes: `discapacidad/discapacidades/minusvalía/${DISABLED}/ruedas/${AID}`,
    },
    conditions: {
      they: `${THEM} con/sin/que … ${ILLNESS} | ${THEM} con/sin/que … salud/corazón/tensión/riñón/riñones/pulmón/pulmones/hígado/cardíacos/cardíacas | diabéticos/diabéticas/asmáticos/asmáticas/enfermos/enfermas/cardíacos/hipertensos | ${THEM} … sana/sanas/sano/sanos/enferma/enfermas/enfermos/saludable/saludables | con/sin/tenían/tienen … otras/más/otra/ninguna … enfermedades/enfermedad/dolencias/problemas | por lo demás sanos/sanas | más sanos/sanas`,
      self: `mi/mis/su/el/la/los/las … corazón/salud/pulmones/riñones/riñón/hígado/diabetes/enfermedad/enfermedades/asma/epoc/cáncer/angina/parkinson/artritis/tensión/azúcar | ${ILLNESS} | tensión/presión alta/arterial | otras enfermedades/dolencias | problemas/fallo/insuficiencia … corazón/cardíacos/cardíaca/salud/pulmón | sano/sana/enfermo/enferma | buena/mala/peor/mejor salud | historial médico`,
      alone: `enfermedades/diabetes/asma/epoc/salud/diabéticos | otras enfermedades/dolencias | tensión/presión alta | enfermedades del corazón | problemas de corazón/salud`,
      0: "sano/sana/sanos/sanas/saludable/saludables | sin … enfermedad/enfermedades/dolencias/problemas | no … tenían/tienen/tiene/tengo/tuviera/tuviese … enfermedad/enfermedades/dolencias/problemas/más",
    },
    anxious: {
      they: `${THEM} … ansiosos/ansiosas/deprimidos/deprimidas/nerviosos/nerviosas/tristes/preocupados/preocupadas/desanimados/desanimadas/felices/contentos/contentas/animados/animadas | ${THEM} con/sin … ansiedad/depresión/nervios`,
      self: `ansioso/ansiosa/ansiedad/deprimido/deprimida/depresión/nervioso/nerviosa/nervios/ánimo/ánimos/desánimo/estrés/estresado/estresada/mente/preocupaciones | salud mental | me siento/sienta/sintiera … triste/mal/desanimado/desanimada/decaído/decaída/bajo/baja/preocupado/preocupada | estoy/esté/estar/estaba … triste/desanimado/desanimada/decaído/decaída/preocupado/preocupada | bajo/baja de ánimo/moral | preocuparme/preocupo tanto/demasiado/mucho`,
      alone: "ansiedad/depresión/nervios/ánimo/ansioso/ansiosa/deprimido/deprimida",
      no: `no/sin/ni/menos/tampoco … ${LOW} | felices/contentos/contentas/animados/animadas/feliz`,
      yes: `${LOW}/ánimo/ánimos/bajo/baja/mal`,
    },
    long: {
      they: `he/hemos/haber esperado/tardado/aguantado … demasiado/mucho/tanto | esperado/esperé/tardé/tardado/aguanté/aguantado demasiado | dejado/dejé/dejarlo … tarde | ${THEM} … que … esperaron/esperado/esperaban/tardaron/aguantaron/aguantado/llevaban/sufrieron/sufrían/vinieron/tuvieron/operaron … mucho/años/tiempo/tarde/pronto/antes/poco/más/tanto | ${THEM} con años de`,
      self: `llevo/llevamos/lleva … años así/con | esperar/esperado/esperé/esperaba/esperara/tardado/tardé/tardar/aguantado/aguanté/aguantar/dejado/dejé/dejarlo/llevo/llevaba/llevar/llevara/sufrido … mucho/tanto/tantos/años/tiempo/tarde/pronto/poco/demasiado/más/menos | venido/viniera/viniese/ido/fuera/operado/operada/operara/operase/hecho … antes/pronto/tarde/años | cuánto … llevo/llevaba/llevaban/lleve/hace/esperé/esperado/esperaron/sufrido/duele/dolía | hace/desde … cuánto/años | tantos años | tanto tiempo | demasiado tarde`,
      yes: "mucho/tanto/tantos/años/tarde/demasiado/más",
      no: "antes/pronto/poco | no … mucho/tanto/esperado/esperara/esperaron/tardado",
    },
    now: {
      they: `personas/gente/pacientes/otros/otras/los/las/quienes en mi/su/nuestro estado | ${THEM} … que … podían/podía/pudieran … antes/ya/aún/todavía/apenas/fácilmente/facilidad/no | ${THEM} … que no/ya/aún/todavía/apenas podían/podía/pueden | ${THEM} … que … estaban/estaba/empezaron/empezaban/partían/tenían/iban … peor/mejor/mal/bien/igual | peor/mejor/mal/bien antes | quienes/quien … antes | quienes/quien no/ya/aún/todavía/apenas podían/podía/pueden | estaban/estaba … antes | antes … estaban/estaba/podían/no … peor/mejor/mal/bien/podían`,
      self: `cómo/qué … estaba/estoy/estaban/estuviera/estuviese/empecé/empecemos/era/tan … antes/ahora/rodilla/cadera/operación/mal/bien | cómo … antes | punto de partida | todavía/aún/ya … puedo/podía/podría/pudiera/pudiese/pueda | puedo/podía/pudiera/pudiese/pueda … poco/algo … | no puedo/podía/pudiera/pueda … ahora/antes/ya/hoy/nada | ya no puedo/podía/pueda … | no puedo/pueda arrodillarme/agacharme | tan/muy/más/menos mal/bien/peor … antes/ahora/ya/estoy/estaba/esté | estoy/esté/estaba/estar … tan/muy/más mal/bien/peor/mejor | mal/peor/mejor/bien … antes/ahora | dolor … antes | en mejor/peor forma/estado`,
      alone: "antes | antes de la operación/cirugía | cómo era/estaban antes",
      0: "no podían/podía/pueden/puedo/pueda/pudieran/pudiera … | ya no … | que no … podían/pueden/podía/puedo/pueda",
      3: "todavía/aún/ya … podían/podía/puedo/pueda/pueden/pudiera/pudiese/pudieran | podían/podía/puedo/pueda/pudiera/pudiese … poco/algo",
      4: "podían/podía/puedo/pueda/pudiera … fácilmente/facilidad/perfectamente | sin problemas/dificultad/problema/dolor … antes | antes sin problemas/dificultad",
    },
    age: {
      they: `personas/gente/pacientes/hombres/mujeres/los/las/otros/otras/quienes … jóvenes/joven/mayores/viejos/viejas/ancianos/ancianas | más jóvenes/viejos/viejas | octogenarios/jubilados/pensionistas/ancianos/ancianas | ${THEM} … de/con … mi/su/nuestra/esta/esa/misma/otra/cada/cualquier/distinta edad | ${THEM} … de/mayores/menores/con/más/menos/entre/cumplidos/pasados … @num | a/en los/las cuarenta/cincuenta/sesenta/setenta/ochenta/noventa
        por edad/edades | cada/otras/otra/distintas/diferentes/todas/misma … edad/edades | grupo/grupos de edad | qué edad | cuántos años tenían/tenía/tienen | mayores/menores de @num`,
      self: "edad/edades/viejo/vieja/mayor/joven/anciano/anciana/juventud/vejez | los/tantos/mis años",
      alone:
        "edad/edades/jóvenes/mayores/ancianos/viejos | mi/su/nuestra/esa/esta/misma edad | más/menos de @num | más/menos de @num años | con/a @num | con/a @num años | a los @num | a los @num años",
    },
    unasked: {
      they: "personas/gente/los/las/hombres/mujeres … sobrepeso/obesas/obesos/obesidad/gordas/gordos/delgadas/delgados/flacos/flacas/fumadores/fumadoras/bebedores | fumadores/fumadoras/bebedores",
      self: `peso/sobrepeso/obeso/obesa/obesidad/gordo/gorda/delgado/delgada/flaco/flaca/kilos/imc/fumar/fumo/fumaba/fumara/fume/fumador/fumadora/tabaco/cigarrillos/alcohol/beber/bebo/beba/bebía/bebiera/adelgazar/adelgazo/adelgazara/adelgazase/adelgazado/engordar/engordado | vivir/vivo/viviendo/viva/viviera … solo/sola/nadie | mi trabajo/empleo/profesión/piel/raza/color/religión/fe/sueldo | dinero/ingresos | negro/negra/blanco/blanca/asiático/asiática/pobre/rico/rica/pobres/ricos`,
      alone: "peso/tabaco/fumar/fumadores/obesidad/sobrepeso | el peso/tabaco",
      weight:
        "peso/sobrepeso/obeso/obesa/obesos/obesas/obesidad/gordo/gorda/gordos/gordas/delgado/delgada/delgados/delgadas/flaco/flaca/flacos/flacas/kilos/imc/adelgaz*/engord*",
      smoking: "fumar/fumo/fumaba/fumara/fume/fumador/fumadora/fumadores/fumadoras/tabaco/cigarrillos",
      drinking: "alcohol/beber/bebo/beba/bebía/bebiera/bebedores",
      onTheirOwn: "viv* … solo/sola/nadie",
      job: "trabajo/empleo/profesión/sueldo/dinero/ingresos/pobre/pobres/rico/rica/ricos",
      skin: "piel/raza/color/religión/fe/negro/negra/blanco/blanca/asiático/asiática",
    },
  },
  num: "4*/5*/6*/7*/8*/9*/cuarenta/cincuenta/sesenta/setenta/ochenta/noventa",
  tooOld: "demasiado/muy mayor/viejo/vieja/anciano/anciana/joven/mayores/viejos | tan mayor/viejo/vieja",
  tooOldFor: "demasiado/muy mayor/viejo/vieja/joven/anciano/anciana para/como",
  tooOldForIt:
    "demasiado/muy mayor/viejo/vieja/joven/anciano/anciana para/como operarme/operarse/operarlo/operarla/esto/eso/ello/la/una/que/hacerlo/recuperarme/someterme/beneficiarme/notarlo | para operarme/operarse/operar",
  asksInside:
    "importa eso/esto | cifra/número/cifras/números/dato de/para/entre/con | verdad que | no es así | es eso | verdad/cierto no | dígame/dime/muéstreme/muéstrame | importa algo | es por eso",
  // "tengo 82 años" "mujeres de más de 80" "a los 82" "mayores de 70". Not "hace 40 años", and not "más de 80 escalones"
  aged: /(?: (?:tengo|tiene|tenia|tenga|tuviera|cumpli|cumplo|cumple|cumplidos|pasados|a los|mayor(?:es)? de|menor(?:es)? de|mas de|menos de|(?:personas|gente|pacientes|mujeres|hombres|mujer|hombre|alguien|los|las|otros|quienes) (?:de|con)|con|casi|entre)(?: los)?) (\d\d)(?= (?:$|[/.]|anos|y|o|e|importa|cuenta|cambia|influye|afecta|pero|ya|cuantos|cuantas|pudieron|podian|pueden|podria|tambien|es|son|era|eran|fue|hay|que|como|si|con|sin))|(?<! hace| durante| llevo| desde| ultimos| en| dura| otros) (\d\d) anos(?= (?!de (?:dolor|garantia|experiencia)))|(?:en|a|de) los (\d0) /,
  under: / (?:menor(?:es)? de|menos de)(?: los)? /,
  /** Ages in words, as figures: "ochenta y dos" is "82". */
  digits: (text) =>
    text.replace(
      /(?<= )(cuarenta|cincuenta|sesenta|setenta|ochenta|noventa)(?: y (un|dos|tres|cuatro|cinco|seis|siete|ocho|nueve)o?)?(?= )/g,
      (_, tens, ones = "") => `${TENS.indexOf(tens) + 4}${ONES.indexOf(ones)}`,
    ),
  thatAge: "mi/esa/esta/su/misma edad | tan mayor/mayores/viejo/viejos/vieja/viejas/joven/jóvenes",
  stick: AID,
  illness: `diabetes/diabético/diabética/diabéticos/diabéticas/corazón/cardíacos/cardíaca/asma/asmático/asmática/asmáticos/epoc/cáncer/ictus/parkinson/angina/riñón/riñones/hígado/pulmones/artritis/hipertensión | tensión/presión alta/arterial`,
  noGoal: `mejor/mejores/peor/peores/bajo/baja/bajos/bajas/alta/alto/bien/mal/${AID}/ansioso/ansiosa/deprimido/deprimida/sano/sana/sanos/sanas/salud/ayuda/peso | bueno/buena/malo/mala … antes`,
};
