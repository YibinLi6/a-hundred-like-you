// What the guide says in Portuguese. See en.js.

const JOINT = {
  knee: { inside: "no joelho", because: "do joelho", same: "ao mesmo joelho" },
  hip: { inside: "na anca", because: "da anca", same: "à mesma anca" },
};

const COULD = {
  kneel: () => "conseguiam ajoelhar-se e voltar a levantar-se",
  pain: ({ inside }) => `não tinham dor ${inside}, ou só muito ligeira`,
  sudden: ({ inside }) => `tinham dores súbitas e fortes ${inside} no máximo um ou dois dias em quatro semanas`,
  night: ({ inside }) => `tinham dores ${inside} na cama no máximo uma ou duas noites em quatro semanas`,
  wash: ({ inside }) => `conseguiam lavar-se e secar-se com pouco ou nenhum incómodo ${inside}`,
  transport: ({ inside }) => `conseguiam entrar e sair de um carro ou usar transportes públicos com pouco ou nenhum incómodo ${inside}`,
  walk: () => "conseguiam andar mais de um quarto de hora antes de a dor ficar forte",
  stand: ({ inside }) => `conseguiam levantar-se da cadeira depois de comer com pouca ou nenhuma dor ${inside}`,
  limp: ({ because }) => `não coxeavam por causa ${because}, ou só às vezes ou só no início`,
  work: () => "conseguiam fazer o seu trabalho habitual e as tarefas de casa com pouca ou nenhuma dor a atrapalhar",
  giveway: () => "nunca, ou só de vez em quando, sentiam que o joelho podia falhar",
  socks: () => "conseguiam calçar meias ou collants sem ajuda",
  shop: () => "conseguiam fazer as compras da casa sem ajuda",
  stairs: ({ inside }) => `conseguiam ${inside === JOINT.knee.inside ? "descer" : "subir"} um lance de escadas`,
  better: ({ inside }) => `disseram que os seus problemas ${inside} estavam muito melhores do que antes`,
  result: () => "disseram que o resultado era bom, muito bom ou excelente",
  again: ({ same }) => `tinham feito outra operação ${same}`,
  readmitted: () => "tinham voltado ao hospital depois da operação",
  wound: () => "disseram ter tido problemas com a ferida",
  urine: () => "disseram ter tido problemas urinários",
  bleeding: () => "disseram ter tido hemorragias",
  allergy: () => "disseram ter tido uma alergia ou reação a um medicamento",
};

export default {
  could: ({ id, joint }) => COULD[id.slice(joint.length + 1)]?.(JOINT[joint]),
  when: ({ kind, joint }) => `${kind === "worry" ? "segundo contaram " : ""}cerca de seis meses depois de uma prótese ${JOINT[joint].because}`,

  likeYou: (n, could, when) => `Em 100 pessoas que começaram numa situação como a sua, ${n} ${could}, ${when}.`,
  everyone: (n, could, when) => `Em 100 pessoas, ${n} ${could}, ${when}.`,
  there: (n, place, could, when) => `Em 100 pessoas operadas em ${place}, ${n} ${could}, ${when}.`,
  england: (n) => `Em toda a Inglaterra foram ${n} em 100.`,
  inEngland: (n, could) => `Em toda a Inglaterra, em 100 pessoas, ${n} ${could}.`,
  compared: (n, could, all) => `Em 100 pessoas que começaram numa situação como a sua, ${n} ${could}. Entre todas as pessoas foram ${all} em 100.`,

  notAForecast: "Foi assim com outras pessoas, e não diz o que lhe vai acontecer.",
  tooFew: "Muito poucas pessoas começaram numa situação como a sua para se dizer algo fiável, por isso este número é o de todas as pessoas.",
  tooFewThere: (place) => `Muito poucas pessoas operadas em ${place} responderam a isto para se dizer algo fiável.`,
  notUsed: (place) => `As respostas das pessoas operadas em ${place} não são usadas para isto, porque algo correu mal quando foram registadas.`,
  unreadable: "Neste momento não é possível ler os números desse hospital. Tente de novo daqui a pouco.",
  noneReadable: "Neste momento não é possível ler nenhum número. Tente de novo daqui a pouco.",

  helpNow: "Se alguém está em perigo agora, ligue para o 999 (fora do Reino Unido, para o seu número de emergência), ou para o 111 se não tiver a certeza. Se precisa de falar com alguém, ligue para os Samaritans, 116 123, grátis, dia e noite.",
  whatThisIs: "Esta página mostra como correu com pessoas em Inglaterra que receberam uma anca ou um joelho novo. Diga-me o que quer voltar a conseguir fazer, e veja quantas em 100 pessoas em situação parecida o conseguiam.",
  whereFrom: "Em Inglaterra, o NHS fez as mesmas perguntas antes da primeira prótese da anca ou do joelho e cerca de seis meses depois. O NHS England publica as respostas sem nomes, e esta página conta-as: operações de abril de 2022 a março de 2025.",
  whoseIsIt: "Esta é uma página independente: não é gerida pelo NHS, e nenhum hospital a verificou. Conta as respostas que os doentes deram ao NHS.",
  whoAmI: "Sou uma IA, não uma pessoa nem um médico. Posso mostrar-lhe como correu com outras pessoas e ajudar a escrever as perguntas para o seu cirurgião.",
  whoSees: "O que toca fica nesta página. O que escreve vai para a IA que lhe responde, e pergunto-lhe antes de enviar alguma coisa para outro site.",
  nobodyCounted: "Ninguém contou isso aqui. O seu cirurgião pode dizer-lhe qual é o risco para alguém com a sua saúde.",
  notOurs: "Isso decide-se entre si e o seu cirurgião. Esta página só mostra como correu com outras pessoas.",

  and: "e",
  or: "ou",
  heard: (words) => `Ouvi ${words}.`,
  heardBut: (words, others) => `Ouvi ${words}, mas ninguém foi questionado sobre ${others}.`,
  nobodyAsked: (others) => `Ninguém foi questionado sobre ${others}.`,
  notAsked: "Ninguém foi questionado sobre isso.",
  closest: (question, could) => `A pergunta mais próxima: quantas pessoas ${could}?`,
  whichJoint: "É o joelho ou a anca?",
  choice: "Ser operado ou não decide-se entre si e o seu cirurgião.",
  keep: () => 'Toque em "Keep" no que estiver certo.',
  nothingHeard: "Não encontrei aí nada para contar: o que gostaria de voltar a conseguir fazer? Se alguém precisa de ajuda agora mesmo, ligue para o 999, ou para o 111 se não tiver a certeza.",
  thereAlready: "Isso já está na página.",
  tapFirst: "Responda primeiro às perguntas sobre si na página, tocando nas respostas. Eu nunca vejo o que toca.",
  sheetReady: "A sua folha está na página. Leia-a, mude o que quiser e imprima-a.",

  askGoal: "O que poderia tornar isto mais ou menos provável no meu caso?",
  askHospital: "Como correu isto com as pessoas como eu que operaram aqui?",
  askNever: (quote) => `Eu disse: ${quote}. É realista para mim, e quando?`,
};
