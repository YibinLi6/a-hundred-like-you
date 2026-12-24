// What people ask in Portuguese. asks.js says what the lines are for, and phrases.js how they are written.
export default {
  quiet: "ajuda/ajudará/serve/servirá/funciona a/uma/esta/um/o operação/cirurgia/prótese/joelho/anca/novo/nova | operação/cirurgia/prótese … ajudará/ajudaria/mudará",
  training: "exercíci*/fisio*/reabilita*/treino/treinar/aula/aulas/pesos/ginástica/equilíbrio/praticar",
  n: "0*/1*/2*/3*/4*/5*/6*/7*/8*/9*",
  and: "e/ou",
  bare: `que/quê/qual/quais/quem/quando/como/quanto/quanta/quantos/quantas/onde/porquê/porque/algo/alguma/nada/tudo/outra/outras/coisa/coisas/maneira/forma | ajud*/funciona*/resulta/serve/útil/melhor*/bem/bom/boa/fazer/faço/faz/possível/tentar/começar/começo/preciso
    acontece/saber/posso/pode/podemos/poderia/devo/há | primeiros/primeiras/tempo/cedo/antes/depois/agora/mais/menos/muito/mesmo/realmente/ainda/já/dia/dias/vez/vezes/demora/leva | gente/pessoas/alguém/outros | estudo*/investigação/pesquisa*/prova*/provado/comprovado | vida/diária/diário
    | é/são/ser/o/se/me/isso/isto/recomend*/aconselh*/conselho/conselhos/ideia/ideias/dica/dicas`,
  no: "não/nunca/nem",
  wish: "quero/quer/queria/gostava/gostaria/adorava/adoraria/espero/espera/sonho/sonha/voltar/novamente/também/poder/saudades | de novo | outra vez",
  doing: "ajoelhar*/dormir/conduzir/dirigir/andar/caminhar/subir/descer/fazer/dobrar/cruzar/levantar*/lavar*/tomar/ter/sentir/estar/viajar/voar/nadar/dançar/usar/levar/tirar/pôr",

  sheet: "pergunta/perguntas para/ao/à | perguntas a fazer | que … perguntar/pergunto | escrev*/prepar*/imprim* … folha/perguntas/lista",
  hospital: "meu/nosso/seu hospital",

  science: "provado/comprovado/provas/prova/estudo/estudos/investigação/pesquisa/pesquisas/ensaio/ensaios/científic*",
  without: "se eu/ela/ele não … opero/opera/operar/operarem/operasse/operada/operado | se não … opero/opera/operar/operarem/operasse/operada/operado | se não fizer/fizermos/faço … operação/cirurgia | sem operação/cirurgia/operar | sem a/uma operação/cirurgia | sem me/se/ser operar/operada/operado | evitar a/uma operação/cirurgia | em vez/lugar de me/ser/operar | alternativa/alternativas",
  evidence: `que/algo/alguma/nada … ajuda/ajudam/ajudou/ajudar/funciona/funcionam/melhora/melhoram | @training … serve/servem/útil/úteis/pena/ajuda/ajudam/funciona/funcionam/adianta | serve/servem/ajuda/ajudam/pena/útil/úteis/adianta … @training | serve/adianta de/para alguma/algo
    @science | @without | é verdade que | melhor do que | melhor que | qual é melhor | que posso/pode/podemos fazer para | como posso/pode/poderia … melhor/melhorar/aprender/treinar
    lista/listas/tempo/tempos de espera | escolher/mudar/trocar … hospital | outro hospital | quantas/quantos … conduzem/conduzir/dirigir/conduziam`,
  onEvidence: "@training",
  may: `quando é/posso/pode/poderei/poderá/podia/devo/tenho/vou/começo/volto/podemos | a partir de quando | quanto tempo/demora/dura | quantos dias/meses | quantas semanas/noites | é/será/seria perigoso/seguro/normal/permitido/proibido/mau/recomendável/prudente que/se/@doing
    posso/pode/podia/podemos … já/agora/ainda/logo/depois | posso/pode/podia/podemos @doing | deixam me | me deixam | demasiado/muito cedo | cedo demais | que acontece se | a quem ligo/ligar/telefono | devo/deve/deveria ligar/telefonar/preocupar*/chamar`,
  howTo: `tenho/tem/temos/terei de/que | devo/deve/deveria/devia/convém/preciso/precisa/precisarei | é preciso | como é/posso/devo/faço/me/se/subo/desço/entro/durmo/cuido/trato/ajudo/limpo/subir/descer/entrar/cuidar/dormir/ajudar | que preciso/precisa/faço/devo/tenho/fazer/comprar/levar/preparar/evitar
    qual/que perna/pé/lado/posição | em que posição | que sapatos/cadeira | quem me/a ajuda/cuida/vai | vou conseguir/arranjar | consigo … sozinha/sozinho`,
  onRecovery: `pontos/agrafos/ferida/cicatriz/penso/curativo/meias/coágulo*/trombose/anticoagulante*/injeç*/comprimido*/analgésico*/morfina/codeína/prisão/laxante*/inchaço/inchad*/nódoa/nódoas/hematoma*/gelo/almofada*/travesseiro/muleta*/canadianas/andarilho/bengala/corrimão/tapete*/aspirador/seguro/patrão/chefe/alta/baixa
    vivo/vive/moro/mora/estou/estarei/está/estará … sozinha/sozinho/só | primeiro/primeira/primeiros/primeiras dia/dias/noite/noites/semana/semanas/mês/meses | em/para casa | voltar/volto a casa | prepar* | duche ou banho`,

  went: "como foi/foram/correu/correram/é | que resultados | quais são os resultados | e com/para",
  worse: "pior/piores/melhor/melhores/bom/mau",
  compare: "é/são muito/muitos/pouco/poucos/normal/habitual/comum | isto/isso é muito/pouco/normal | acima/abaixo da média",
  meaning: "que isso/isto significa/quer | que significa/quer dizer/isto/isso/este/esta/o/a | não percebo/entendo/compreendo | explica/explicar/explique",
  wrong: "que/algo/alguma … correr/corre/corra/dar/ir mal/errado | complicaç* | quais/os/há/que/muitos risco/riscos/perigos | é arriscad*/perigos* a/esta/ser | o pior",
  safe: "seguro/perigoso/arriscado/risco para mim/ela/ele/a/o/alguém | na minha/sua idade",
  safeAlone: "é seguro/segura/perigoso/perigosa | é seguro/segura/perigoso/perigosa aqui | é segura/perigosa/arriscada a/esta/uma cirurgia/operação | a/esta cirurgia/operação é segura/perigosa/arriscada",
  ill: "coração/cardíaca/cardíaco/diabetes/diabética/diabético/tensão/pressão/hipertensão/asma/dpoc/cancro/câncer/rim/rins/fígado/avc/enfarte/infarto/pacemaker/epilepsia/obesidade/obesa/obeso/fumo/fumadora/fumador/fumante/demência/parkinson/osteoporose/anemia/angina/colesterol | excesso de peso | acima do peso",
  doctor: `posso/pode/poderia/podem operar/ser/fazer … @ill | @ill … operar/operada/operado/operação/cirurgia | segura/seguro/perigosa/perigoso/arriscada/arriscado … @ill | demasiado/muito gorda/gordo/pesada/pesado/fraca/fraco … para
    parar/deixar/suspender/paro/deixo … comprimido/comprimidos/remédio/remédios/medicamento/medicamentos/aspirina/anticoagulante/anticoagulantes/insulina | tomar/tomo … com/se … @ill/aspirina/anticoagulante/anticoagulantes`,
  food: "que/quê/qual/quais/quando/como/posso/pode/devo/deve/tenho/há/é/são/algo/nada … comer/coma/beber/beba/comida/alimento/alimentos/álcool/vinho/cerveja/café/toranja | dieta/dietas/jejum/vitamina/vitaminas/suplementos/álcool/alimentação",
  behind: `só/apenas/somente @n | @n … não | é só/tudo isso/isto/tudo | os/as/e outros/outras/restantes/resto | outros/outras/restantes @n | a maioria não/… | quase ninguém | bom ou mau | mau ou bom | bem ou mal | muito ou pouco | é/são/parece/parecem/me/acho … pouco/poucos/pouquíssimo/pouquíssimos
    tão/muito/demasiado/que pouco/poucos | não é/são muito/muitos | esperava/pensava/achava/julgava … mais/melhor/que | desilu*/dececion*/decepcion*/desanima*/triste/deprimente/esperança/esperanças | antes da operação/cirurgia | do que antes | porque/porquê tão`,
  alike: `quantos anos tinham/têm/tinha | que idade/idades | minha/mesma idade | velhos/novos/jovens que eu | velhos/novos/jovens do que eu | como/igual/iguais/parecidos/parecidas eu/comigo/a | parecem se comigo | se parecem | em que aspeto/aspecto/sentido/medida/são | quem são/eram estas/estes/essas/esses/as/os/elas/eles | homens ou mulheres | mulheres ou homens
    como … escolheram/escolhidas/escolhidos/selecionados/selecionadas | em comum | eram/são … homens/mulheres/velhos/novos`,
  coward: "sou/é/estou/seja/ser … cobarde/covarde/medricas/tola/tolo/ridícul*/parva/parvo/egoísta/exagerad* | cobarde/covarde | estou a exagerar",
  afraid: "tenho/tem/temos/com/muito/mete/dá … medo/pavor/pânico/terror | medo de/da/do | assustad*/apavorad*/aterrorizad* | me assusta | assusta me",

  owner: `é/são/faz/pertence … nhs | é … serviço de saúde | quem … fez/criou/gere/trás/faz isto/isso/disto/disso/esta/desta/este | quem … a/o/esta/este página/site | quem … paga/financia isto/isso/esta/tudo | vender me/algo/alguma | me vender | vendem alguma/algo | é/isto/isso … grátis/gratuito/gratuita/oficial/burla/fraude/golpe/publicidade/confiável
    uma burla/fraude | quanto custa isto/isso/esta/usar | são do/de hospital/um | que ganham com`,
  source: "de onde … vem/vêm/veem/são/saem/tira/tiram | como é que sabe/sabem | como sabe/sabem/sabes | qual/quais é/são a/as fonte/fontes | não pode ser | é verdade isto/isso | isto/isso é verdade/certo | certeza de/que",
  guide: `é/és/você/são … pessoa/humano/humana/robô/robot/máquina/médico/médica/doutor/doutora/enfermeiro/enfermeira/ia/inteligência/computador | quem és/é você/tu | falar/falo/falando/escrever com … pessoa/robô/máquina/médico/médica/alguém/humano | com quem estou/falo | há/está alguém/aí | posso confiar | confiar em si/ti/você`,
  guideAlone: "quem és/é | e você/tu",
  page: "que é esta/este página/coisa/site | como funciona isto/isso/esta/este | como é que isto funciona | para que serve isto/isso/esta/este | que posso/pode/podemos/se … fazer aqui | que pode/podes fazer por mim",
  pageAlone: "o que é isto/isso | que é isto/isso | como funciona | para que serve | que podes/pode fazer | o que podes/pode fazer | e/mas o que é isto/isso",
  privacy: "quem pode/vê/lê/verá ver/ler/isto/isso/o/as/os | quem vê/lê | privacidade | é/são privado/privados/confidencial/anónimo/anônimo | guardam/partilham/compartilham/vendem … dados/isto/respostas | para onde vai/vão",
  lasts: `dura/duram/durará/durarão uma/a/as/um/o/os/minha/meu/esta prótese/próteses/joelho/joelhos/quadril/anca/ancas/articulação/implante | dura/duram/durará uma/a/um/o/minha/meu nova/novo prótese/joelho/quadril/anca/articulação
    vai durar uma/a/um/o/minha/meu prótese/joelho/quadril/anca/articulação/implante/nova/novo | prótese … dura/durará/durar | vida útil`,
  elsewhere: `catarata/cataratas/ombro/ombros/cotovelo/cotovelos/tornozelo/tornozelos/pulso/hérnia/vesícula/apêndice/amígdalas/próstata/marcapasso/pacemaker/coluna/joanete/joanetes
    operação/cirurgia ao/à/do/da/às/aos/no/na coração/costas/pescoço/pé/mão/olho/olhos/cérebro`,
  helloAlone: "olá/oi/alô | bom dia | boa tarde/noite | olá/oi bom dia | olá/oi boa tarde/noite | tudo bem | olá/oi tudo bem | como está/estás/vai",
  thanksAlone: "obrigado/obrigada/obrigadão/valeu | muito obrigado/obrigada | obrigado/obrigada pela/pelo/por/pelas ajuda/resposta/respostas/informação/informações/tudo | muito obrigado/obrigada pela/pelo/por/pelas ajuda/resposta/respostas/informação/informações/tudo | ok/certo/perfeito/bem/não obrigado/obrigada",
};
