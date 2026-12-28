// Which AI answers, who pays for it, and what this visit has taken from it so far. Code says it, because no
// AI knows it. The settings, the list of who was asked and the guide all use these sentences, so they stand
// here in the ten languages of the guide. They are fetched when somebody wants to know.

import { joined } from "./caption.js";
import { spentIn } from "./spent.js";

/**
 * The models that this page or a company in its settings begins with. Anybody can type another one: that one
 * is called what they typed. An open one may be downloaded and used by everybody.
 */
export const MODELS = {
  "@cf/google/gemma-4-26b-a4b-it": { name: "Gemma 4 26B", maker: "Google", isOpen: true },
  "google/gemma-4-31b-it:free": { name: "Gemma 4 31B", maker: "Google", isOpen: true },
  "openai/gpt-oss-120b": { name: "gpt-oss-120b", maker: "OpenAI", isOpen: true },
  "alibaba/qwen3.8-flash": { name: "Qwen3.8 Flash", maker: "Alibaba" },
  "models/gemini-3.8-flash": { name: "Gemini 3.8 Flash", maker: "Google" },
  "gpt-5.5": { name: "GPT-5.5", maker: "OpenAI" },
  "claude-sonnet-4-6": { name: "Claude Sonnet 4.6", maker: "Anthropic" },
};

// One of these begins, so that "Is this free?" has its answer at once: ours is our free AI, theirs one with a
// key, here one on the visitor's own computer. Then come the model, the visit, and the day's share. A visit can
// have had several AIs, so each sentence is only about its own. And none says that we pay: as long as Cloudflare
// gives us what we need for nothing, nobody does.
// A number decides about the word behind it: see Intl.PluralRules.
const SAY = {
  en: {
    ours: "This page costs you nothing, and neither does this AI: it runs at Cloudflare on our account.",
    theirs:
      "This page costs you nothing, and this AI runs on your own account at {company}, where you pay if it costs anything.",
    here: "This page costs you nothing, and neither does this AI: it runs on your own computer.",
    none: "This page costs you nothing, and no AI is on just now.",
    open: "It is {name}, an open model by {maker}.",
    closed: "It is {name} by {maker}.",
    other: "Its name is {name}.",
    unused: "This visit has not used it yet.",
    visit: "This visit so far: {list}.",
    withIt: "With this AI so far: {list}.",
    answers: { one: "{n} answer", other: "{n} answers" },
    tokens: { other: "about {n} tokens" },
    cents: { one: "{n} US cent", other: "{n} US cents" },
    price: "{cents} at {company}'s price",
    left: "Of today's share for everybody, {n} of 100 are left.",
    usedUp: "Today's share for everybody is used up. The next one begins at {time}.",
  },
  de: {
    ours: "Diese Seite kostet Sie nichts und diese KI auch nicht, denn sie läuft bei Cloudflare über unser Konto.",
    theirs:
      "Diese Seite kostet Sie nichts, und diese KI läuft über Ihr eigenes Konto bei {company}, wo Sie zahlen, falls sie etwas kostet.",
    here: "Diese Seite kostet Sie nichts und diese KI auch nicht, denn sie läuft auf Ihrem eigenen Computer.",
    none: "Diese Seite kostet Sie nichts, und im Moment ist keine KI eingeschaltet.",
    open: "Es ist {name}, ein offenes Modell von {maker}.",
    closed: "Es ist {name} von {maker}.",
    other: "Sie heißt {name}.",
    unused: "Bei diesem Besuch wurde sie noch nicht gebraucht.",
    visit: "Dieser Besuch bisher: {list}.",
    withIt: "Mit dieser KI bisher: {list}.",
    answers: { one: "{n} Antwort", other: "{n} Antworten" },
    tokens: { other: "etwa {n} Tokens" },
    cents: { other: "{n} US-Cent" },
    price: "{cents} nach der Preisliste von {company}",
    left: "Vom heutigen Anteil für alle sind noch {n} von 100 übrig.",
    usedUp: "Der heutige Anteil für alle ist aufgebraucht. Der nächste beginnt um {time} Uhr.",
  },
  es: {
    ours: "Esta página no le cuesta nada, y esta IA tampoco: funciona en Cloudflare con nuestra cuenta.",
    theirs:
      "Esta página no le cuesta nada, y esta IA funciona con su propia cuenta en {company}, donde paga usted si cuesta algo.",
    here: "Esta página no le cuesta nada, y esta IA tampoco: funciona en su propio ordenador.",
    none: "Esta página no le cuesta nada, y ahora mismo no hay ninguna IA activada.",
    open: "Es {name}, un modelo abierto de {maker}.",
    closed: "Es {name}, de {maker}.",
    other: "Se llama {name}.",
    unused: "En esta visita todavía no se ha usado.",
    visit: "Esta visita hasta ahora: {list}.",
    withIt: "Con esta IA hasta ahora: {list}.",
    answers: { one: "{n} respuesta", other: "{n} respuestas" },
    tokens: { other: "unos {n} tokens" },
    cents: { one: "{n} centavo de dólar", other: "{n} centavos de dólar" },
    price: "{cents} según la tarifa de {company}",
    left: "Del cupo de hoy para todo el mundo quedan {n} de 100.",
    usedUp: "El cupo de hoy para todo el mundo está agotado. El próximo empieza a las {time}.",
  },
  fr: {
    ours: "Cette page ne vous coûte rien, et cette IA non plus : elle fonctionne chez Cloudflare, avec notre compte.",
    theirs:
      "Cette page ne vous coûte rien, et cette IA fonctionne avec votre propre compte chez {company}, où vous payez si elle coûte quelque chose.",
    here: "Cette page ne vous coûte rien, et cette IA non plus : elle fonctionne sur votre propre ordinateur.",
    none: "Cette page ne vous coûte rien, et aucune IA n'est activée en ce moment.",
    open: "C'est {name}, un modèle ouvert de la société {maker}.",
    closed: "C'est {name}, de la société {maker}.",
    other: "Elle s'appelle {name}.",
    unused: "Cette visite ne l'a pas encore utilisée.",
    visit: "Cette visite jusqu'ici : {list}.",
    withIt: "Avec cette IA jusqu'ici : {list}.",
    answers: { one: "{n} réponse", other: "{n} réponses" },
    tokens: { other: "environ {n} tokens" },
    cents: { one: "{n} centime de dollar", other: "{n} centimes de dollar" },
    price: "{cents} au tarif de {company}",
    left: "De la part d'aujourd'hui pour tout le monde, il reste {n} sur 100.",
    usedUp: "La part d'aujourd'hui pour tout le monde est épuisée. La prochaine commence à {time}.",
  },
  it: {
    ours: "Questa pagina non le costa niente, e nemmeno questa IA: funziona su Cloudflare con il nostro account.",
    theirs:
      "Questa pagina non le costa niente, e questa IA funziona con il suo account presso {company}, dove paga lei se costa qualcosa.",
    here: "Questa pagina non le costa niente, e nemmeno questa IA: funziona sul suo computer.",
    none: "Questa pagina non le costa niente, e in questo momento nessuna IA è attiva.",
    open: "È {name}, un modello aperto di {maker}.",
    closed: "È {name} di {maker}.",
    other: "Si chiama {name}.",
    unused: "In questa visita non è ancora stata usata.",
    visit: "Questa visita finora: {list}.",
    withIt: "Con questa IA finora: {list}.",
    answers: { one: "{n} risposta", other: "{n} risposte" },
    tokens: { other: "circa {n} token" },
    cents: { one: "{n} centesimo di dollaro", other: "{n} centesimi di dollaro" },
    price: "{cents} al prezzo di {company}",
    left: "Della quota di oggi per tutti restano {n} su 100.",
    usedUp: "La quota di oggi per tutti è esaurita. La prossima comincia alle {time}.",
  },
  pl: {
    ours: "Ta strona nic nie kosztuje, podobnie jak ta AI: działa ona w Cloudflare na naszym koncie.",
    theirs:
      "Ta strona nic nie kosztuje, a ta AI działa na własnym koncie w {company} i jeśli coś kosztuje, płaci się tam.",
    here: "Ta strona nic nie kosztuje, podobnie jak ta AI: działa ona na tym komputerze.",
    none: "Ta strona nic nie kosztuje, a w tej chwili żadna AI nie jest włączona.",
    open: "To {name}, otwarty model firmy {maker}.",
    closed: "To {name} firmy {maker}.",
    other: "Nazywa się {name}.",
    unused: "Podczas tej wizyty jeszcze jej nie użyto.",
    visit: "Ta wizyta do tej pory: {list}.",
    withIt: "Z tą AI do tej pory: {list}.",
    answers: { one: "{n} odpowiedź", other: "{n} odpowiedzi" },
    tokens: { other: "około {n} tokenów" },
    cents: {
      one: "{n} cent amerykański",
      few: "{n} centy amerykańskie",
      many: "{n} centów amerykańskich",
      other: "{n} centa amerykańskiego",
    },
    price: "{cents} według cennika {company}",
    left: "Z dzisiejszej puli dla wszystkich zostało {n} na 100.",
    usedUp: "Dzisiejsza pula dla wszystkich jest wyczerpana. Następna zaczyna się o {time}.",
  },
  pt: {
    ours: "Esta página não lhe custa nada, e esta IA também não: funciona na Cloudflare com a nossa conta.",
    theirs:
      "Esta página não lhe custa nada, e esta IA funciona com a sua própria conta em {company}, onde paga se custar alguma coisa.",
    here: "Esta página não lhe custa nada, e esta IA também não: funciona no seu próprio computador.",
    none: "Esta página não lhe custa nada, e neste momento não há nenhuma IA ligada.",
    open: "É o {name}, um modelo aberto da {maker}.",
    closed: "É o {name}, da {maker}.",
    other: "Chama-se {name}.",
    unused: "Nesta visita ainda não foi usada.",
    visit: "Esta visita até agora: {list}.",
    withIt: "Com esta IA até agora: {list}.",
    answers: { one: "{n} resposta", other: "{n} respostas" },
    tokens: { other: "cerca de {n} tokens" },
    cents: { one: "{n} cêntimo de dólar", other: "{n} cêntimos de dólar" },
    price: "{cents} ao preço da {company}",
    left: "Da parte de hoje para todos restam {n} em 100.",
    usedUp: "A parte de hoje para todos esgotou-se. A próxima começa às {time}.",
  },
  ro: {
    ours: "Pagina aceasta nu vă costă nimic, și nici acest AI: rulează la Cloudflare prin contul nostru.",
    theirs:
      "Pagina aceasta nu vă costă nimic, iar acest AI rulează prin contul dumneavoastră de la {company}, unde plătiți dacă are un cost.",
    here: "Pagina aceasta nu vă costă nimic, și nici acest AI: rulează pe calculatorul dumneavoastră.",
    none: "Pagina aceasta nu vă costă nimic, iar în acest moment nu este pornit niciun AI.",
    open: "Este {name}, un model deschis de la {maker}.",
    closed: "Este {name}, de la {maker}.",
    other: "Se numește {name}.",
    unused: "În această vizită nu a fost folosit încă.",
    visit: "Vizita aceasta până acum: {list}.",
    withIt: "Cu acest AI până acum: {list}.",
    answers: { one: "{n} răspuns", few: "{n} răspunsuri", other: "{n} de răspunsuri" },
    tokens: { other: "aproximativ {n} de tokeni" },
    cents: { one: "{n} cent american", few: "{n} cenți americani", other: "{n} de cenți americani" },
    price: "{cents} la prețul {company}",
    left: "Din partea de astăzi pentru toată lumea au mai rămas {n} din 100.",
    usedUp: "Partea de astăzi pentru toată lumea s-a epuizat. Următoarea începe la {time}.",
  },
  tr: {
    ours: "Bu sayfa ücretsizdir, bu yapay zekâ da öyle: Cloudflare'de bizim hesabımızla çalışır.",
    theirs:
      "Bu sayfa ücretsizdir; bu yapay zekâ {company} üzerindeki kendi hesabınızla çalışır, ücreti varsa orada siz ödersiniz.",
    here: "Bu sayfa ücretsizdir, bu yapay zekâ da öyle: kendi bilgisayarınızda çalışır.",
    none: "Bu sayfa ücretsizdir, şu anda açık bir yapay zekâ da yok.",
    open: "Adı {name}, {maker} şirketinin açık bir modeli.",
    closed: "Adı {name}, {maker} şirketinin bir modeli.",
    other: "Adı {name}.",
    unused: "Bu ziyarette henüz kullanılmadı.",
    visit: "Bu ziyarette şimdiye kadar: {list}.",
    withIt: "Bu yapay zekâyla şimdiye kadar: {list}.",
    answers: { other: "{n} yanıt" },
    tokens: { other: "yaklaşık {n} token" },
    cents: { other: "{n} ABD senti" },
    price: "{company} fiyatıyla {cents}",
    left: "Bugün herkes için ayrılan paydan kalan: 100'de {n}.",
    usedUp: "Bugün herkes için ayrılan pay tükendi. Yenisi şu saatte başlar: {time}.",
  },
  zh: {
    ours: "本页不收您的钱，这个AI也不收：它在Cloudflare上运行，用的是我们的账户。",
    theirs: "本页不收您的钱，这个AI用的是您自己在{company}的账户，如果收费，由您在那里付。",
    here: "本页不收您的钱，这个AI也不收：它在您自己的电脑上运行。",
    none: "本页不收您的钱，现在也没有打开AI。",
    open: "它是{maker}的开放模型{name}。",
    closed: "它是{maker}的{name}。",
    other: "它叫{name}。",
    unused: "这次访问还没有用过它。",
    visit: "这次访问到目前为止：{list}。",
    withIt: "到目前为止用这个AI：{list}。",
    answers: { other: "{n}次回答" },
    tokens: { other: "约{n}个词元（token）" },
    cents: { other: "{n}美分" },
    price: "按{company}的价格是{cents}",
    left: "今天大家共用的额度，100份里还剩{n}份。",
    usedUp: "今天大家共用的额度已经用完了，下一次从{time}开始。",
  },
};
// How a language writes its numbers. In Portugal and Britain it isn't as elsewhere.
const localeOf = (code) => ({ pt: "pt-PT" })[code] ?? (code in SAY ? code : "en-GB");

const put = (sentence, words) => sentence.replace(/\{(\w+)\}/g, (_, name) => words[name]);
const isBy = (one, other) => one.model === other.model && one.by?.name === other.by?.name;
const answersIn = (log) => log.filter(({ kind, reply }) => kind === "model" && reply);

/** The AIs that have answered in this visit, each of them once, as sayWhichAi() takes them. */
export const usedIn = (log) => answersIn(log).filter((entry, i, all) => all.findIndex((one) => isBy(one, entry)) === i);

/** "It is Gemma 4 26B, an open model by Google." */
export function sayModel(code, id) {
  const { open, closed, other } = SAY[code] ?? SAY.en,
    model = MODELS[id];
  return put(!model ? other : model.isOpen ? open : closed, model ?? { name: id });
}

/** What a visit, or one AI's part of it, has taken: how many answers, their tokens, and their price if one company says it. */
function saySpent(code, log, isPart = false) {
  const say = SAY[code] ?? SAY.en,
    locale = localeOf(code);
  const { answers, tokensIn, tokensOut, dollars } = spentIn(log);
  if (!answers) return say.unused;
  const count = (words, n, digits) => {
    const number = new Intl.NumberFormat(locale, digits).format(n);
    return put(words[new Intl.PluralRules(locale, digits).select(n)] ?? words.other, { n: number });
  };
  const tokens = Math.max(1, Math.round((tokensIn + tokensOut) / 100)) * 100;
  const [company, ...others] = new Set(answersIn(log).map(({ by }) => by?.name ?? "Cloudflare"));
  const price =
    dollars !== null &&
    !others.length &&
    put(say.price, { company, cents: count(say.cents, dollars * 100, { maximumSignificantDigits: 2 }) });
  const list = [count(say.answers, answers), count(say.tokens, tokens), price];
  return put(isPart ? say.withIt : say.visit, { list: list.filter(Boolean).join(code === "zh" ? "，" : ", ") });
}

/** When the next day's share comes: at 00:00 UTC, said in the visitor's own time. */
function nextShare(code) {
  const day = 24 * 60 * 60 * 1000;
  return new Intl.DateTimeFormat(localeOf(code), { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(
    Math.ceil(Date.now() / day) * day,
  );
}

/**
 * All of it, for the language with this code, one sentence after the other. English where we have no other.
 *
 * ai    { model, by }: the model by its id, and by the company whose AI it is, { name, local }, or null when it
 *       is our free one. An entry of the log is one, too. Without ai none is on
 * log   the log of the visit (Agents.log)
 * left  how many percent of the day's share of our free AI are left, if that is to be said
 */
export function sayWhichAi(code, { ai = null, log, left = null }) {
  const say = SAY[code] ?? SAY.en;
  if (!ai) return joined([say.none, ...(answersIn(log).length ? [saySpent(code, log)] : [])]);
  const { model, by } = ai,
    own = log.filter((entry) => isBy(entry, ai));
  return joined([
    put(!by ? say.ours : by.local ? say.here : say.theirs, { company: by?.name }),
    ...(model ? [sayModel(code, model)] : []),
    saySpent(code, own, answersIn(own).length < answersIn(log).length),
    ...(left === null ? [] : [left > 0 ? put(say.left, { n: left }) : put(say.usedUp, { time: nextShare(code) })]),
  ]);
}
