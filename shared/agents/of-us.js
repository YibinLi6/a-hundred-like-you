// Whether a sentence speaks of us: of this page, its agents, its figures or those who made it. "What have you tested?" is
// for no desk, and "Who checks the wound?" is for one. Nobody can list all that people ask about a page, so this goes by
// kinds of words, a line for each of ten languages:
//
//   only     what nobody says of a knee, a ward or a leaflet: an agent, a server, the code, what I type. It weighs 2
//   onScreen what a page is made of: cards, figures, the site itself. With a deed it weighs 2
//   shared   what hospitals have, too: a model, a program, a club, a video. With a deed it weighs 1
//   deed     what is done to such things, or what they turn out to be: tested, paid for, written, real
//   your     before one of these things it weighs 1 more
//   you      with a deed it weighs 1, and only where no card of ours has a topic: "Do you check the wound?" means a ward
//   their    words for the one who asks, or for somebody close to them
//   aside    what is taken out first: "can you check …" asks for something, and "my question" is on the page
//
// One sign is enough as long as the sentence names nothing that a card tells of. A blood test, a check-up and a free bus
// pass are care words, so next to such a topic it takes two: "Was the card on sleep checked?" And it takes three where
// somebody speaks of themselves, too: "Can the AI see whether my wound is red?" is for a desk. A patient's question that
// no longer gets there does more harm than a question about us that does.

import { languagesOf } from "./language.js";
import { plain } from "./phrases.js";
import { topicsIn } from "./topics.js";

// What has the same name everywhere
const NAMES =
  /\b(?:cloudflare|neuro san\w*|sow clock|rayo|github|open source|gemma|chatgpt|gpt|llms?|claude|gemini|chat ?bots?|bots?|software|hackathon|hackers?|cookies|api)\b/;

// "KI" is German for AI, and "ki" in Punjabi and Urdu asks or says "of": alone it counts only as it is written in German.
const IN_CAPITALS = /\bKI\b/;

const WORDS = {
  en: {
    only: "(?<!\\bj )ai|agents?|servers?|browsers?|codes?|algorithms?|prompts?|cryptograph\\w*|encrypt\\w*|spreadsheets?|demo|a recording|i type(?! (?:1|2|one|two))|sheet writer|goal finder|(?:other|another|those|these) (?:web ?)?sites?|(?:evidence|recovery|hospital) desks?",
    onScreen:
      "web ?sites?|web ?pages?|pages?|(?<!(?:operation|surgical|wound|injection|surgery|building|construction) )sites?|apps?|cards?|figures?|numbers|statistics|stats|data|tables|messages|answers|versions?",
    shared: "models?|program(?:me)?s?|projects?|clubs?|contests?|competitions?|videos?|films?|sources?|listener|guide",
    deed: "test|tests|tested|testing|check|checks|checked|verif\\w+|review(?:s|ed)?|audit\\w*|approv\\w+|writes?|wrote|written|made|buil[dt]\\w*|develop(?:s|ed)?|design(?:s|ed)?|programmed|(?:who|you|it|they|this|team) (?:\\w+ )?(?:runs?|ran)|pays?|paid|paying|fund(?:s|ed|ing)?|host(?:s|ed|ing)?|stor(?:e|es|ed|ing)|(?:keeps?|kept)(?! \\w+ing)|sav(?:e|es|ed)|delet\\w+|sends?|sent|shar(?:e|es|ed|ing)|hid(?:e|es|den|ing)|updat\\w+|com(?:e|es|ing) from|came from|talks?|talking|real|fake|invented|(?:get|got|getting) wrong|got \\w+ wrong|mistakes?|bugs?|trained|tun(?:e|ed|ing)|looks? after|maintain\\w*|collect(?:s|ed)?|cleaned|cop(?:y|ied)|trust",
    your: "your",
    you: "you|team|developers?|makers|authors?",
    their: "i|im|ive|ill|id|me|my|mine|he|she|his|her|mum|mom|dad|husband|wife",
    aside:
      "(?:can|could|would|will) you (?:please )?\\w+|my (?:\\w+ ){0,2}?(?:questions?|answers?|messages?|words|text|data|phone|browser|computer|screen|name|visit)|i (?:just |have )?(?:type|typed|tap|tapped|chat|ask|asked|write|wrote|click\\w*)|(?:tell|show|give|ask|let) me|i (?:want|wanted|would like) to (?:know|ask)|id like to (?:know|ask)|i wonder",
  },
  de: {
    only: "(?<=\\b(?:die|mit der|eine[rmn]?|welche|keine|ihr|eure?|deine|ihre|unsere) )ki|^ki$|agenten?|servers?|browsers?|(?:quell)?codes?|algorithm\\w*|prompts?|verschlussel\\w*|demo|ich (?:hier )?(?:eingebe|eintippe|tippe)|andere\\w* (?:web ?)?(?:seiten?|sites?)",
    onScreen:
      "webseiten?|websites?|internetseiten?|seiten?|apps?|karten?|zahlen|statistik\\w*|daten|tabellen|nachrichten",
    shared: "modelle?|programme?|projekte?|\\w*verein\\w*|club|version\\w*|wettbewerb\\w*|videos?|filme?|quellen?",
    deed: "(?:ge)?teste\\w*|pruf\\w*|gepruft\\w*|uberpruf\\w*|kontrollier\\w*|geschrieben|schreibt|gemacht|gebaut\\w*|entwickel\\w*|programmier\\w*|betreib\\w*|bezahl\\w*|zahlt|finanzier\\w*|speicher\\w*|gespeichert\\w*|losch\\w*|geloscht|schick\\w*|geschickt|teilt|versteck\\w*|aktualisier\\w*|stamm(?:t|en)|kommen|kommt|rede[tn]|sprechen|spricht|echte?\\w*|erfunden\\w*|falsch gemacht|fehler|trainier\\w*|gesammelt|vertrau\\w*",
    your: "euer|eure?\\w*|dein\\w*|ihre?\\w*",
    you: "ihr|du|sie|team|entwickler\\w*|macher",
    their: "ich|mir|mich|mein\\w*|mama|papa|mutter|vater|mann|frau",
    aside:
      "(?:konnen|konnten|wurden) sie|(?:kannst|konntest|wurdest) du|(?:konnt|konntet) ihr|meine?\\w* (?:fragen?|antwort\\w*|nachricht\\w*|worte|text|daten|handy|browser|computer|namen?)|ich (?:tippe|schreibe|frage|eingebe|eingetippt|geschrieben)|(?:sag\\w*|zeig\\w*|gib|geben sie) mir|ich (?:mochte|wollte|will|wurde gern\\w*) (?:wissen|fragen)",
  },
  es: {
    only: "ia|inteligencia artificial|agentes?|servidor\\w*|navegador\\w*|codigo|algoritmos?|cifrad\\w*|demo|una grabacion|piratas?|(?:escribo|tecleo) aqui|otr[oa]s (?:webs?|sitios?|paginas?)",
    onScreen:
      "webs?|paginas?|sitio web|aplicacion|apps?|fichas?|tarjetas?|cifras|numeros|estadisticas?|datos|tablas|mensajes",
    shared: "modelos?|programas?|proyectos?|clubs?|version\\w*|concursos?|videos?|peliculas?|fuentes?",
    deed: "proba(?:do|da|dos|das|is|ron|steis)|prueban?|comprob\\w+|comprueb\\w*|revisad[oa]s?|revisan?|verific\\w+|escrit[oa]s?|escribi\\w*|hech[oa]s?|hicieron|hizo|cread[oa]s?|creo|desarroll\\w+|program(?:ado|aron)|gestion\\w+|paga\\w*|financi\\w+|guard(?:a|an|ais|ado|ados)|borr\\w+|envi\\w+|compart\\w+|escond\\w+|actualiz\\w+|salen?|vienen?|habla\\w*|real(?:es)?|de verdad|verdader\\w+|inventad\\w+|falsos?|falsas?|errores|entrenad\\w+|fiar\\w*|confiar",
    your: "vuestr[oa]s?|tus?|sus?",
    you: "habeis|vosotr[oa]s|ustedes|usted|tu|equipo|creadores|\\w+(?:ais|eis|steis)",
    their: "yo|me|mi|mis|mio|mia|tengo|puedo|estoy|ella|madre|padre|marido|mujer",
    aside:
      "(?:me )?(?:puede[ns]?|podria[ns]?|podeis) (?:decir\\w*|explicar\\w*|comprobar|mirar|ver|ayudar\\w*)|mis? (?:preguntas?|respuestas?|mensajes?|palabras|texto|datos|movil|navegador|ordenador|nombre)|(?:lo que )?(?:escribo|escrito|pregunto|toco)|(?:dime|digame|dame|ensename|muestrame)|(?:quiero|queria|quisiera|me gustaria) saber",
  },
  fr: {
    only: "ia|intelligence artificielle|agents?|serveurs?|navigateurs?|code|algorithmes?|chiffrement|demo|un enregistrement|pirates?|(?:j|je) (?:tape|ecris) ici|d ?autres (?:sites?|pages?)",
    onScreen:
      "sites?(?! opera\\w*)|pages?|applis?|applications?|fiches?|cartes?|chiffres|statistiques?|donnees|tableaux|messages",
    shared: "modeles?|programmes?|projets?|clubs?|versions?|concours|videos?|films?|sources?",
    deed: "teste\\w*|verifi\\w+|controle\\w*|rel(?:u|ue|us|ues|it)|valid\\w+|ecrit\\w*|fait|faite?s|cree\\w*|construit\\w*|develop\\w+|program(?:me|mes)|gere\\w*|paie|paient|payez?|paye|financ\\w+|stock\\w+|gard(?:e|ez|ent|ees)|enregistr\\w+|supprim\\w+|envo\\w+|partag\\w+|cach\\w+|viennent|vient|parle\\w*|vrai\\w*|reel\\w*|invente\\w*|faux|fausses?|erreurs?|entraine\\w*|confiance",
    your: "votre|vos|ton|tes",
    you: "vous|tu|equipe|createurs?",
    their: "je|j|me|m|moi|mon|ma|mes|mere|pere|mari|femme",
    aside:
      "(?:pouvez|pourriez) vous (?:me )?\\w+|(?:peux|pourrais) tu (?:me )?\\w+|(?:ma|mes|mon) (?:questions?|reponses?|messages?|mots|texte|donnees|telephone|navigateur|ordinateur|nom)|(?:j|je) (?:ai )?(?:tape|ecris|ecrit|demande)|(?:dites|montrez|donnez|expliquez) moi|(?:j|je) (?:voudrais|aimerais|veux) savoir",
  },
  it: {
    only: "ia|(?<=\\b(?:l|dell|all|un|questa|vostra) )ai|intelligenza artificiale|agent[ei]|server|browser|codice|algoritm[io]|crittograf\\w*|demo|una registrazione|(?:scrivo|digito) qui|altr[ie] (?:siti|pagine)",
    onScreen: "sit[io](?: web)?|pagin[ae]|app|sched[ae]|cifre|numeri|statistic\\w*|dati|tabelle|messaggi",
    shared: "modell[io]|programm[ai]|progett[io]|club|version[ei]|concors[io]|gara|video|film|font[ei]",
    deed: "provat[oaie]|testat[oaie]|verificat[oaie]|verifica|controllat[oaie]|controlla(?:no)?|rivist[oaie]|scritt[oaie]|scrive|fatt[oaie]|creat[oaie]|costruit[oaie]|svilupp\\w+|programmat[oaie]|gestisc\\w+|paga(?:no|te)?|finanzi\\w+|salva\\w*|conserva\\w*|cancell\\w+|invia\\w*|mandat[oaie]|condivi\\w+|nascost[oaie]|nasconde\\w*|aggiorn\\w+|vengono|viene|parla\\w*|ver[oaie]|real[ei]|inventat[oaie]|fals[oaie]|errori|addestrat[oaie]|fidar\\w*",
    your: "vostr[oaie]|tu[oae]|tuoi|su[oae]",
    you: "avete|voi|hai|tu|team|squadra|creatori|sviluppatori",
    their: "io|mi|me|mi[oae]|miei|ho|posso|lui|lei|mamma|papa|madre|padre|marito|moglie",
    aside:
      "(?:mi )?(?:puo|puoi|potete|potrebbe) (?:mi )?\\w+|(?:mi[ae]|mie|mio|miei) (?:domand[ae]|rispost[ae]|messagg[io]|parole|testo|dati|telefono|browser|computer|nome)|(?:ho )?(?:scritto io|scrivo|chiedo)|(?:dimmi|mi dica|mostrami|dammi)|(?:vorrei|volevo|voglio) sapere",
  },
  pt: {
    only: "ia|inteligencia artificial|agentes?|servidor\\w*|navegador\\w*|codigo|algoritmos?|criptograf\\w*|encript\\w*|demo|uma gravacao|(?:escrevo|digito) aqui|outr[oa]s (?:sites?|paginas?)",
    onScreen:
      "sites?|websites?|paginas?|app|aplicacao|aplicativo|fichas?|cartoes|cartao|numeros|estatisticas?|dados|tabelas|mensagens",
    shared: "modelos?|programas?|projet?os?|projectos?|clubes?|version\\w*|versao|concursos?|videos?|filmes?|fontes?",
    deed: "testa\\w+|verific\\w+|revi(?:u|sto|sta|stos|stas|ram)|escrit[oa]s?|escreve\\w*|feit[oa]s?|fez|fizeram|criad[oa]s?|criou|desenvolv\\w+|program(?:ou|aram)|ger(?:e|em)|paga\\w*|financi\\w+|guard(?:a|am|ado|ados)|apag\\w+|envi\\w+|partilh\\w+|compartilh\\w+|escond\\w+|atualiz\\w+|vem|veem|fala\\w*|reais|real|de verdade|verdadeir\\w+|inventad\\w+|fals[oa]s?|erros|treinad\\w+|confiar",
    your: "voss[oa]s?|seus?|suas?|teus?|tuas?",
    you: "voces?|vos|equipa|equipe|criadores|(?:testa|fize|escreve|cria)ram",
    their: "eu|me|mim|meus?|minhas?|tenho|posso|estou|ele|ela|mae|pai|marido|mulher",
    aside:
      "(?:me )?(?:pode[ms]?|podia[ms]?|poderia[ms]?) (?:me )?(?:dizer\\w*|explicar\\w*|verificar|ver|ajudar\\w*)|(?:minhas?|meus?) (?:perguntas?|respostas?|mensage(?:m|ns)|palavras|texto|dados|telemovel|celular|navegador|computador|nome)|(?:escrevo|escrevi|digitei|pergunto)|(?:diga me|me diga|mostre me|me mostre)|(?:quero|queria|gostaria de|gostava de) saber",
  },
  pl: {
    only: "ai|sztuczn\\w* inteligenc\\w*|agen(?:t|ci|ta|tow|tem|tami)|serwer\\w*|przegladark\\w*|kod|kodu|algorytm\\w*|szyfr\\w*|demo|nagranie|(?:tu )?(?:wpisuje|wpisze)|inn\\w+ (?:stron\\w*|witryn\\w*)",
    onScreen:
      "stron[aeyi]?|witryn\\w*|aplikacj\\w*|kart[aeyi]?|liczb\\w*|statystyk\\w*|dane|danych|tabel\\w*|wiadomosci",
    shared: "model\\w*|program\\w*|projekt\\w*|klub\\w*|wersj\\w*|konkurs\\w*|film\\w*|wideo|zrodl\\w*",
    deed: "test(?:owa\\w+|uje\\w*)|przetestowa\\w+|sprawdz(?:al|ali|il|ili|ila|ono|one|ony|ona|aja)\\w*|zweryfik\\w+|napisa\\w+|pisze|zrobi(?:l|li|la|one|ony|ona)\\w*|stworzy\\w+|zbudowa\\w+|opracowa\\w+|zaprogramowa\\w+|prowadzi|placi\\w*|finans\\w+|przechow\\w+|zapisu\\w+|usu(?:n|w)\\w+|wysyla\\w*|udostepni\\w+|ukry\\w+|aktualiz\\w+|pochodz\\w+|rozmawia\\w*|prawdziw\\w+|wymyslon\\w+|falszyw\\w+|bledy|bledow|trenowa\\w+|wytrenowa\\w+|ufac",
    your: "wasz\\w*|twoj\\w*|twoi\\w*|panstwa",
    you: "wy|panstwo|ty|zespol\\w*|tworcy|\\w+(?:liscie|lyscie)",
    their: "ja|mnie|mi|moj\\w*|moi\\w*|moge|mam|jestem|on|ona|mama|tata|maz|zona",
    aside:
      "(?:moze(?:sz|cie)?|mozna) (?:pan |pani |panstwo )?(?:mi )?(?:powiedziec|sprawdzic|wyjasnic)|(?:moj\\w*|moi\\w*) (?:pytani\\w*|odpowied\\w*|wiadomos\\w*|slowa|tekst|dane|telefon\\w*|przegladar\\w*|komputer\\w*|imie)|(?:pisze|napisalem|napisalam|wpisuje|wpisalem|wpisalam|pytam)|(?:powiedz|pokaz|daj) mi|(?:chce|chcialbym|chcialabym) wiedziec",
  },
  ro: {
    only: "ia|ai ul\\w*|inteligent\\w* artificial\\w*|agent(?:i|ii|ul|ilor)?|server\\w*|browser\\w*|cod|codul|codului|algoritm\\w*|cript\\w*|demo|o inregistrare|(?:scriu|tastez) aici|alte (?:site\\w*|pagini)",
    onScreen:
      "site\\w*|pagin\\w*|aplicati\\w*|fis(?:a|e|ele)|carduri\\w*|cifre\\w*|numerele|statistic\\w*|date|datele|tabele\\w*|mesaje\\w*",
    shared: "model\\w*|program\\w*|proiect\\w*|club\\w*|versiun\\w*|concurs\\w*|video\\w*|film\\w*|surs\\w*",
    deed: "testa\\w+|verificat\\w*|verifica|revizuit\\w*|scris\\w*|scrie|facut\\w*|creat\\w*|construit\\w*|dezvolt\\w+|programat|administr\\w+|plat\\w+|finant\\w+|stoc\\w+|pastr\\w+|salv\\w+|sterg\\w*|sters\\w*|trimit\\w*|trimis\\w*|impart\\w+|ascun\\w+|actualiz\\w+|provin|vin|vine|vorbes\\w+|vorbit|real\\w*|adevarat\\w*|inventat\\w*|fals\\w*|greseli|antrenat\\w*|incredere",
    your: "voastr\\w+|vostr\\w+|dumneavoastra|tau|ta|tale",
    you: "voi|ati|dumneavoastra|echipa|creatorii",
    their: "eu|ma|mi|imi|mea|meu|mei|mele|am|pot|sunt|el|ea|mama|tata|sotul|sotia",
    aside:
      "(?:imi )?(?:puteti|poti|ati putea) (?:sa )?(?:imi |mi )?(?:spune\\w*|verifica\\w*|explica\\w*|ajuta\\w*)|(?:intrebar\\w*|raspuns\\w*|mesaj\\w*|cuvintele|textul|datele|telefonul|browserul|calculatorul|numele) (?:mea|mele|meu|mei)|(?:scriu|am scris|intreb|am intrebat)|(?:spune|arata|da) mi|(?:vreau|as vrea) sa stiu",
  },
  tr: {
    only: "yapay zeka\\w*|ajan\\w*|sunucu\\w*|tarayici\\w*|kod(?:u|unu|lar\\w*)?|algoritma\\w*|sifrele\\w*|demo|buraya yaz\\w*|diger (?:web )?site\\w*|baska (?:web )?site\\w*",
    onScreen:
      "(?:web )?site\\w*|sayfa\\w*|uygulama\\w*|kart(?:lar\\w*|i|iniz)?|rakam\\w*|sayilar\\w*|istatistik\\w*|veri(?:ler\\w*|niz|leri)?|tablo\\w*|mesaj\\w*",
    shared: "model\\w*|program\\w*|proje\\w*|kulub\\w*|kulup\\w*|surum\\w*|yarisma\\w*|video\\w*|film\\w*|kaynak\\w*",
    deed: "test ett\\w*|test edil\\w*|dene(?:di|nd)\\w*|kontrol ett\\w*|kontrol edil\\w*|dogrula\\w*|incele(?:di|nd)\\w*|yazdi\\w*|yazan\\w*|yazildi|yapti\\w*|yapan|gelistir\\w*|kurdu\\w*|programla\\w*|yonetiyor|isletiyor|oduyor\\w*|odeyecek|odeyen|finans\\w*|sakl(?:iyor|an)\\w*|kaydedi\\w*|sil(?:iyor|in)\\w*|gonder\\w*|paylas\\w*|gizl\\w*|guncelle\\w*|geliyor|konus(?:uyor|ur)\\w*|gercek\\w*|uydurma\\w*|sahte|hata\\w*|egit(?:ildi|tiniz)\\w*|guven\\w*",
    your: "sizin|senin|bu",
    you: "siz|sen|ekip\\w*|ekibiniz|\\w+(?:diniz|dunuz|tiniz|tunuz|iyorsunuz|uyorsunuz)",
    their:
      "ben|bana|beni|benim|\\w*(?:dizim|kalcam|yaram|ameliyatim|agrim)\\w*|\\w+(?:abilir|ebilir) miyim|annem\\w*|babam\\w*|esim\\w*",
    aside:
      "(?:soyleyebilir|bakabilir|kontrol edebilir|aciklayabilir) mi(?:siniz|sin)|(?:soru|cevap|yanit|mesaj|telefon|tarayici|bilgisayar)(?:m|um|im|larim|lerim)\\w*|yazdigim\\w*|sordugum\\w*|bana (?:soyle|goster)\\w*|(?:bilmek|ogrenmek) istiyorum",
  },
  zh: {
    only: "人工智能|(?<![a-z])ai(?![a-z])|智能体|智能體|代理|服务器|伺服器|浏览器|瀏覽器|代码|代碼|程式碼|源码|算法|演算法|加密|演示|(?:输入|輸入)的|(?:别|別|其他|另)的?(?:网站|網站|网页|網頁)",
    onScreen: "网站|網站|网页|網頁|页面|頁面|应用|應用|卡片|数字|數字|数据|數據|统计|統計|表格|消息",
    shared: "模型|程序|程式|项目|項目|俱乐部|俱樂部|版本|比赛|比賽|视频|視頻|影片|来源|來源",
    deed: "测试|測試|测过|測過|审|審|核实|核實|验证|驗證|检查|檢查|写的|寫的|谁写|誰寫|做的|开发|開發|运营|營運|付钱|付錢|付费|付費|出钱|出錢|资助|資助|保存|存|删|刪|发给|發給|分享|告诉|告訴|藏|隐藏|隱藏|更新|来自|來自|哪来|哪來|哪里来|说话|說話|真的|真正|真实|真實|假的|编的|編的|撒谎|撒謊|错误|錯誤|训练|訓練|相信",
    your: "你们的?|你們的?|你的|您的|这个?|這個?",
    you: "你们|你們|团队|團隊|开发者|開發者",
    their: "我|妈|媽|爸|他|她|老公|老婆|丈夫|妻子",
    aside:
      "(?:你|您)?(?:能|能不能|可以|可不可以)(?:告诉|告訴)我|(?:你|您)(?:能|可以)(?:帮我)?(?:看|查|检查)|我的?(?:问题|問題|回答|答案|话|話|文字|数据|數據|手机|手機|浏览器|电脑|電腦|名字)|我(?:输入|輸入|打|写|寫|问|問|说|說)的?|(?:告诉|告訴)我|我想(?:知道|问|問)",
  },
};

const whole = (words, code) => new RegExp(code === "zh" ? `(?:${words})` : `\\b(?:${words})\\b`);
const PATTERNS = Object.entries(WORDS).map(([code, { only, onScreen, shared, deed, your, you, their, aside }]) => ({
  code,
  only: whole(only, code),
  onScreen: whole(onScreen, code),
  shared: whole(shared, code),
  deed: whole(deed, code),
  ours: whole(
    code === "zh"
      ? `(?:${your}).{0,4}?(?:${onScreen}|${shared})`
      : `(?:${your}) (?:\\w+ ){0,2}?(?:${onScreen}|${shared})`,
    code,
  ),
  you: whole(you, code),
  their: whole(their, code),
  aside: new RegExp(whole(aside, code), "g"),
}));

function weightOf(said, text, hasATopic, isNamed, { only, onScreen, shared, deed, ours, you }) {
  const isDone = deed.test(text),
    ofThings = onScreen.test(text) ? 2 : shared.test(text) ? 1 : 0;
  return (
    (isNamed || only.test(said) ? 2 : 0) +
    (isDone ? ofThings : 0) +
    (ours.test(text) ? 1 : 0) +
    (isDone && !hasATopic && you.test(text) ? 1 : 0)
  );
}

/** Whether a sentence speaks of this page, of what it is made of or of those who made it, by our words in ten languages. */
export function speaksOfUs(sentence) {
  const said = plain(sentence),
    hasATopic = topicsIn(sentence).length > 0,
    isNamed = NAMES.test(said) || IN_CAPITALS.test(sentence),
    may = languagesOf(sentence); // "ai" is a model in English, and in French somebody has something
  return PATTERNS.filter(({ code }) => !may.length || may.includes(code)).some((words) => {
    const text = said.replace(words.aside, " "),
      needed = hasATopic ? (words.their.test(text) ? 3 : 2) : 1;
    return weightOf(said, text, hasATopic, isNamed, words) >= needed;
  });
}
