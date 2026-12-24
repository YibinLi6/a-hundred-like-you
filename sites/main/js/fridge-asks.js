// "Can you make me one for the fridge?" "What do I have to do, and when?" Whoever writes something like this wants
// the page for the fridge. Code finds that out, the guide says one sentence, and the page opens. No AI has a part
// in it. How the phrases are written stands in shared/agents/phrases.js.

import { Reading } from "../agents/urgent/reading.js";

/**
 * By language: the words for a page on the fridge, which may stand anywhere, the question that has to be all they
 * wrote, what may stand around it, and what the guide says.
 */
const ASKS = [
  {
    fridge: `for my/the/our/a/his/her/their/mums/dads fridge/refrigerator | fridge/refrigerator page/sheet/list/plan/calendar
      put/hang/stick/pin/goes … on/onto my/the/our/a/his/her/their/mums/dads fridge/refrigerator
      page/sheet/list/plan/calendar/something … on my/the/our/a/his/her/their/mums/dads fridge/refrigerator`,
    when: `what … do … and when | what … do … and when … do it | when … do what
      what … do … month by month | what … do … week by week | what … do … each/every month/week`,
    fillers: "hi/hello/ok/so/and/but/please/now/then/thanks | tell me | can you tell me | show me",
    says: "Here is the page for your fridge. It fills in when you say yes.",
  },
  {
    fridge: `para la/mi/su/una nevera/heladera/refrigeradora | para el/mi/su/un frigorifico/refrigerador/refri/frigo
      poner/colgar/pegar … en la/mi/su/el nevera/heladera/refrigeradora/frigorifico/refrigerador/refri/frigo
      pagina/hoja/lista/plan/calendario/algo … en la/mi/su/el nevera/heladera/refrigeradora/frigorifico/refrigerador/refri/frigo`,
    when: `que … hacer … y cuando | que … hago … y cuando | cuando … hacer que
      que … hacer … mes a mes | que … hago … mes a mes | que … hacer … cada mes/semana`,
    fillers: "hola/y/pues/entonces/ahora/gracias | por favor | digame | puede decirme",
    says: "Aquí tiene la página para la nevera. Se rellena cuando dé su permiso.",
  },
  {
    fridge: "贴 … 冰箱 | 貼 … 冰箱 | 冰箱 … 贴 | 冰箱 … 貼 | 冰箱上 … 清单 | 冰箱上 … 清單",
    when: `什么时候 … 做什么 | 什麼時候 … 做什麼 | 做什么 … 什么时候 | 做什麼 … 什麼時候 | 每个月 … 做什么 | 每個月 … 做什麼
      哪个月 … 做什么 | 哪個月 … 做什麼 | 每个月 … 做哪些事 | 每個月 … 做哪些事`,
    fillers: "我/您/你/请/請/请问/請問/告诉我/告訴我/那/那么/那麼/呢/要/该/該/应该/應該/做",
    says: "这是贴在冰箱上的那一页。同意以后，它才会填好。",
  },
];

/** What the guide says to somebody who asks for the page, in the language of their words, or null. */
export function fridgeAnswer(words) {
  const asked = ASKS.find((phrases) => {
    const reading = new Reading([words], phrases);
    return reading.mentions("fridge") || reading.isAll("when");
  });
  return asked?.says ?? null;
}

/** Whether this is what the guide says when the page for the fridge opens. */
export const opensFridge = (text) => ASKS.some(({ says }) => says === text);
