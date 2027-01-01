// What the guide says in Portuguese. See en.js.

const JOINT = {
  knee: { the: "o joelho", inside: "no joelho", because: "do joelho", same: "ao mesmo joelho" },
  hip: { the: "a anca", inside: "na anca", because: "da anca", same: "à mesma anca" },
};

const COULD = {
  kneel: () => "conseguiam ajoelhar-se e voltar a levantar-se com pouca ou nenhuma dificuldade",
  pain: ({ inside }) => `não tinham dor ${inside}, ou só muito ligeira`,
  sudden: ({ inside }) => `não tinham dores súbitas e agudas ${inside}, ou só um ou dois dias em quatro semanas`,
  night: ({ inside }) => `não tinham dores ${inside} à noite na cama, ou só uma ou duas noites em quatro semanas`,
  wash: ({ because }) => `conseguiam lavar-se e secar-se com muito pouca ou nenhuma dificuldade por causa ${because}`,
  transport: ({ because }) => `conseguiam entrar e sair de um carro ou usar transportes públicos com muito pouca ou nenhuma dificuldade por causa ${because}`,
  walk: () => "conseguiam andar mais de um quarto de hora sem dor forte",
  stand: ({ inside }) => `conseguiam, depois de comer, levantar-se da cadeira com pouca ou nenhuma dor ${inside}`,
  limp: ({ because }) => `não coxeavam por causa ${because}, ou só de vez em quando`,
  work: () => "conseguiam fazer o seu trabalho habitual e as tarefas de casa com pouca ou nenhuma dor a atrapalhar",
  giveway: () => "não sentiam que o joelho podia ceder, ou só de vez em quando",
  socks: () => "conseguiam calçar sozinhas as meias ou os collants com pouca ou nenhuma dificuldade", // not read yet
  shop: () => "conseguiam fazer sozinhas as compras da casa com pouca ou nenhuma dificuldade",
  stairs: ({ inside }) => `conseguiam ${inside === JOINT.knee.inside ? "descer" : "subir"} um lanço de escadas com pouca ou nenhuma dificuldade`,
  better: ({ the }) => `disseram que ${the} estava muito melhor do que antes`,
  result: () => "disseram que o resultado era bom, muito bom ou excelente",
  again: ({ same }) => `já tinham sido operadas outra vez ${same}`,
  readmitted: () => "tinham voltado a ser internadas depois da operação",
  wound: () => "disseram ter tido problemas com a ferida",
  urine: () => "disseram ter tido problemas urinários",
  bleeding: () => "disseram ter tido hemorragias",
  allergy: () => "disseram ter tido uma alergia ou reação a um medicamento",
};

// What became of the others: first those who came close. After a worry it is everybody else.
const HARDER = ["outras {n} conseguiam, mas com mais dificuldade", "{n} não conseguiam"];
const NOT_SO = ["com {n} isso não aconteceu"];
const NOT_SAID = ["{n} não disseram isso"];
const OTHERS = {
  kneel: HARDER, shop: HARDER, socks: HARDER, stairs: HARDER, wash: HARDER, transport: HARDER,
  pain: ["outras {n} tinham uma dor ligeira", "{n} tinham uma dor moderada ou forte"],
  night: ["{n} tinham-nas algumas noites", "{n} tinham-nas na maioria das noites ou todas as noites"],
  sudden: ["{n} tinham-nas alguns dias", "{n} tinham-nas na maioria dos dias ou todos os dias"],
  walk: ["outras {n} conseguiam andar 5 a 15 minutos", "{n} só conseguiam andar dentro de casa, ou não conseguiam andar"],
  stand: ["outras {n} conseguiam, mas com dor moderada", "{n} tinham dores muito fortes"],
  limp: ["{n} coxeavam muitas vezes", "{n} coxeavam a maior parte do tempo ou sempre"],
  work: ["para {n}, a dor atrapalhava moderadamente", "para {n}, atrapalhava muito ou por completo"],
  giveway: ["{n} sentiam-no muitas vezes", "{n} sentiam-no a maior parte do tempo ou sempre"],
  better: ["outras {n} disseram que estava um pouco melhor", "{n} disseram que estava igual ou pior"],
  wound: NOT_SAID, urine: NOT_SAID, bleeding: NOT_SAID, allergy: NOT_SAID,
  result: ["{n} disseram que era razoável", "{n} disseram que era fraco"],
};

// How the age mattered, where it did.
const BY_AGE = { young: ", e abaixo dos 60 anos este número era um pouco mais baixo", old: ", e a partir dos 80 anos este número era um pouco mais baixo", each: ", e esta página pode contar este número para cada idade", none: "" };

export default {
  label: { knee: "Prótese do joelho", hip: "Prótese da anca" },
  could: ({ id, joint }) => COULD[id.slice(joint.length + 1)]?.(JOINT[joint]),
  when: ({ kind, joint }) => `${kind === "worry" ? "segundo contaram " : ""}cerca de seis meses depois de uma prótese ${JOINT[joint].because}${joint === "hip" ? " (quadril)" : ""}`, // not read yet
  others: ({ id, joint }) => OTHERS[id.slice(joint.length + 1)] ?? NOT_SO,

  likeYou: (n, could, when) => `${n} em cada 100 pessoas que antes da operação estavam numa situação como a sua ${could}, ${when}.`, // not read yet
  everyone: (n, could, when) => `Em 100 pessoas, ${n} ${could}, ${when}.`,
  there: (n, place, could, when) => `Em 100 pessoas operadas em ${place}, ${n} ${could}, ${when}.`,
  inEngland: (n, could) => `Em toda a Inglaterra, em 100 pessoas, ${n} ${could}.`,
  compared: (n, could, all) => `${n} em cada 100 pessoas que antes da operação estavam numa situação como a sua ${could}. Entre todas as pessoas, o número foi ${all} em 100.`, // not read yet

  between: [", ", ", e ", "."],
  thanBefore: ["para {n} em 100 foi melhor do que antes da operação", "para {n} foi igual", "para {n} foi pior", "para {n} em 100 foi como antes da operação", "para ninguém foi pior"],
  worseFirst: (joint) => [`disseram que os seus problemas ${JOINT[joint].inside} estavam iguais ou piores do que antes`, "{n} disseram que estavam muito melhores"],

  within: (usual, low, high) => `Um número assim pode dever-se só ao acaso: ${usual}, e, só por acaso, a maioria dos hospitais com este número de respostas ficaria entre ${low} e ${high}.`, // not read yet
  outside: (usual, low, high) => `O acaso, por si só, raramente dá um número tão afastado: ${usual}, e, só por acaso, a maioria dos hospitais com este número de respostas ficaria entre ${low} e ${high}, mas não todos.`, // not read yet
  far: (usual, low, high) => `O acaso sozinho mal explica a diferença: ${usual}, e, só por acaso, a maioria dos hospitais com este número de respostas ficaria entre ${low} e ${high}.`, // not read yet
  usual: (n, alike) => `${alike ? "para pessoas que antes da operação estavam nas mesmas condições, o habitual seria" : "em toda a Inglaterra o habitual é"} ${n} em 100`, // not read yet
  form: (usual) => `${usual}, mas a diferença pode vir do formulário: muitos deste hospital parecem ter sido recolhidos de outra forma.`,
  noUsual: "Esta página não pode dizer o que seria habitual ali, por isso o número sozinho diz pouco.",
  everybodyThere: "Esse número junta todas as pessoas que responderam lá. Nenhum site de hospital o mostra só para uma parte delas, porque isso poderia identificar alguém.",

  topics: { now: "como era antes da operação", disability: "ter ou não uma deficiência", conditions: "outras doenças", sex: "ser mulher ou homem", long: "há quanto tempo tinham o problema", anxious: "sentir ansiedade ou desânimo" },
  sameAnswers: (n, topics) => `São ${n} pessoas que deram as mesmas respostas sobre isto: ${topics}.`,
  everybody: (n, joint) => `São todas as pessoas com ${{ knee: "um joelho novo", hip: "uma anca nova" }[joint]} que responderam a esta pergunta: ${n}.`,
  ages: ({ joint, byAge }) => `A maioria de quem recebeu ${{ knee: "um joelho novo", hip: "uma anca nova" }[joint]} tinha entre 60 e 79 anos${BY_AGE[byAge]}.`,

  wentWrong: ({ when, joint, wound, urine, allergy, bleeding, readmitted, again }) =>
    `${when}, ${wound} em 100 pessoas disseram ter tido problemas com a ferida, ${urine} problemas urinários, ${allergy} uma reação a um medicamento e ${bleeding} hemorragias; ${readmitted} tinham voltado ao hospital e ${again} tinham feito outra operação ${JOINT[joint].same}.`,
  withHips: (figures) => `Com uma anca nova foram ${figures}, e aqui ninguém contou quantas morreram.`,
  notCounted: "Aqui ninguém contou quantas morreram, nem como correu com quem não respondeu.",

  notAForecast: "Foi isto que aconteceu a outras pessoas, e não diz o que lhe vai acontecer.",
  tooFew: "Foram muito poucas as pessoas que antes da operação estavam numa situação como a sua para se dizer algo fiável, por isso este número é o de todas as pessoas.", // not read yet
  tooFewThere: (place) => `Muito poucas pessoas operadas em ${place} responderam a isto para se dizer algo fiável.`,
  notUsed: (place) => `As respostas das pessoas operadas em ${place} não são usadas para isto, porque algo correu mal quando foram registadas.`,
  unreadable: "Neste momento não é possível ler os números desse hospital. Tente de novo daqui a pouco.",
  noneReadable: "Neste momento não é possível ler nenhum número. Tente de novo daqui a pouco.",
  missing: (regions) => `Isto é sem contar ${regions}: neste momento não é possível usar os números de lá.`,
  notSent: (site) => `Não foi enviado nada, por isso não sei o que esse site diria. Pode voltar a perguntar-me ou abrir a página dele: ${site}.`,
  noAnswer: (site) => `Esse site não respondeu, por isso não sei o que diria. Tente de novo daqui a pouco ou abra a página dele: ${site}.`,
  tooMuch: (site) => `${/^O /.test(site) ? "" : "O site "}${site} pediu mais à inteligência artificial do que se justifica para uma só pergunta, por isso interrompi o pedido. Pode abrir a página diretamente.`, // not read yet
  noHospital: "Não escolheu nenhum hospital, por isso não se perguntou a ninguém. Volte a perguntar-me quando quiser escolher um.",
  takeToo: "Então leve também esta ficha.",
  notNeeded: "Então não precisa dessa ficha.",

  desks: { evidence: "O balcão dos estudos", recovery: "O balcão da recuperação", hospital: (place) => `O balcão de ${place}` },
  says: (site) => `${site} diz:`,
  othersSay: (site) => `${site}, um site que não é nosso, diz:`,
  nothingThere: (site) => `${site} não tem nada sobre isto.`,
  mayKnow: "Talvez o seu cirurgião ou fisioterapeuta saiba.", // not read yet

  whenIsIt: "Em que mês é a operação?",
  whichMonth: "A que mês se refere?",
  byThen: (planned, then) => `Depois de uma operação em ${planned}, só a partir de ${then} se pode experimentar ajoelhar.`,
  askSowClock: "O Sow Clock, um site de outra equipa, tem uma lista do que se pode semear em cada altura, e só é enviado para lá o pedido dessa lista. Quer que o consulte?",
  isAskingSowClock: "Estou a consultar o Sow Clock.",
  sown: (month, isBefore, plants) => `Para ${month}, ${isBefore ? "antes" : "depois"} da última geada, a lista do Sow Clock indica o seguinte, com os dias até à primeira colheita: ${plants.join(", ")}.`,
  plant: (name, from, to) => `${name} (${from} a ${to})`,
  plants: { "bush-bean": "feijão", sunflower: "girassóis", basil: "manjericão", zucchini: "curgetes", cucumber: "pepinos", pumpkin: "abóboras", "sweet-corn": "milho-doce", pea: "ervilhas", carrot: "cenouras", lettuce: "alface", radish: "rabanetes", spinach: "espinafres", kale: "couve-frisada" },

  whomToCall: "Dor no peito, falta de ar ou uma queda grave: ligue para o 999. Qualquer outra coisa que não possa esperar: ligue para o 111.", // written by an AI, checked by another one, no person has read it
  whatThisIs: "Esta página mostra como correu com pessoas em Inglaterra que receberam uma anca ou um joelho novo. Diga-me o que quer voltar a conseguir fazer e veja, em 100 pessoas que antes da operação estavam numa situação como a sua, quantas conseguiam depois.", // not read yet
  whereFrom: "Em Inglaterra, o NHS fez as mesmas perguntas antes da primeira prótese da anca ou do joelho e cerca de seis meses depois. O NHS England publica as respostas sem nomes, e esta página conta-as: operações de abril de 2022 a março de 2025.",
  whoseIsIt: "Isto não é o NHS: é uma página independente, e nenhum hospital a gere nem a verificou. Conta as respostas que os doentes deram ao NHS e não vende nada.",
  whoAmI: "Sou um programa de computador, uma IA, não uma pessoa nem um médico. Posso mostrar-lhe como correu com outras pessoas e ajudar a escrever as perguntas para o seu cirurgião.",
  whoSees: "Quando a IA está ligada, lê o que escreve e os objetivos da sua lista. As suas respostas sobre si nunca saem desta página, e pergunto-lhe antes de enviar alguma coisa para outro site.",
  aboutDesks: "Cada balcão é um pequeno site nosso que fala pelas pessoas operadas num hospital. Quando vê um objetivo, contam todos em conjunto.",
  whoRuns: (all) => `Ainda nenhum hospital gere o seu. Fomos nós que os fizemos${all ? `, os ${all},` : " todos"} a partir de uma lista pública, por isso sabemos o que está em cada tabela. Quando os hospitais gerirem o seu, ninguém poderá ler uma única dessas tabelas, nem nós.`,
  neverCounts: "Uma IA pode inventar coisas, por isso aqui encontra as palavras e nunca conta: é a própria página que conta as respostas que as pessoas deram.", // not read yet
  crossesOut: "A página procura os números que uma IA inventa, e risca-os.", // not read yet
  withoutAi: "Pode desligar a IA e continuar a tocar nos botões: a página conta da mesma forma.", // not read yet
  hidesTables: "O site de cada hospital esconde a sua tabela sob números aleatórios, e só se consegue ler a soma de uma região inteira.", // not read yet
  whatAgentsAre: "Um agente é uma IA com uma só tarefa: aqui um encontra os seus objetivos, outro está atento a emergências, outro escreve perguntas para o seu cirurgião, e eu, o guia, pergunto aos agentes de outros sites.", // not read yet
  othersCanAsk: "O agente de outro site também nos pode perguntar: dê-lhe o nosso endereço, e o nosso agente responde lá, no navegador de quem o visita. Na nossa primeira página, \"How to ask us\" explica como.", // not read yet
  codeIsOpen: "Tudo isto é aberto: \"Source code\", no fundo da nossa primeira página, leva ao código, e qualquer pessoa pode usá-lo com a licença Apache.", // not read yet
  assistants: "Um assistente de IA que saiba usar servidores MCP também nos pode perguntar, e o nosso código-fonte explica como. Funcionou com duas IA, mas ainda ninguém o experimentou com o ChatGPT ou o Claude.", // not read yet
  whoToTalkTo: "O seu médico de família e o seu hospital estão lá para isso: pergunte no hospital a quem ligar se alguma coisa o preocupar. Se não souber se pode esperar, ligue para o 111.", // not read yet
  howToJoin: "Um hospital conta as respostas dos seus doentes com o nosso kit e publica um pequeno site próprio. Na nossa primeira página, \"Run a desk of your own\" mostra como.", // not read yet
  areReal: "Os hospitais são reais, e os números vêm do que os doentes disseram ao NHS. Fomos nós que fizemos os pequenos sites dos hospitais, e nenhum hospital gere ainda o seu.", // not read yet
  checkIt: "Pode verificá-lo por si: em \"Check our work\", na nossa primeira página, volte a contar um número ou faça um hospital mentir.", // not read yet
  falseTable: "Quando um hospital dá uma tabela falsa, a página deixa de fora a sua região se esta não bater certo com as outras. Uma mentira mais pequena ainda passa.", // not read yet
  sheetToSend: "A sua folha está na página. Leia-a, mude o que quiser e depois copie ou partilhe o texto.", // not read yet
  changeAnswers: "Junto ao número, toque nas palavras que não estão certas, e a página volta a contar. Para voltar um passo atrás, use o botão de retroceder do seu navegador.", // not read yet
  howToStartAgain: "Toque em \"A Hundred Like You\" no topo e depois em \"Start again\". Isso apaga tudo o que disse e tocou.", // not read yet
  howToListen: "Toque em \"Read this aloud\" por baixo do número. A leitura é em inglês.", // not read yet
  howToEnlarge: "No telemóvel, afaste dois dedos sobre a página; no computador, mantenha premida a tecla Ctrl ou Cmd e prima a tecla mais.", // not read yet
  anyLanguage: "Escreva na sua língua, e eu respondo nela. Em espanhol e em chinês, muda também a página inteira, e em português as frases mais importantes aparecem por baixo das inglesas.", // not read yet
  oneMoreGoal: "Diga-me o que mais quer voltar a fazer, e eu junto-o à sua lista.", // not read yet
  thePicture: "O desenho mostra cem pessoas, e as que estão a cores são as que o número conta. As que o faziam com mais dificuldade estão numa luz mais pálida, e as outras, na sombra.", // not read yet
  howAgentsTalk: "Pergunte-me o que ajuda depois da operação e veja: escrevo ao agente de outro site que sabe mais, e cada palavra aparece aqui antes de sair. A resposta volta com a sua fonte.", // not read yet
  whyAHundred: "Cem pessoas são mais fáceis de imaginar do que uma percentagem, por isso a página mostra quantas delas conseguiam.", // not read yet
  leaveOneOut: "Volte atrás com o botão de retroceder do seu navegador até ver a sua lista e toque em \"Not this\" ao lado do objetivo.", // not read yet
  anyDevice: "Esta página funciona no navegador do telemóvel, do tablet ou do computador, e não há nada para instalar.", // not read yet
  otherSites: (all) => `Há um pequeno site para cada ${all ? `um dos ${all} hospitais` : "hospital"}, um sobre os estudos e um sobre a recuperação, todos feitos por nós. Se disser que sim, também posso perguntar a três sites de outras equipas: ao CiteGuard sobre estudos, ao Endpoint Primer sobre as palavras da investigação e ao Sow Clock sobre sementeiras.`, // not read yet
  noCookies: "Aqui não há contas nem cookies, e não contamos a sua visita.", // not read yet
  slow: "Guiei-me por palavras-chave, porque a IA está lenta neste momento.",
  noAi: "Sem IA, procurei as palavras que conheço.",
  needsAi: "Sem uma IA não consigo responder a isso.",
  askLater: "Volte a perguntar-me mais tarde, por favor.",
  setOneUp: "Pode configurar uma ou continuar a tocar nos botões.",
  inEnglish: "Isto está em inglês. Sem uma IA não consigo traduzi-lo.",
  byWords: "Procurei palavras-chave no que escreveu.",
  check: "Verifique, por favor.",
  leaveOut: "Retire o que não estiver certo e continue.",
  nothingNew: "Procurei palavras-chave no que escreveu e não encontrei nada de novo.",
  noGoal: "Não encontrei nenhum objetivo nisso. Toque no que é importante para si ou diga-o por outras palavras.",
  otherFigure: "Daqui ninguém pode dizer como foi calculado o outro número.",
  onlyThen: "Depois da operação só se perguntou uma vez, por volta dos seis meses, por isso esta página não pode dizer como é mais cedo ou mais tarde.",
  whateverHealth: "Estes números não dizem como corre com uma doença ou com outra. O seu cirurgião pode dizer-lhe mais sobre alguém com a sua saúde.",
  ownWords: "São as respostas das próprias pessoas, não o que um médico viu, e a ninguém se perguntou porquê.",
  abroad: "Aqui só se contam operações que o NHS em Inglaterra pagou, por isso esta página não pode dizer como é noutro país.",
  partial: "Os registos não dizem que próteses do joelho eram parciais, por isso aqui ninguém as pode contar. O seu cirurgião sabe de qual se trata.",
  both: "Esta página conta operações, por isso quem fez duas pode aparecer duas vezes. Os registos não dizem quem é.",
  otherJoint: "A ninguém se perguntou se outra articulação também dói. Os números são da articulação operada.",
  redone: "Aqui só se contam as primeiras operações, por isso esta página não pode dizer como corre quando uma prótese é trocada outra vez.",
  paid: "Aqui só se contam operações que o NHS pagou, onde quer que tenham sido feitas.",
  waiting: "Todas as pessoas contadas aqui foram operadas, por isso esta página não pode dizer o que acontece se se esperar.",
  whoAnswered: "Cerca de uma em cada quatro pessoas contou ao NHS como correu; aqui só se contam essas pessoas, e ninguém sabe como estão as outras.", // not read yet
  ifTheyDidWorse: (worse, everyone) => `Se lhes tivesse corrido pior na mesma medida que a quem precisou de ajuda com o formulário, seriam ${worse} em 100 entre todas as pessoas, e não ${everyone}.`,
  howSure: "Nesta página, a parte com o título \"How sure is this?\" explica melhor o que isto quer dizer.",
  itsRange: "O intervalo à volta deste número, e como o calculámos, está nesta página, na parte com o título \"How sure is this?\".", // not read yet
  nobodyCounted: "Ninguém contou isso aqui. O seu cirurgião pode dizer-lhe qual é o risco para alguém com a sua saúde.",
  sorry: "Lamento muito.",
  lasts: "Ninguém foi questionado sobre quanto tempo dura uma prótese. O seu cirurgião pode dizer-lhe o que se sabe.",
  notOurs: "Isso decide-se entre si e o seu cirurgião. Esta página só mostra como correu com outras pessoas.",
  noRanking: "Esta página não sabe nada sobre cirurgiões em particular e não classifica hospitais. Diga-me qual é o seu hospital e posso perguntar como correu às pessoas operadas lá.",
  noCoward: "Pensar bem antes de uma operação não é cobardia. Não posso dizer quem tem razão, mas posso mostrar-lhe como correu com outras pessoas ou ajudar a anotar o que perguntar ao cirurgião.",
  afraid: "Não é vergonha nenhuma ter medo de uma operação. Posso mostrar-lhe como correu com outras pessoas ou ajudar a anotar o que perguntar ao cirurgião.",

  onTheCards: "Cada ficha diz quantas pessoas foram estudadas e o que deve ter em conta.",
  askCiteGuard: "O CiteGuard, um site de outra equipa, pode verificar se um estudo foi retirado, e só são enviados para lá os números dos estudos. Quer que o consulte?",
  isLooking: "O CiteGuard está a verificar.",
  notWithdrawn: (n, name) => (n === 1 ? `Este estudo não foi retirado: ${name}.` : `Nenhum destes ${n} estudos foi retirado.`),
  withdrawn: (name) => `Este estudo foi retirado: ${name}. Não confie nele.`,
  lookedOn: (day) => `O CiteGuard, um site de outra equipa, fez a verificação no dia ${day}.`,
  citesWithdrawn: (name) => `Um estudo (${name}) cita um trabalho que foi retirado, mas isso, por si só, não quer dizer que um estudo esteja errado.`, // not read yet
  halfLooked: "Nem sempre conseguiu consultar os dois registos de investigação.",
  noWordOn: (n) => (n === 1 ? "Não deu resposta quanto a mais um estudo, e isso não diz nada sobre ele." : `Não deu resposta quanto a mais ${n} estudos, e isso não diz nada sobre eles.`),
  noCiteGuard: "O CiteGuard não está acessível neste momento, e isso não diz nada sobre os estudos.",

  and: "e",
  or: "ou",
  heard: (words) => `Ouvi ${words}.`,
  heardBut: (words, others) => `Ouvi ${words}, mas ninguém foi questionado sobre ${others}.`,
  nobodyAsked: (others) => `Ninguém foi questionado sobre ${others}.`,
  notAsked: "Ninguém foi questionado sobre isso.",
  onlyThere: { kneel: "se conseguiam ajoelhar-se", giveway: "se sentiam que o joelho podia ceder", sudden: "se tinham dores súbitas e agudas", socks: "se conseguiam calçar sozinhas as meias ou os collants" }, // not read yet
  notWith: (joint, topics) => `Às pessoas com ${{ knee: "um joelho novo", hip: "uma anca nova" }[joint]} não se perguntou ${topics}.`,
  whatElse: "O que mais é importante para si?",
  closest: (question, could) => `A pergunta mais próxima: quantas pessoas ${could}?`,
  whichJoint: "É o joelho ou a anca?",
  choice: "Ser operado ou não decide-se entre si e o seu cirurgião.",
  ifRight: "Se estiver certo, continue.",
  onePerson: "Só consigo responder sobre uma pessoa de cada vez.", // not read yet
  forAnother: "Para outra pessoa, comece de novo e escreva só sobre ela.", // not read yet
  nothingHeard: "Não encontrei aí nada para contar: o que gostaria de voltar a conseguir fazer?",
  ifHelpIsNeeded: "Se alguém precisa de ajuda agora mesmo, ligue para o 999. Qualquer outra coisa que não possa esperar: ligue para o 111.", // not read yet
  thereAlready: "Isso já está na página.",
  ofEveryone: "Isto vale para todas as pessoas.",
  thenLikeYou: "Para ver como correu com pessoas que antes da operação estavam numa situação como a sua, responda às perguntas sobre si na página, tocando nas respostas.", // not read yet
  tapFirst: "Responda primeiro às perguntas sobre si na página, tocando nas respostas. Essas respostas nunca saem desta página.",
  sheetReady: "A sua folha está na página. Leia-a, mude o que quiser e imprima-a.",
  whatAgain: "O que gostaria de voltar a conseguir fazer?",
  whatNext: "Pode ver outro objetivo, perguntar-me o que ajuda ou como correu no seu hospital, ou pedir uma folha para a sua consulta.",

  askGoal: "O que poderia tornar isto mais ou menos provável no meu caso?",
  askHospital: "Como correu isto com as pessoas como eu que operaram aqui?",
  askNever: (quote) => `Eu disse: ${quote}. É realista para mim, e quando?`,
};
