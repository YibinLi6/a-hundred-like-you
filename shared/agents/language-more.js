// The languages that the page has no words of its own for. Only their names are wanted, for the AI that answers in them,
// so that a Finn is not taken for a Pole. Each has its smallest words, also those that it shares with others, then what
// people write about here, and the letters that tell it. All without accents, as fold() leaves a text.

// What the three Scandinavian languages share, and what Czech and Slovak do.
const SCANDINAVIAN =
  "jeg ikke og det er en et pa til af av med som kan vil har hvad nar efter eller ogsa meg mig min mit du de den vi fra om saa ved ny nyt nytt ondt selv alle andre igen uden hvordan hvor mye meget gerne helst";
const CZECH_SLOVAK =
  "a i v na se sa je jsem som to ze mi me uz ale jak ako po za do od pro pri bez kdy kedy co nebo alebo jeste este velmi mam ma muj moj moje budu mohu mozu muzu chci chcem bych by byl bol jsou su mne ho ji jeho jej nove novy nova operaci operacii koleno kolene bolest bolesti spat rad rada ted teraz tak ani kdyz ked dlouho dlho";

export const MORE = [
  [
    "fi",
    "Finnish",
    "ja en ei ole olen on se etta mina minun minulla mutta kun jos voi voin voinko haluan haluaisin nyt viela jalkeen ilman kanssa niin tai mita miten kuinka miksi milloin onko olisi saa saada ovat hanella han meilla myos vain kaikki taas uudelleen paljon vahan hyvin siita tama tata kuin ennen sitten koska",
    "polvi polven polvea polveni polvessa lonkka lonkan lonkkaleikkaus lonkkaleikaus tekonivel leikkaus leikkauksen leikkaukseen leikkauksesta kipu kipua sarky sarkya kipea kipeat portaat portaissa rappuset kavella kavely nukkua nukuttua polvistua toipuminen keppia",
  ],
  [
    "sv",
    "Swedish",
    `${SCANDINAVIAN} jag inte och att ar ett kommer skulle vill kunna fa fatt ska mitt mina hur fortfarande utan mycket aven aldrig ocksa nagon nagot annat bara sa hon han dom innan`,
    "kna knaet hoft hoften knaprotes hoftprotes operationen smarta smartor vark varken ont trappor trapporna promenera sova kryckor",
    /å/i,
  ],
  [
    "da",
    "Danish",
    `${SCANDINAVIAN} nogle noget lige blive bliver blevet skal skulle kunne hende hans deres inden`,
    "knae knaeet knaet hofte hoften knaeprotese opereret operationen smerter smerterne trapper sove",
    /[æø]/i,
  ],
  [
    "no",
    "Norwegian",
    `${SCANDINAVIAN} hva noen noe bli blir blitt skal skulle kunne henne hans deres etter hjemme hun hvorfor fortsatt`,
    "kne kneet kneprotese hofta hofteprotese operert operasjon operasjonen smertene vondt trappa kjore sove",
    /[æø]/i,
  ],
  [
    "is",
    "Icelandic",
    "eg ekki og ad er a i um med til fra en sem ef eda hvad hvernig hvenaer hvar mer mig minn min mitt thu hann hun vid thad þad þetta þegar þessi get getur vil vildi hef hefur verid vera eftir aftur enn lika mjog bara nu svo fyrir hja ja nei",
    "hne hnenu hnjam mjodm mjodmina adgerd adgerdina adgerdin verk verki verkir verkjum stiga ganga svefn",
    /[þð]/i,
  ],
  [
    "cs",
    "Czech",
    `${CZECH_SLOVAK} jsme jste mohl mohla muze muzete proc protoze jen nic nekdo neco kolik ktery ktera ktere jim neni nejsem chtel chtela porad zase dobry den nemuzu`,
    "kolenem kycel kycle kycelni kloub boli bolet schodech schody chodit spani zahrade ridit",
    /[řěů]/i,
  ],
  [
    "sk",
    "Slovak",
    `${CZECH_SLOVAK} sme ste mohol mohla moze mozete preco pretoze len nic niekto nieco kolko ktory ktora ktore ju im nie nemozem chcel chcela stale zase dobry den mna`,
    "kolenom bedro bedrovy klb boli boliet schodoch schody chodit spanok zahrade soferovat operacie",
    /[ľĺŕ]/i,
  ],
  [
    "hu",
    "Hungarian",
    "a az es nem hogy egy is volt lesz de ha vagy en te mi ti engem nekem velem meg mar csak nagyon jol mint mit mikor hogyan miert hol ki ezt azt ez szeretnek szeretnem akarok tudok tudom lehet kell utan elott nelkul ujra megint akkor kaptam kapok uj sem minden",
    "terd terdem terdemre terdet csipo csipom csipoje mutet muteti mutettol fajdalom fajdalmat faj lepcso lepcson jarni setalni aludni alszom",
    /[őű]/i,
  ],
  [
    "hr",
    "Croatian",
    "i a je da se na u za ne to sam si smo su ce cu ces cemo bih bi mi me moj moja moje mene imam ima nemam mogu moze mozete hocu necu zelim zelio zeljela kako kada kad koliko zasto sto sta ili ali jos vec samo vrlo jako opet nakon poslije bez sa od do kod li nije bio bila trebam treba novo novi kaze drugi dobar dan",
    "koljeno koljena koljenom kuk kuka operacija operacije operaciju boli bol bolova bolove stepenice stepenicama hodati spavati klecati",
    /đ/i,
  ],
  [
    "sl",
    "Slovenian",
    "in je da se na v za ne to sem si smo so bom bos bo bomo bi mi me moj moja moje imam ima nimam lahko hocem nocem zelim kako kdaj koliko zakaj kaj ali pa ampak vendar ze samo zelo spet po brez z od do pri ni bil bila rad rada novo nov drugi drugih dober dan ce cez",
    "koleno kolenom kolk operacija operaciji operacije boli bolecine bolecin stopnice stopnicah hodil hodila hoditi spati klecim najhuje",
  ],
  [
    "lt",
    "Lithuanian",
    "ir as mano mane ne kad yra buvo ar o su be po is i uz kaip kada kiek kodel kur ka kas dar jau tik labai vel galiu galima galesiu noriu noreciau reikia turiu turi jis ji jie jai jam tai sis sita nauja naujas naujo jei nes",
    "keli kelis keliu kelio sanarys klubas kluba klubo operacija operacijos skauda skausmas skausmo laiptais lipti vaikscioti miegoti klauptis",
    /[ėįų]/i,
  ],
  [
    "lv",
    "Latvian",
    "un es mans mana manu ne ka ir bija vai ar bez pec no uz par pie kad cik kapec kur ko kas vel jau tikai loti atkal varu vareju varesu gribu gribetu vajag vins vina vinai vinam tas ta sis sie jauns jaunu jauna ja nav vairs",
    "celis celi celgalu celgalis guza gurns gurnu operacija operacijas sap sapes sapem kapt kapnes kapnem staigat gulet tupet",
    /[āēīģķļņ]/i,
  ],
  [
    "et",
    "Estonian",
    "ja ma mina mul mu ei ole olen on et aga kui kas voi saab saan saada tahan tahaks tahaksin nuud veel parast enne ilma koos nii mida kuidas miks millal kaua ka ainult koik jalle uuesti palju vaga juba siis sest uus uut uue minu tema ta neil teised",
    "polv polve polvega puus puusa liiges operatsioon operatsiooni valu valutab valus trepp trepist kondida kaia jalutada magada polvitada",
    /õ(?!e)/,
  ],
  [
    "sq",
    "Albanian",
    "une te e se nuk dhe per me nga ne qe si do kam ka kemi eshte jam jane mund dua desha kur sa pse ku cfare cka por ose edhe vetem shume perseri pas para pa keto kete ky kjo ajo im ime tim nje ri mire akoma ende fare",
    "gju gjuri gjurin kofsha kofshe operacion operacioni operacionit dhimbje dhemb shkalle shkallet eci ecje fle gjumi gjunjezohem",
  ],
  [
    "ca",
    "Catalan",
    "el la els les un una de del dels al als i o que no em et es ho meu meva meus teva seva seu amb per perque com quan quant quants quina aquest aquesta aixo puc podre podria vull voldria tinc te fa fer ha han he sera estic esta mes molt tambe pero encara despres abans tornar ja tan fins pot tot",
    "genoll genolls maluc protesi operacio dolor escales caminar dormir agenollar anys nit pujar conduir",
    /l·l/i,
  ],
  [
    "id",
    "Indonesian",
    "saya aku kamu anda dia kami kita mereka yang dan di ke dari ini itu tidak tak bukan bisa boleh dapat akan sudah belum masih ingin mau harus ada apa apakah bagaimana kapan berapa kenapa mengapa dengan tanpa untuk pada atau tapi tetapi juga lagi setelah sesudah sebelum kalau jika karena sangat sekali baru orang perlu sampai sy ga gak udh udah",
    "lutut pinggul operasi dioperasi sakit nyeri tangga berjalan jalan tidur berlutut sendi",
  ],
  [
    "tl",
    "Filipino",
    "ang ng nang sa mga ko mo ka ako ikaw siya kami tayo sila ba po opo na pa din rin lang naman kasi pero at o kung kapag hindi di wala mayroon meron gusto kaya pwede puwede ano paano kailan gaano bakit saan ito iyon yan nito niya namin ulit muli pagkatapos bago dahil sobra sobrang talaga iba operasyon",
    "tuhod balakang masakit sakit hagdan lumakad maglakad matulog makatulog lumuhod",
  ],
  [
    "sw",
    "Swahili",
    "na ya wa ni kwa za la cha vya katika mimi wewe yeye sisi hii huu hiyo hilo hayo nina una ana tuna sina je nini gani lini vipi kwanini kama lakini au pia tena sana bado baada kabla bila yangu yako yake wangu langu mpya ndio siyo hapana ndiyo sijui nataka naweza siwezi nitaweza inaniuma",
    "goti magoti nyonga upasuaji maumivu ngazi kutembea kulala kupiga uchungu",
  ],
  [
    "af",
    "Afrikaans",
    "ek jy hy sy ons hulle die dit is nie en of maar sonder vir na op in te om dat wat hoe waar wanneer hoekom my jou haar sal kan wil moet mag gaan het was nog weer al baie so as nou ook graag kry weet",
    "knie heup operasie pyn trappe loop stap slaap kniel seer nuwe",
  ],
  [
    "ga",
    "Irish",
    "an na ta is ni me tu se si muid siad ar ag le do de i agus ach no nil nior cad conas cathain cen ca mo don sa sna liom agam orm dom feidir mbeidh bheidh maith ba mian eis roimh gan aris fos freisin nios anois nuair ma chun",
    "gluin ghlun ghluine cromain chromain obraid hobraide pian phian staighre siul codladh",
  ],
  [
    "hi-Latn",
    "Hindi in Latin letters",
    "hai hain ho hu hoon tha thi mera meri mere mujhe mujh hum aap apna ka ki ke ko se mein par aur ya nahi nahin kya kyu kyun kaise kab kitna kitne kitni bahut bhi abhi ab yeh ye woh wo toh sakta sakti sakte chahta chahti chahiye raha rahi rahe karna karne karu kar baad pehle liye sath wala hota hoti gaya gayi",
    "ghutna ghutne ghutnon kulha kulhe dard seedhiyan seedhi chalna chal neend zyada takleef bardasht",
  ],
  [
    "ur-Latn",
    "Urdu in Latin letters",
    "hai hain ho hun hoon tha thi mera meri mere mujhe mujh hum aap apna ka ki ke ko se mein par aur ya nahi nahin kya kyun kaise kab kitna kitne bohat boht bahut bhi abhi ab yeh ye woh wo toh sakta sakti sakte chahta chahti chahiye raha rahi rahe karna karne kar baad pehle liye sath wala hota hoti gaya magar lekin",
    "ghutna ghutne koolha koolhe dard seerhiyan seerhi chalna neend ziada takleef bardasht tabdeel namaz sajda baghair",
  ],
  // So that Punjabi is not taken for Hindi.
  [
    "pa-Latn",
    "Punjabi in Latin letters",
    "hai te nu ton di da de ki vich naal nai nahi meri mera baad pichle ho gya hona",
    "mainu tuhanu penda dakhil godda goda chukna",
  ],
].map(([code, name, small, strong, letters]) => ({ code, name, small, strong, letters }));
