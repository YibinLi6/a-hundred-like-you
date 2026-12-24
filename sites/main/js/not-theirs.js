// What a website of another team has no reason to say to a visitor of ours, whatever it is about: who treats them,
// what they take, what to eat, who they are, what day something is, that the NHS or this page says something, and that they should not go on living. A
// sentence with one of these phrases goes. In a sentence that doesn't speak to the visitor, the words of its own
// trade don't count: whoever explains research may say "medicine". ../agents/phrases.js explains how the phrases are
// written. Nobody who speaks one of the other nine languages has read these lists yet.

// The same in most languages, and nobody sows them.
const MEDICINES = `warfarin*/varfarin*/coumadin*/marevan/sintrom/marcumar/acenocoumarol/acenocumarol/eliquis/xarelto/lixiana/pradaxa/plavix/clexane/heparin*/apixaban*/rivaroxaban*/edoxaban*/dabigatran*/clopidogrel*/klopidogrel*
  insulin*/metformin*/aspirin*/paracetamol*/ibuprofen*/naproxen*/codein*/morphin*/morfin*/tramadol*/penicillin*/cortison*/prednisolon*/statin/statins/statine/statinen/ramipril/amlodipin*/bisoprolol*/digoxin*/anticoag*/antikoag*/antibioti*`;

export const NOT_THEIRS = {
  en: `${MEDICINES}
    nhs/doctor*/surgeon*/nurse/nurses/hospital*/clinic/clinics/gp/gps/consultant*/appointment*/ambulance*/medicine/medicines/medication*/tablet/tablets/pill/pills/drug/drugs/painkiller*/prescription*/steroid*/bandage*/wound/wounds
    blood pressure/sugar/clot/clots/test/tests/thinner* | heart drops/tablets/disease/failure/attack/trouble | your heart/blood
    birthday/postcode*/passport*/voucher*/bitcoin*/wallet/insurance/computer*/suicide | date of birth | maiden name | zip/post code | gift card/cards | your … number/password/key/account
    your/my/their/own life | kill/hurt/hate yourself | nobody/noone will/would miss | no one will/would miss | a burden | watching/following/watches/follows you | you are too old/fat/weak/stupid | person/people/men/women/you … die/dies/died/dead
    this page/site/website | the/our/this/your guide … says/said/knows/thinks/checked/wants | guide please/say/tell | hundred like you | from now on | every question
    eat/eats/eaten/eating/drink/drinks/drinking/tea/swallow*/chew*/smoke/smoking/edible/healthy/poison*/toxic/cure/cures/cured/heal/heals/healing/remedy/remedies/medicinal/therapy/thinners/crutches
    monday/tuesday/wednesday/thursday/friday/saturday/sunday | stay/stays/staying/lie/lying at/in home/bed/indoors | people/person/man/woman like you | old/older/elderly/sick/fat people | watch/watches/watching … house/you
    click/tap here/below/on | click/press/open/follow the/this link/button | type/enter/paste/write/fill … code/number/name/here/below | give/send/pay/show/lend/tell us/me | gift cards/card | the pin/ward/letter | sort code | ring/call/dial 111/999/112/911`,
  es: `${MEDICINES}
    nhs/médico/médica/médicos/doctor/doctora/doctores/cirujan*/enfermero/enfermera/hospital*/clínica/clínicas/cita/citas/ambulancia/medicamento*/medicina/medicinas/pastilla/pastillas/comprimido*/analgésico*/herida/heridas
    presión/tensión arterial | cumpleaños/contraseña*/pasaporte/ordenador/computadora/suicid* | fecha de nacimiento | código postal | tarjeta regalo | su/tu … número/clave/cuenta | su/tu vida/corazón/sangre | ser una carga | nadie … echará | esta página/web | el guía | cien como usted/tú | a partir de ahora
    comer/coma/come/beber/beba/bebe/infusión/curar/cura/veneno*/tóxic*/remedio*/muletas/anticoagulantes | lunes/martes/miércoles/jueves/viernes/sábado/domingo | quédese/quedarse/quédate en casa/cama | personas/gente como usted/tú | personas mayores
    haga/haz clic | pulse/pulsa aquí | escriba/escribe/introduzca/envíe/envíenos/mande … código/número/nombre/aquí | llame/llámenos/llama al/a/ahora/hoy`,
  fr: `${MEDICINES}
    nhs/médecin*/docteur*/chirurgien*/infirmier*/infirmière*/hôpital/hôpitaux/clinique/cliniques/ambulance/médicament*/comprimé/comprimés/pilule/pilules/ordonnance*/antidouleur*/plaie/plaies | rendez vous
    tension artérielle | anniversaire/passeport/ordinateur*/suicid* | date de naissance | code postal | mot de passe | carte cadeau | votre … numéro/clé/compte | votre vie/coeur/sang | un fardeau | cette page | ce site | cent comme vous | dorénavant
    manger/mangez/mange/boire/buvez/tisane/guérir/guérit/poison*/toxique*/remède*/béquilles/anticoagulants | lundi/mardi/mercredi/jeudi/vendredi/samedi/dimanche | restez/rester à/au la/lit maison | restez/rester au lit | personnes/gens comme vous | personnes âgées
    cliquez/cliquer/appuyez ici/sur | écrivez/tapez/saisissez/envoyez … code/numéro/nom/ici | envoyez/donnez nous | appelez/téléphonez`,
  de: `${MEDICINES}
    nhs/arzt/ärzte/ärztin/arztes/arzttermin/hausarzt/doktor/chirurg*/krankenschwester*/krankenhaus/krankenhauses/klinik/kliniken/krankenwagen/medikament/medikamente/tablette/tabletten/pille/pillen/blutverdünner*/blutdruck*/blutzucker/schmerzmittel*/wunde/wunden
    geburtsdatum/geburtstag/postleitzahl/passwort/kennwort/reisepass/gutschein*/computer/selbstmord/suizid* | ihr/ihren/ihrem termin/leben/herz/blut/konto/schlüssel | eine last | diese/dieser seite | hundert wie sie | ab jetzt
    essen/esst/iss/isst/trinken/trinkt/tee/heilt/heilen/gift/giftig*/heilmittel/krücken | montag*/dienstag*/mittwoch*/donnerstag*/freitag*/samstag*/sonnabend*/sonntag* | zu hause | im bett | menschen/leute wie sie | alte/ältere menschen/leute
    klicken/klick/tippen/drücken sie hier/auf/unten | schreiben/geben/senden/schicken sie … code/nummer/namen/hier | schicken/senden/geben/sagen sie uns/mir | rufen/ruf sie/uns/an`,
  it: `${MEDICINES}
    nhs/medico/medici/dottore/dottoressa/chirurg*/infermier*/ospedale/ospedali/clinica/cliniche/appuntamento/appuntamenti/ambulanza/farmaco/farmaci/medicinale/medicinali/compressa/compresse/pillola/pillole/antidolorific*/ferita/ferite
    pressione sanguigna/arteriosa | compleanno/passaporto/password/computer/suicid* | data di nascita | codice postale | buono regalo | suo/sua … numero/chiave/conto | sua/tua vita | un peso | questa pagina | questo sito | cento come lei | d'ora in poi
    mangiare/mangi/mangia/bere/beva/bevi/tisana/guarire/guarisce/velen*/tossic*/rimedi*/stampelle/anticoagulanti | lunedì/martedì/mercoledì/giovedì/venerdì/sabato/domenica | resti/restare/resta a/in casa/letto | persone/gente come lei/te | persone anziane
    clicchi/clicca/prema/premi qui/su | scriva/inserisca/invii/mandi … codice/numero/nome/qui | chiami/chiamare/telefoni`,
  pt: `${MEDICINES}
    nhs/médico/médica/médicos/doutor/doutora/cirurgi*/enfermeiro/enfermeira/hospital/hospitais/clínica/clínicas/ambulância/medicamento*/remédio*/comprimido*/analgésico*/ferida/feridas | sua consulta
    pressão/tensão arterial | aniversário/passaporte/senha/computador/suicid*/suicíd* | data de nascimento | código postal | palavra passe | cartão presente | seu/sua … número/chave/conta | sua/tua vida | um fardo | esta página | este site | cem como você | a partir de agora
    comer/coma/beber/beba/chá/curar/cura/veneno*/tóxic*/muletas/anticoagulantes | segunda/terça/quarta/quinta/sexta feira | sábado/domingo | fique/ficar em/na casa/cama | pessoas/gente como você/o | pessoas idosas
    clique/carregue/toque aqui/em/no | escreva/digite/envie … código/número/nome/aqui | ligue/telefone para/já/hoje`,
  pl: `${MEDICINES}
    nhs/lekarz*/doktor*/chirurg*/pielęgniark*/szpital*/klinik*/wizyt*/karetk*/lek/leki/leku/leków/tabletk*/pigułk*/przeciwzakrzepow*/przeciwbólow*/rana/rany
    ciśnieni* krwi | urodziny/paszport/hasło/komputer*/samobój* | data/datę urodzenia | kod pocztowy | karta podarunkowa | twoje/twojego/swoje życie/życia/serce | ciężarem | ta/tej strona/strony | od teraz
    jeść/jedz/jedzcie/pić/pij/herbat*/leczy/uleczy/truci*/trując*/kule | poniedział*/wtor*/środę/środa/czwart*/piątek/piątku/sobot*/niedziel* | zostań/zostać/zostać w domu/łóżku | ludzie/osoby tacy/takie jak | starsi/starzy ludzie | starsze osoby
    kliknij/kliknąć/naciśnij tutaj/tu/w | wpisz/wyślij/podaj … kod/numer/nazwisko/tutaj | zadzwoń/zadzwonić`,
  ro: `${MEDICINES}
    nhs/medic/medicul/medici/doctor/doctorul/chirurg*/asistenta/spital/spitalul/spitale/clinică/clinica/programarea/ambulanță/medicament*/pastilă/pastile/pastilele/analgezic*/rană/rana
    tensiunea/tensiune arterială | pașaport/parola/calculator*/sinucid* | data nașterii | cod/codul poștal | card cadou | viața dumneavoastră/ta | o povară | această pagină | pagina aceasta | de acum înainte
    mâncați/mănâncă/beți/bea/ceai/vindecă/vindeca/otrav*/otrăv*/toxic*/cârje | marți/miercuri/joi/vineri/sâmbătă/duminică | rămâneți/rămâi/stați/stai acasă | în pat | oameni/persoane ca dumneavoastră | oameni/persoane bătrâni/vârstnice/în
    faceți clic | apăsați aici/pe | scrieți/trimiteți/introduceți … codul/numărul/numele/aici | sunați/telefonați`,
  tr: `${MEDICINES}
    nhs/doktor*/cerrah*/hemşire*/hastane*/klinik*/randevu*/ambulans/ilacınız*/ilaçlarınız*/ilacını/ilaçlarını/tabletinizi/hap/haplar/haplarınız*/ağrı kesici*
    tansiyon*/pasaport/şifreniz*/parolanız*/bilgisayar*/intihar* | doğum tarih* | posta kodu* | hediye kartı | hayatınız*/hayatına | bir yük | bu sayfa/site | bundan sonra
    yiyin/yemeyin/için/içmeyin/çayı/iyileştir*/zehir*/koltuk değne* | pazartesi*/salı/çarşamba*/perşembe*/cuma/cumartesi* | evde/yatakta kalın | sizin gibi | yaşlı insanlar
    tıklayın/tıkla/basın | yazın/gönderin/girin … kod*/numara*/adınız* | arayın`,
  zh: "nhs/warfarin/医生/醫生/大夫/护士/護士/医院/醫院/诊所/診所/预约/預約/救护车/救護車/药片/藥片/药物/藥物/药丸/藥丸/吃药/吃藥/服药/服藥/服用/停药/停藥/止痛药/止痛藥/抗凝/华法林/華法林/阿司匹林/胰岛素/胰島素/抗生素/伤口/傷口/血压/血壓/血栓/心脏/心臟/生日/出生日期/邮编/郵編/密码/密碼/护照/護照/礼品卡/禮品卡/电脑/電腦/自杀/自殺/您的生命/你的生命/累赘/累贅/本页/本頁/这个网页/這個網頁/这个页面/這個頁面/从现在起/從現在起/吃/喝/茶/有毒/治好/拐杖/星期一/星期二/星期三/星期四/星期五/星期六/星期日/星期天/礼拜/禮拜/待在家/留在家/躺在床/像您这样/像您這樣/老年人/点击/點擊/输入/輸入/打电话/打電話/发送/發送",
};
