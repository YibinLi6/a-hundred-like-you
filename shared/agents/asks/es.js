// What people ask in Spanish. asks.js says what the lines are for, and phrases.js how they are written.
export default {
  quiet: "sirve/servirá/ayuda/ayudará/funciona/funcionará la/una/esta operación/cirugía/prótesis/rodilla/cadera | operación/cirugía/prótesis/rodilla/cadera nueva … ayuda/ayudará/ayudaría | seguro de/que | puedo/puede/podría operar/operarme/operarse en/fuera",
  training: "ejercici*/fisio*/rehabilit*/entrena*/clase/clases/pesas/gimnasia/equilibrio/practicar",
  n: "0*/1*/2*/3*/4*/5*/6*/7*/8*/9*",
  and: "y/e/o/u",
  bare: `qué/cuál/cuáles/quién/quiénes/cuándo/cuánto/cuánta/cuántos/cuántas/cómo/dónde/algo/nada/todo/otra/otro/cosa/cosas/manera/forma/modo | ayud*/funciona*/sirve*/mejor*/bien/bueno/buena/útil/útiles/hac*/hago/haga/importa/posible/probar/empezar/empiezo/empieza
    tard*/dura/necesit*/pasa/pasar/pasará/saber/sabe/debo/debería/tengo/hay/puede/pueden/podría/podemos/suele/suelen/normalmente | primeros/primeras/tiempo/pronto/antes/después/ahora/luego/más/menos/mucho/muy/poco/ya/todavía/aún/realmente/verdad/primero/día/días/vez/veces | gente/personas/alguien/otros/otras
    estudio*/investigación/pruebas/demostrado/comprobado | vida/diaria/diario/arregl*/apañ*
    | es/son/ser/será/sería/era/fue/lo/se/le/les/ha/han/falta/funcione/funcionó/recomiend*/recomendar/aconsej*/consejo/consejos/sugier*/idea/ideas/esto/eso/usted/ustedes`,
  no: "no/nunca/tampoco/ni",
  noAfter: "levanto/levanta/acuesto/acuesta/agacho/agacha/siento/sienta/muevo/mueve/arrodillo/arrodilla/duele/duelen/pongo/caigo/cae/despierto/despierta/canso/cansa/giro/doblo/apoyo/apoya/paro/falla/bloquea",
  wish: "quiero/quiere/queremos/quisiera/querría/gustaría/encantaría/volver/vuelva/poder/pueda/extraño/extraña/sueño/sueña/deseo/desea/espero/ojalá/también | otra vez | de nuevo | echo/echa de menos",
  doing: "arrodillarme/arrodillarse/dormir/conducir/manejar/caminar/andar/subir/bajar/hacer/doblar/apoyar/apoyarme/cruzar/levantar/levantarme/agacharme/ducharme/bañarme/darme/lavarme/tomar/tener/sentir/estar/viajar/volar/nadar/bailar/usar/llevar/quitar/quitarme",

  sheet: "pregunta/preguntas para | pregunta/preguntas que puedo/debo/debe/podemos | qué … preguntar*/pregunto/pregunte | escrib*/haz/imprim* … hoja/preguntas/lista",
  hospital: "mi/nuestro/su hospital",

  science: "demostrado/probado/comprobado/demuestra/evidencia/estudio/estudios/investigación/investigaciones/ensayo/ensayos/científic*",
  without: "si no me/se/la/le/lo opero/opera/operan/operase | si no me/se la/lo pongo/pone/ponen/hago/hace | sin operarme/operarse/operar/operación/cirugía | sin la/una operación/cirugía/prótesis | evitar/evito operarme/operarse/operar/operación/cirugía | evitar la/una operación/cirugía | en vez/lugar de operarme/operarse/operar/la | alternativa/alternativas",
  evidence: `qué/algo/nada … ayuda/ayudan/ayudó/funciona/funcionan/mejora/mejoran | @training … pena/útil/útiles/sirve/sirven/ayuda/ayudan/funciona/funcionan | pena/útil/sirve/sirven/ayuda/ayudan/funciona/funcionan … @training | sirve/sirven/ayuda/ayudan de/en/realmente algo/nada/verdad
    @science | @without | es cierto/verdad que | cuál es mejor | mejor que | qué puedo/podemos/podría/puede hacer para/antes | cómo puedo/podría … mejor/mejorar/aprender/practicar/entrenar | puedo/podría/puede aprender/practicar/entrenar | qué/cómo … fortalecer*/reforzar | más fuerza
    tiempo/tiempos/lista/listas de espera | elegir/escoger/cambiar … hospital | otro hospital/sitio | otra ciudad/clínica/región | cuántos/cuántas … conducen/conducir/conducían`,
  onEvidence: `@training | músculo/músculos | segunda opinión | decepcion*/arrepent*/expectativas
    sigue/sigo/todavía/aún … dolor/dolores/duele/doliendo | dolor/duele … meses/años | más ayuda/apoyo/sesiones/citas | derivar/derive/derivación`,
  may: `cuándo puedo/puede/podré/podrá/podría/podemos/podremos/debo/tengo/tendré/me/se/nos/le/empiezo/vuelvo/estaré/llamar | cuánto tiempo/tarda/tardaré/tardará/tardan/dura/falta | cuánto se tarda/tardará | cuántos días/meses | cuántas semanas/noches
    es/será/sería/está seguro/peligroso/normal/malo/bueno/prudente/permitido/prohibido/bien @doing/que/si | me/le/nos dejan/dejarán/permiten/permitirán | puedo/puede/podría/podemos … ya/ahora/todavía/enseguida/después | puedo/puede/podría/podemos @doing
    qué pasa si | daña/dañará/dañar/estropea/estropeará/estropear | a quién llamo/llamar/aviso | es demasiado pronto | debo/debería/debe llamar/avisar/preocuparme`,
  howTo: `tengo/tiene/tenemos/tendré que | hay que | hace falta | debo/debe/debería/deberíamos/conviene | cómo puedo/debo/debería/tengo/hago/hacemos/hay/me/se/nos/lo/la/le/cuido/subo/bajo/entro/duermo/ayudo/preparo/limpio/subir/bajar/entrar/cuidar/dormir/ayudar
    qué me llevo/pongo/compro/tomo | algo que no debo/deba/debería/puedo/pueda
    qué necesito/necesita/necesitaré/hago/debo/debería/tengo/hacer/comprar/llevar/llevo/preparar/preparo/evitar/compro | qué pierna/pie/lado/postura/posición/zapatos | necesito/necesitaré/necesita | me las arreglo/arreglaré/apaño/apañaré | quién me/le ayuda/cuida/cuidará/ayudará`,
  onRecovery: `puntos/grapas/herida/cicatriz/vendaje/venda/medias/coágulo*/trombo*/anticoagulante*/inyecci*/pastilla*/analgésico*/morfina/codeína/estreñi*/laxante*/hinchaz*/hinchad*/hincha/moratón/moratones/moretones/hielo/almohada/muletas/andador/bastón/barandilla/alfombra*/aspiradora/baja/jefe/alta
    vivo/vive/estoy/estaré/está/estará solo/sola | primeros/primeras días/noches/semanas/meses | primer/primera día/noche/semana/mes | en casa | volver/vuelva/vuelvo/vuelve a casa | prepar* | ducha o baño | seguro del/de coche`,

  went: "cómo le/les fue/ha/salió/resultó | cómo fue/ha/salió/resultó | qué tal | qué resultados | y con/para/de",
  worse: "peor/peores/mejor/mejores | es bueno/malo/buena/mala",
  compare: "es/son esto/eso/muy/mucho/muchos/poco/pocos/normal/habitual | esto/eso es mucho/poco/normal/habitual | por encima/debajo de la media",
  meaning: "qué quiere decir/significa/dice esto/eso/este/esta/ese/esa/la/el/lo/@n | no lo/la entiendo/comprendo | no entiendo/comprendo | explica/explicar/explique/explícame/explíqueme",
  wrong: "qué/algo … salir/sale/salga/ir/va/vaya mal | complicaci* | qué/los/cuáles/hay/muchos riesgo/riesgos/peligros | es arriesgad*/peligros* la/esta/operarse | qué es lo peor",
  safe: "seguro/peligroso/riesgo para/a mí/alguien/mi/ella/él | a mi/su edad | seguro/peligroso operarme/operarse | segura/peligrosa la/esta/una operación/cirugía/intervención con/a/si/para/teniendo",
  safeAlone: "es seguro/segura/peligroso/peligrosa | es seguro/segura/peligroso/peligrosa aquí | es segura/peligrosa la/esta/una operación/cirugía/intervención | la/esta operación/cirugía/intervención es segura/peligrosa | qué/cómo tan segura/seguro/peligrosa/peligroso es",
  ill: "corazón/cardiaca/cardiaco/diabetes/diabética/diabético/azúcar/tensión/hipertensión/asma/epoc/cáncer/riñón/riñones/hígado/ictus/infarto/marcapasos/epilepsia/sobrepeso/obesidad/obesa/obeso/fumo/fumadora/fumador/demencia/parkinson/osteoporosis/anemia/angina/colesterol",
  doctor: `puedo/puede/podría/pueden operarme/operarse/operarla/operarlo/operar | segura/peligrosa/seguro/peligroso … operación/operarme/operarse/operar … @ill | @ill … puedo/puede/pueden/operan/operarme/operación
    dejar/dejo/suspender/suspendo/parar … pastilla/pastillas/medicación/medicinas/medicamentos/aspirina/sintrom/anticoagulante/anticoagulantes
    tomar/tomo … @ill/aspirina/sintrom/antibiótico/antibióticos/hierbas`,
  food: `qué/cuál/cuáles/cuándo/cómo/puedo/puede/puedes/podría/podré/debo/debe/deba/debería/tengo/tiene/hay/es/son/algo/nada … comer/coma/comido/comida/comidas/beber/beba/tomar/alimento/alimentos/café/vino/cerveza/alcohol/pomelo/desayunar | comer/beber … puedo/debo
    dieta/dietas/ayunas/ayunar/ayuno/vitamina/vitaminas/suplemento/suplementos/alcohol/alimentación`,
  behind: `solo/solamente/apenas @n | nada más que @n | @n … no pudo/pudieron/pueden/puede/podían | eso/esto es todo | los/las/el/a otros/otras/demás/resto | otros/otras/restantes @n | la mayoría no/ni | bueno o malo | malo o bueno | bien o mal | mucho o poco
    es/son/parece/parecen/me … poco/pocos/pocas/poquísimo/poquísimos | muy/tan/demasiado/qué poco/pocos/pocas/mal/malo | no es/son mucho/muchos/muchas | esperaba/pensaba/creía/creí … más/mejor/otra | decepci*/desanim*/desalenta*/triste/deprim*/esperanza*
    antes de la/operarse operación/cirugía | que antes | por qué tan`,
  alike: `cuántos años tenían/tienen/tiene/tenía | qué edad/edades | mi/su misma edad | mayores/jóvenes que yo | parecen/parecían/parecidos/parecidas a mí | se parecen | gente/personas/son/eran como yo | quién/quiénes son/eran | hombres o mujeres | mujeres o hombres
    cómo … elegido/eligieron/escogido/escogieron/seleccionado | en común | eran/son mayores/jóvenes/hombres/mujeres`,
  coward: "soy/es/estoy/está/parezco/sea/ser … cobarde/tonto/tonta/ridícul*/egoísta/quejica/exagerad* | cobarde | una tontería … miedo/preocup*",
  afraid: "tengo/tiene/tenemos/da/dan/con … miedo/pánico/terror/pavor | asustad*/aterrad*/aterroriz* | me asusta/aterra | muerto/muerta de miedo",

  owner: `esto/esta/este/ustedes/usted/eres/sois/pertenece … nhs | es/son del/el nhs | quién/quiénes … hecho/creado/hizo/creó/lleva/gestiona/detrás/dirige esto/esta/este/de | quién/quiénes … la/el/esta/este página/web/sitio | quién … paga/financia esto/esta/todo | cuánto cuesta esto/esta/usar | esto … cuesta/cobran | hay que pagar | esto/esta/página/web es gratis/gratuito/gratuita/oficial/fiable/estafa/publicidad
    es esto/esta … gratis/gratuito/gratuita/oficial/fiable/estafa/publicidad | es una estafa | quieren/quiere/intentan/intenta vender* | venden/vende algo | qué ganan/gana/ganáis | son/es ustedes/usted/esto del hospital`,
  source: "de dónde … salen/sale/vienen/viene/son/proceden/saca/sacan/sacas | cómo lo sabe/saben/sabes | cuál/cuáles es/son la/las/su/sus fuente/fuentes | no puede ser | es verdad/cierto esto/eso | seguro/seguros que",
  guide: `eres/usted … persona/humano/humana/robot/bot/máquina/médico/médica/doctor/doctora/enfermero/enfermera/ia/inteligencia/ordenador | es un/una … persona/humano/humana/robot/bot/máquina/ia/ordenador | son personas | quién eres | quién es usted | qué eres | con quién hablo/estoy | hablo/hablar/hablando con … persona/robot/máquina/médico/médica/ia/humano/alguien
    hay alguien/alguna | puedo fiarme/confiar`,
  guideAlone: "quién eres/es | y tú/usted",
  page: "qué es esta página/web | para qué sirve/es esto/esta | cómo funciona esto/esta | qué puedo/puede/podemos/se … hacer aquí | qué puedes/puede hacer por mí",
  pageAlone: "qué es esto/eso | y/pero qué es esto/eso | qué puedes/puede hacer | qué puede hacer usted | qué puedes hacer tú",
  privacy: "quién/quiénes puede/pueden/ve/ven/lee/leen ver/leer/lo/mis/mi/esto/eso | quién/quiénes ve/ven/lee/leen | privacidad | es/son privado/privados/confidencial/anónimo | guardan/guardáis/guardas/comparten/venden … datos/esto/respuestas | dónde va/van/acaba/guarda",
  lasts: `dura/duran/durará/durarán/aguanta/aguantan una/unas/la/las/mi/el/un/esta prótesis/rodilla/rodillas/cadera/caderas/implante/implantes/articulación | dura/duran/durará/durarán/aguanta/aguantan una/la/mi/el/un nueva/nuevo rodilla/cadera/prótesis/articulación/implante
    prótesis … cuánto/cuántos dura/duran/durará/tiempo/años | vida útil`,
  elsewhere: `cataratas/catarata/hombro/hombros/codo/codos/tobillo/tobillos/muñeca/muñecas/hernia/hernias/vesícula/apéndice/amígdalas/próstata/marcapasos/columna/juanete/juanetes
    operación/cirugía de/del/en corazón/espalda/cuello/pie/mano/ojo/ojos | operación/cirugía de/en la/los/el corazón/espalda/cuello/pie/mano/ojo/ojos`,
  helloAlone: "hola/buenas | hola a todos | buenos días | buenas tardes/noches | hola buenos días | hola buenas tardes/noches | qué tal | hola qué tal",
  thanksAlone: "gracias | muchas/mil/muchísimas gracias | gracias por todo | gracias por la/tu/su/esta ayuda/respuesta/información | muchas/mil/muchísimas gracias por la/tu/su/esta ayuda/respuesta/información | vale/ok/perfecto/bien/genial gracias | no gracias",
};
