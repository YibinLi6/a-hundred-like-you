// What people tell about themselves and about the operation: how old they are, who it is for, that
// they live alone, that they were offered a new knee. Small models report it as a goal all the
// same, and the operation itself is never one. phrases.js says how the words are written.

import { long, patternOf, plain } from "./phrases.js";
import { contentWords } from "./quotes.js";

// Word by word, so that the order and the grammar don't matter.
const WORDS = `
  age/aged/old/year/years/ago/birthday/week/weeks/month/months/day/date/soon/next/last/today/tomorrow/yesterday/since/later/first/second/one/two/both/left/right/other/because/who/when
  live/lives/living/alone/single/retired/widow/widower/widowed/married/patient/lady/woman/man/person/sister/brother/aunt/uncle/grandmother/grandfather/grandma/grandpa/friend/neighbour
  offer/offered/offers/offering/suggest/suggested/suggests/recommend/recommended/recommends/advise/advised/tell/tells/think/thinks/reckon/reckons/book/booked/list/listed/wait/waiting/due/scheduled/refer/referred/plan/planned/planning/decided/consider/considering/letter/appointment/seen/saw/see/ready
  doctor/doctors/gp/surgeon/surgeons/consultant/specialist/hospital/clinic/nhs/nurse/physio | knee/knees/hip/hips/joint/joints/replaced/replacement/replacements/replace/operat*/op/surgery/surgeries/total/partial/full/artificial/arthritis/osteoarthritis/xray/ray/scan
  im/ive/id/ill/hes/shes/youve/weve/theyve/theyre/thats/its/whos | l/d/m/s/t/j/n/qu/c

  tengo/tenemos/tiene/años/año/edad/vivo/vive/vivimos/sola/solo/viuda/viudo/jubilad*/casad*/madre/padre/mamá/papá/abuela/abuelo/mujer/marido/esposa/esposo/hermana/hermano/suegra/suegro/tía/tío/amiga/amigo/señora | han/hemos/ofrec*/propuest*/propus*/propon*/recomend*/recomiend*/aconsej*/dicho/dicen/dice/dijo/dijeron/operar*/operad*/operan/opero/operacion*/opera/cirugía/cirujan*/prótesis/implant*/rodilla*/cadera*/artrosis/poner/ponen/pondrán/cambiar/cambian/colocar/lista/espera/esperando/fecha/cita/médic*/doctor/doctora/traumatólog*/hospital/semana/semanas/mes/meses/próxim*/izquierda/derecha/hace/desde/me/le/nos/les/esta/este/que/porque/estoy/está/estamos

  ans/an/âge/âgée/âgé/vis/vit/vivons/habite/seule/seul/veuve/veuf/retraité*/marié*/mère/père/maman/grand/femme/mari/épouse/époux/sœur/frère/tante/oncle/amie/ami/dame | ont/est/proposé*/propose*/propos*/offert/offre/conseill*/recommand*/dit/disent/suis/opérer/opér*/chirurg*/prothèse*/genou/genoux/hanche/hanches/arthrose/remplac*/pose/poser/mettre/changer/liste/attente/attends/date/rendez/vous/médecin/docteur/docteure/hôpital/clinique/semaine/semaines/mois/prochain*/gauche/droit/droite/depuis/on/m/nous/lui/ce/cette/parce/sur

  jahre/jahr/alt/lebe/lebt/leben/wohne/wohnt/allein/alleine/verwitwet/witwe/witwer/rentner*/pension*/mutter/vater/mama/papa/mann/frau/schwester/bruder/oma/opa/tante/onkel/freundin/freund | bin/ist/sind/hat/haben/man/angeboten/bieten/bietet/empfohlen/empfiehlt/empfehlen/vorgeschlagen/geraten/sagt/sagen/gesagt/arzt/ärztin/ärzte/chirurg*/orthopäd*/krankenhaus/klinik/operation*/operier*/op/knie*/hüft*/gelenk*/künstlich*/ersatz*/ersetzt/prothese*/eingesetzt/einsetzen/bekommt/bekommen/soll/sollen/warte/wartet/warteliste/termin/woche/wochen/monat/monate/monaten/nächst*/link*/rechte*/rechts/arthrose/seit/schon/lassen/stehe/steht

  anni/anno/età/vivo/vive/abito/abita/sola/solo/vedova/vedovo/pensionat*/sposat*/madre/padre/mamma/papà/nonna/nonno/moglie/marito/sorella/fratello/suocera/zia/zio/amica/amico/signora | hanno/offerto/offert*/propost*/propon*/consigliat*/consigliano/detto/dicono/dice/operar*/operat*/operazion*/operano/opero/chirurg*/intervento/protesi/ginocchio/ginocchia/anca/anche/artrosi/sostituir*/sostituzione/mettere/mettono/cambiare/lista/attesa/aspetto/aspetta/data/visita/medico/medici/dottore/dottoressa/ortopedico/ospedale/settiman*/mese/mesi/prossim*/sinistr*/destr*/fa/da/ci/le/gli/si/questa/questo/perché/e/mia/mio/sua/suo/all/alla/dell/devono/devo

  idade/moro/mora/sozinh*/viúv*/reformad*/aposentad*/casad*/mãe/pai/avó/avô/marido/mulher/esposa/esposo/irmã/irmão/sogra/tia/tio/amiga/amigo/senhora | ofereceram/oferec*/propuseram/propôs/sugeriram/recomend*/aconselh*/disseram/disse/dizem/operar*/operad*/operação/opera/cirurgi*/prótese*/joelho/joelhos/anca/ancas/quadril/artrose/substitui*/trocar/colocar/pôr/lista/espera/estou/está/data/consulta/médic*/doutor*/hospital/semana/semanas/mês/meses/próxim*/esquerd*/direit*/há/desde/fui/foi/uma/um/no/na/ao/à/a/e/meu/minha/porque

  lat/lata/wiek/wieku/mieszkam/mieszka/sama/sam/samotn*/wdow*/emeryt*/mama/mamy/matka/ojciec/tata/babcia/dziadek/mąż/żona/siostra/brat/teściowa/pani/pan | zaproponowan*/zaproponowal*/proponuj*/zalecil*/zalecaj*/zalecon*/polecil*/powiedzial*/mówi/mówią/operacj*/operow*/zoperow*/zabieg*/wymian*/wymieni*/protez*/endoprotez*/kolan*/biodr*/nowy/nowa/nową/nowego/nowej/kolejk*/kolejce/czekam/czeka/czekamy/termin/lekarz*/chirurg*/ortoped*/szpital*/tydzień/tygodni*/miesiąc*/miesięcy/lewe/lewy/lewa/lewego/prawe/prawy/prawa/prawego/zwyrodnieni*/od/mi/jej/jemu/mnie/ją/go/będę/jestem/jest/moja/mój/moje/ma/mają/miała/miał/dostanę/dostanie

  ani/an/vârsta/locuiesc/locuiește/trăiesc/trăiește/singur/singură/văduv*/pensionar*/mama/mamei/tata/tatăl/bunica/bunicul/soțul/soția/sora/fratele/soacra/doamnă | propus/oferit/recomandat/recomandă/sfătuit/spus/spun/spune/zis/oper*/operați*/chirurg*/protez*/genunchi*/șold*/nou/nouă/înlocui*/pune/pun/pusă/lista/așteptare/aștept/așteaptă/data/programare/medic*/doctor*/ortoped*/spital*/săptămân*/luna/luni/viitoare/stâng*/drept*/artroz*/de/am/are/au/a/s/mi/i/mă/o/un/la/pe/să/voi/va/vor/sunt/este/mea/meu/ei/lui/și/că

  yaş*/yalnız/tek/başıma/başına/oturuyor*/yaşıyor*/dul/emekli/evli/annem/annemin/anneme/babam/babamın/babama/eşim/eşimin/kocam/karım/anneannem/babaannem/dedem/ablam/abim | teklif/önerdi*/önerildi/öneriyor*/dediler/dedi/söyledi*/ameliyat*/protez*/diz/dizim/dizime/dizimden/dizi/dizinden/kalça*/yeni/değiş*/takacak*/takılacak/takılması/sıra*/bekliyor*/randevu*/doktor*/cerrah*/ortoped*/hastane*/hafta*/ay/aylar*/gelecek/sol/sağ/kireç*/bir/bu/bana/ona/var/olacak*/olacağım/gerekiyor/lazım/ettiler/edildi/etti/oldu/için/ve/ben/o
`;
// What else stands in "Should I have it done, or is it better to wait another year?"
const CHOICE = `
  should/shall/would/could/even/actually/honestly/worth/worthwhile/idea/decision/decide/choice/choose/better/best/good/right/wrong/sensible/sense/make/makes/do/doing/done/go/going/ahead/yes/no/not/say/really/have/having/had/get/getting/got/need/needed/want/put/hold/off/delay/postpone/leave/another/more/longer/now/yet/still/too/young/early/late/here/there/this/that/know/whether/if/opinion/cancel/refuse/thing/time/moment/suitable/advisable/ideal/wise/candidate/ready/suit/suits/somebody/someone/like/forty/fifty/sixty/seventy/eighty/ninety/you/your/mum/mom/dad/wife/husband/mother/father
  soy/es/demasiado/mayor/viejo/vieja/joven/pronto/tarde/necesito/falta/unos/debería/debo/debe/deberíamos/vale/pena/merece/conviene/mejor/esperar/espero/hacer/hago/hacerlo/hacérmela/ponerme/ponerse/idea/buena/bueno/decisión/sí/no/o/u/ahora/aún/todavía/otro/más/quiere/hago/caso/hacerle/imprescindible/necesario/obligatorio/cuarenta/cincuenta/sesenta/setenta/ochenta/noventa/y/adecuad*/apropiad*/indicad*/recomendabl*/ideal/candidat*/bien/mal/momento/sentido/tendría/alguien/ella/él/nosotros | dois/devrais/doit/devrait/faut/vaut/peine/coup/mieux/attendre/faire/fasse/bonne/idée/décision/oui/non/ou/maintenant/encore/autre/plus/ça/cela/il/me/se/fait/faite/fais/ferais/moi/elle/lui/nous/quelquun/adapté*/indiqué*/approprié*/cas/bien/bon/mauvaise/meilleur/choix/pas/moment/raisonnable/sens/aurait | soll/sollte/sollen/lohnt/lohnen/besser/warten/noch/machen/gute/idee/entscheidung/richtig/ja/nein/oder/jetzt/weiter/länger/mich/sich/es/das/ein/eine/einen/neues/neue/neuen/richtige/richtiges/richtiger/geeignet/passend/ratsam/vernünftig/kommt/käme/infrage/frage/würden/würde/muss/müsste/lassen/meinem/meiner/meinen/alter/sinnvoll/sinn/macht/zeitpunkt/etwas/was/für/uns/jemanden/mit | dovrei/devo/deve/dovrebbe/pena/conviene/meglio/aspettare/fare/farlo/farla/farmi/buona/idea/decisione/ora/adesso/ancora/altro/più/sì/no/o/mi/giust*/adatt*/indicat*/per/me/lei/lui/noi/qualcuno/cosa/scelta/migliore/sono/ne/faccio/farei/bene/male/momento/senso/avrebbe/operarmi/operarsi
  deveria/devia/deve/vale/pena/compensa/melhor/esperar/fazer/boa/ideia/decisão/agora/ainda/outro/mais/sim/não/ou/me/certo/certa/indicad*/adequad*/ideal/aconselhável/mim/ela/ele/nós/alguém/bom/opção/escolha/será/seria/mesmo/aos/altura/momento/hora/faz/faria/sentido/candidat*/preciso/tenho | czy/powinnam/powinienem/powinna/powinien/warto/lepiej/poczekać/czekać/zrobić/robić/dobry/pomysł/decyzja/teraz/jeszcze/rok/się/poddać/to/albo/lub/na/dla/mnie/niej/niego/nas/kogoś/odpowiedni*/właściw*/dobr*/wskazan*/konieczn*/wybór/wyborem/pomysłem/nadaję/nadaje/iść/pójść/nie/tak/w/do/moim/moment/czas/sens/ma/mam/zdecydować | trebui/merită/bine/mai/fac/facă/face/idee/bună/decizie/acum/încă/dacă/sau/ar/mă/se/potrivi*/potrive*/indicat*/pentru/mine/ea/el/noi/cineva/alegere*/corectă/trebuie/nu/da/momentul/sens/avea/bun/candidat* | olmalı/olmalıyım/olayım/olsam/olmak/mı/mi/mıyım/miyim/değer/beklemeli/beklemeliyim/beklesem/bekleyeyim/yaptırmalı/yaptırmalıyım/yapmalı/iyi/fikir/karar/şimdi/daha/yoksa/benim/onun/bizim/bana/ona/için/uygun/doğru/ideal/gerekli/mu/mü/şart/mantıklı/akıllıca/makul/zaman/zamanı/seçim/olur/bir/bu/yaptırayım/yaptırsam/olsun
`;
const SIGNS =
  "我您你他她的今年岁歲了个個一二三四五六七八九十百零人位住独獨居自己做动動要会會给給换換装裝植入膝盖蓋髋髖关關节節手术術置新人工医醫生大夫说說建议議让讓叫们們母亲親妈媽爸父奶爷爺老婆公丈夫妻子姐妹哥弟是在等排队隊名单單预預约約左右侧侧侧側边邊条條腿下上个周星期月日号號打算准备備需必须須得";
const CHOICE_SIGNS =
  "应應该該值得吗嗎吧呢好主意决決定不还還再先要是否能可以合适適划算去那有开開刀到底比较較现現早晚点點迟遲太些急真听聽才这這非明后後想知道胖超重数數纪紀血压壓高糖尿病心脏臟对來来主意明智妥当适";
// Who says and does things in a hospital. "When will my surgeon see me?" is about them.
const SOMEBODY = `doctor/doctors/gp/surgeon/surgeons/consultant/consultants/nurse/nurses/physio/physios | cirujan*/médico/médica/médicos/enfermer* | chirurg*/médecin*/docteur*/infirmi* | arzt/ärzt*/pfleger*/krankenschwester*
  medico/medici/infermier*/dottor* | cirurgi*/enfermeir* | lekarz*/pielęgniar* | medic*/asistent* | doktor*/cerrah*/hemşire*`;
const NAMES_SOMEBODY = long(new RegExp(`(?<= |^)(?:${patternOf(SOMEBODY)})(?= |$)|医生|大夫|护士`, "u"));
const ONE = long(new RegExp(`^(?:${patternOf(WORDS)}|[${SIGNS}]|\\d+)$`, "u"));
const ONE_OF_A_CHOICE = long(new RegExp(`^(?:${patternOf(CHOICE)}|[${CHOICE_SIGNS}])$`, "u"));

// "This bleeding knee", and small models take it for a question about bleeding.
const SWEARING =
  /\b(?:bleeding|bloody|blasted|blooming|flipping|damn(?:ed)?|sodding) (?=(?:(?:left|right|other|old|new|bad) )?(?:knees?|hips?|joints?)\b)/gi;

/** True when a quote such as "they've offered me a new knee" says nothing else. */
export function isBackground(quote) {
  const words = contentWords(plain(quote.replace(SWEARING, "")));
  return words.length > 0 && words.every((word) => ONE.test(word));
}

/** True when somebody of the hospital stands in a text: "surgeon". */
export const namesSomebody = (text) => NAMES_SOMEBODY.test(plain(text));

/** False when a question names anything besides the operation, such as "Should I use a stick?" */
export const isOnlyTheChoice = (question) =>
  contentWords(plain(question)).every((word) => ONE.test(word) || ONE_OF_A_CHOICE.test(word));
