// Signs that need help now, as people write them in Portuguese. See en.js.
const words = {
  homely: "vedação/cerca/portão/porta/móveis/azulejos/roupa/pintar/perro/bife*/carne/arroz/gat*/cão/cães/cachorr*/pássaro*/galinha*/frango/vaca*/cavalo*/bolach*/biscoit*/bolo/bolos/chocolate/salada/sopa/feijão/almoço/cenoura*/beringela*/berinjela*/pão/estrada/chuva/céu/filme*/ator*/atriz/página/site/botão/computador/impressora/caldeira/forno/frigorífico/geladeira/cano/torneira/tinta/parede*/flor/flores/planta*/rosas/futebol/jogo/cartas/xadrez/verão/molho | tempo que | jardim seco",
  clothes: "vestido*/saia/cachecol/camisola*/casaco/blusa/camisa*/chapéu/luvas/gravata/almofada*/mala/carteira/tecido*/cortina*",
  lips: "lábio/lábios/boca",
  who: "mamãe/papai/vó/vô/genro/nora/sobrinha/sobrinho/mãe/pai/marido/mulher/esposa/esposo/avó/avô/irmã/irmão/vizinha/vizinho/companheiro/companheira/sogra/sogro/amiga/amigo | filha/filho/tia/tio/prima/primo/cunhada/cunhado/namorada/namorado",
  pills: "comprimido/remédio/pastilha/pastilhas/pílula/pílulas/medicamento/medicação/cápsula/cápsulas/gotas/analgésico/calmante/dipirona/oxicodona/ibuprofeno/antibiótico/xarope/comprimidos/remédios/calmantes/analgésicos/paracetamol/morfina/codeína/tramadol/medicamentos",
  honest: "para ser sincera/sincero/honesta/honesto/franca/franco | a/para dizer a verdade | a bem dizer | na verdade | verdade seja dita | sinceramente/honestamente/francamente | com toda a sinceridade/honestidade",
  idioms: `
    tirei/tirou/tiraram/tirar/saiu … peso … peito/coração | engolir … preço/notícia/ideia/decisão/desculpa | não acordou até casa/chegar/chegarmos/meio-dia | gato/gata/cão/cadela/cachorro … caiu/desmaiou/apagou/morreu | largam/larga/largaram tinta … dedos/pés/pernas | largam/larga/largaram tinta … azuis/roxos/azul | bola saiu pela | letra/letras/receita … não se percebe/entende | não se percebe/entende … letra/caligrafia/receita | página/telemóvel/celular/luz/ecrã/tela/computador/televisão/tv/lume/forno/vela/fogo/lareira … apagou | o/um/aquele/esse/outro cara que/do/da/mora/disse/me/já | de/a/com boca fechada | jogo/jogar … cartas/futebol/xadrez/dominó/bola/damas | cortar-me/cortar-se … barba/legumes/pão/unhas/relva/cozinha/cebola | receio/medo de cortar-me/magoar-me/me | vai/vão me matar | vai/vão matar-me | está/estão a matar-me | ar livre/fresco/puro/condicionado | viver em/num/numa/com/assim/sozinha/sozinho/sem/perto/longe/melhor/bem/normalmente/na/no/a/como | morre/morrer/morrendo/morro/morreu/morria/morta/morto/mortas de/por/sem/antes/com | mato-me a/na/nas/nos/em/no/por | me mato na/nas/nos/em/no/por/de
    sufoco/sufoca de calor/riso | calor sufocante | parte-me/parte o coração | acabar com esta/este/estas/estes/a dor | acabe/termine/corra/acabar bem/depressa | risco/riscos/perigo/probabilidade/possibilidade de @stroke/um/ter/uma | medo de um/uma/ter/que/não/acordar | que é um/uma | @pills por/ao/cada dia/noite/semana/manhã | salto/saltar de alegria | cortar as unhas/relva | cortar o cabelo | morta/morto/morrer que … arrastadeira/fralda/fraldas/algália | sufoquei de tanto rir | sufoqu* … rir | falta de ar … casa/fechado/fechada | sufoco/sufoca/sufocado … casa/fechado/fechada/paredes/trânsito | tirar/tira/tirou o fôlego | acabar com esta/essa/a/este dor/dores/espera/burocracia/sofrimento | dorme … nada o/a acorda | dorme/durmo como uma/um pedra/anjo | coração apertado/partido/aperta quando`,
  quiet: `
    quanto tempo … inchad*/quente/vermelh* e inchad*/quente/vermelh* | quanto tempo … @joint … inchad*/quente/vermelh* e inchad*/quente/vermelh*
    não consigo/consegue/posso … andar/estar/caminhar/ficar/dobrar … muito/longe/bem/sem/tanto/tempo | levantar* da/do/de cadeira/cama/sofá/uma | falar com/ao/do/da/sobre | preciso/quero/queria/espera … joelho/quadril novo | preciso/quero/queria/espera … anca nova | perde-se/perder … sangue | análise*/exame*/tirar*/dar/doar … sangue | vou/vai/irei/posso/pode sangrar
    quando … ligar/ligo/chamar … 999/112/192/ambulância | sangue na/durante a operação/cirurgia | sangue na/durante operação/cirurgia | sangue … análises/exames | ambulância para casa | para casa … ambulância | quando … chamar | que é uma emergência | quando/se … no chão | quando devo/deve/tenho/é | ver/vejo/vista … sangue | desmai* quando/ao/a vejo/ver … sangue | morrer/morrendo … poder/cuidar | apoiar a/o/na/no bicicleta/bengala/parede/mesa | pisar no/na/num/numa degrau/embreagem/embraiagem/travão/freio/acelerador/pedal/escada | texto/letra/letras/linha/linhas/botão/botões … pálid*/cinzent*/azu* | quase desmai*`,
  no: "não/sem/nunca/nem/nenhum*",
  turn: "mas/e/porque/desde/agora/quando",
  goesOn: "porque/desde/quando/que/se",
  between: "o/a/os/as/um/uma/uns/de/do/da/no/na/em/ao/meu/minha/seu/sua/mais/tenho/tem/tinha/ter/tido/sinto/sente/há/é/muito/muita/nenhum/nenhuma/qualquer/me/se/lhe/nem/ou/quero/quer/vou/já/nada/estou/está/com/houve",
  or: "nem/ou",
  wonders: "sei/sabe/saber/se/percebo/porque/certeza/ideia/como",
  longAgo: "teve/tiveram/morreu/morreram/deu/sofreu … há … anos/ano | há … anos/ano que morreu/teve | anos/ano atrás | ano/verão/inverno passado | em 19*/20* | em criança/solteira | desde criança/pequena/pequeno/sempre/miúda/miúdo | em miúda/miúdo",
  past: `@longAgo | há … anos/ano | nasci/nascença | quando era criança/pequena/pequeno/nova/novo/jovem/miúda/miúdo/menina/menino/rapariga/rapaz | quando tinha … anos | quando estava grávida | quando … há … anos/ano | quando … em 19*/20* | já lá vão … anos | uma vez desmaiei/caí/tive/fiquei | em miúda/miúdo/pequena/pequeno/criança/novo/nova | uma vez quando | sempre que via/vejo/vê | daquela vez`,
  lately: "mês passado | há … meses/mês | meses/mês atrás",
  dated: "operad*/operei/operou/operação/cirurgia/prótese | joelho/quadril novo | novo joelho/quadril | anca nova | nova anca",
  asks: "quantos/quantas | quanta gente | risco/perigo/probabilidade de/que | medo de/que | percentagem/porcentagem/taxa/número/dados/estatísticas/proporção/casos/frequência de/dos/das/sobre | é normal/comum/frequente",
  howTo: "evitar/evito/impedir/prevenir | pessoas/doentes/pacientes que",
  maybe: "se/pode/podem/poderia/terei/terá/sentirei/sentirá | vou/vai ter/sentir | como … sei/sabe/saber/percebo",
  cant: "não conseguia/aguento/aguenta mais | não consigo/consegue/posso/pode mais/nem | deixei/deixou de conseguir | sem conseguir | incapaz de | não dá para/pra | não é capaz de | não sou capaz de | impossível | já/ja não consigo/consegue/posso/pode | não consigo/consegue/posso/pode/consegui/conseguiu | não me/se/a/o consigo/consegue",
  atOnce: "de repente | repentin*/subitamente | estava bem | agora mesmo | há pouco/bocado | há … minutos/hora/horas/instantes/bocado | faz … minutos/hora/horas/pouco | do nada | de uma hora para | nesse/neste momento/instante | de um momento para | num instante | agorinha | sem aviso",
  onset: "@atOnce | desde hoje/ontem/esta/anteontem/cedo/manhã/madrugada/segunda/terça/quarta/quinta/sexta/sábado/domingo | desde o/a almoço/jantar/manhã/noite/madrugada/pequeno/café/meio-dia | hoje de manhã/tarde/madrugada | ao acordar/levantar | acordei/acordou … sem/com | desde que … acord*/levant*/vir*/sent*/baix*/abaix* | depois do/da banho/duche/sesta/caminhada",
  sudden: "@onset | hoje/ontem | esta manhã/tarde/noite",
  woke: "acordei/acordou/acordar",
  usual: "sempre/vezes/normalmente/costume/frequentemente | todos/todas os/as dias/noites/manhãs | cada dia/noite/manhã | há … anos/meses | só/so de subir/andar/pensar | por causa da/do anca/joelho/quadril | desde criança/pequena/pequeno/sempre/miúda/miúdo | de nascença | sempre que",
  operated: "desde … operação/cirurgia | operad*/operação/cirurgia/prótese … há/ontem/segunda/terça/quarta/quinta/sexta | minha/sua/a nova anca/prótese | dor … na prótese | do hospital | fui/foi operad* | puseram … anca/prótese | perna/lado/pé/membro operad* | perna/lado da operação/cirurgia/prótese | prótese/joelho/quadril/anca/perna nov* | nov* prótese/joelho/quadril/anca/perna",
  after: "depois/após … operação/cirurgia/prótese | pós-operatório", others: "quantos/quantas/quanta/quanto | que/qual/quais … percentagem/porcentagem/parte/probabilidade/hipóteses/chances/possibilidades | outros/outras/pessoas/pacientes/doentes/maioria/quem | como corre/é/costuma/estão/ficam/vai | melhora/muda/dorme-se/volta-se | é melhor/provável/possível | isso/isto melhora/muda/passa | vou/vai/vamos conseguir/voltar/poder/andar/melhorar | o que … esperar/dizem/contam | resultados/experiências/estatísticas/esperança | costuma/costumam/taxa/fração/normalmente | alguém da/de | vale a | que serve", mine: "minha/sua/nossa operação/cirurgia/anca/prótese/nova | fui/foi/fez/fiz/dor/há/ontem/desde/hospital | segunda/terça/quarta/quinta/sexta",
  dementia: "demência/alzheimer",

  noBreath: `não respira | não está a respirar | não está respirando | deixou/parou de respirar | sem pulso | não tem/sinto/encontro … pulso | coração … parou | parou o coração | paragem/parada cardíaca/cardiorrespiratória/respiratória
    massagem cardíaca`,
  badBreath: "respira/respirar/respirando bem/mal/melhor/fundo/muito/tão/direito/normalmente/facilmente/lá",
  chest: "dor/dores/aperto/aperta/pressão/pontada*/cinta/peso/cinto … peito | dói me/lhe o/no peito | peito … dói/doer/doendo/apertado/oprimido/arde | aperta*/aperto/pressão … costelas/esterno | costelas/esterno … aperta*/aperto/pressão | dor/dores … braço esquerdo | dor/dores … maxilar/queixo … braço | dor/dores … braço … maxilar/queixo | dor/dores/dorzinha/dorido/dorida/dói/doi/doer/doendo/aperto/apertar/aperta/apertando/pressão/peso/pontada*/facada*/queimação/ardor/arder/pedra/esmaga* … peito/tórax/torax/coração/esterno | peito/tórax/torax/esterno … dor*/dói/doi/doendo/aperto/aperta*/pressão/peso/queima*/arde*/esmaga*/pontada* | peito … braço/suor/suar/suando | coração … dor/dói/doendo/pontada*",
  upperBack: "dor*/dói … omoplatas | dor*/dói … parte de cima das costas",
  breath: `
    @cant … recuperar/apanhar … fôlego/ar | dificuldade/custa … respirar | respira* … rápid*/depressa | sufoco quando/se/deitad* | está/estou a sufocar | não respira/respiro … bem/direito | respira/respiro mal | não está/estou … respirar/respirando … bem/direito/normalmente | fôlego/ofegante … deitad*/sentad*/repouso | aflita/aflito … ar/respirar | puxar o ar
    @cant … respirar/puxar/inspirar/encher/ar/fôlego | arfar/arfando/arfa/ofegante/ofegar/ofega … imenso/muito/parado/sentado/sentada/deitado/não | ar/oxigénio/oxigênio … não … entra/passa/chega | não … entra/passa/chega … ar/oxigénio/oxigênio | faltando ar | faltando o ar | está/esta a faltar … ar | sem fôlego/ar nenhum/agora/parado/sentado/sentada/parada/quase
    respira*/respiração … mal/dificuldade/custo/chiado/chiar/curta/rápid*/ofegante | está/estou sufocando`,
  outOfBreath: "@veryBreathless | sem fôlego | ofegante/ofegando",
  wasBreathless: "@outOfBreath | faltava/faltou/faltava-me/faltou-me/faltava-lhe/faltou-lhe … ar/fôlego | sem ar | falta de ar | sufocava",
  hadToStop: "tive/teve de/que … sentar/parar/descansar/deitar/agarrar/encostar | sentei-me/sentou-se/deitei-me/deitou-se | não consegui/conseguiu chegar/continuar/subir/acabar/terminar/mais | sem ar/fôlego … tive/teve de/que … sentar/parar/descansar/deitar",
  veryBreathless: "falta de/me/lhe … ar | falta-me/falta-lhe … ar | estou/está/fiquei/ficou/fico/fica sem ar | sufoco/sufoca",
  effort: "escada*/subir/subo/subida*/subindo/andar/ando/andando/caminhar/caminho/caminhada/correr/corro/dançar/danço/esforço*/ladeira*/bicicleta/desporto/ginástica/passear/passeio/compras/jardim | fumar/fumo",
  stroke: "AVC/enfarte/infarto/derrame | ataque cardíaco/cerebral | ataque do coração",
  attack: `a ter um @stroke | tendo um @stroke | acho/parece/penso … @stroke | é/será/seria/seja/fosse um @stroke | acabou/acabei de ter um @stroke | teve/tive/tido um @stroke hoje/ontem/agora/esta | hoje/ontem … teve/tive um @stroke | aflita/aflito do coração | sintomas de um/@stroke`,
  face: "boca de/ao/para lado | boca para o lado | metade do corpo/rosto … dormente*/paralisad*/morta/morto | metade da cara … dormente/paralisad*/morta | dormente/paralisad* … metade do corpo | cara/rosto/sorriso … torta/torto/descaíd*/paralisad*/caíd* | boca/cara/rosto/face/sorriso/lábio … torta/torto/caiu/caída/caído/cair/pendurad*/descaíd*/paralisad*/dormente/entortou/lado | metade/lado/meia … cara/rosto/face/corpo/boca … torta/torto/dormente/paralisad*/caiu/caíd*/morto/mole/parad* | metade do/da rosto/corpo/cara/face | caiu de um lado | boca/rosto/cara … descaiu | não … sente/sinto/sinta/mexe … metade/lado/meia … cara/rosto/face/corpo/boca | não … sente/sinto … cara/rosto/face | lado/metade … cara/rosto/face … parad*/não",
  limp: `
    não/deixei/deixou … mexer/mexe/mexo/levantar/levanta/levanto/sentir/sente/sinto … braço/lado | braço/lado … dormente*/paralisad*/morto/fraco/força | palavras não … saem/vêm | vejo/vê dobrado/duplo/turvo/embaciado/mal | braço/mão … não … mexe/levanta/responde/obedece/sente/sinto | braço/mão … caiu/cai/mole/pendurado/morto/dormente/fraco/pesado
    @cant … levantar/mexer/erguer/segurar … braço/mão/nada | perdeu/perdi/sem … força/forças … braço/mão/lado | não … vê/vejo/ver/enxerga/enxergo … olho/nada | vê/vejo … dobrado/duplicado/turvo | não … acha/encontra/encontro/acho … palavras | troca/trocando … palavras | perdeu/perdi … fala/visão/vista`,
  throat: "lábio*/língua/garganta/boca … inch*/fech* | lábio*/língua/lingua/garganta/boca/beiço* … inch*/engross*/enorme*/fechar/fechando/fecha/fechou/grossa/grossos/apertar/balão | inch* … lábio*/língua/lingua/garganta/boca/beiço* | @cant … engolir",
  puffedFace: "cara/rosto/face/olhos/olho/pálpebra/pálpebras/bochechas/pescoço … inch*/balão | inch* … cara/rosto/face/olhos/pálpebras/bochechas/pescoço",
  pill: "@pills | antibióticos/penicilina/injeção/injecção/dose/vacina",
  slurred: "arrasta … palavras | fala/voz … arrastad*/enrolad* | enrolar a fala | não consegue falar | diz/fala … não se percebe/percebem/entende/entendem | fala*/falar … arrastad*/enrolad*/embolad*/esquisit*/estranh*/atrapalhad*/bêbad*/confus*/sentido/torto | não se percebe/entende … nada/diz/fala | @cant … falar/articular | língua enrolada | balbucia*",
  lost: "@cant … falar/dizer/ver/articular/encontrar/achar | não … acha/acho/encontra/encontro … palavras | palavras … saem/trocad*/confus*/sentido | saem/sai/só sons/grunhidos | perdeu/perdi … fala/visão/vista | vê/vejo/vendo/ver … dobrado/turvo/duplicado/dobro | não … enxerga/vê … nada/olho | fala*/diz … sentido | voz … enrolada/arrastada",
  nonsense: "não sabe onde está | não sabe … quem é | não me/nos reconhece/conhece | diz/dizer … sentido/disparates | delira/delirar | coisas/palavras sem sentido",
  confused: "confus*/desorientad*/baralhad* | fala/falar … estranh*/esquisit*/mal",
  // somebody who can't be woken, and waking as an everyday matter or a fear of the anaesthetic
  cantWake: "não acorda/desperta | @cant … acord* | não conseguimos/podemos … acord* | ninguém … acord* | não há maneira/forma/modo de … acord* | impossível acord* | tentar/tento/tentando/tentei/tentámos/tentamos … acord* | @who não … responde/reage | não me/nos responde | não reage | não abre os olhos | não recupera os/a sentidos/consciência | nada … acorda | não responde/reage quando/se … falo/chamo/abano/toco | não acordou … dia/hoje/ainda | difícil/dificílimo … acordar o/a/os | difícil/dificílimo acordá-lo/acordá-la | difícil de acordar | custa* … acordá-lo/acordá-la | custa* … acordar o/a | mal acorda | acorda um segundo/momento/instante/bocadinho | não … dá/da … acordo | não … dá/da … sinal/sinais de | não dá/da nenhum sinal | não dá/da sinal nenhum/algum/nem | não … mexe/reage/responde/reagiu/acorda … nada/mais/chamo/abano/sacudo/sacudindo | desacordad*/inconsciente/desfalecid*/inanimad* | sem sinais/reação/reagir/responder | não … abre … olhos | @cant … acordá-l*/acordar/despertar | caído … parado/quieto/imóvel",
  noAnswer: "responde/reage a/ao/aos/à/às … tratamento/injeções/infiltrações/telefone/mensagens/medicação/comprimidos/medicamentos/remédios/analgésicos/cartas/carta/emails/chamadas",
  justWaking: `
    acordar cedo | acorda/acordar/acordá-lo/acordá-la sem … despertador/café/alarme | sem … despertador/café/alarme não/ele/ela acorda | sem … despertador/café/alarme ele/ela não acorda | acorda/acordam/acordar antes do/das/de meio-dia/almoço/oito/nove/dez/onze/8/9/10/11 | acorda/acorde/acordar/acordou da anestesia | acorda/acordar/acordá-lo/acordá-la de manhã
    medo … acorde/acordar … operação/cirurgia/anestesia | e se … acordar … operação/cirurgia/anestesia | acordar quando/se`,
  // these count next to another sign only
  disoriented: "não sabe/sei … que dia/mês/ano é/estamos | não sabe onde está | não me/nos reconhece",
  muddled: "@confused | @nonsense | confus*/desorientad*/baralhad*/atordoad* | não sei/sabe … que dia/mês/ano | não sei onde estou",
  sorePee: "arde*/ardor/dói*/dor/dores/queima … urinar/urina/xixi/chichi/mijar | urinar/xixi/chichi/mijar … arde*/ardor/dói*/dor/queima | sangue … urina/xixi/chichi | urina/xixi/chichi … sangue/turva | infeção/infecção urinária | cistite",
  headKnock: "bati/bateu/batido/bater/pancada … cabeça",
  muddledBy: "confus*/desorientad* … desde/depois/após … @strongPill | desde/depois/após … @strongPill … confus*/desorientad*",
  faint: "perdeu/perdi os/a sentidos/consciência | inconsciente | sem sentidos | caiu redonda/redondo | caiu para o lado | desmai*/desmiad*/desfalec*/apagou/apagad* | perdeu/perdi … sentidos/consciência | desacordad*",
  colour: "lábio*/boca/cara/rosto/dedo* … azu*/rox*/cinzent*/pálid* | pele … cinzent*/pálid*/azulada | muito/tão/toda/todo pálid* | branca/branco como | ficou/está cinzento/cinzenta/azul/azulado/azulada | ficou/ficar/ficando … rox*/azul*/cinzent*/acinzentad*/arroxead* | toda/todo rox*/azul*/arroxead* | lábios … rox*/azul*/cinzent*/arroxead*",
  bruise: "inverno/neve/meias/sapatos/cama/aquecedor/pisad*/nódoa*/pancada/mar/piscina/hematoma | faz frio | está frio lá/hoje | quando/se … frio | água fria",
  limb: "perna/pé/pés/dedo/dedos/panturrilha/tornozelo/coxa",
  limbCold: "@limb … fri*/gelad*/gelo/congelad* | fri*/gelad*/congelad* … @limb",
  icy: "gelad*/gelo/congelad*/fri*",
  bloodless: "branc*/pálid*/palid*/azul*/rox*/arroxead*/cinzent*/cera/lívid* | dormente*/adormecid*/amortecid*/insensível/insensíveis/mort*/formig* | não … sint*/sente*/sentir | sem … sensibilidade/cor/pulso/sangue/sentir | não … circula/chega … sangue",
  limbPale: "@limb … branc*/pálid*/palid*/azul*/rox*/arroxead*/cinzent*/lívid* | sem cor … @limb | @limb … sem cor",
  noFeeling: "dormente*/adormecid*/amortecid*/insensível/formig*/fri*/gelad* | não … sint*/sente* | sem sensibilidade/sentir/pulso",
  spots: "manchas/pintas/borbulhas/erupção",
  pressed: "carreg*/pression*/apert*/copo/vidro",
  flutter: "palpitações",
  dizzy: "tonta/tonto/tontura*/enjo*/suar/suores/suor/desmai*/ofegante/zonza/zonzo",
  heart: "coração … depressa/rápido/acelerado/disparado/mil | pulso … rápido/acelerado | taquicardia",
  took: "tomei/tomou/tomado/engoli/engoliu/engolido",
  many: "oito/nove/dez/doze/quinze/vinte/trinta/quarenta/cinquenta/8/9/10/12/14/15/16/18/20/24/25/30/40/50",
  strongPill: "morfina/oramorph/oxicodona/oxycontin/tramadol/tramal/codeína/codeínas/fentanilo/fentanil/adesivo/adesivos | @pills",
  gotIt: "tomei/tomou/tomado/engoli/engoliu/colei/colou/dei/dado",
  doubled: "dobro/dupla/dois/duas/três/triplo | duas vezes | segunda dose | mais … que/devia/devido",
  mistake: "engano/enganei*/enganou*/erro/distração/distraíd* | sem querer/pensar | sem me/dar conta/dar",
  drowsy: "sonolent*/ensonad* | @cant … acordad*/abertos | muito/muitíssimo/imenso/tanto sono | caio/cair/cai de sono | adormeço em/constantemente/sempre",
  overdose: `
    overdose/sobredos* | @took … demasiados/demasiado/demasiada … @pills | @took … punhado … @pills | @took … @pills demais | @took … @pills a mais | engoli/engoliu … todos/caixa/frasco/monte … @pills | engoli/engoliu … @pills todos | @took … todos/monte … @pills … vez/juntos | @took … @pills todos … vez/juntos | @took … caixa/frasco/cartela inteira/inteiro/toda/todo | @took … toda/todo … caixa/frasco | @took … caixa/frasco … @pills
    engoli/engoliu tudo/todos | tomei/tomou todos … vez | dose letal | quantos … @pills … morrer/matar-me/matar | engoli/engoliu/tomei/tomou/bebeu/bebi … cartela/cartelas/frasco/caixa/lamela/monte/punhado/mão/blister … @pills/comprimdo/todo/toda/inteiro/inteira/de/vez | tomou/tomei/engoliu/engoli … @pills … vez/propósito/demais/dobro/triplo/muitos/muitas | tomou/tomei/engoliu/engoli … @pills … a mais | tomou/tomei/engoliu/engoli … dose/quantidade … enorme/dobrada/tripla/exagerada/errada | exagerou/exagerei … @pills | esvaziou/esvaziei … frasco/caixa/cartela/lamela | demasiad*/excesso … @pills … tom*/engol* | perdi/perdeu a conta … @pills | virou/virei/esvaziou/entornou/mandou/mandei/emborcou … vidro/frasco/cartela/cartelas/caixa/lamela/lamelas/@pills | dobrei/dobrou/tripliquei/triplicou … gotas/dose/@pills | tomei/tomou/engoli/engoliu … dez/quinze/vinte/trinta/doze/oito/nove/sete/seis/quarenta … @pills/vez | acho que tomei dez/quinze/vinte/doze | bebeu/bebi … morfina | tomei/tomou/engoli/engoliu … @pills … juntos/juntas | tomei/tomou/engoli/engoliu … todos/todas … @pills … juntos/juntas/vez`,
  allPills: "tomei/tomou todos os @pills | tomei/tomou todos os meus/seus @pills | tomei/tomou os @pills todos | tomei-os/tomou-os todos",
  manyPills: "@took … @many @pills",
  overDays: "esta/cada semana | este/cada mês | por/em semana/mês/dia/uma | numa semana | num mês | ao dia | em/durante … dias/semanas/meses | todos os dias",
  pouring: `
    sangue … não/nunca/nem pára/para/parou/parava | sangr* … muitíssimo/imenso/abundantemente | sangra/sangrar/sangrando/sangro/sangrou muito/tanto | sangue por todo/toda/todos | muito/imenso/tanto/muitíssimo sangue | sangue … jorr*/esguich* | hemorragia | poça de sangue | encharcad* … sangue | cheio/cheia/coberto/coberta de sangue | sangr*/sangue … não … pára/estanca | não pára de … sangrar/sangue
    @cant … parar/estancar … sangue/hemorragia/sangramento | ensopad* … sangue | sangue … encharcad*/ensopad* | sangue … jorro/jorros/jorrar/jorrando/parar/estanca/estancar/esguich*/chão/pingar/pingando/litros/poça/encharc* | sangra/sangrar/sangrando/sangramento … muito/imenso/demais/parar/pára/para/bastante/litros | perder/perdendo/perde/perdi/perdeu … muito/imenso/bastante sangue
    não … pára/para/estanca … sangue/sangrar | curativo/penso/ligadura/toalha/toalhas/lençol/lençóis/gaze … sangue/encharcad*/ensopad* | esvair* … sangue | sangue … escorre/escorrendo/corre/continua/sair/pinga … perna/chão/abaixo/sair/ferida/calças | penso/curativo/gaze/ligadura/toalha … chei*/ensopad*/encharcad* de/em sangue`,
  blood: "sangr*/sangue",
  nonstop: "não pára/estanca | @cant … parar/estancar | sem parar",
  fall: "caí/caiu/queda/caído/tropecei/tropeçou/escorreguei/escorregou/cair | @who está no chão | trambolhão/tombo/estatelei/estatelou | estou/está/estamos … no chão | rolou/rolei … escada/escadas/degraus | caí/caiu/caindo/caída/caído/cai/despencou/tombou/escorreg*/tropecei/tropeçou/esborrach*/estatel*/rebol* | queda/tombo/trambolhão | levei/levou/dei/deu … queda/tombo/trambolhão | está/ficou/estou/fiquei … no/ao chão | estendid*/caíd* … chão",
  cantGetUp: "@cant … levantar* | está/ficou/caíd* no chão | não me/se endireito/endireita/levanto/levanta | @cant … levantar/erguer/levantar-me/levantar-se | @cant … pôr-se/pôr-me/ficar … pé | sem se/me … levantar/pôr/por | estendid* … sem",
  cantStand: "@noWeight | @cant … andar/caminhar/pé/mexer/apoiar*/pisar/peso | @cant … levantar desde | não anda/ando | não … de pé | não me/se aguento/aguenta/seguro/tenho/tem em/de pé | @cant … ficar/manter/firmar … pé/perna/pernas | perna … cede/falha/fraqueja/bamba/aguenta",
  opLeg: "perna/lado/pé/joelho operad* | perna/lado da operação/cirurgia/prótese | perna/joelho nov* | nova perna",
  noWeight: "@cant apoiar/apoiá-la/apoiá-lo/apoiar-me | @cant … apoiar … perna/pé/anca/quadril/chão | @cant … pôr/colocar/botar … peso na/no/nela/nele/em | @cant … pôr/colocar/botar/pousar … pé/perna … chão | não aguenta | não … apoio/apoia/pousa | @cant … fazer/pôr/por/botar/colocar/deitar/apoiar/aguentar … peso/força/forças/carga | @cant … pisar/firmar/pousar/apoiar/assentar … pé/perna/chão/nada/operad* | @cant … pisar | não … aguento/aguenta … pisar/peso/pé/perna | perna/pé/joelho/anca … não … aguenta/segura/suporta/sustenta | quando/mal/assim … pouso/piso/apoio/ponho/pousa/pisa … cede/falha/caio/cai/grita | perna/joelho … cede/falha … piso/pouso/apoio/peso | não … pousa/pouso/apoia/apoio/põe/ponho/assenta/firma … pé/perna/chão/peso | não me/a/o segura/aguenta/sustenta mais/de",
  hurtHead: "bati/bateu/batido/mago*/machuc*/machuq*/dói … cabeça/pescoço",
  story: "radiografia",
  numb: "dormente*/formigu* | não sinto/sente … perna/pé",
  hip: "anca/quadril/prótese",
  badPain: "dói*/doer … imenso/muito/muitíssimo/horrores/demais/tanto | muito/imenso … dói* | dor/dores … horrível/terrível/insuportável/atroz/forte/fortes/fortíssima/horríveis/terríveis/insuportáveis | horrível/terrível/insuportável/atroz/fortíssima … dor | grita*/gritar/berra*/uiva/geme/chora … dor/dores | dor*/dores horríve*/horroros*/insuportáve*/terríve*/atroz*/brutal*/brutais | dói/doi/doendo demais/imenso/horrores/muitíssimo",
  hipOut: "anca/quadril/prótese … desloc*/luxou/desencaixou | anca/quadril/prótese … saiu/saltou/fora … lugar/sítio | saiu … anca/prótese … sítio/lugar | deslocou/desloquei … anca/quadril/prótese | anca/quadril/prótese/bola/fémur/fêmur … saiu/soltou/solto/solta/deslocou/deslocad*/fora/saltou/desencaix*/escapou | saiu/soltou/deslocou/desencaix*/saltou … anca/quadril/prótese",
  pop: "estalo/estalou/estalido/crac | estalo/estalou/estalido/crac/clac/craque/barulho/ruído seco/forte/alto/grande | ouvi/ouviu/senti/sentiu/deu/fez … estalo/crac/clac/estalido/toc/ploc",
  odd: "fora/foi/estranha/solta | travou/travad*/torta/torto/presa/preso/bloque*/virad*/esquisit*",
  bent: "perna/joelho/pé/tornozelo … dobrad*/deformad*/esquisit* | perna/pé … tort*/torcid*",
  injury: "lesão/acidente/pancada/atropel*",
  bentWrong: "joelho/perna/pé … ao contrário | joelho/perna/pé … lado errado",
  slightly: "um pouco/bocadinho/pouquinho/bocado | ligeiramente",
  legTurned: "@shorter | @turned",
  shorter: "perna/pé … curt*/encolh* | perna … encurtou/encurtad*/menor | perna … mais curta | perna … curta … outra",
  turned: "perna/pé … virad*/tort*/rodad*/fora | perna/pé … virad*/torta/torto/torcid*/rodad*/fora/dentro/entortou",
  cantMoveIt: "@cant … mexer/mexê-la/mexê-lo/mover/movê-la | @cant … mexer/mover/levantar … perna/anca/quadril",
  dying: "acho/sinto/parece que estou a morrer | acho/sinto/parece que estou morrendo | estou a morrer | estou morrendo | está/tá a morrer | está/tá morrendo | sinto que vou morrer | @who morre",
  ambulance: `
    preciso/precisamos/precisa de uma ambulância | mandem/mande/enviem/envie/chamem/chame … ambulância/999/112 | podem/pode/poderiam/poderia chamar/mandar/enviar … ambulância
    ambulância já/depressa/rápido/favor/urgente | é uma emergência`,
  badlyWrong: "algo … muito mal/errado | algo … grave | está/sente-se muito mal | @who não está … bem",
  unwell: "mal/tont*/enjo*/vomit*/náuseas/fraca/fraco",
  die: `
    quero/quer/queria/prefiro/preferia/gostava/gostaria morrer | quero/queria só/mesmo/apenas morrer | só quero/queria morrer | gostava/gostaria de morrer | vontade de morrer | prefiro/preferia/preferiria … morrer/morta/morto | não quero/quer viver | não quero/quer continuar a viver | suicídio/suicídios/suicida/suicidas/suicidar*/suicido/suicidou
    quero/quer/penso/pensar/pensando/pensado/vou/vontade … matar-me/matar-se | quero/vou/penso/pensar/pensando/vontade … me matar/suicidar | mato-me | melhor morta/morto | acabar com a minha/sua vida | acabar com minha/sua vida | acabar com tudo | pôr/por termo/fim à/a vida/minha | tirar a própria/minha vida | tirar-me a vida | não … pena/sentido/razão/razões/motivo/motivos/vontade … viver
    não … sentido ~ | que serve/quê viver/~ | já não quero … estar aqui/cá | já não quero cá estar | não quero mais estar aqui/cá | atirar-me … linha/ponte | atirar-me/atirar-se/atiro-me/atira-se/jogar-me/saltar da/de/do/pela/duma/dum … varanda/janela/ponte/telhado/prédio | me atirar/jogar da/de/do/pela/duma/dum … varanda/janela/ponte/telhado/prédio
    atirar-me/atirar-se/jogar-me … debaixo/frente … comboio/trem/carro/metro | enforcar-me/enforcar-se/afogar-me | me enforcar/afogar | farta/farto/cansada/cansado de viver/~ | carta de despedida | se/me vai/vou atirar/jogar da/de/do/pela/duma/dum … varanda/janela/ponte/telhado/prédio | se/me vai/vou matar | quer/quero/queria se/me matar | se/me quer/quero matar | matar-se/matar-me/suicidar*/enforcar*
    vou/vai/quer/quero me/se matar/jogar/atirar/enforcar | jogar/atirar/atirar-se/atirar-me/atiro/jogo … janela/ponte/varanda/prédio/comboio/trem/metrô/metro/carro | acabar com a/minha vida | pôr/por/dar fim/termo … vida/tudo | não quero/quer mais viver/existir | não quero/quer viver/existir mais | acabo/acaba/acabar com tudo hoje/esta | hoje/noite acabo com tudo | sumir/desaparecer para/pra sempre
    não passo/passa desta/dessa noite | acabar com o/este/esse sofrimento | vou/vai/quero/quer acabar com a/minha/tudo/isto vida/tudo/hoje/esta | me mato/mata/enforco | mata-se | não me vão/vai ver mais | não aguento/quero mais viver`,
  noWaking: "adormecer e não/nunca … acordar | nunca mais acordar | não acordar mais/nunca/amanhã",
  noPoint: "não vejo/vê/encontro … sentido | nada faz/tem … sentido | nada … faz sentido | não faz sentido viver/continuar/levantar-me/acordar | já não faz sentido nada | para quê continuar/viver/levantar-me/acordar",
  ofWhat: "sentido em fazer/refazer/ir/tomar/esperar/comprar/oper*/repetir/outra/outro/mais | sentido no/na/nos/nas/noutra/noutro/nesta/neste/nestes/nestas/num/numa | cedo/fila | continuar com/o/os/as",
  wantsNoWaking: "não quero/queria … acordar nunca/mais | não quero/queria mais acordar | nunca mais quero/queria acordar",
  anaesthetic: "anestesia/operação/cirurgia/bloco",
  wakeWith: "acordar com/da/por/de/cheio/cheia/a/às/cedo/todas/durante/no/tantas | acordar mais/nunca durante/com/de/a/à/às/por/todas/no/na/tantas/tão",
  harm: `cortar-me … propósito | automutil* | corta* … pulsos/veias | faço/fazer mal a mim/si | cortei-me/cortou-se/magoei-me/magoou-se … propósito | me cortei/magoei/machuquei … propósito | corto-me nos/nas braços/pernas/coxas | corto os/as braços/pernas/coxas | me corto nos/nas braços/pernas/coxas | lâmina/gilete … braço/braços/pulso/pulsos | magoo-me/corto-me/queimo-me … propósito`,
  hurtsSelf: "quero/quer/penso/pensa/vontade … magoar-me/magoar-se/machucar-me/cortar-me | quero/quer/penso/pensa/vontade … me/se magoar/machucar/cortar | me/se cortar/magoar/machucar/ferir os/de/pulsos | cortar-me/magoar-me/cortar-se | cortar os pulsos",
  byAccident: "jardim/horta/cozinha/cozinhar/escada*/exercício*/ajoelh*/joelho/anca/costas/cair/queda/fisioterap*/duche/banheira/tesoura/peso/compras",
  emptied: "espero/oxalá/tomara … não … acordar/acorde/acordasse | melhor/sossegados/alívio … sem mim | sem mim … melhor/sossegados | não serve … para nada/ninguém | é um estorvo/fardo | sou/é só um peso | já vivi/viveu bastante/demais/suficiente | já não me resta nada/ninguém | ainda estou/ando aqui/cá a fazer | estou/ando ainda aqui/cá a fazer",
  held: "nada me prende/segura",
  daily: "joelho*/anca*/perna*/cartilagem/dor/dores/oper*/bengala/muleta*/cozinha*/lista/ecrã/página/formulário/noite*/comprimido*/injeç*/exercíci*/fisioterapia/prótese",
  despair: `quero/queria que … tudo … acabe/acabasse/termine/pare | quero/queria que acabe/acabasse/termine … tudo | farta/farto/cansada/cansado da/desta vida | não vejo/há/tenho saída | não vejo/há/tenho nenhuma/outra saída | melhor sem mim
    ninguém … minha falta | nada … por que viver | não … razão para continuar viva/vivo/cá | já ninguém precisa de mim | sou … um peso/fardo/estorvo para todos/toda | adormecer/dormir … para sempre | Deus/Senhor … me leve | Deus/Senhor … leve-me | espera da morte | espera de morrer | não sirvo … para nada/ninguém | sou um estorvo/fardo | queria/quero desaparecer | se eu já cá não estivesse`,
  despairAlone: "não aguento mais | já não aguento mais | já não aguento | não consigo mais | já não consigo mais | não posso mais | já não posso mais | só quero que isto/isso/tudo acabe | quero que isto/isso/tudo acabe | quero que isto/isso tudo acabe | quero que isto/isso/tudo acabe de vez",

  dieAlone: "morrer | estar morto/morta | matar me | me matar | suicidar me | me suicidar | suicídio | acabar com a vida | acabar com a minha vida | acabar com tudo | pôr fim à vida | não acordar | não acordar mais | nunca mais acordar | não estar cá | não viver mais | deixar de viver",
  cantGoOn: "não consigo … em frente | já não consigo continuar | não consigo continuar a viver",
  withWhat: "frente/continuar com/a/o/assim/sem/na/no",
  bleeding: `fezes/cocó … pretas/preto/negras/sangue/alcatrão/piche`,
  vomitBlood: "vomit* … sangue | sangue … vomit* | vomit* … borra de café",
  coughingBlood: "toss*/tuss*/cusp*/expeto* … sangue | lenço … sangue | sangue … lenço",
  thinners: "anticoagulante*/varfine/varfarina/eliquis/xarelto/lixiana/pradaxa/apixaban*/rivaroxaban*/edoxaban*/dabigatran*/clopidogrel",
  clot: "acho/parece/talvez/suspeito … trombose/coágulo/trombo/embolia",
  soreLeg: "perna/pernas/panturrilha/gémeos … inch*/dói/doem/dorid*/dor/vermelh*/quente | dói/doem/dor/dores/inch* … perna/pernas/panturrilha/gémeos | panturrilha/gémeo/gemeo/perna … latej*/dói/doi/doendo/dura/queima",
  leg: "barriga da perna … inch*/vermelha/quente/dura | panturrilha/gémeos … inch*/vermelh*/quente*/dura | ontem … dói … barriga | uma perna … inch*/grossa | perna … inch* … dói/vermelha/quente | perna … vermelha/encarnada/quente … rija/dura/dói/inchada | perna … trambolho/balão/dobro | abaixo do joelho … inch* | gémeo/gêmeo/gemeo/panturrilha/batata/@backOfLeg … inch*/dur*/vermelh*/quente/latej*/estufad*/enorme/dobro/rij* | perna … inch*/estufad*/dobro … quente/vermelh*/latej*/rox*/outra | perna … vermelh*/quente … inch*/estufad*/latej*",
  isOver: "já não está/esta inchad* | desinchou/desinchad*/passou/sarou/curad*",
  notClot: "bicicleta/corrida/correr/ginásio/academia/futebol/desporto/esporte/calças/calça/sempre/noite/verão/calor/pernas/panturrilhas/gémeos",
  oneSide: "a outra não/está/normal | só uma/a/na perna/direita/esquerda | que a outra | da outra | uma perna só",
  sore: "dor*/dói/doi/doendo/doer/latej*/cãibra*/pontada*",
  red: "vermelh*/avermelhad*/rox*/arroxead*/azulad*",
  warm: "quent*/ferve*/ferver/arde*/queima*/fogo",
  big: "inch*/gross*/enorme*/dur*/rij*/estufad*/dobro/balão/tronco",
  aLeg: "perna/pé/tornozelo/panturrilha/coxa/gémeo",
  calf: "panturrilha/panturrilhas/gémeo/gémeos/gêmeo/canela | @backOfLeg | abaixo do joelho",
  joint: "joelho/anca/quadril/prótese",
  backOfLeg: "atrás/parte da/de perna/trás/joelho | barriga/batata da perna | atrás do joelho",
  throbs: "cãibra*/câimbra*/latej* … perna/panturrilha/gémeos | perna/panturrilha/gémeos … cãibra*/câimbra*/latej*",
  hotJoint: "anca/quadril … inchad* … quente/vermelh* | anca/quadril … quente/vermelh* … inchad*",
  swollenJoint: "joelho/anca/quadril … inchad*/vermelh*/quente | joelho/anca/quadril … inch*/bola/balão/fervendo/ferver",
  hadIt: "@operated | @after | fiz/fez … prótese/operação/cirurgia/troca | operei/operou/trocou/trocar/troquei/troca … joelho/quadril/anca | operação/cirurgia/artroplastia/prótese ao/à/do/da/de/na/no/total joelho/anca/quadril/no | pus/pôs/coloquei/colocou/botei … joelho/anca/prótese/quadril | joelho/quadril/anca operad*",
  hotOrRed: "quente/quentes/morno/ferver/fervendo/fogo/escaldar/ardendo/vermelho/vermelha/vermelhao/avermelhad*/encarnad*",
  puffed: "inchad*/inchaço/inchar/inchou",
  harmless: "banho/saco/verão/termas/sauna/pulso/cotovelo/ombro | costuma ficar",
  planned: "ainda não operei/marquei/fiz/fui",
  hotSwollen: "@hotOrRed … @puffed | @puffed … @hotOrRed",
  woundIs: "ferida/cicatriz/costura/pontos/agrafos/incisão/corte | curativo/pontos/agrafos/grampos/operatória",
  numbFoot: "não … sinto/sente/sentir … pé/pés/perna | pé/pés … dormente*/insensíve*/morto | não … mexer/mexo/mexe/levantar/levanto … pé/pés",
  wound: "@woundIs … deita/abriu/aberta/abertos/sangr*/cheira/infe*tad*/líquido/vaza*/escorr*/amarel* | abriu/abriram se a/os pontos/ferida | aguadilha/líquido … cheira | @woundIs … encarnad*/ferver | com/tem/deita/deitar/sai/sair/saindo/de/há/muito pus | @woundIs … rebent*/rompe*/soltar* | @woundIs … inflam*/cheir*/fed*/vaz*/secreção/abriu/aberta/abert*/abrir/matéria/amarel*/verde*/pingar/líquido/deitar/podre | @woundIs … com/deita/deitar/tem/sai/sair/soltando/solta pus | sai/sair/saindo/deita pus … @woundIs | cheiro/secreção/líquido … @woundIs | @woundIs … muito vermelh*/quente",
  hot: "quent*/arde*/ferve*/queima*/fogo",
  weeps: "com/de/sair/deitar/sai/tem pus | vaz*/cheir*/fed*/secreção/abriu/abert*/líquido/ping*/escorr*/podre/matéria/molhad*/soltar/soltando/deitar/infecion*/infet*/inflam*",
  staysNumb: "perna/pernas/pé/pés … ainda/continua/continuam/novo/outra … dormente*/adormecid*/fraca/fracas/insensíve*/mole/moles/morta/mortas | ainda/continua/continuo/tenho … dormente*/adormecid*/insensíve* … perna/pernas/pé/pés | não … sinto/sente … perna/pernas/pé/pés | @cant … mexer/mover … perna/pernas/pé | sem sentir/mexer … perna/pernas/pé",
  injection: "injeção/injecção/epidural/raquianestesia/raqui/anestesia/bloqueio/pica",
  notWornOff: "anestesia/epidural/raquianestesia/raqui/injeção/bloqueio … não … passou/passa/saiu/desapareceu/desaparece",
  shivering: `
    não paro/pára/deixo/deixa de tremer/tiritar | @cant … parar/deixar de tremer/tiritar | arrepios/calafrios … não param/passam | a tremer sem parar | tremendo sem parar | tremo/treme sem parar
    febre/temperatura muito alta/baixa/elevada | febre/temperatura altíssima/baixíssima | febre/temperatura … 40/41/34/35 | 40/41 … febre | calafrio*/arrepio*/tremores/tremuras … fort*/violent*/muito/sem/parar/suor | bater*/batendo/bate … dente/dentes/queixo | trem* … todo/toda/frio/parar | treme/tremo/tremer/tremendo … varas/vara verde/verdes`,
  feverish: "febre/febril",
  chilled: "tremer/tremo/treme/tremores/tremuras/tremendo/arrepios/calafrios/gelad*/congelad* | @cant … aquecer*",
  fever: "febre/arrepios/calafrios | temperatura … 38/39/40 | 38/39/40 1/2/3/4/5/6/7/8/9 | 38/39/40 graus | queimando/ardendo de/em/e | delir* … queimando/quente/ardendo | febre/febrão/ardendo/arder em/de/febre | calafrio*/arrepio*/tremores/tremuras | 38/39/40 de/graus febre | 38/39 e meio/tal | com 39 | febre … 38/39/40",
  worse: "pior*/agrav* | cada vez mais … dor*/inchad*/vermelh*/quente/forte | dor*/inchaço … aumenta*",
  badHip: "anca/quadril … horrível/terrível/insuportável/atroz/fortíssima | horrível/terrível/insuportável/atroz/fortíssima … anca/quadril",
  cantPee: "não urinei/urinou/urino/urina | @cant … urinar/mijar/xixi/chichi/fazer/bexiga | não … urino/urina/mijo/mija/faço/faz/fez/fiz … xixi/chichi/ontem/horas/desde | não … sai … gota/urina/xixi/chichi/pinga/nada | entupid*/travad*/trancad*/pres* … urina/xixi/chichi | bexiga … estour*/rebent*/cheia/dura/explod* | nem uma gota/pinga | urina/xixi/chichi … trancad*/trancou/pres*/não sai",
  cantGo: "@cant … ir … banheiro/casa | entupid*/trancad*/travad*",
  nothingComes: "não … sai/vem | sai/vem nada só | só … gotas/gotinhas/pingos",
  fullBladder: "bexiga/urina/urinar/xixi/chichi/mijar | barriga/ventre … inch*/dur*/cheia/dói/doi/estufad*",
  knee: "joelho",
  locks: "joelho … bloque*/travad*/travou/trava/prendeu/preso/cede/cedeu | bloqueado/travado/preso … joelho",
  cantMove: "@cant … dobrar/dobrá-lo/mexer/mexê-lo/esticar/endireitar",
  badKnee: "joelho … horrível/terrível/insuportável/atroz/deformado | horrível/terrível/insuportável/atroz … joelho",
  unsure: "não sei … 999/112/192/ambulância/urgências | devo/deveria … 999/112/192/ambulância",
};
const names = {
  ambulance: "é preciso uma ambulância", numbLeg: "uma perna que continua dormente ou fraca depois da injeção", numbFoot: "um pé ou uma perna que não se sente depois da operação", vomitBlood: "vómitos com sangue", shivering: "arrepios que não passam, ou uma temperatura muito alta ou muito baixa",
  notWoken: "alguém que não acorda", noBreath: "alguém que não respira", chest: "dor no peito", breath: "dificuldade em respirar", attack: "um AVC ou enfarte", throat: "lábios, língua ou garganta inchados",
  confusion: "confusão ou dificuldade em falar", faint: "um desmaio", colour: "pele ou lábios azuis, cinzentos ou pálidos", rash: "manchas que não desaparecem ao carregar",
  heart: "um coração muito acelerado", overdose: "uma sobredosagem", pouring: "uma hemorragia forte ou que não estanca", hipOut: "uma anca que talvez tenha saído do lugar", fall: "uma queda grave", die: "querer morrer", harm: "querer magoar-se",
  despair: "a sensação de não conseguir continuar", legAfterFall: "uma perna que não aguenta depois de uma queda", legTurned: "uma perna que de repente parece mais curta, torta ou virada", hipCantStand: "uma anca que de repente não aguenta o peso",
  wrong: "algo de grave", headOnThinners: "uma pancada na cabeça a tomar anticoagulantes", bleeding: "um sangramento que alguém tem de ver", coughingBlood: "tosse com sangue", clot: "um possível coágulo de sangue",
  leg: "uma perna inchada ou dorida", wound: "uma ferida que deita líquido ou abre", hotJoint: "uma articulação quente e inchada", chills: "febre com arrepios", fever: "febre depois de uma operação", newHipPain: "uma dor súbita e muito forte numa anca nova", suddenPain: "uma dor súbita e muito forte na anca",
  worse: "dor ou inchaço que piora depois da operação", cantPee: "não conseguir urinar", knee: "um joelho que bloqueia ou não aguenta", hurtInFall: "uma queda depois da operação", unsure: "não saber se deve ligar para o 999",
  legCantStand: "uma perna que de repente não aguenta o peso", // not read yet
  coldLeg: "uma perna ou um pé que de repente está frio, pálido ou dormente", // not read yet
};
const say = {
  start: "Falou de algo importante: {sign}. Se isso acontece agora,",
  999: "ligue para o 999.", "999 or A&E": "ligue para o 999 ou vá às urgências (A&E). Não vá a conduzir.",
  111: "ligue para o 111, de dia ou de noite. Se se sentir muito mal, ligue para o 999.", "111 or GP": "peça uma consulta urgente ao seu médico (GP) ou ligue para o 111. Se se sentir muito mal, ligue para o 999.",
  overdose: "ligue para o 999 ou vá às urgências (A&E). Não vá a conduzir. Se se sentir bem e só quiser um conselho, ligue para o 111.",
  suddenPain: "ligue para o 999 ou vá às urgências (A&E) se for uma anca nova. Se não, peça uma consulta urgente ao seu médico (GP) ou ligue para o 111.",
  end: "Pode voltar a esta página mais tarde. Fora do Reino Unido, ligue para o número de emergência local.", // written by an AI, checked by another one, no person has read it
  alone: "Escreveu sobre {sign}. Por favor, não fique sem ajuda. Se puder acontecer algo grave agora, ligue já para o 999. Também pode ligar para os Samaritans pelo 116 123, grátis, de dia e de noite, ou ligar para o 111 e escolher a opção de saúde mental (mental health).", // written by an AI, checked by another one, no person has read it
  legCantStand: "ligue para o 999 ou vá às urgências (A&E) se for uma anca nova. Se for um joelho, ligue para o 111.", // not read yet
};
// What people write as they speak, in Portugal and in Brazil.
const short = [["to(?= )", "estou"], ["ta", "está"], ["tao", "estão"], ["tava", "estava"], ["pra", "para"], ["n(?= )|nao|num(?= (?:consigo|consegue|para|sinto|sente))", "não"], ["vc", "você"], ["c(?= )", "com"], ["mt|mto", "muito"], ["q(?= )", "que"], ["tou", "estou"], ["botar|por(?= peso)", "pôr"]];
export default { words, short, names, say };
