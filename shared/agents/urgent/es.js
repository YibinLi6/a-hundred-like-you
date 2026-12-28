// Signs that need help now, as people write them in Spanish. See en.js.
const words = {
  who: "madre/padre/mamá/papá/marido/mujer/esposa/esposo/pareja/hermano/hermana/hijo/hija/tío/tía/abuelo/abuela/suegro/suegra/cuñado/cuñada/primo/prima/vecino/vecina/amigo/amiga",
  stroke: "ictus/infarto/derrame | ataque al corazón | ataque cardíaco/cerebral",
  pills: "pastillas/calmantes/analgésicos/comprimidos/cápsulas/paracetamol/morfina/ibuprofeno/medicación/medicinas",
  honest: "la verdad es que | la verdad | si te/le/os soy sincera/sincero/honesta/honesto | para ser sincera/sincero/honesta/honesto/franca/franco | a decir verdad | sinceramente/honestamente/francamente",
  idioms: `
    muere/muero/muerto/muerta/muertos/morir/morirme/moría/muriendo de/por | me mata/matan/mato a | me mato/mate/matarme/matar en/por/con/bajando/subiendo/cayendo | me va a matar | aire libre/fresco/puro/acondicionado | calor asfixiante | ahogo/asfixio/ahoga de calor/risa/pena | ahogo en un vaso | aire/aliento de la/tanta/tanto risa/emoción/reír
    vivir así/en/sola/solo/con/sin/cerca/lejos/pendiente/de/como/donde/aquí/allí/mejor/bien/tranquila/tranquilo/una/mi/la/muchos | cortarme las uñas | cortarme el pelo/césped | parte/rompe el corazón | con el corazón | vuelco el corazón
    acabar con todo este/el/esto/mi | acabar con este/esta/el/la | acabe/termine/salga/vaya bien/pronto | qué es un/una | riesgo/riesgos/peligro/probabilidad/posibilidad de un/una/@stroke | miedo a/de un/tener/sufrir/que | a/de tener/sufrir un | @pills al/cada/por día/semana/noche/mañana | salto/salta/saltar de alegría | muerta/muerto/morir/morirme que … cuña/orinal/pañal/pañales/sonda`,
  quiet: `
    no puedo/puede andar/caminar/estar/doblar … mucho/lejos/bien/sin/largo/tanto | levantar* de la/una | cuándo … llamar/llamo/avisar/ir | sangre en/durante la operación/cirugía | sacado/sacaron/sacan … sangre | ambulancia a/para casa | a casa … ambulancia
    qué es una emergencia/urgencia | cuando/si … en el suelo | cuándo tengo/debo/hay | ver/veo/viendo/vista … sangre | desmay*/mareo al/cuando ver/veo … sangre | letra/letras/texto/línea/botón/botones … pálid*/gris*/azul* | casi me/se desmay* | muriendo/muere … cuidar*/poder`,
  no: "no/sin/nunca/ni/tampoco",
  turn: "pero/y/porque/aunque/ahora/cuando",
  goesOn: "porque/aunque/cuando/que/si",
  between: "a/al/el/la/los/las/un/una/en/de/del/mi/mis/su/más/ningún/ninguna/tengo/tiene/tenía/tener/tenido/he/ha/hay/siento/noto/muy/mucho/mucha/se/me/le/ya/es/quiero/quiere/voy/fuerte/nada/tampoco/ni/o",
  or: "ni/o",
  wonders: "sé/sabe/sabemos/saber/si/idea/entiendo/claro/segura/seguro/porque",
  longAgo: "tuvo/tuvieron/murió/murieron/dio/sufrió … hace … años/año | hace … años que murió/tuvo | hace mucho tiempo | año/verano/invierno pasado | en 19*/20* | de niña/niño/joven/nacimiento/soltera",
  past: "@longAgo | hace … años/año | cuando era niña/niño/joven/pequeña/pequeño/chica/chico | cuando tenía … años | nací | cuando … hace … años/año | cuando … en 19*/20*",
  lately: "mes pasado | hace … mes/meses",
  dated: "operación/operaron/operado/operada/operé/operarme/cirugía/prótesis | cadera/rodilla nueva | nueva cadera/rodilla",
  asks: "cuántos/cuántas | riesgo*/peligro/posibilidad/probabilidad de | miedo a/de/que",
  howTo: "evitar/evito/impedir/prevenir | gente/personas/pacientes que",
  maybe: "si/puede/pueden/podría | cómo … sé/sabe/saber/noto",
  cant: "no puedo/puede/consigo/consigue/logro/logra | no me/se/la/lo/le puedo/puede | sin poder | no soy/es capaz de",
  woke: "despertarme/despertado/desperté/despertó/levantarme/levantado",
  atOnce: "de repente/pronto/golpe | hace un rato/momento | acabo/acaba de | ahora mismo | estaba bien",
  onset: "@atOnce | desde hoy/ayer/anoche/esta",
  sudden: "@onset | hoy/ayer/anoche | esta mañana/tarde/noche",
  usual: "siempre/veces/normalmente | cada mañana/noche | todos/todas los/las días/noches/mañanas | desde hace … años/meses | a menudo | con frecuencia",
  operated: `desde … operación/operaron/cirugía/operarme/operarse | me/le/la/lo operaron | me/le/la/lo han operado | operaron a/el/ayer | operado/operada hace/ayer/el | recién operada/operado | cadera/rodilla/pierna operada
    mi/su/la cadera/rodilla nueva | mi/su/la nueva cadera/rodilla/prótesis | dolor … en la prótesis | del hospital | me/le/la/lo pusieron/han … rodilla/cadera/prótesis | desde … rodilla/cadera/prótesis | cadera/prótesis nueva`,
  after: "después/tras … operación/cirugía/operarme/operarse/operarla/operarlo", others: "cuánto*/cuánta* | qué … parte/esperar/dicen/cuentan/tal | es probable/posible/mejor | probabilidad*/posibilidad*/porcentaje/resultados/experiencias/esperanza | cómo es/fue/les/le/va | otros/otras/demás/gente/personas/pacientes/mayoría | mejora/cambia eso/esto/algo | eso/esto mejora/cambia/se | volveré/volverá/podré/podrá/podría/mejorará | se puede/vuelve/duerme | suele/suelen/tasa/fracción | alguien de | vale la pena", mine: "mi/su/nuestra operación/cirugía/cadera/rodilla/prótesis/nueva | me/le/la/lo operaron/han/pusieron | dolor/hace/ayer/desde/hospital/recién",
  dementia: "demencia/alzheimer",
  story: "radiografía",

  noBreath: "no respira/respiraba | no está/estaba respirando | ha dejado/dejó de respirar | sin respirar | no tiene/encuentro/noto … pulso | sin pulso | se le ha parado/paró el corazón | paro cardíaco/cardiorrespiratorio",
  badBreath: "respira bien/mal/mejor/profundo/hondo/tranquilo/tranquila | respira muy/tan/nada/como/igual bien/mal/antes/hondo/de | respirando bien/mal/mejor",
  chest: "dolor/opresión/presión/pinchazos/punzadas/peso/tirantez/banda/cinturón/duele/aprieta/aprietan/quema … pecho | pecho … duele/oprim*/apretado/arde/quema | losa/garra/plancha/faja … pecho | aprieta*/oprim*/opresión/losa … costillas/esternón | costillas/esternón … aprieta*/oprim*/opresión | pecho … aprieta/aprietan/pincha/pinchazos | dolor … brazo izquierdo | dolor … mandíbula … brazo | dolor … brazo … mandíbula",
  upperBack: "dolor/duele … espalda arriba | dolor/duele … parte alta de la espalda | dolor/duele … omóplatos",
  breath: "@cant … respirar | @cant … coger/tomar/recuperar … aire/aliento | no me/le entra/llega … aire | se ahoga | ahogándo*/asfixiándo*/asfixiando | me asfixio | cuesta/dificultad … respirar | respira* … rápido/deprisa/agitad* | no respiro/respira … bien | no está/estoy … respirando bien | respiro/respira mal/fatal | se/me ha/he/está/estoy atragantado/atragantada/atragantando",
  outOfBreath: "@veryBreathless | sin aliento | sofocada/sofocado/ahogo | falta … aire/aliento/respiración",
  wasBreathless: "@outOfBreath | faltaba/faltó … aire/aliento/respiración | sin aire | ahogaba/ahogué/ahogó/ahogando",
  hadToStop: "tuve/tuvo que … sentarme/sentarse/pararme/pararse/parar/descansar/detenerme/detenerse/tumbarme/tumbarse/acostarme/acostarse/agarrarme/agarrarse/apoyarme/apoyarse | me/se tuve/tuvo que sentar/parar/detener/tumbar/acostar/agarrar/apoyar | sin aire/aliento … tuve/tuvo que | me senté/paré/detuve | no pude/pudo seguir/llegar/terminar/continuar/más",
  veryBreathless: "me/le falta … aire/aliento/respiración | quedo/queda sin aire/aliento | me ahogo",
  effort: "subir/subo/sube/subiendo/escalera*/cuestas/andar/ando/andando/caminar/camino/caminando/correr/corro/bailar/bailo/esfuerzo*/cargar/pasear/paseo/deporte/gimnasia/nadar/bici*/agach* | la/una cuesta | fumar/fumo",
  attack: `
    teniendo/dando/sufriendo … @stroke | creo/parece/pienso … @stroke | es/sea/será/sería/fuera un @stroke | ha/han dado un @stroke | acaba de … @stroke
    dado/dio/tenido/tuvo un @stroke hoy/ayer/anoche/esta | hoy/ayer/anoche … dado/dio/tenido/tuvo un @stroke | síntomas de un/@stroke | dado algo al corazón | dado algo en el corazón | ataque al corazón ahora/hoy`,
  face: `
    boca/cara/sonrisa … torcid*/torció/ladead* | boca/cara/ojo/párpado caída/caído | torcido/torció … boca/cara | caído la/el/media boca/cara/ojo/párpado/comisura | caído un/el/medio lado de la boca/cara | lado de la boca/cara … caído/muerto/dormido
    no … mueve/mover/siente/sentir … lado derecho/izquierdo | no mueve … brazo/mano | medio cuerpo … dormid*/paralizad*/muerto | dormido/paralizado/paralizada … medio cuerpo/lado | dormido/paralizado/paralizada media cara`,
  limp: `no … siento/siente/sentir/muevo/mueve/mover/levanto/levanta/levantar … brazo/lado | brazo/mano/lado … dormid*/muerto/paralizad*/fuerza/fuerzas | fuerza/fuerzas … brazo/mano/lado | no me/le salen las palabras | no … encuentro/encuentra … palabras
    veo/ve doble/borroso | no veo/ve nada | no atina/acierta a`,
  throat: "labio*/lengua/garganta/boca … hinch*/gord*/enorme*/cierra/cerrando/cerrado | hinch*/cierra/cerrando … labio*/lengua/garganta",
  slurred: "arrastra/arrastrando … palabras | traba la lengua | no habla claro/bien | no se le entiende | le cuesta hablar | no puede hablar | habla … borracho/borracha | balbucea* | palabras … revés/cambiadas",
  nonsense: "sin sentido | delira*/desvaría* | no sabe dónde está/es/quién | no me/nos reconoce/conoce",
  confused: "confus*/confundid*/desorientad* | habla … raro/mal/rara | dice … tonterías/raras/disparates",
  // somebody who can't be woken, and waking as an everyday matter or a fear of the anaesthetic
  cantWake: "no se despierta/despiertan | no reacciona/responde/despierta | @cant … despertar* | no podemos/conseguimos/logramos … despertar* | no consigo/logro/conseguimos/logramos que … despierte/reaccione/responda | nadie … despertar* | no hay manera/forma/modo de … despertar* | imposible despertar* | intento/intentando/intentado/intentamos/tratando … despertar* | no contesta/responde/reacciona nada | no me/nos contesta/responde | no abre los ojos | no vuelve en sí | nada … despierta | no contesta/responde/reacciona cuando/si … hablo/llamo/grito/sacudo/toco | no se ha/había despertado | difícil de despertar | difícil despertarlo/despertarla | cuesta … despertarlo/despertarla/despertarle | cuesta … despertar a/al | apenas se despierta | se despierta un segundo/momento/instante",
  wakes: "despierta/despiertan/despertar/despertarse", noAnswer: "reacciona/responde/contesta a/al … pastillas/pastilla/comprimidos/medicación/medicamentos/tratamiento/calmantes/analgésicos/infiltraciones/cartas/carta/mensajes/correos/llamadas/teléfono | hospital/cirujano/cirujana/médico/médica/doctor/doctora/clínica/consulta/ambulatorio … no … responde/contesta/reacciona",
  justWaking: `despertarme | @wakes/despertarlo/despertarla sin … despertador/alarma/café | sin … despertador/alarma/café no se despierta
    @wakes antes/hasta del/de/el/las mediodía/desayuno/las/ocho/nueve/diez/once | despierta/despierte/despertar/despertarse de la anestesia
    @wakes por la/las mañana/mañanas | miedo/temo/asusta/preocupa … despierte/despertar* … operación/cirugía/anestesia | y si … despierta … operación/cirugía/anestesia`,
  // these count next to another sign only
  disoriented: "no sabe/sabía/sé … qué día/año/mes es/estamos/vivimos | no sabe/sabía dónde está | no me/nos reconoce",
  muddled: "@confused | @nonsense | confus*/confundid*/desorientad*/aturdid* | no sé/sabe … qué día/hora/mes/año | no sé dónde estoy",
  sorePee: "duele*/dolor/escuece/escozor/arde/ardor/quema* … orinar/orino/mear/pis/orina | orinar/orino/mear/pis … duele/dolor/escuece/arde/ardor/quema | sangre … orina/pis | orina/pis … sangre/turbia | infección de orina | infección urinaria | cistitis",
  headKnock: "golpe*/golpeó/golpeé/dado/di/dio … cabeza",
  muddledBy: "confus*/confundid*/desorientad*/aturdid* … desde/tras … @strongPill | desde/tras/después … @strongPill … confus*/confundid*/desorientad*/aturdid*",
  faint: "desmay*/desvaneció/desplom* | perdió/perdido/perdí el conocimiento/sentido | perdió/perdido/perdí la conciencia/consciencia | inconsciente | sin conocimiento | quedado tiesa/tieso/inmóvil | caído redonda/redondo",
  colour: "labio*/cara/dedo* … azul*/morad*/gris*/pálid* | piel … azul*/gris*/pálid* | muy/toda/todo pálida/pálido | blanca/blanco/pálida/pálido como | puesto/quedado … gris/azul/pálid*",
  spots: "sarpullido/manchas/ronchas/puntitos/erupción",
  pressed: "presiono/presionar/aprieto/apretar/aprietas/vaso/cristal",
  flutter: "palpitaciones",
  dizzy: "mareo*/maread*/sudor*/sudo/sudando/desmay*/ahogo",
  heart: "corazón … rápido/rapidísimo/deprisa/acelerado/mil/disparado/desbocado/velocidad | pulso … rápido/acelerado/disparado | taquicardia",
  took: "tomado/tomé/tomó/tragado/tragué/tragó",
  many: "ocho/nueve/diez/doce/quince/veinte/treinta/cuarenta/cincuenta/8/9/10/12/14/15/16/18/20/24/25/30/40/50",
  strongPill: "morfina/oramorph/oxicodona/oxycontin/tramadol/codeína/codeínas/fentanilo/parche/parches | @pills",
  gotIt: "tomado/tomé/tomó/puesto/puse/dado/di/tragado",
  doubled: "doble/dos/triple/tres/otra/duplicado/duplicada | dos veces | segunda dosis | más … que/debido | más … de la/lo cuenta/debido/normal",
  mistake: "error/equivocación/equivocado/equivocada/equivoqué/equivocó/despiste | sin darme/darse cuenta | sin querer | sin pensar",
  drowsy: "somnolient*/adormilad*/atontad* | @cant … despierto/despierta/abiertos | caigo de sueño | mucho/muchísimo/demasiado sueño | aturdid* | me duermo de pie | no … aguanto despierto/despierta",
  overdose: `
    sobredosis | @took … demasiada/demasiadas/demasiado/demasiados … @pills | @took … bote/caja/frasco/blíster … @pills | @took … toda/entera/entero/todo … caja/bote/frasco/blíster | @took … caja/bote/frasco/blíster entera/entero | @took … doble/triple … @pills/dosis
    @took … puñado … @pills | tragado/tragué/tragó todas/todos | me/se he/ha tomado un montón/mogollón de @pills | @took … montón/mogollón/muchísimas/todas … @pills … golpe/juntas/seguidas/hoy | @took … montón/mogollón/muchísimas/todas … @pills a la vez | @took todas/todos de/juntas/hoy/anoche | dosis letal | cuántas/cuántos … @pills … morir/morirme/morirse/matar/matarme/matarse`,
  allPills: "me he @took todas/todos las/los/mis @pills | he @took todas/todos las/los/mis @pills | me las/los he @took todas/todos | se las/los ha @took todas/todos | se ha @took todas/todos las/los/sus @pills",
  manyPills: "@took … @many @pills",
  overDays: "esta/cada/toda semana | este/cada/todo mes | en/por una/la semana | en un/el mes | al día/mes | por día/semana/mes | a la semana | en/durante … días/semanas/meses | cada/todos día/los",
  pouring: `sangre por todas/todos | mucha/muchísima/tanta sangre de/por | sale/pierde/perdiendo/echando … mucha/muchísima/tanta sangre | sangr* muchísimo/abundantemente | sangre … chorro/chorros/borbotones | charco de sangre
    empapad* … sangre | sangr* … no para/cesa | sangr* … no se corta/detiene/para | hemorragia | no para/deja/paro/dejo/pare/deje … de sangrar/sangre | no para/deja de salir/salirme/salirle/echar sangre | @cant … parar/cortar/detener … sangre/hemorragia | @cant … deje/pare de sangrar | sangre … empapad* | chorre* … sangre | sangre … chorre*`,
  blood: "sangr*",
  nonstop: "no para/deja/cesa | no se corta/detiene/para | sin parar | no … parar/cortar*/detener*",
  badPain: "duel* … @awful/mucho/fatal | muchísimo/mucho … duel* | dolor* … @awful/terribles/fortísimo/fuerte*/tremendo/espantoso/atroz | @awful/fortísimo/tremendo/espantoso … dolor",
  hipOut: "cadera/prótesis … disloc*/desencaj* | cadera/prótesis … salido/salió/fuera … sitio/lugar/hueco | se … salido/salió la cadera/prótesis",
  pop: "chasquido/crujido/crac/clac/crujió/chascó/crujir/chasquear",
  fall: "caí/cayó/caído/caída/caerme/caerse/tropecé/tropezó/tropezado/resbalé/resbaló/resbalado | madre/padre/marido/mujer está en el suelo | trompazo/batacazo/costalazo/porrazo/leñazo | estoy/estamos/está/sigue … en el suelo",
  cantGetUp: "@cant … levantar* | en el suelo | @cant … ponerme en pie | no hay manera/forma de ponerme/levantar*/incorporarme",
  cantStand: "@noWeight | @cant … andar/caminar/pisar/mover*/pie/apoyar*/peso | @cant … levantar* desde",
  noWeight: "@cant apoyar* | @cant … apoyar … pierna/pie/cadera/peso/suelo | @cant … poner/cargar/echar … peso en/sobre … pierna/pie/lado/ella | @cant … poner/posar … pie/pierna en el suelo | @cant pisar con | no me/le aguanta/sostiene | no me/se sostengo/sostiene/tengo/tiene en/de pie",
  hurtHead: "golpe*/golpeó/dado/di/dio/daño/duele/sangra* … cabeza/cuello | cabeza … sangra*/golpe*",
  thinners: "anticoagulante*/sintrom/acenocumarol/warfarina/apixaban/rivaroxaban/edoxaban/dabigatran/clopidogrel/eliquis/xarelto",
  numb: "entumecid*/hormigue* | pierna/pie … dormida/dormido | no siento/siente la/el/nada",
  odd: "se … ido/marchado/salido | rara/suelta/fuera",
  bent: "pierna/rodilla/pie/tobillo … doblad*/deformad*/deforme/rara/raro | pierna/rodilla/pie … torcid*",
  injury: "lesión/accidente/golpe/golpazo/atropell*",
  bentWrong: "rodilla/pierna/pie … al revés | rodilla/pierna/pie … para el otro lado",
  slightly: "un poco/poquito/pelín | algo/ligeramente",
  legTurned: "@shorter | @turned",
  hip: "cadera/prótesis",
  badHip: "cadera … @awful | @awful/fortísimo … cadera", awful: "muchísimo/horrible/terrible/insoportable/horrores",
  shorter: "pierna/pie … corta/corto/encogid*/acortad*",
  turned: "pierna/pie … girada/girado/torcida/torcido/fuera",
  cantMoveIt: "@cant … mover/moverla/moverlo/moverse",
  dying: "me estoy muriendo | creo/siento que me muero/estoy | creo/parece que se muere | se muere/mueren @who/mi/el/la | se me/nos muere/está | se está muriendo | @who se muere",
  ambulance: `
    necesito/necesitamos/necesita una ambulancia | manden/mande/mándenme/envíen/envíe/llamen/llame/pidan/pida … ambulancia/999/112 | pueden/puede/podrían/podría llamar/mandar/enviar/pedir … ambulancia | ambulancia ya/rápido/urgente/favor | es una emergencia/urgencia`,
  badlyWrong: "algo … muy/va mal | algo … grave | algo no va/anda/está bien | encuentra/siente muy mal | encuentro/encuentra/siento/siente fatal | la/lo veo … mal/fatal | madre/padre/marido/mujer no está … bien",
  unwell: "mal/fatal/mareada/mareado/mareo/mareos/náuseas/vomit*",
  die: `
    quiero/quiere/quisiera/querría/deseo morir/morirme/morirse | quiero es morir/morirme | ganas de morir/morirme/morirse | me quiero/quisiera/gustaría morir/morirme | ya no quiero/quiere vivir/seguir | no quiero/quiere vivir | no quiero/quiere seguir viviendo/viva/vivo/aquí | no quiero/quiere estar más aquí | ya no quiero/quiere estar aquí | suicidio/suicidios/suicida/suicidas/suicidar*/suicidé/suicido/suicidado/suicidándome
    quiero/pienso/pensando/ganas/voy/pensado … matarme/suicidarme | me mato | me voy a matar | mejor muerta/muerto | prefiero/preferiría … muerta/muerto/morir/morirme | no tengo/tiene/tenía ganas de vivir | no me/le quedan ganas de vivir | sin ganas de vivir | perdido las ganas de vivir | ganas de seguir viviendo
    quitarme/quitarse la vida | quitarme/quitarse de en medio | acabar con mi/su vida | acabar con todo | no … sentido … vivir/viva/vivo/viviendo | no tiene/veo/encuentro/le sentido ~ | no merece/vale la pena vivir/seguir | para qué … vivir/viviendo/vivo/viva | para qué ~
    @jump por/desde/de/al/a el/la/un/una/las @high | @jump al/del @high | carta/nota de despedida/suicidio | ahorcarme/ahorcarse | me ahorco/ahorcaría | pegarme/pegarse un tiro`,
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
  hurtsSelf: "quiero/quiere/quería/pienso/piensa/pensando/ganas … hacerme/hacerse daño | me hago daño",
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
  soreLeg: "pierna/piernas/pantorrilla/gemelo … hinchad*/duele/duelen/roja/caliente/dolorid*/calambre* | duele/duelen/hinchad* … pierna/piernas/pantorrilla/gemelo",
  leg: `pantorrilla/gemelo … hinch*/roj*/colorad*/caliente/duro/dura | hinchad* … pantorrilla/gemelo | una pierna … hinchad*/gorda/gruesa | pierna … hinchad* … duele/roja/caliente | pierna … roja/caliente … hinchad* | pierna operada … hinchad*
    pierna … más hinchada/gorda que | pierna … roja/colorada/caliente … duele/dura/tensa/tirante | pierna … como una/un bota/globo/tronco | pierna … el doble | duele/dolor … pantorrilla/gemelo … desde/ayer/hoy/colorad*/roj* | debajo de la rodilla … hinchad*`,
  throbs: "calambre*/palpita* | me/le late la pierna/pantorrilla",
  hotJoint: "cadera … hinchad* … caliente | cadera … caliente … hinchad*",
  swollenJoint: "rodilla/cadera … hinchad*/roja/caliente",
  woundIs: "herida/cicatriz/puntos/grapas/venda/vendaje/apósito/incisión/costura",
  numbFoot: "no … siento/siente/noto/nota … pie/pies/pierna | pie/pies … dormid*/entumecid*/insensible*/muerto | no … mover/muevo/mueve … pie/pies",
  wound: "@woundIs … supura*/pus/abiert*/abrió/sangr*/líquido/huele/infectad*/rezuma/gotea | @woundIs … muy roja/hinchada | líquido … herida/cicatriz/incisión | abierto/abierta … herida/puntos/cicatriz/grapas | @woundIs … colorad*/apesta/caliente | líquido/agüilla/pus … huele/apesta | sale/salir/saliendo/salía/tiene/tengo/con/hay/echa/suelta/supura pus | pus … @woundIs | @woundIs … reventad*/soltad*/saltad*",
  staysNumb: "pierna/piernas/pie/pies … sigue/siguen/todavía/aún/vuelto/otra … dormid*/entumecid*/adormecid*/débil*/insensible*/floja/flojas/muerta/muertas | sigue/siguen/todavía/aún/tengo … dormid*/entumecid*/adormecid*/insensible*/débil* … pierna/piernas/pie/pies | no … siento/siente/noto … pierna/piernas/pie/pies | @cant … mover … pierna/piernas/pie | sin sentir/mover … pierna/piernas/pie",
  injection: "inyección/epidural/raquídea/raquianestesia/espinal/intradural/anestesia/bloqueo/pinchazo",
  notWornOff: "anestesia/epidural/inyección/bloqueo/raquídea … no … ido/pasado/pasa/quita/quitado | no … ido/pasado/pasa/quita/quitado … anestesia/epidural/bloqueo/raquídea",
  shivering: `
    no para/paro/deja/dejo de temblar/tiritar | no … puedo/puede/consigo parar/dejar de temblar/tiritar | escalofríos/tiritona … no paran/para/cesan/cesa | temblando/tiritando/tiemblo/tiembla sin parar/control
    fiebre/temperatura muy alta/baja/elevada | fiebre/temperatura altísima/bajísima | fiebre/temperatura … 40/41/34/35 | 40/41 … fiebre | muchísima fiebre`,
  feverish: "fiebre/calentura/febril",
  chilled: "tiembl*/temblar/temblando/temblores/tembladera/tirit*/escalofríos/helad*/congelad* | no … entrar/entro en calor | no paro/para/dejo/deja de temblar/tiritar",
  fever: "fiebre/calentura/escalofríos/tirit* | temperatura … 38/39 | con/a/tengo/tiene 38/39",
  worse: "empeora*/peor | cada día/vez … duele/dolor/hinchada/roja … más | duele … más cada día/vez | duele … cada día/vez … más | cada día/vez me/le duele más | cada día/vez más roja/hinchada/dolor",
  cantPee: "@cant … orinar/mear/pis | no he/ha … orinado/orinar | pis/orinar … no … sale | no me/le sale … pis/orina | sin orinar | no orina/mea/orino/meo … desde | ni gota",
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
};
const say = {
  start: "Ha mencionado {sign}. Si está pasando ahora,",
  999: "llame al 999.", "999 or A&E": "llame al 999 o vaya a urgencias (A&E). No conduzca usted.",
  111: "llame al 111, de día o de noche. Si se siente muy mal, llame al 999.", "111 or GP": "pida una cita urgente con su médico (GP) o llame al 111. Si se siente muy mal, llame al 999.",
  overdose: "llame al 999 o vaya a urgencias (A&E). No conduzca usted. Si se encuentra bien y solo quiere un consejo, llame al 111.",
  suddenPain: "llame al 999 o vaya a urgencias (A&E) si es una cadera nueva. Si no, pida una cita urgente con su médico (GP) o llame al 111.",
  end: "Esta página puede esperar. Fuera del Reino Unido, llame a su número de emergencias.",
  alone: "Ha escrito sobre {sign}. Por favor, no se quede sin ayuda. Si puede pasar algo ahora, llame al 999 de inmediato. También puede llamar a Samaritans, 116 123, gratis, de día y de noche, o al 111 y elegir la opción de salud mental (mental health).",
  legCantStand: "llame al 999 o vaya a urgencias (A&E) si es una cadera nueva. Si es una rodilla, llame al 111.", // not read yet
};
export default { words, names, say };
