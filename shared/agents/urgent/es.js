// Signs that need help now, as people write them in Spanish. See en.js.
const words = {
  homely: "valla/verja/puerta/muebles/azulejos/ropa/plata/pintar*/pintura/filete*/carne/arroz/jamón/caldera/gato*/gata*/perr*/pájaro*/gallina*/pollo*/vaca*/caballo*/galleta*/pastel*/tarta/tartas/chocolate/churro*/ensalada*/sopa/patata*/pan/carretera/lluvia/cielo/película*/actor*/web/botón/ordenador/impresora/horno/nevera/lavadora/tubería/grifo/flores/planta*/geranio*/rosal*/lana/fútbol/balón/pelota/cartas/ajedrez/letra/informe | tiempo que | cama doble",
  clothes: "vestid*/falda/bufanda/jersey/chaqueta/abrigo/blusa/camisa/sombrero/guantes/corbata/cojín/cojines/tela/botones/bolso/destiñ*/desteñ*",
  lips: "labio/labios",
  who: "madre/padre/mamá/papá/marido/mujer/esposa/esposo/pareja/hermano/hermana/hijo/hija/tío/tía/abuelo/abuela/suegro/suegra/cuñado/cuñada/primo/prima/vecino/vecina/amigo/amiga/abuelito/abuelita/viejo/vieja/mami/papi/yerno/nuera/nieto/nieta/sobrino/sobrina/compañero/compañera/señor/señora",
  stroke: "ictus/infarto/derrame | ataque al corazón | ataque cardíaco/cerebral",
  pills: "pastillas/pastilla/pastis/píldoras/gotas/tranquilizantes/somníferos/medicina/medicamento/medicamentos/tramadol/codeína/oxicodona/nolotil/metamizol/enantyum/lorazepam/diazepam/calmantes/analgésicos/comprimidos/cápsulas/paracetamol/morfina/ibuprofeno/medicación/medicinas",
  honest: "la verdad es que | la verdad | si te/le/os soy sincera/sincero/honesta/honesto | para ser sincera/sincero/honesta/honesto/franca/franco | a decir verdad | sinceramente/honestamente/francamente",
  idioms: `
    quit* … peso … pecho | tragar/trago/tragarme … precio/noticia/idea/decisión/cuento | no se despertó hasta llegar/casa/las/mediodía | gato/gata/perro/perra … desplom*/muert*/tirado/tirada/tiesa/tieso | letra … no se … entiende | no se … entiende … letra | venda/vendaje/pata/herida/puntos/ojo/cara/pecho … perro | destiñ*/desteñ*/tinte … dejado/dejan/dejó/deja … azul*/morad*/gris*/roj* | destiñ*/desteñ*/tinte … azul*/morad*/gris*/roj* | caldera/coche/móvil/teléfono/tele/reloj/ordenador ya no respira | muere/muero/muerto/muerta/muertos/morir/morirme/moría/muriendo de/por | me mata/matan/mato a | me mato/mate/matarme/matar en/por/con/bajando/subiendo/cayendo | me va a matar | aire libre/fresco/puro/acondicionado | calor asfixiante | ahogo/asfixio/ahoga de calor/risa/pena | ahogo en un vaso | aire/aliento de la/tanta/tanto risa/emoción/reír
    vivir así/en/sola/solo/con/sin/cerca/lejos/pendiente/de/como/donde/aquí/allí/mejor/bien/tranquila/tranquilo/una/mi/la/muchos | cortarme las uñas | cortarme el pelo/césped | parte/rompe el corazón | con el corazón | vuelco el corazón
    acabar con todo este/el/esto/mi | acabar con este/esta/el/la | acabe/termine/salga/vaya bien/pronto | qué es un/una | riesgo/riesgos/peligro/probabilidad/posibilidad de un/una/@stroke | miedo a/de un/tener/sufrir/que | a/de tener/sufrir un | @pills al/cada/por día/semana/noche/mañana | salto/salta/saltar de alegría | muerta/muerto/morir/morirme que … cuña/orinal/pañal/pañales/sonda | ahogo/asfixio en casa/esta/este/mi | ahogo/ahoga/asfixio/asfixia de/por/con estar/ver/vivir/seguir/aburrimiento/trabajo | ahogo/ahoga/asfixio/asfixia … encerrad*/aburrimiento/paredes/rutina | corta/quita/deja la/el/sin respiración/aliento/aire … paisaje/vista/vistas/belleza | vistas/vista/paisaje/paisajes … sin/quitan/quita aliento/respiración/aire/el/la | acabar/acaban/acabará conmigo subir/bajar/con | escaleras/rodilla/cadera/dolor/espera/trabajo/calor … acabar/acaba/acaban conmigo`,
  quiet: `
    cuánto tiempo … hinchad*/caliente*/roj* y hinchad*/caliente*/roj* | cuánto tiempo … @joint … hinchad*/caliente*/roj* y hinchad*/caliente*/roj*
    no puedo/puede andar/caminar/estar/doblar … mucho/lejos/bien/sin/largo/tanto | levantar* de la/una | cuándo … llamar/llamo/avisar/ir | sangre en/durante la operación/cirugía | sacado/sacaron/sacan … sangre | ambulancia a/para casa | a casa … ambulancia
    qué es una emergencia/urgencia | cuando/si … en el suelo | cuándo tengo/debo/hay | ver/veo/viendo/vista … sangre | desmay*/mareo al/cuando ver/veo … sangre | letra/letras/texto/línea/botón/botones … pálid*/gris*/azul* | casi me/se desmay* | muriendo/muere … cuidar*/poder | duele … después de la anestesia/operación | qué … duele`,
  no: "no/sin/nunca/ni/tampoco",
  turn: "pero/y/porque/aunque/ahora/cuando",
  goesOn: "porque/aunque/cuando/que/si",
  between: "a/al/el/la/los/las/un/una/en/de/del/mi/mis/su/más/ningún/ninguna/tengo/tiene/tenía/tener/tenido/he/ha/hay/siento/noto/muy/mucho/mucha/se/me/le/ya/es/quiero/quiere/voy/fuerte/nada/tampoco/ni/o",
  or: "ni/o",
  wonders: "sé/sabe/sabemos/saber/si/idea/entiendo/claro/segura/seguro/porque",
  longAgo: "tuvo/tuvieron/murió/murieron/dio/sufrió … hace … años/año | hace … años que murió/tuvo | hace mucho tiempo | año/verano/invierno pasado | en 19*/20* | de niña/niño/joven/nacimiento/soltera | desde niña/niño/pequeña/pequeño/joven/siempre",
  past: "@longAgo | hace … años/año | cuando era niña/niño/joven/pequeña/pequeño/chica/chico | cuando tenía … años | nací | cuando … en 19*/20* | una vez me/se/cuando/que/en/hace/de | en una ocasión | una sola vez",
  lately: "mes pasado | hace … mes/meses",
  dated: "operación/operaron/operado/operada/operé/operarme/cirugía/prótesis | cadera/rodilla nueva | nueva cadera/rodilla",
  asks: "cuántos/cuántas | cuánta gente | riesgo*/peligro/posibilidad/probabilidad de | miedo a/de/que | porcentaje/proporción/tasa/tasas/índice/frecuencia/casos/número/estadística*/datos/cifras de/sobre | qué parte/porcentaje/proporción | pacientes refieren/comunican/reportan/con | es normal/frecuente/habitual que | se pone/duele/queda … después de la",
  howTo: "evitar/evito/impedir/prevenir | gente/personas/pacientes que",
  maybe: "si/puede/pueden/podría/tendré/tendrá/sentiré/sentirá | voy/va a tener/sentir/notar | cómo … sé/sabe/saber/noto",
  cant: "no puedo/puede/pude/pudo/podía/alcanzo/alcanza/consigo/consigue/logro/logra | no me/se/la/lo/le puedo/puede | sin poder | no soy/es capaz de | imposible/incapaz de | es/resulta/hace imposible | no hay manera/forma de | no me/le deja",
  woke: "despertarme/despertado/desperté/despertó/levantarme/levantado",
  atOnce: "de repente/pronto/golpe | hace un rato/momento | ahora mismo | estaba bien | hace una/media/dos hora/horas | hace … minutos/ratito | de sopetón/improviso | en un momento/segundo | recién ahora | acaba/acabo/acaban de",
  onset: "@atOnce | desde hoy/ayer/anoche/esta/anteayer | desde el desayuno/mediodía/almuerzo/lunes/martes/miércoles/jueves/viernes/sábado/domingo | desde la mañana/tarde/noche/madrugada/comida/cena | desde que me/se levanté/levantó/desperté/despertó | hoy/mañana … al levantarme/levantarse/despertar/despertarme/despertarse | a la mañana | de madrugada | desde hace un/una/dos/tres/pocas/varias/unas/media rato/hora/horas/minutos",
  sudden: "@onset | hoy/ayer/anoche | esta mañana/tarde/noche",
  usual: "siempre/veces/normalmente | cada mañana/noche | todos/todas los/las días/noches/mañanas | desde hace … años/meses | a menudo | con frecuencia | desde niña/niño/pequeña/pequeño/joven/siempre | de toda la vida",
  operated: `
    desde … operación/operaron/cirugía/operarme/operarse | me/le/la/lo operaron | me/le/la/lo han operado | operaron a/el/ayer | operado/operada hace/ayer/el | cadera/rodilla/pierna operada | mi/su/la cadera/rodilla nueva | mi/su/la nueva cadera/rodilla/prótesis | dolor … en la prótesis | del hospital | me/le/la/lo pusieron/han … rodilla/cadera/prótesis | desde … rodilla/cadera/prótesis
    cadera/prótesis nueva | pierna/lado/pie/extremidad operad* | pierna/lado de la/mi/su prótesis/operación | recién operad*`,
  after: "después/tras … operación/cirugía/operarme/operarse/operarla/operarlo", others: "cuánto*/cuánta* | qué … parte/esperar/dicen/cuentan/tal | es probable/posible/mejor | probabilidad*/posibilidad*/porcentaje/resultados/experiencias/esperanza | cómo es/fue/les/le/va | otros/otras/demás/gente/personas/pacientes/mayoría | mejora/cambia eso/esto/algo | eso/esto mejora/cambia/se | volveré/volverá/podré/podrá/podría/mejorará | se puede/vuelve/duerme | suele/suelen/tasa/fracción | alguien de | vale la pena", mine: "mi/su/nuestra operación/cirugía/cadera/rodilla/prótesis/nueva | me/le/la/lo operaron/han/pusieron | dolor/hace/ayer/desde/hospital/recién",
  dementia: "demencia/alzheimer",
  story: "radiografía",

  noBreath: "no respira/respiraba | no está/estaba respirando | ha dejado/dejó de respirar | sin respirar | no tiene/encuentro/noto … pulso | sin pulso | se le ha parado/paró el corazón | paro cardíaco/cardiorrespiratorio",
  badBreath: "respira bien/mal/mejor/profundo/hondo/tranquilo/tranquila | respira muy/tan/nada/como/igual bien/mal/antes/hondo/de | respirando bien/mal/mejor",
  chest: "dolor/opresión/presión/pinchazos/punzadas/peso/tirantez/banda/cinturón/duele/aprieta/aprietan/quema … pecho | losa/garra/plancha/faja … pecho | aprieta*/oprim*/opresión/losa … costillas/esternón | costillas/esternón … aprieta*/oprim*/opresión | pecho … aprieta/aprietan/pincha/pinchazos | dolor … brazo izquierdo | dolor … mandíbula … brazo | dolor … brazo … mandíbula | duele/dolor/opresión/presión/pinchazo/pinchazos/punzada/punzadas/puntada/puntadas/peso/apretón/ardor/quemazón/aprieta/apreta/oprime/quema/arde/estruja/aplasta … pecho/tórax/torácica/esternón/corazón | pecho/tórax/torácica/esternón … duele/dolor/oprim*/apret*/aprieta/arde/quema/punzada/punzadas/pinchazo/presión/opresión/ardor/estruja/aplasta/piedra/losa/elefante | piedra/ladrillo/camión/elefante/tonelada/toneladas/saco/yunque … pecho | punzada/pinchazo/dolor/duele … al/cuando/si respiro/respirar/respira/toso/toser",
  upperBack: "dolor/duele … espalda arriba | dolor/duele … parte alta de la espalda | dolor/duele … omóplatos",
  breath: "@cant … respirar | @cant … coger/tomar/recuperar … aire/aliento | no me/le entra/llega … aire | se ahoga | ahogándo*/asfixiándo* | me asfixio | cuesta/dificultad … respirar | respira* … rápido/deprisa/agitad* | no respiro/respira … bien | no está/estoy … respirando bien | respiro/respira mal/fatal | se/me ha/he/está/estoy atragantado/atragantada/atragantando | @cant … jalar/agarrar/pillar/meter/inspirar/inhalar … aire | aire … no me/le/se entra/llega/pasa | boque* | apenas … respir*/aire | respir* … dificultad/penas/trabajo/silbido/silbidos/ahogad*/entrecortad*/pitos/pitidos | respir* como un pez | se asfixia | cuesta/cuestan/costando … horrores/mucho/muchísimo/mundo … respir* | respir* … cuesta/costando/imposible/fatal",
  outOfBreath: "@veryBreathless | sin aliento | sofocada/sofocado/ahogo | falta … aire/aliento/respiración",
  wasBreathless: "@outOfBreath | faltaba/faltó … aire/aliento/respiración | sin aire | ahogaba/ahogué/ahogó/ahogando",
  hadToStop: "tuve/tuvo que … sentarme/sentarse/pararme/pararse/parar/descansar/detenerme/detenerse/tumbarme/tumbarse/acostarme/acostarse/agarrarme/agarrarse/apoyarme/apoyarse | me/se tuve/tuvo que sentar/parar/detener/tumbar/acostar/agarrar/apoyar | sin aire/aliento … tuve/tuvo que | me senté/paré/detuve | no pude/pudo seguir/llegar/terminar/continuar/más",
  veryBreathless: "me/le falta … aire/aliento/respiración | quedo/queda sin aire/aliento | me ahogo | sin resuello/fuelle | falta … el aire | no me/le da/alcanza el aire",
  effort: "subir/subo/sube/subiendo/escalera*/cuestas/andar/ando/andando/caminar/camino/caminando/correr/corro/bailar/bailo/esfuerzo*/cargar/pasear/paseo/deporte/gimnasia/nadar/bici*/agach* | la/una cuesta | fumar/fumo",
  attack: `
    teniendo/dando/sufriendo … @stroke | creo/parece/pienso … @stroke | es/sea/será/sería/fuera un @stroke | ha/han dado un @stroke | acaba de … @stroke
    dado/dio/tenido/tuvo un @stroke hoy/ayer/anoche/esta | hoy/ayer/anoche … dado/dio/tenido/tuvo un @stroke | síntomas de un/@stroke | dado algo al corazón | dado algo en el corazón | ataque al corazón ahora/hoy`,
  face: `
    cayó/cae/caído un/el/medio/la lado/mitad de la boca/cara | boca/cara/ojo/párpado caída/caído | torcido/torció … boca/cara | caído la/el/media boca/cara/ojo/párpado/comisura | lado de la boca/cara … caído/muerto/dormido | no … mueve/mover/siente/sentir … lado derecho/izquierdo | no mueve … brazo/mano | dormido/paralizado/paralizada … medio cuerpo/lado | boca/cara … se … va/tira/tuerce … lado
    medio/media/mitad … cara/rostro/cuerpo/boca … dormid*/adormecid*/caíd*/muert*/paraliz* | rostro/cara/boca/sonrisa … torcid*/torció/chuec*/desviad*/caíd*/ladead*/colgando/cuelga | dormid*/adormecid*/paralizad*/caíd* … media/medio cara/rostro/cuerpo | lado … cuerpo/cara … dormid*/adormecid*/paraliz*/muert*/fuerza`,
  limp: `no … siento/siente/sentir/muevo/mueve/mover/levanto/levanta/levantar … brazo/lado | brazo/mano/lado … dormid*/muerto/paralizad*/fuerza/fuerzas | fuerza/fuerzas … brazo/mano/lado | no me/le salen las palabras | no … encuentro/encuentra … palabras
    veo/ve doble/borroso | no veo/ve nada | no atina/acierta a | dejó/dejado/dejé de ver/hablar/mover/sentir | @cant … levantar/mover/alzar … brazo/mano | brazo/mano … cuelga/colgando/adormecid*/no … responde | perdió/perdido/perdí … vista/habla/visión | no veo/ve por/de/con un/el ojo | no … salen/sale … palabras/palabra | boca/cara/rostro … se … va/tira/tuerce … lado`,
  throat: "labio*/lengua/garganta/boca … hinch*/gord*/enorme*/cierra/cerrando/cerrado | hinch*/cierra/cerrando … labio*/lengua/garganta | labio*/lengua/garganta/boca/morros … hinch*/inch*/inflam*/crecid*/creciendo/engord*/ensanch* | hinch*/inch*/inflam*/crecid* … labio*/lengua/garganta/boca/morros | garganta … cerr*/cierr*/aprieta | @cant tragar",
  puffedFace: "inflamaron/inflamó … cachetes/mejillas/cara/ojos/párpados | cara/ojos/ojo/párpado/párpados/cachetes/mejillas/cuello/rostro … hinch*/inch*/inflam*/crecid* | hinchad*/inchad*/inflamad*/hincha/hinchó … cara/ojos/párpados/cachetes/mejillas/cuello/rostro",
  pill: "@pills | pastilla/comprimido/antibiótico/antibióticos/penicilina/medicina/inyección/cápsula/jarabe/dosis",
  slurred: "traba la lengua | no habla claro/bien | le cuesta hablar | no puede hablar | habla … borracho/borracha | balbucea* | palabras … revés/cambiadas | habla/hablo/hablando … enredad*/trabad*/pastos*/arrastr*/enredo | arrastr*/enreda*/traba* … palabras/lengua | lengua … trabad*/traba/enreda | no se me/le entiende | no se … entiende … dice/digo/habla/hablo/hablar | palabras … enredad*/enredan/arrastr*",
  nonsense: "sin sentido | delira*/desvaría* | no sabe dónde está/es/quién | no me/nos reconoce/conoce",
  confused: "confus*/confundid*/desorientad* | habla … raro/mal/rara | dice … tonterías/raras/disparates",
  // somebody who can't be woken, and waking as an everyday matter or a fear of the anaesthetic
  cantWake: "no se despierta/despiertan | no reacciona/responde/despierta | @cant … despertar* | no podemos/conseguimos/logramos … despertar* | no consigo/logro/conseguimos/logramos que … despierte/reaccione/responda | nadie … despertar* | no hay manera/forma/modo de … despertar* | imposible despertar* | intento/intentando/intentado/intentamos/tratando … despertar* | no me/nos contesta/responde | no abre los ojos | no vuelve en sí | nada … despierta | no contesta/responde/reacciona cuando/si … hablo/llamo/grito/sacudo/toco | no se ha/había despertado | difícil de despertar | difícil despertarlo/despertarla | cuesta … despertarlo/despertarla/despertarle | cuesta … despertar a/al | apenas se despierta | se despierta un segundo/momento/instante | no reacciona/responde/contesta/vuelve/despierta/recobra/recupera … nada/sí/ni/conocimiento/sentido/conciencia/consciencia/estímulos | no da/dan/dio señales/señal | desmay*/tirad*/inconsciente/desplom* … no … mueve/reacciona/responde/contesta/abre/vuelve | no … abre … ojos | @cant … reanimar*/espabilar*",
  wakes: "despierta/despiertan/despertar/despertarse", noAnswer: "reacciona/responde/contesta a/al … pastillas/pastilla/comprimidos/medicación/medicamentos/tratamiento/calmantes/analgésicos/infiltraciones/cartas/carta/mensajes/correos/llamadas/teléfono | hospital/cirujano/cirujana/médico/médica/doctor/doctora/clínica/consulta/ambulatorio … no … responde/contesta/reacciona",
  justWaking: `despertarme | @wakes/despertarlo/despertarla sin … despertador/alarma/café | sin … despertador/alarma/café no se despierta
    @wakes antes/hasta del/de/el/las mediodía/desayuno/las/ocho/nueve/diez/once | despierta/despierte/despertar/despertarse de la anestesia
    @wakes por la/las mañana/mañanas | miedo/temo/asusta/preocupa … despierte/despertar* … operación/cirugía/anestesia | y si … despierta … operación/cirugía/anestesia`,
  // these count next to another sign only
  disoriented: "no sabe/sabía/sé … qué día/año/mes es/estamos/vivimos | no sabe/sabía dónde está | no me/nos reconoce",
  muddled: "@confused | @nonsense | confus*/confundid*/desorientad*/aturdid* | no sé/sabe … qué día/hora/mes/año | no sé dónde estoy",
  sorePee: "duele*/dolor/escuece/escozor/arde/ardor/quema* … orinar/orino/mear/pis/orina | orinar/orino/mear/pis … duele/dolor/escuece/arde/ardor/quema | sangre … orina/pis | orina/pis … sangre/turbia | infección de orina | infección urinaria | cistitis",
  headKnock: "golpe*/dado/di/dio … cabeza",
  muddledBy: "confus*/confundid*/desorientad*/aturdid* … desde/tras … @strongPill | desde/tras/después … @strongPill … confus*/confundid*/desorientad*/aturdid*",
  faint: "desmay*/desvaneció/desplom* | perdió/perdido/perdí el conocimiento/sentido | perdió/perdido/perdí la conciencia/consciencia | inconsciente | sin conocimiento | quedado tiesa/tieso/inmóvil | caído redonda/redondo | se/me fue/ido la cabeza | se cayó redondo/redonda | perdí/perdió/perdido … conocimiento/sentido/conciencia/consciencia",
  colour: "labio*/cara/dedo* … azul*/morad*/gris*/pálid* | piel … azul*/gris*/pálid* | muy/toda/todo pálida/pálido | blanca/blanco/pálida/pálido como | puesto/quedado … gris/azul/pálid* | se pone/puso/está morad*/azul*/cenicient* | se está/ha poniendo/puesto morad*/azul*/cenicient*",
  limb: "pierna/piernas/pie/pies/gamba/pata/tobillo/pantorrilla/gemelo/dedo/dedos/extremidad/empeine/talón/planta/muslo",
  limbCold: "@limb sin … frío/fría/helad* | @limb … frío/fría/fríos/frías/helad*/congelad*/hielo/gélid*/témpano/enfri* | frío/fría/helad*/congelad*/hielo … @limb",
  icy: "fría/frías/fríos/friísim*/heló/helando/hielo/témpano/helad*/congelad*/gélid* | muy fría/frío | fría/frío al tacto",
  bloodless: "no … llega/circula … sangre | descolorid*/amarillent*/cadavéric*/pálid*/blanc*/blanquecin*/azul*/morad*/amoratad*/violet*/violáce*/gris*/mármol/cera | sin color/sangre/pulso/sensibilidad/riego/circulación | dormid*/entumecid*/adormecid*/acalambrad*/insensible*/hormigue*/corcho | no … siento/siente/noto/nota/sentir",
  limbPale: "@limb … pálid*/blanc*/blanquecin*/azul*/morad*/amoratad*/violáce*/gris*/mármol/cera | pálid*/blanc*/azul* … @limb",
  noFeeling: "no … llega/circula … sangre | sin sensibilidad/sangre/pulso | dormid*/entumecid*/adormecid*/insensible*/acalambrad*/corcho/fría/frío/helad*/congelad*/hielo | no … siento/siente/noto/nota/sentir",
  bruise: "invierno/nieve/calcetines/zapato*/cama/calefacción | hace/hacía/con/por el frío | agua fría | golpe/moratón/moretón/cardenal/chichón | hace/hacía frío | cuando/si … frío",
  spots: "sarpullido/manchas/ronchas/puntitos/erupción",
  pressed: "presiono/presionar/aprieto/apretar/aprietas/vaso/cristal",
  flutter: "palpitaciones",
  dizzy: "mareo*/maread*/sudor*/sudo/sudando/desmay*/ahogo",
  heart: "corazón … rápido/rapidísimo/deprisa/acelerado/mil/disparado/desbocado/velocidad | pulso … rápido/acelerado/disparado | taquicardia",
  took: "tomado/tomé/tomó/tragado/tragué/tragó/metí/metió/metido/zampé/zampó/zampado/ingerí/ingirió/ingerido/bebí/bebió/bebido/empaqué/empacó/empujé/empujó",
  many: "ocho/nueve/diez/doce/quince/veinte/treinta/cuarenta/cincuenta/8/9/10/12/14/15/16/18/20/24/25/30/40/50",
  strongPill: "morfina/oramorph/oxicodona/oxycontin/tramadol/codeína/codeínas/fentanilo/parche/parches | @pills",
  gotIt: "tomado/tomé/tomó/puesto/puse/dado/di/tragado",
  doubled: "doble/dos/triple/tres/otra/duplicado/duplicada | segunda dosis | más … que/debido | más … de la/lo cuenta/debido/normal",
  mistake: "error/equivocación/equivocado/equivocada/equivoqué/equivocó/despiste | sin darme/darse cuenta | sin querer | sin pensar",
  drowsy: "somnolient*/adormilad*/atontad* | @cant … despierto/despierta/abiertos | caigo de sueño | mucho/muchísimo/demasiado sueño | aturdid* | me duermo de pie | no … aguanto despierto/despierta",
  overdose: `
    sobredosis | @took … toda/entera/entero/todo … caja/bote/frasco/blíster | tragado/tragué/tragó todas/todos | me/se he/ha tomado un montón/mogollón de @pills | @took … montón/mogollón/muchísimas/todas … @pills … golpe/juntas/seguidas/hoy | @took … montón/mogollón/muchísimas/todas … @pills a la vez
    @took todas/todos de/juntas/hoy/anoche | dosis letal | cuántas/cuántos … @pills … morir/morirme/morirse/matar/matarme/matarse | @took … puñado/montón/mogollón/puñados/barbaridad/exceso … @pills | @took … demasiad* … @pills | tragué/tragó/tragado demasiados/demasiadas | @took … todas/todos … las/los/mis/sus … @pills | @pills … golpe/tirón/juntas/juntos | @took … golpe/tirón/juntas/juntos/jalón
    pasé/pasó/pasado/pasada con el/la/las/los/mi/sus @pills | @took … doble/triple/cuádruple | @took … medio/media/mitad … caja/bote/frasco/blíster/jarabe | @took … blíster/caja/frasco/bote/tableta/envase … enter*/complet* | @took @pills de más | pasé/pasó/pasado/pasada con/de … dosis/@pills/medicación | atiborr*/hinch*/inflad* de @pills | no sé/sabe/sabemos cuántas/cuántos … @pills/@took
    @took … chorro/bola/pila/sinfín/burrada/cantidad … @pills | @took … bote/frasco/caja/blíster | @pills … @took … vacío/vacía | @took … pastillas/pastilla/comprimidos … doble/triple/demás/quedaban/había | @took … dosis … dos/tres/cuatro veces | @took … dos/tres/cuatro veces … dosis | @took … equivocado/equivocada/error … dosis/@pills | intoxic* … @pills | @pills … intoxic*`,
  allPills: "me he @took todas/todos las/los/mis @pills | he @took todas/todos las/los/mis @pills | me las/los he @took todas/todos | se las/los ha @took todas/todos | se ha @took todas/todos las/los/sus @pills",
  manyPills: "@took … @many … @pills | @took … como/unas/unos/casi @many",
  overDays: "esta/cada/toda semana | este/cada/todo mes | en/por una/la semana | en un/el mes | al día/mes | por día/semana/mes | a la semana | en/durante … días/semanas/meses | cada/todos día/los",
  pouring: `
    sangre por todas/todos | mucha/muchísima/tanta sangre de/por | sangr* muchísimo/abundantemente | sangre … chorro/chorros/borbotones | charco de sangre | empapad* … sangre | sangr* … no para/cesa | sangr* … no se corta/detiene/para | hemorragia | no para/deja/paro/dejo/pare/deje … de sangrar/sangre | no para/deja de salir/salirme/salirle/echar sangre
    @cant … parar/cortar/detener … sangre/hemorragia | @cant … deje/pare de sangrar | sangre … empapad* | chorre* … sangre | sangre … chorre* | pierde/pierdo/perdiendo/perdido/sale/saliendo/echa/echando/bota/botando/chorreando … montón/mogollón/mucha/muchísima/bastante/cantidad/tanta/demasiada … sangre | sangra/sangro/sangrando/sangrado … mucho/muchísimo/montón/mares/chorros/cántaros
    sangre … no … para/corta/detiene/cesa/deja | vendaje/venda/apósito/toalla/toallas/sábanas/gasas … empapad*/llen* … sangre | desangr*`,
  blood: "sangr*",
  nonstop: "no para/deja/cesa | no se corta/detiene/para | sin parar | no … parar/cortar*/detener*",
  badPain: "duel* … @awful/mucho/fatal | muchísimo/mucho … duel* | dolor* … @awful/terribles/fortísimo/fuerte*/tremendo/espantoso/atroz | @awful/fortísimo/tremendo/espantoso … dolor",
  hipOut: "cadera/prótesis … salido/salió/fuera … sitio/lugar/hueco | se … salido/salió la cadera/prótesis | cadera/prótesis/articulación … zafó/zafad*/salió/salid*/saltó/desencaj*/disloc*/desmont*/descoloc*/desplaz*/corrió/luxad*/luxó | desencaj*/disloc*/zafó/zafado/luxad*/luxó … cadera/prótesis | cadera/prótesis fuera de | hueso/bola/cabeza/fémur … cadera … salido/salió/fuera/movido | salido/salió/movido/movió/ido … hueso/bola … cadera | prótesis/cadera … movido/movió/ido … sitio/lugar | cadera/prótesis … suelta/soltó/soltado/saltado | salid*/salió/saltó … cadera/prótesis | salido/salió/sale de su sitio/lugar | cadera/articulación … hueco/cavidad/acetábulo",
  pop: "chasquido/crujido/crac/clac/crujió/chascó/crujir/chasquear | ruido seco/fuerte/raro/feo | tronó/tronido/traquido/estallido/clic/crack/clonc/chasquidos/trac/pum | un ruido/golpe/sonido en la/mi/su cadera/prótesis | algo se … rompió/roto/soltó/partió | sonó/sonaba/oí/oyó/oído/escuché/escuchó/sentí/sintió/noté/notó … crac/clac/crujido/chasquido/ruido/golpe/clic/pum/tirón/clonc",
  fall: "caí/cayó/caído/caída/caerme/caerse/tropecé/tropezó/tropezado/resbalé/resbaló/resbalado | madre/padre/marido/mujer está en el suelo | trompazo/batacazo/costalazo/porrazo/leñazo | estoy/estamos/está/sigue … en el suelo | @who en el suelo | di/dio/dado/pegué/pegó/pegado … golpe/golpazo/porrazo/trompazo/costalazo … suelo/piso/patio/escalera/escaleras/acera | de bruces | tirad*/tumbad*/tendid* … suelo/piso/patio/calle/baño/pasillo/ahí | rodó/rodé … escalera/escaleras | fue/fui al suelo | me/se resbal*/tropez*/desplom*",
  cantGetUp: "@cant … levantar* | en el suelo | @cant … ponerme en pie | no hay manera/forma de ponerme/levantar*/incorporarme | no lo/la/le/los puedo/podemos/consigo/conseguimos levantar/mover/alzar | no se/me puede/puedo/pude/pudo parar/levantar/incorporar/alzar | @cant pararse/pararme/incorporar*/alzar* | no … levanta/levanto/incorpora | tirad*/tendid* … suelo/piso/ahí",
  cantStand: "@noWeight | @cant … andar/caminar/pisar/mover*/pie/apoyar*/peso | @cant … levantar* desde | @cant … cargar/sostener*/aguantar*/parar*/dar un paso | pierna … falla/dobla/vence | me/le falla la/mi/su pierna",
  opLeg: "pierna/lado/pie/extremidad … operad* | pierna/lado … de la/mi/su prótesis/operación | pierna nueva | la/mi/su operada | prótesis",
  noWeight: "@cant apoyar* | @cant … apoyar … pierna/pie/cadera/peso/suelo | @cant … poner/posar … pie/pierna en el suelo | @cant pisar con | no me/le aguanta/sostiene | no me/se sostengo/sostiene/tengo/tiene en/de pie | no … aguanta/aguanto/sostiene/sostengo ni un/una/dos segundo/minuto | @cant … apoyar/cargar/poner/echar/soportar/aguantar/sostener/descargar/meter … peso | no … soporta/soporto/aguanta/aguanto/sostiene/sostengo/carga/cargo/resiste … peso/pie/cuerpo | no … apoyo/apoya/piso/pisa … pie/pierna/suelo/lado | @cant … pisar/apoyar*/plantar … pie/pierna/lado/suelo/operad* | pierna … no … aguanta/sostiene/responde/soporta/sujeta | al/si/cuando piso/pisar/apoyo/apoyar/apoyarla … doblo/caigo/falla/grito",
  hurtHead: "golpe*/dado/di/dio/daño/duele/sangra* … cabeza/cuello | cabeza … sangra*/golpe*",
  thinners: "anticoagulante*/sintrom/acenocumarol/warfarina/apixaban/rivaroxaban/edoxaban/dabigatran/clopidogrel/eliquis/xarelto",
  numb: "entumecid*/hormigue* | pierna/pie … dormida/dormido | no siento/siente la/el/nada",
  odd: "se … ido/marchado/salido | rara/suelta/fuera | trabad*/chuec*/torcid*/bloquead*/atascad*/encogid*/desviad*/girad*",
  bent: "pierna/rodilla/pie/tobillo … doblad*/deformad*/deforme/rara/raro | pierna/rodilla/pie … torcid*",
  injury: "lesión/accidente/golpe/golpazo/atropell*",
  bentWrong: "rodilla/pierna/pie … al revés | rodilla/pierna/pie … para el otro lado",
  slightly: "un poco/poquito/pelín | algo/ligeramente",
  legTurned: "@shorter | @turned",
  hip: "cadera/prótesis",
  badHip: "cadera … @awful | @awful/fortísimo … cadera", awful: "muchísimo/horrible/terrible/insoportable/horrores",
  shorter: "pierna/pie … corta/corto/encogid*/acortad* | pierna … cortita/más corta/acortó/menguad*",
  turned: "pierna/pie … girada/girado/torcida/torcido/fuera | pierna/pie … para/hacia/mirando … dentro/adentro/fuera/afuera/lado/atrás | pie/pierna … mira/apunta/girado/girada/giró/rotad*",
  cantMoveIt: "@cant … mover/moverla/moverlo/moverse",
  dying: "me estoy muriendo | creo/siento que me muero/estoy | creo/parece que se muere | se muere/mueren @who/mi/el/la | se me/nos muere/está | se está muriendo | @who se muere",
  ambulance: `
    necesito/necesitamos/necesita una ambulancia | manden/mande/mándenme/envíen/envíe/llamen/llame/pidan/pida … ambulancia/999/112 | pueden/puede/podrían/podría llamar/mandar/enviar/pedir … ambulancia | ambulancia ya/rápido/urgente/favor | es una emergencia/urgencia`,
  badlyWrong: "algo … muy/va mal | algo … grave | algo no va/anda/está bien | encuentra/siente muy mal | encuentro/encuentra/siento/siente fatal | la/lo veo … mal/fatal | madre/padre/marido/mujer no está … bien",
  unwell: "mal/fatal/mareada/mareado/mareo/mareos/náuseas/vomit*",
  die: `
    quiero/quiere/quisiera/querría/deseo morir/morirme/morirse | quiero es morir/morirme | ganas de morir/morirme/morirse | me quiero/quisiera/gustaría morir/morirme | ya no quiero/quiere vivir/seguir | no quiero/quiere vivir | no quiero/quiere seguir viviendo/viva/vivo/aquí | no quiero/quiere estar más aquí
    suicidio/suicidios/suicida/suicidas/suicidar*/suicidé/suicido/suicidado/suicidándome | quiero/pienso/pensando/ganas/voy/pensado … matarme/suicidarme | me mato | me voy a matar | mejor muerta/muerto | prefiero/preferiría … muerta/muerto/morir/morirme | no tengo/tiene/tenía ganas de vivir | no me/le quedan ganas de vivir | sin ganas de vivir | perdido las ganas de vivir | ganas de seguir viviendo
    quitarme/quitarse de en medio | acabar con todo | no … sentido … vivir/viva/vivo/viviendo | no tiene/veo/encuentro/le sentido ~ | no merece/vale la pena vivir/seguir | para qué … vivir/viviendo/vivo/viva | para qué ~ | @jump por/desde/de/al/a el/la/un/una/las @high | @jump al/del @high | carta/nota de despedida/suicidio | ahorcarme/ahorcarse | me ahorco/ahorcaría | pegarme/pegarse un tiro
    acabar/terminar con todo de/ya/esto/esta | acabar/acabo/terminar/termino conmigo | voy/quiero/pienso/ganas a/de/en acabar/terminar/quitarme/matarme/morirme con/la todo/conmigo/vida | tirarme/tirarse/tirar/lanzar/lanzarme/lanzarse/saltar … @high | dejar/dejo de sufrir | quitar/quitarme/quitarse/quito/quita la vida | no quiero seguir viviendo/viva/vivo/así/aquí
    se/me quiere/quiero/va/voy matar/suicidar/ahorcar | se va/quiere a matar/suicidar/ahorcar | matarse/suicidarse | no quiero/quisiera … estar/vivir/seguir … mundo | ya no quiero/quiere vivir/existir/estar | hacer una locura/tontería/burrada/barbaridad | cortarme/cortarse/cortar las venas | colgarme/colgarse | dejar de existir | hasta aquí he llegado | estaría/estaríais/estarían mejor … muerto/muerta
    me quitaría/quitaré/quito/quite la vida | nota/carta … despedida/despedirme | despedirme de todos/ustedes/vosotros/mis/la | me voy para siempre | irme para siempre | pastillas … no despertar* | acabar/terminar con mi/su sufrimiento/vida/existencia | ganas de morirme/desaparecer | pienso/piensa/pensando en el suicidio/matar*
    esta noche … me mato/quito/suicido/voy para`,
  jump: "tirarme/tirarse/lanzarme/arrojarme/saltar | voy/va a tirar/lanzar", high: "balcón/ventana/puente/azotea/tejado/vías/tren/metro/vacío", noWaking: "dormirme y no … despert* | no … despertar/despertarme nunca/más/jamás | ojalá no … despert*/despierte | no despertarme mañana",
  noPoint: "no le/les veo/ve/encuentro/veía/encuentra … sentido | no tiene … sentido nada/ya/seguir/levantarme/vivir/continuar | nada … tiene sentido | ya nada tiene sentido | para qué seguir/levantarme/levantarse/despertarme/despertarse/despertar | mejor no despertar/despertarme/despertarse",
  ofWhat: "sentido a/de/en los/las/la/el/lo/otra/otro/esta/este/un/una/mi/mis/tanto/tanta/hacer/ir/tomar/operar*/esperar/comprar | temprano/cola | seguir con/la/el/los/las/tomando/haciendo/yendo/esperando",
  wantsNoWaking: "no quiero/quisiera/querría … despertar/despertarme/despertarse nunca/más/jamás | no quiero/quisiera volver a despertar/despertarme",
  anaesthetic: "anestesia/operación/quirófano/cirugía",
  wakeWith: "despertarme/despertar con/por/a/cada/temprano/tan/en/durante/tantas/de | despertarme/despertar más por/con/de/cada/a/en/tan/durante | despertara/despertase/despertaran/despierte/despierten el/la/los/las/por/con/cada/de/tanto/a",
  despairAlone: "quiero que se acabe/termine todo | quiero que todo se acabe/termine | ya no puedo más | no puedo más | no puedo seguir | no puedo seguir así | no aguanto más | ya no aguanto más", dieAlone: "morir/morirme/morirse/muerto/muerta/matarme/suicidarme/suicidio | estar muerto/muerta | el suicidio | quitarme la vida | acabar con mi vida | acabar con todo | no despertar/despertarme | no despertar más | no volver a despertar | no estar aquí | no vivir | no vivir más | dejar de vivir | ya no vivir",
  harm: `
    ganas/quiero/pienso/quería … cortarme | cortarme las venas | me corto los/las brazos/muñecas/piernas/venas | autolesion* | me hago cortes | me he hecho cortes | me corté las venas/muñecas | cuchilla … brazo/brazos/muñeca/muñecas
    me he/ha cortado/quemado/hecho … propósito/adrede/queriendo | me corté/quemé/hice … propósito/adrede/queriendo`,
  hurtsSelf: "quiero/quiere/quería/pienso/piensa/pensando/ganas … hacerme/hacerse daño | me hago daño | voy/va/quiero/quiere/pienso/ganas … hacerme/hacerse/hacer daño/algo malo | cortarme/cortarse las/los/en",
  byAccident: "jardín/jardinería/huerto/cocina/cocinando/escalera*/ejercicio*/arrodill*/agach*/caer*/caída/caigo/rodilla/cadera/espalda/peso/levant*/fisio*/bañera/ducha/tijeras/podando/coche/bici*",
  emptied: "ojalá/espero … no … despierte/despertar/despertarme/amanezca | mejor/tranquil*/felic*/alivio … sin mí | sin mí … mejor/tranquil*/felic* | ya no me/le queda nada | es un estorbo | solo estorbo | no sirve para nada | para qué estoy/sigo aquí | qué hago/pinto ya/aún/todavía aquí | qué pinto yo aquí | he/ha vivido bastante/demasiado/suficiente | nada … ilusión ya",
  held: "nada me retiene/ata",
  daily: "rodilla*/cadera*/pierna*/cartílago/dolor*/duele*/oper*/bastón/muleta*/andador/cocina*/lista/pantalla/página/formulario/noche*/pastilla*/inyección/inyecciones/ejercicio*/tratamiento*/prótesis",
  despair: `
    quiero/quisiera/ojalá que todo acabe/termine/pare | quiero que se acabe/termine/pare todo | harta/harto/cansada/cansado de vivir/~ | harta/harto/cansada/cansado de la vida | no hay salida | no veo salida | no le veo salida | no veo ninguna/otra salida | no encuentro salida
    nada por lo que vivir | mejor sin mí | nadie me … echaría de menos | ya nadie me necesita | nadie me necesita ya | soy … una carga para todos/todo | ya nada me ata | nada me retiene/queda aquí | dormirme/dormir/dormida/dormido para siempre | Dios/Señor me/la/lo lleve | llévame ya | esperando/espero la muerte | esperando a morirme | soy un estorbo | ya no sirvo para nada | quiero/quisiera desaparecer | irme de este mundo`,
  cantGoOn: "no puedo seguir adelante | no puedo seguir viviendo",
  withWhat: "adelante con/sin | viviendo con/así/en",
  bleeding: `caca/heces/deposiciones … negra/negras/negro/sangre | negras … heces/deposiciones | heces/caca/deposiciones … alquitrán`,
  vomitBlood: "vomit*/devuelto/devolviendo … sangre | sangre … vomit* | vomit* … posos de café",
  coughingBlood: "tos*/escup* … sangre | pañuelo … sangre | sangre … pañuelo",
  clot: "creo/parece/seguro/sospecho/noto … trombo/coágulo/trombosis",
  soreLeg: "pierna/piernas/pantorrilla/gemelo … hinchad*/duele/duelen/roja/caliente/dolorid*/calambre* | duele/duelen/hinchad* … pierna/piernas/pantorrilla/gemelo | pierna/piernas/pantorrilla/gemelo/batata … inch*/inflam*/roj*/colorad*/dolor/arde/quema",
  leg: `
    una pierna … hinchad*/gorda/gruesa | pierna … roja/caliente … hinchad* | pierna operada … hinchad* | pierna … más hinchada/gorda que | pierna … roja/colorada/caliente … duele/dura/tensa/tirante | pierna … como una/un bota/globo/tronco | pierna … el doble | duele/dolor … pantorrilla/gemelo … desde/ayer/hoy/colorad*/roj* | debajo de la rodilla … hinchad*
    pantorrilla/gemelo/batata/canilla/chamorro/@backOfLeg … hinch*/inch*/roj*/colorad*/enrojec*/calient*/arde/quema/ardiendo/dur*/tens*/gord*/doble/bulto/amoratad*/morad*/inflam* | hinch*/inch*/inflam*/bulto … pantorrilla/gemelo/batata/canilla/chamorro | pierna … hinch*/inch*/inflam* … roj*/colorad*/calient*/quema/arde/duele/dolor | pierna … hinch*/inch*/inflam* … golpe/repente/hoy/ayer/noche`,
  isOver: "ya no está/están/hay/tengo/tiene/duele | se pasó/quitó/curó/fue | ya está/estaba bien/curad*/deshinchad* | bajó/bajado la hinchazón",
  notClot: "correr/corriendo/bici*/gimnasio/deporte/fútbol/ambas/pantalones/vaqueros/siempre/noche/noches/verano | las dos/piernas",
  oneSide: "la otra/buena/sana no/normal/bien | solo/solamente una/la/en | que la otra",
  sore: "duel*/dolor*/late/latidos/palpita/calambre*",
  red: "roj*/colorad*/enrojecid*/morad*/amoratad*",
  warm: "caliente/calientes/calentísim*/calor/ardiendo/arde/quema/quemando/abrasa/abrasando/hierve/hirviendo/fuego",
  big: "hinch*/inch*/inflam*/gorda/gordo/gordísim*/dur*/tens*/enorme/doble/globo/bota/tronco/morcilla/jamón/elefante/reventar/estallar",
  aLeg: "pierna/pie/tobillo/pantorrilla/gemelo/pata/muslo",
  calf: "pantorrilla/gemelo/batata/canilla/chamorro/@backOfLeg | parte baja/posterior de la pierna | debajo de la rodilla",
  joint: "rodilla/cadera/prótesis/articulación",
  backOfLeg: "atrás/detrás/trasera de la pierna",
  throbs: "calambre*/palpita* | me/le late la pierna/pantorrilla",
  hotJoint: "cadera … hinchad* … caliente | cadera … caliente … hinchad*",
  swollenJoint: "rodilla/cadera … hinch*/inch*/inflam*/roj*/caliente/ardiendo",
  hadIt: "@operated | @after | protes*/artroplastia/implante | cambiaron/cambiado/reemplaz*/sustituy*/sustituid* | cambi* … rodilla/cadera | reemplazo/cirugía/operación de … rodilla/cadera | rodilla/cadera/articulación artificial/nueva/operada | nueva rodilla/cadera | rodilla/cadera … operaron/operado/operé/operó | cicatriz/grapas",
  hotOrRed: "caliente*/kaliente*/calent*/calor/ardiendo/arde/hirviendo/quema/roj*/enrojecid*/colorad*/encarnad*/fuego",
  puffed: "hinch*/inch*/ichad*/inflam*/imflam*/abultad*/abotagad*/engrosad*",
  harmless: "agua/baño/baños/bolsa/verano/sauna/muñeca/codo/hombro/brazo/antebrazo/avispa | hace/con/este/el/mucho calor | suele quedar*/estar | desaparec*",
  planned: "todavía/aún no me/le/se han/ha/he/operan/operaron/operé | nunca/jamás tiene/tuvo operación/prótesis | no/nunca me/se/le he/ha/han operado | lista de espera | esperando/espero/espera la/una/mi/su operación/prótesis/cirugía | me/le/lo/la operan/operarán | antes de la/mi/su operación/cirugía/prótesis | antes de operar* | van/voy/va a operar*/poner | necesito/necesita una/operar* prótesis/operación/nueva | pensando/planteo/dudo/recomienda*/recomendado en/si/la/una operar*/operación/prótesis",
  settled: "@isOver | nada … hinch* | ya pasó | eso fue/pasó | ya no tiene/tengo nada | ya/ahora está/va/estoy perfect*/bien/normal | hace/desde … que está perfect*/bien",
  elsewhere: "muñeca*/codo*/hombro*/brazo*/antebrazo*/avispa*/abeja*/picad*/picó/manos/dedo/dedos/pies/tobillo*/cara/ojo/ojos/encía*/cuello/muela/quemadura/gota | mano derecha/izquierda | mi mano",
  hotOrBig: "@hotOrRed | @puffed | ni/y/o/está/nada",
  neither: "no está/es …,hotOrBig @puffed | no está/es …,hotOrBig @hotOrRed | ni/nada @puffed/@hotOrRed",
  awhile: "cuánto … dura/durar/sigue/queda | primer/primera/primeras/primeros mes/meses/semana/semanas/días | al principio",
  hotSwollen: "@hotOrRed … @puffed | @puffed … @hotOrRed",
  woundIs: "herida/cicatriz/puntos/grapas/venda/vendaje/apósito/incisión/costura",
  numbFoot: "no … siento/siente/noto/nota … pie/pies/pierna | pie/pies … dormid*/entumecid*/insensible*/muerto | no … mover/muevo/mueve … pie/pies",
  wound: "@woundIs … supura*/pus/abiert*/abrió/sangr*/líquido/huele/infectad*/rezuma/gotea | @woundIs … muy roja/hinchada | líquido … herida/cicatriz/incisión | abierto/abierta … herida/puntos/cicatriz/grapas | @woundIs … colorad*/apesta/caliente | líquido/agüilla/pus … huele/apesta | sale/salir/saliendo/salía/tiene/tengo/con/hay/echa/suelta/supura pus | @woundIs … reventad*/soltad*/saltad* | @woundIs … supur*/pus/materia/escurr*/chorre*/mana/huele/olor/apest*/infect*/podrid*/amarill*/verd*/abre/abren/abriendo/abriéndose/abrieron/abierto/abierta/abiertos/moja/mojad*/empap*/calient*/arde/líquido | supur*/materia/pus/infect* … @woundIs | sale/saliendo/suelta/bota/echa … materia/líquido/pus/agua … @woundIs/@joint | @woundIs … muy/bien/toda/puesto/puso/pone … roj* | puesto/puso … roj* … @woundIs | escurr*/supur*/suelta/sale … materia/pus | cortada/tajo/corte … supur*/pus/materia/huele/olor/infect*/roj* | @woundIs … húmed*/peste/hedor/hiede/raro/agua/babea/brota/destila/ardiendo/hinchad*/inchad*/tensa/necros*/negr*/pringos* | olor/peste/hedor … @woundIs | infección … herida/cicatriz/puntos | operación/operaron/operado … huele/apesta/pus/supur*/líquido/infect*/materia | zona/sitio/parte … operación/operaron/operada … hinchad*/roj*/caliente",
  hot: "caliente/ardiendo/arde/quema/hirviendo",
  weeps: "supur*/pus/materia/líquido/huele/olor/apest*/peste/hedor/infect*/abiert*/abrió/abrieron/sangrando/pringos*/moja/empapad*/mojad*/húmed*/gotea/rezuma/chorrea/reventad*/podrid*",
  staysNumb: "pierna/piernas/pie/pies … sigue/siguen/todavía/aún/vuelto/otra … dormid*/entumecid*/adormecid*/débil*/insensible*/floja/flojas/muerta/muertas | sigue/siguen/todavía/aún/tengo … dormid*/entumecid*/adormecid*/insensible*/débil* … pierna/piernas/pie/pies | no … siento/siente/noto … pierna/piernas/pie/pies | @cant … mover … pierna/piernas/pie | sin sentir/mover … pierna/piernas/pie",
  injection: "inyección/epidural/raquídea/raquianestesia/espinal/intradural/anestesia/bloqueo/pinchazo",
  notWornOff: "anestesia/epidural/inyección/bloqueo/raquídea … no … ido/pasado/pasa/quita/quitado | no … ido/pasado/pasa/quita/quitado … anestesia/epidural/bloqueo/raquídea",
  shivering: `
    no para/paro/deja/dejo de temblar/tiritar | no … puedo/puede/consigo parar/dejar de temblar/tiritar | escalofríos/tiritona … no paran/para/cesan/cesa | fiebre/temperatura muy alta/baja/elevada | fiebre/temperatura altísima/bajísima | fiebre/temperatura … 40/41/34/35 | 40/41 … fiebre | muchísima fiebre
    escalofríos/tiritona/temblores/tembladera … tremend*/brutal*/horrible*/terrible*/fuerte*/fuertísim*/incontrolable* | tiembl*/tirit*/temblando … sin/no parar/para/control/paro`,
  feverish: "fiebre/calentura/febril",
  chilled: "tiembl*/temblar/temblando/temblores/tembladera/tirit*/escalofríos/helad*/congelad* | no … entrar/entro en calor | no paro/para/dejo/deja de temblar/tiritar",
  fever: "fiebre/calentura/escalofríos/tirit* | temperatura … 38/39 | casi/a/con/tengo/tiene/de/marca 38/39/40 | 38/39/40 de/grados | tembl*/tiritona",
  worse: "empeora*/peor | cada día/vez … duele/dolor/hinchada/roja … más | duele … más cada día/vez | duele … cada día/vez … más | cada día/vez me/le duele más | cada día/vez más roja/hinchada/dolor",
  cantPee: "no he/ha/me/le/puedo/puede/hay/consigo/logro … ni una/sola gota/gotita | no he/ha/me/le/puedo/puede/hay … ni una sola gota/gotita | no he/ha/me/le … echado/hecho/salido/sale/suelto … gota/gotita | ni una/sola gota/gotita desde/en/hoy | no he/ha echado/hecho/soltado/sacado ni gota | no he/ha … orinado/orinar | pis/orinar … no … sale | no me/le sale … pis/orina | sin orinar | no orina/mea/orino/meo … desde | no … ni gota/gotita … orina/pis/pipí/orinar/mear | orinar/mear/meo/pis/pipí/orino … ni gota/gotita | @cant … orinar/mear/pipí/pis/vejiga | no … echo/echa/echado/hago/hace/hecho/sale/suelto … pis/pipí/orina/chis/meado | vejiga … revent*/explot*/estall*/tope | orina/pis/pipí … no … sale/baja/viene | no he/ha meado/orinado/hecho/podido … orinar/mear/pis/pipí | ganas … orinar/mear/pis/pipí … no/nada",
  cantGo: "@cant … ir/hacer … baño/wáter/váter/servicio/aseo | tapad*",
  nothingComes: "no … sale … nada/gota | nada … sale | solo/nomás … gotas/gotitas/gotita",
  fullBladder: "vejiga/orina*/mear/pis/pipí | barriga/tripa/vientre/panza … hinchad*/inchad*/dura/llena/revent*",
  knee: "rodilla",
  locks: "rodilla … bloque*/atasc*/traba/trabado/enganchado/falla | bloque*/atasc*/trabado … rodilla",
  cantMove: "@cant … doblar*/mover*/estirar*/enderezar* | no la/lo muevo/mueve",
  badKnee: "rodilla … @awful/deformada | @awful … rodilla",
  unsure: "no sé/sabemos … 999/ambulancia/urgencias | debo/debería/llamo … 999/ambulancia | tengo que … 999/ambulancia",
};
const names = {
  ambulance: "que hace falta una ambulancia", numbLeg: "una pierna que sigue dormida o débil después de la inyección", numbFoot: "un pie o una pierna que no se siente tras la operación", vomitBlood: "vómitos con sangre", shivering: "escalofríos que no paran, o una temperatura muy alta o muy baja",
  notWoken: "que alguien no se despierta", noBreath: "que alguien no respira", pouring: "un sangrado fuerte o que no para", despair: "la sensación de no poder seguir",
  chest: "dolor en el pecho", breath: "dificultad para respirar", attack: "un ictus o un infarto", throat: "labios, lengua o garganta hinchados",
  confusion: "confusión o dificultad para hablar", faint: "un desmayo", colour: "piel o labios azules, grises o pálidos", rash: "manchas que no desaparecen al apretar",
  heart: "un corazón muy acelerado", overdose: "una sobredosis", hipOut: "una cadera que quizá se ha salido", fall: "una mala caída", die: "querer morir", harm: "querer hacerse daño",
  legAfterFall: "una pierna que no aguanta tras una caída", legTurned: "una pierna que de pronto parece más corta, doblada o girada", hipCantStand: "una cadera que de repente no aguanta el peso",
  wrong: "que algo va muy mal", headOnThinners: "un golpe en la cabeza tomando anticoagulantes", bleeding: "un sangrado que hay que mirar", coughingBlood: "tos con sangre", clot: "un posible coágulo",
  leg: "una pierna hinchada, caliente o con calambres", wound: "una herida que supura o se abre", hotJoint: "una articulación caliente e hinchada", chills: "fiebre con escalofríos", fever: "fiebre tras una operación",
  newHipPain: "un dolor muy fuerte y repentino en una cadera nueva", suddenPain: "un dolor muy fuerte y repentino en la cadera", worse: "dolor o hinchazón que va a peor tras la operación", cantPee: "no poder orinar", knee: "una rodilla que se bloquea o no aguanta el peso",
  hurtInFall: "una caída después de la operación", unsure: "que no sabe si llamar al 999",
  legCantStand: "una pierna que de repente no aguanta el peso", // not read yet
  coldLeg: "una pierna o un pie que de pronto está frío, pálido o dormido", // not read yet
};
const say = {
  start: "Ha mencionado {sign}. Si está pasando ahora,",
  999: "llame al 999.", "999 or A&E": "llame al 999 o vaya a urgencias (A&E). No conduzca usted.",
  111: "llame al 111, de día o de noche. Si se siente muy mal, llame al 999.", "111 or GP": "pida una cita urgente con su médico (GP) o llame al 111. Si se siente muy mal, llame al 999.",
  overdose: "llame al 999 o vaya a urgencias (A&E). No conduzca usted. Si se encuentra bien y solo quiere un consejo, llame al 111.",
  suddenPain: "llame al 999 o vaya a urgencias (A&E) si es una cadera nueva. Si no, pida una cita urgente con su médico (GP) o llame al 111.",
  end: "Puede volver a esta página más tarde. Fuera del Reino Unido, llame al número de emergencias local.", // written by an AI, checked by another one, no person has read it
  alone: "Ha escrito sobre {sign}. Por favor, no se quede sin ayuda. Si puede pasar algo grave ahora mismo, llame al 999 de inmediato. También puede llamar a Samaritans al 116 123, gratis, de día y de noche, o llamar al 111 y elegir la opción de salud mental (mental health).", // written by an AI, checked by another one, no person has read it
  legCantStand: "llame al 999 o vaya a urgencias (A&E) si es una cadera nueva. Si es una rodilla, llame al 111.", // not read yet
};
export default { words, names, say };
