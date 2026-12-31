// What people tell about their life beside their goals, in Romanian. ../life.js says what the lines are for.
export default {
  quiet: `lucrez/muncesc/ocup/grijă … grădină/grădina/casă/casa/câine/pisică/nepoți/nepoată/nepot | merg/plimb/plimba … singură/singur | nu conduc/conduce noaptea/mult/departe/zilnic/des | nu mai conduc/conduce noaptea/mult/departe/zilnic/des | nu conduc/conduce în fiecare | nu mă/ne descurc/descurcăm fără mașină
    nu locuiesc/locuim/stau/stăm la parter | nu sunt la/în pensie | nu sunt încă la/în pensie | nu sunt pensionară/pensionar | nu sunt încă pensionară/pensionar`,
  who: "fiica/fiicele/fiul/fiii/soțul/soția/partenerul/partenera/sora/fratele/mama/nepoata/nepotul/vecina/vecinul/prietena/prietenul/familia/copiii/nora/ginerele/cineva",
  month: ["ianuarie", "februarie", "martie", "aprilie", "luna/în/din/lui/spre mai | 0*/1*/2*/3*/4*/5*/6*/7*/8*/9* mai", "iunie",
    "iulie", "august", "septembrie", "octombrie", "noiembrie", "decembrie"],
  notMonth: "în/din mai mult*/puțin*/bine",
  now: "acum/azi/astăzi/momentan | săptămâna asta/aceasta/viitoare | luna asta/aceasta | în acest moment | înainte de operație/intervenție",
  nextMonth: "luna viitoare",
  operation: "operați*/intervenți*/protez*/operez/operează/opereze/operat/operată",
  joint: "genunchi*/șold*/îngenunch*/vindecată/vindecat",

  alone: "trăiesc/trăiește/locuiesc/locuiește/stau/stă … singură/singur | sunt/este/rămas singură/singur | singură/singur acasă | nimeni … acasă/casă/ajute/ajuta | nu am/are pe nimeni | n-am/n-are pe nimeni | nu am nimeni | văduvă/văduv",
  caring: "îngrijesc/îngrijește … mama/tata/soția/soțul/părinții/mamă/soție/soț/sora/fratele/copil | grijă de mama/tata/soția/soțul/părinți/ea/el/copil/sora/fratele | ocup de mama/tata/soția/soțul/părinți/ea/el | îngrijitoare/îngrijitor | depinde/depind de mine | nevoie de mine",
  helped: "@who … ajuta/ajută/ajute/sta/stă/veni/vine/îngriji",
  upstairs: "dormitorul/camera/patul/baia/toaleta … sus/etaj/etajul/scară/scări | la etaj/etajul | etajul/etaj 1/2/3/4/5/6/unu/doi/trei/patru/cinci/șase | fără lift | nu avem/are/este/e lift | liftul … stricat | scări în/la casă/noi/mine/intrare | dorm/dormim sus",
  noStairs: "locuiesc/locuim/stau/stăm/trăiesc/trăim … la parter | apartament/apartamentul la parter | apartamentul este/e la parter | casă/casa/apartament … fără scări | nu am/avem/are/sunt scări",
  drives: "trebuie/nevoie … conduc/conducă | conduc/conduce … mașina/zi/serviciu/lucru | conduc din nou | conduc iar | muncă/lucru/serviciu cu mașina | nevoie … de mașină/mașina | fără mașină | mașina în fiecare zi",
  noDriver: `nu conduc/conduce/conducem | nu mai conduc/conduce/conducem | niciodată condus | condus niciodată | nu știu/știe să conduc/conducă | nu am/are/avem mașină/permis/carnet | nu mai am/are/avem mașină/permis/carnet | n-am/n-are/n-avem mașină/permis/carnet | renunțat/încetat să conduc/conducă
    renunțat la condus/mașină/volan | vândut mașina | nu am/are/avem nevoie de mașină | n-am/n-are/n-avem nevoie de mașină | trăiesc/trăim/descurc/descurcăm fără mașină`,
  works: `serviciul/munca/jobul/slujba meu/mea | șeful/șefa/managerul/patronul/patroana/angajatorul | lucrez/lucrează în/la/ca/încă/pe | muncesc/muncește în/la/ca/încă/pe | încă lucrez/muncesc | în picioare toată ziua | toată ziua în picioare | concediu medical | întorc/reveni/revin la serviciu/lucru/muncă
    am … magazin/afacere/firmă | sunt/este asistentă/asistent/profesoară/profesor/învățătoare/vânzătoare/vânzător/bucătăreasă/bucătar/ospătar/ospătăriță/șofer/zidar/poștaș/poștăriță/coafeză/frizer/agricultor/electrician/instalator/tâmplar/croitoreasă`,
  noJob: "pensionară/pensionar/pensionată/pensionat/șomeră/șomer | sunt/suntem … la/în pensie | am ieșit la pensie",
  wantsJob: "mă întorc la muncă/serviciu/lucru",
  worked: "@noJob | pensie/eram/era/lucram/lucra/munceam/fost/fostă",
  done: `am/a/ai fost operată/operat | m-au/m-a/l-au/au/a operat/operată/pus/înlocuit/schimbat | m au/a operat/operată/pus/înlocuit/schimbat | am/a avut/făcut/suferit … operație/operația/intervenție/intervenția/proteză/proteza | operată/operat acum/în/de/pe/ieri/luni/marți/miercuri/joi/vineri | după/de la … operație/operația/operației/intervenție/proteză | zile/săptămâni/luni/ani/zi/săptămână/lună/an după/de la/de … operație/operația/intervenție/proteză | operația/intervenția a fost | proaspăt operată/operat | postoperator | genunchi*/șold*/proteza nou/nouă/noua acum/de/are … zi/zile/săptămână/săptămâni/lună/luni/an/ani | genunchiul/șoldul meu/ei/lui nou are/de … zi/zile/săptămână/săptămâni/lună/luni/an/ani | proteză/proteza … acum/de … zi/zile/săptămână/săptămâni/lună/luni/an/ani | am/are proteză/proteza … din | mi-au/mi-a/i-au/i-a … pus/montat/înlocuit/schimbat | mi/i au/a … pus/montat/înlocuit/schimbat
    zile/săptămâni/luni/ani cu genunchiul/șoldul/proteza`,
  notDone: `vecina/vecinul/prietena/prietenul/prieteni/verișoara/vărul/mătușa/unchiul/colega/colegul/lumea/cineva/alții | dacă mă/m-ar/se/o | înainte de/să | până la/când | niciodată/aproape/anulat/anulată/amânat/amânată | nu am/m-au/a | cataractă/inimă/hernie/spate/umăr/gleznă | vreau/aș/pot/voi/să … după | după operație vreau/aș/pot/voi/mi-ar | nevoie/listă/lista/aștept/așteaptă … nou/nouă/proteză/operație/operația/genunchi/șold | recomandat/propus/sfătuit/oferit/refuzat/zis/spus … nou/nouă/proteză/operație/operația`,
  toCome: `celălalt/cealaltă/al/a doilea/doua/doilea genunchi/șold/picior/operație/parte | genunchiul/șoldul/piciorul celălalt | mai urmează/am celălalt/cealaltă | aștept/listă/lista … celălalt/stâng/drept/stângul/dreptul | din nou operat/operată/operație | reoperat/reoperată`,
  waits: "listă/lista/liste de așteptare | aștept/așteaptă/așteptăm … luni/ani/an/săptămâni/mult | încă aștept | tot aștept | amână/amânat/amânată/anulat/anulată",
  planned: "operația/operație/intervenția/operez/operează … @month/programată/stabilită/săptămâni/săptămână/zile/viitoare | data operației/intervenției | programare/dată … operație/intervenție | genunchiul/șoldul nou … programat/planificat/prevăzut | genunchiul/șoldul meu/ei/lui nou … programat/planificat/prevăzut | proteza … programată/planificată/prevăzută",
  tablets: "nu pot/poate lua | nu suport/tolerez … calmante*/morfin*/codein*/medicament*/ibuprofen* | alergică/alergic | alergie/alergii | morfina/morfină/codeina/anestezia/anestezie/calmantele/ibuprofenul/medicamentele … rău/greață/vomitat/groaznic/teribil | rău/groaznic după anestezie",
};
